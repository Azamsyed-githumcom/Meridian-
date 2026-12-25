import fs from "node:fs/promises";
import { constants as fsConstants } from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";
import {
  createSnapshotPayload,
  revisionForHash,
  sha256Hex,
  snapshotFileForRevision,
  validateManifest,
  validateSnapshot,
} from "./catalogue-core.mjs";

const REVISION_FILE_RE = /^([a-f0-9]{32})\.json$/;

export class CatalogueBusyError extends Error {
  constructor(message = "A catalogue regeneration is already running.") {
    super(message);
    this.name = "CatalogueBusyError";
    this.statusCode = 409;
  }
}

function safeJsonParse(raw) {
  return JSON.parse(raw);
}

export class CatalogueStore {
  constructor({ rootDir, historyLimit = 10, lockStaleMs = 5 * 60 * 1000, logger = console }) {
    if (!rootDir) throw new Error("CatalogueStore requires rootDir.");
    this.rootDir = path.resolve(rootDir);
    this.versionsDir = path.join(this.rootDir, "versions");
    this.manifestPath = path.join(this.rootDir, "manifest.json");
    this.lastGoodPath = path.join(this.rootDir, "manifest.last-good.json");
    this.lockPath = path.join(this.rootDir, "regenerate.lock");
    this.historyLimit = Math.max(2, Number(historyLimit) || 10);
    this.lockStaleMs = Math.max(1000, Number(lockStaleMs) || 5 * 60 * 1000);
    this.logger = logger;
    this.initialized = false;
  }

  async init() {
    if (this.initialized) return;
    await fs.mkdir(this.versionsDir, { recursive: true });
    this.initialized = true;
  }

  async _writeAtomic(target, data) {
    const directory = path.dirname(target);
    await fs.mkdir(directory, { recursive: true });
    const temp = path.join(
      directory,
      `.${path.basename(target)}.${process.pid}.${randomBytes(6).toString("hex")}.tmp`,
    );
    let handle;
    try {
      handle = await fs.open(temp, "wx", 0o644);
      await handle.writeFile(data);
      await handle.sync();
      await handle.close();
      handle = undefined;
      await fs.rename(temp, target);
    } catch (error) {
      if (handle) await handle.close().catch(() => undefined);
      await fs.unlink(temp).catch(() => undefined);
      throw error;
    }
  }

  async _readFile(file) {
    try {
      return await fs.readFile(file, "utf8");
    } catch (error) {
      if (error?.code === "ENOENT") return null;
      throw error;
    }
  }

  _parseManifest(raw) {
    if (!raw) return null;
    try {
      const manifest = safeJsonParse(raw);
      validateManifest(manifest);
      return manifest;
    } catch {
      return null;
    }
  }

  async _verifySnapshotAgainstManifest(manifest) {
    if (!manifest) return null;
    try {
      const versionPath = path.join(this.rootDir, manifest.snapshotFile);
      const raw = await this._readFile(versionPath);
      if (raw === null) return null;
      if (sha256Hex(raw) !== manifest.sha256) return null;
      const snapshot = safeJsonParse(raw);
      validateSnapshot(snapshot);
      if (manifest.counts.parts !== snapshot.parts.length) return null;
      if (manifest.counts.categories !== snapshot.categories.length) return null;
      return { raw, snapshot };
    } catch {
      return null;
    }
  }

  async _scanLatestValid() {
    let entries;
    try {
      entries = await fs.readdir(this.versionsDir, { withFileTypes: true });
    } catch {
      return null;
    }
    const candidates = [];
    for (const entry of entries) {
      if (!entry.isFile()) continue;
      const match = REVISION_FILE_RE.exec(entry.name);
      if (!match) continue;
      const revision = match[1];
      const fullPath = path.join(this.versionsDir, entry.name);
      try {
        const [raw, stat] = await Promise.all([fs.readFile(fullPath, "utf8"), fs.stat(fullPath)]);
        const hash = sha256Hex(raw);
        if (revisionForHash(hash) !== revision) continue;
        const snapshot = safeJsonParse(raw);
        validateSnapshot(snapshot);
        candidates.push({ revision, raw, snapshot, mtimeMs: stat.mtimeMs });
      } catch {
        // Ignore corrupt files and continue looking for a valid snapshot.
      }
    }
    if (!candidates.length) return null;
    candidates.sort((a, b) => b.mtimeMs - a.mtimeMs || b.revision.localeCompare(a.revision));
    const latest = candidates[0];
    const manifest = {
      schemaVersion: latest.snapshot.schemaVersion,
      revision: latest.revision,
      generatedAt: new Date(latest.mtimeMs).toISOString(),
      snapshotFile: snapshotFileForRevision(latest.revision),
      sha256: sha256Hex(latest.raw),
      counts: {
        categories: latest.snapshot.categories.length,
        parts: latest.snapshot.parts.length,
      },
    };
    validateManifest(manifest);
    return { manifest, raw: latest.raw, snapshot: latest.snapshot, source: "recovered" };
  }

  async readManifest() {
    const currentRaw = await this._readFile(this.manifestPath);
    const current = this._parseManifest(currentRaw);
    if (current) return current;
    const lastGood = this._parseManifest(await this._readFile(this.lastGoodPath));
    return lastGood;
  }

  async readVerifiedSnapshot() {
    const currentManifest = this._parseManifest(await this._readFile(this.manifestPath));
    if (currentManifest) {
      const verified = await this._verifySnapshotAgainstManifest(currentManifest);
      if (verified) return { manifest: currentManifest, ...verified, source: "manifest" };
    }

    const lastGoodManifest = this._parseManifest(await this._readFile(this.lastGoodPath));
    if (lastGoodManifest) {
      const verified = await this._verifySnapshotAgainstManifest(lastGoodManifest);
      if (verified) return { manifest: lastGoodManifest, ...verified, source: "last-good" };
    }

    return this._scanLatestValid();
  }

  async readSnapshotByRevision(revision) {
    if (typeof revision !== "string" || !/^[a-f0-9]{32}$/.test(revision)) return null;
    const raw = await this._readFile(path.join(this.versionsDir, `${revision}.json`));
    if (raw === null) return null;
    try {
      if (revisionForHash(sha256Hex(raw)) !== revision) return null;
      const snapshot = safeJsonParse(raw);
      validateSnapshot(snapshot);
      return { raw, snapshot, revision };
    } catch {
      return null;
    }
  }

  async publish(snapshot, { generatedAt = new Date().toISOString(), stats, reason = "scheduled" } = {}) {
    await this.init();
    const { manifest, raw } = createSnapshotPayload(snapshot, { generatedAt, stats });
    const versionPath = path.join(this.versionsDir, `${manifest.revision}.json`);

    const existing = await this._readFile(versionPath);
    if (existing !== raw) {
      await this._writeAtomic(versionPath, raw);
    }

    const verified = await this._verifySnapshotAgainstManifest(manifest);
    if (!verified) throw new Error("Snapshot verification failed before manifest publication.");

    const manifestRaw = `${JSON.stringify({ ...manifest, build: { reason, ...(stats ?? {}) } })}\n`;
    const manifestForValidate = safeJsonParse(manifestRaw);
    validateManifest(manifestForValidate);

    const previousRaw = await this._readFile(this.manifestPath);
    const previousManifest = this._parseManifest(previousRaw);
    const previousVerified = previousManifest
      ? await this._verifySnapshotAgainstManifest(previousManifest)
      : null;
    const lastGoodRaw = previousManifest && previousVerified && previousRaw
      ? previousRaw
      : manifestRaw;

    await this._writeAtomic(this.manifestPath, manifestRaw);
    try {
      await this._writeAtomic(this.lastGoodPath, lastGoodRaw);
    } catch (error) {
      this.logger.warn?.("catalogue.last_good_write_failed", { message: error?.message });
    }
    await this._pruneVersions(manifest.revision).catch((error) => {
      this.logger.warn?.("catalogue.prune_failed", { message: error?.message });
    });
    return manifest;
  }

  async _pruneVersions(currentRevision) {
    const entries = await fs.readdir(this.versionsDir, { withFileTypes: true });
    const files = [];
    for (const entry of entries) {
      if (!entry.isFile()) continue;
      const match = REVISION_FILE_RE.exec(entry.name);
      if (!match) continue;
      const fullPath = path.join(this.versionsDir, entry.name);
      const stat = await fs.stat(fullPath);
      files.push({ revision: match[1], fullPath, mtimeMs: stat.mtimeMs });
    }
    if (files.length <= this.historyLimit) return;
    const lastGood = this._parseManifest(await this._readFile(this.lastGoodPath));
    const keep = new Set([currentRevision, lastGood?.revision].filter(Boolean));
    files.sort((a, b) => b.mtimeMs - a.mtimeMs);
    for (const file of files) {
      if (keep.size >= this.historyLimit) break;
      keep.add(file.revision);
    }
    for (const file of files) {
      if (keep.has(file.revision)) continue;
      await fs.unlink(file.fullPath).catch(() => undefined);
    }
  }

  async acquireLock() {
    await this.init();
    const token = `${process.pid}-${randomBytes(8).toString("hex")}`;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const handle = await fs.open(this.lockPath, fsConstants.O_CREAT | fsConstants.O_EXCL | fsConstants.O_WRONLY, 0o600);
        try {
          await handle.writeFile(JSON.stringify({ token, pid: process.pid, startedAt: new Date().toISOString() }));
          await handle.sync();
        } finally {
          await handle.close();
        }
        let released = false;
        return {
          release: async () => {
            if (released) return;
            released = true;
            try {
              const raw = await this._readFile(this.lockPath);
              if (raw && safeJsonParse(raw).token === token) {
                await fs.unlink(this.lockPath);
              }
            } catch {
              // Lock cleanup is best effort.
            }
          },
        };
      } catch (error) {
        if (error?.code !== "EEXIST") throw error;
        let stale = false;
        try {
          const stat = await fs.stat(this.lockPath);
          stale = Date.now() - stat.mtimeMs > this.lockStaleMs;
        } catch {
          continue;
        }
        if (!stale) throw new CatalogueBusyError();
        await fs.unlink(this.lockPath).catch(() => undefined);
      }
    }
    throw new CatalogueBusyError();
  }
}
