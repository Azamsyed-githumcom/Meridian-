import http from "node:http";
import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import { createHash, timingSafeEqual } from "node:crypto";
import { decodeMediaStoragePath, DEFAULT_BUCKET } from "./catalogue-core.mjs";
import { CatalogueBusyError } from "./catalogue-store.mjs";

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".htm": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".otf": "font/otf",
  ".pdf": "application/pdf",
  ".csv": "text/csv; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
};

const BASE_SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
};

function sendJson(res, status, body, extraHeaders = {}, head = false) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    ...BASE_SECURITY_HEADERS,
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(payload),
    "Cache-Control": "no-store",
    ...extraHeaders,
  });
  if (head) res.end();
  else res.end(payload);
}

function sendText(res, status, text, extraHeaders = {}, head = false) {
  res.writeHead(status, {
    ...BASE_SECURITY_HEADERS,
    "Content-Type": "text/plain; charset=utf-8",
    "Content-Length": Buffer.byteLength(text),
    ...extraHeaders,
  });
  if (head) res.end();
  else res.end(text);
}

function tokenMatches(provided, expected) {
  const providedHash = createHash("sha256").update(provided).digest();
  const expectedHash = createHash("sha256").update(expected).digest();
  return timingSafeEqual(providedHash, expectedHash);
}

function authToken(req) {
  const header = req.headers.authorization;
  if (typeof header !== "string") return null;
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  return match ? match[1].trim() : null;
}

export function createCatalogueHttpServer({
  store,
  generator = null,
  supabase = null,
  worker = null,
  logger = console,
  config = {},
}) {
  if (!store) throw new Error("HTTP server requires a catalogue store.");
  const distDir = path.resolve(config.distDir ?? path.join(process.cwd(), "dist"));
  const bucket = config.bucket ?? DEFAULT_BUCKET;
  const adminToken = typeof config.adminToken === "string" ? config.adminToken.trim() : "";
  const signedUrlTtlSeconds = Math.max(60, Number(config.signedUrlTtlSeconds) || 3600);
  const signedCacheMaxEntries = Math.max(50, Number(config.signedCacheMaxEntries) || 1000);
  const signedCache = new Map();

  async function cachedSignedUrl(storagePath) {
    const now = Date.now();
    const cached = signedCache.get(storagePath);
    if (cached && cached.expiresAt - now > Math.min(60_000, signedUrlTtlSeconds * 500)) {
      signedCache.delete(storagePath);
      signedCache.set(storagePath, cached);
      return cached.url;
    }
    const { data, error } = await supabase.storage.from(bucket).createSignedUrl(storagePath, signedUrlTtlSeconds);
    if (error || !data?.signedUrl) {
      const notFound = /not found/i.test(error?.message ?? "") || error?.statusCode === 404;
      const wrapped = new Error(notFound ? "Media object not found." : "Could not sign media object.");
      wrapped.statusCode = notFound ? 404 : 502;
      throw wrapped;
    }
    if (signedCache.size >= signedCacheMaxEntries) {
      const oldest = signedCache.keys().next().value;
      if (oldest !== undefined) signedCache.delete(oldest);
    }
    signedCache.set(storagePath, { url: data.signedUrl, expiresAt: now + signedUrlTtlSeconds * 1000 });
    return data.signedUrl;
  }

  async function handleManifest(req, res, head) {
    const verified = await store.readVerifiedSnapshot();
    if (!verified) {
      sendJson(res, 404, { error: "Catalogue manifest is not available." }, {}, head);
      return;
    }
    const body = JSON.stringify(verified.manifest);
    res.writeHead(200, {
      ...BASE_SECURITY_HEADERS,
      "Content-Type": "application/json; charset=utf-8",
      "Content-Length": Buffer.byteLength(body),
      "Cache-Control": "no-cache, must-revalidate",
      "X-Catalogue-Source": verified.source ?? "manifest",
    });
    if (head) res.end();
    else res.end(body);
  }

  async function handleVersion(req, res, head, revision) {
    const result = await store.readSnapshotByRevision(revision);
    if (!result) {
      sendJson(res, 404, { error: "Catalogue snapshot not found." }, {}, head);
      return;
    }
    const etag = `"${revision}"`;
    if (req.headers["if-none-match"] === etag) {
      res.writeHead(304, { ...BASE_SECURITY_HEADERS, ETag: etag, "Cache-Control": "public, max-age=31536000, immutable" });
      res.end();
      return;
    }
    res.writeHead(200, {
      ...BASE_SECURITY_HEADERS,
      "Content-Type": "application/json; charset=utf-8",
      "Content-Length": Buffer.byteLength(result.raw),
      "Cache-Control": "public, max-age=31536000, immutable",
      ETag: etag,
    });
    if (head) res.end();
    else res.end(result.raw);
  }

  async function handleMedia(req, res, head, rawPath) {
    const storagePath = decodeMediaStoragePath(rawPath);
    if (!storagePath) {
      sendJson(res, 400, { error: "Invalid media path." }, {}, head);
      return;
    }
    if (!supabase) {
      sendJson(res, 503, { error: "Media service is not configured." }, {}, head);
      return;
    }
    try {
      const signedUrl = await cachedSignedUrl(storagePath);
      res.writeHead(302, {
        ...BASE_SECURITY_HEADERS,
        Location: signedUrl,
        "Cache-Control": "public, max-age=300",
        "Referrer-Policy": "no-referrer",
      });
      res.end();
    } catch (error) {
      const status = error?.statusCode === 404 ? 404 : 502;
      if (status === 502) logger.error?.("catalogue.media_sign_failed", { message: error?.message });
      sendJson(res, status, { error: status === 404 ? "Image not found." : "Could not load image." }, {}, head);
    }
  }

  async function handleRegenerate(req, res) {
    if (!adminToken) {
      sendJson(res, 503, { error: "Catalogue regeneration endpoint is disabled." });
      return;
    }
    const provided = authToken(req);
    if (!provided || !tokenMatches(provided, adminToken)) {
      sendJson(res, 401, { error: "Unauthorized." }, { "WWW-Authenticate": "Bearer" });
      return;
    }
    if (!generator) {
      sendJson(res, 503, { error: "Catalogue generator is not configured." });
      return;
    }
    req.resume();
    try {
      const result = await generator.generate({ reason: "manual" });
      sendJson(res, 200, { status: "ok", manifest: result.manifest });
    } catch (error) {
      if (error instanceof CatalogueBusyError) {
        sendJson(res, 409, { error: error.message });
        return;
      }
      logger.error?.("catalogue.manual_regeneration_failed", { message: error?.message, code: error?.code });
      sendJson(res, 500, { error: "Catalogue regeneration failed." });
    }
  }

  async function handleHealth(req, res, head) {
    const verified = await store.readVerifiedSnapshot();
    const status = verified ? "ok" : "degraded";
    sendJson(
      res,
      200,
      {
        status,
        service: "hammerindustrial-catalogue",
        catalogue: verified
          ? {
              available: true,
              revision: verified.manifest.revision,
              generatedAt: verified.manifest.generatedAt,
              counts: verified.manifest.counts,
              source: verified.source ?? "manifest",
            }
          : { available: false },
        worker: worker?.status?.() ?? null,
      },
      {},
      head,
    );
  }

  async function serveStatic(req, res, head, pathname) {
    let decoded;
    try {
      decoded = decodeURIComponent(pathname);
    } catch {
      sendText(res, 400, "Bad request.", {}, head);
      return;
    }
    if (decoded.includes("\0") || decoded.includes("\\")) {
      sendText(res, 400, "Bad request.", {}, head);
      return;
    }
    const segments = decoded.split("/").filter(Boolean);
    if (segments.some((segment) => segment === ".." || segment === "." || segment.startsWith("."))) {
      sendText(res, 404, "Not found.", {}, head);
      return;
    }

    const relative = segments.join("/");
    let target = relative ? path.resolve(distDir, relative) : path.resolve(distDir, "index.html");
    if (target !== distDir && !target.startsWith(`${distDir}${path.sep}`)) {
      sendText(res, 404, "Not found.", {}, head);
      return;
    }

    let stat = null;
    try {
      stat = await fsp.stat(target);
      if (stat.isDirectory()) {
        target = path.join(target, "index.html");
        stat = await fsp.stat(target);
      }
    } catch {
      stat = null;
    }

    if (!stat || !stat.isFile()) {
      if (path.extname(relative)) {
        sendText(res, 404, "Not found.", {}, head);
        return;
      }
      target = path.resolve(distDir, "index.html");
      try {
        stat = await fsp.stat(target);
      } catch {
        sendText(res, 503, "Site build is not available.", {}, head);
        return;
      }
      if (!stat.isFile()) {
        sendText(res, 503, "Site build is not available.", {}, head);
        return;
      }
    }

    const fileRelative = path.relative(distDir, target).replaceAll("\\", "/");
    const contentType = MIME_TYPES[path.extname(target).toLowerCase()] ?? "application/octet-stream";
    const cacheControl =
      fileRelative === "index.html"
        ? "no-cache"
        : fileRelative.startsWith("assets/")
          ? "public, max-age=31536000, immutable"
          : "public, max-age=3600";
    res.writeHead(200, {
      ...BASE_SECURITY_HEADERS,
      "Content-Type": contentType,
      "Content-Length": stat.size,
      "Cache-Control": cacheControl,
    });
    if (head) {
      res.end();
      return;
    }
    const stream = fs.createReadStream(target);
    stream.on("error", (error) => {
      logger.error?.("catalogue.static_stream_failed", { message: error?.message });
      if (!res.headersSent) sendText(res, 500, "Internal server error.");
      else res.destroy();
    });
    stream.pipe(res);
  }

  async function handle(req, res) {
    const method = (req.method ?? "GET").toUpperCase();
    const head = method === "HEAD";
    let url;
    try {
      url = new URL(req.url ?? "/", "http://localhost");
    } catch {
      sendText(res, 400, "Bad request.", {}, head);
      return;
    }
    const pathname = url.pathname;

    if (pathname === "/healthz") {
      if (method !== "GET" && method !== "HEAD") {
        sendJson(res, 405, { error: "Method not allowed." }, { Allow: "GET, HEAD" });
        return;
      }
      await handleHealth(req, res, head);
      return;
    }

    if (pathname === "/catalogue/manifest.json") {
      if (method !== "GET" && method !== "HEAD") {
        sendJson(res, 405, { error: "Method not allowed." }, { Allow: "GET, HEAD" });
        return;
      }
      await handleManifest(req, res, head);
      return;
    }

    const versionMatch = /^\/catalogue\/versions\/([a-f0-9]{32})\.json$/.exec(pathname);
    if (versionMatch) {
      if (method !== "GET" && method !== "HEAD") {
        sendJson(res, 405, { error: "Method not allowed." }, { Allow: "GET, HEAD" });
        return;
      }
      await handleVersion(req, res, head, versionMatch[1]);
      return;
    }

    if (pathname.startsWith("/catalogue/")) {
      if (method !== "GET" && method !== "HEAD") {
        sendJson(res, 405, { error: "Method not allowed." }, { Allow: "GET, HEAD" });
        return;
      }
      sendJson(res, 404, { error: "Not found." }, {}, head);
      return;
    }

    if (pathname.startsWith("/media/product-images/")) {
      if (method !== "GET" && method !== "HEAD") {
        sendJson(res, 405, { error: "Method not allowed." }, { Allow: "GET, HEAD" });
        return;
      }
      await handleMedia(req, res, head, pathname.slice("/media/product-images/".length));
      return;
    }

    if (pathname === "/api/internal/catalogue/regenerate") {
      if (method !== "POST") {
        sendJson(res, 405, { error: "Method not allowed." }, { Allow: "POST" });
        return;
      }
      await handleRegenerate(req, res);
      return;
    }

    if (pathname === "/api" || pathname.startsWith("/api/")) {
      sendJson(res, 404, { error: "API route not found." }, {}, head);
      return;
    }

    if (method !== "GET" && method !== "HEAD") {
      sendJson(res, 405, { error: "Method not allowed." }, { Allow: "GET, HEAD" });
      return;
    }
    await serveStatic(req, res, head, pathname);
  }

  return http.createServer((req, res) => {
    handle(req, res).catch((error) => {
      logger.error?.("catalogue.request_failed", { message: error?.message });
      if (!res.headersSent) {
        sendJson(res, 500, { error: "Internal server error." });
      } else {
        res.destroy();
      }
    });
  });
}
