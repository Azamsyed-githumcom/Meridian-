import fs from "node:fs";
import path from "node:path";
import { CatalogueStore } from "./catalogue-store.mjs";
import {
  createCatalogueGenerator,
  createFileStaticSource,
  createSupabaseCatalogueSource,
} from "./catalogue-generator.mjs";
import { createCatalogueWorker } from "./catalogue-worker.mjs";
import { createCatalogueHttpServer } from "./http-server.mjs";

function loadEnvironmentFiles(cwd = process.cwd()) {
  for (const name of [".env.local", ".env"]) {
    const file = path.join(cwd, name);
    if (!fs.existsSync(file)) continue;
    try {
      process.loadEnvFile(file);
    } catch (error) {
      console.warn(JSON.stringify({ level: "warn", event: "catalogue.env_file_load_failed", file: name, message: error?.message }));
    }
  }
}

function envNumber(name, fallback, { min = 0, max = Number.MAX_SAFE_INTEGER } = {}) {
  const raw = process.env[name];
  if (raw === undefined || raw === "") return fallback;
  const value = Number(raw);
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

function envFlag(name, fallback) {
  const raw = process.env[name];
  if (raw === undefined || raw === "") return fallback;
  return !["0", "false", "no", "off"].includes(raw.trim().toLowerCase());
}

function resolveExistingFile(envName, candidates) {
  const configured = process.env[envName]?.trim();
  if (configured) return path.resolve(configured);
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return candidates[candidates.length - 1];
}

function createLogger() {
  function write(level, event, meta = {}) {
    const line = JSON.stringify({ time: new Date().toISOString(), level, event, ...meta });
    if (level === "error") console.error(line);
    else if (level === "warn") console.warn(line);
    else console.log(line);
  }
  return {
    info: (event, meta) => write("info", event, meta),
    warn: (event, meta) => write("warn", event, meta),
    error: (event, meta) => write("error", event, meta),
  };
}

async function main() {
  loadEnvironmentFiles();
  const logger = createLogger();
  const cwd = process.cwd();
  const distDir = path.resolve(process.env.SITE_DIST_DIR?.trim() || path.join(cwd, "dist"));
  const storageDir = path.resolve(process.env.CATALOGUE_STORAGE_DIR?.trim() || path.join(cwd, "storage", "catalogue"));
  const staticPath = resolveExistingFile("CATALOGUE_STATIC_PRODUCTS_PATH", [
    path.join(cwd, "public", "catalogue", "products.json"),
    path.join(distDir, "catalogue", "products.json"),
  ]);
  const clientPath = resolveExistingFile("CATALOGUE_CLIENT_INVENTORY_PATH", [
    path.join(cwd, "public", "catalogue", "client-inventory.json"),
    path.join(distDir, "catalogue", "client-inventory.json"),
  ]);
  const staticSource = createFileStaticSource({ staticPath, clientPath });
  const store = new CatalogueStore({
    rootDir: storageDir,
    historyLimit: envNumber("CATALOGUE_HISTORY_LIMIT", 10, { min: 2, max: 100 }),
    lockStaleMs: envNumber("CATALOGUE_LOCK_STALE_SECONDS", 300, { min: 10, max: 86400 }) * 1000,
    logger,
  });
  await store.init();

  const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || "").trim();
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  const bucket = (process.env.SUPABASE_PRODUCT_IMAGES_BUCKET || process.env.CATALOGUE_MEDIA_BUCKET || "product-images").trim();
  let supabase = null;
  let generator = null;
  let worker = null;

  if (supabaseUrl && serviceRoleKey) {
    let source;
    try {
      source = createSupabaseCatalogueSource({
        url: supabaseUrl,
        serviceRoleKey,
        pageSize: envNumber("CATALOGUE_FETCH_PAGE_SIZE", 1000, { min: 100, max: 5000 }),
        logger,
      });
      supabase = source.client;
      generator = createCatalogueGenerator({ source, staticSource, store, logger });
    } catch (error) {
      logger.error("catalogue.generator_init_failed", { message: error?.message });
    }

    if (generator && envFlag("ENABLE_CATALOGUE_WORKER", true)) {
      worker = createCatalogueWorker({
        supabase,
        generator,
        store,
        pollIntervalMs: envNumber("CATALOGUE_POLL_SECONDS", 30, { min: 5, max: 86400 }) * 1000,
        maxAgeMs: envNumber("CATALOGUE_MAX_AGE_SECONDS", 3600, { min: 60, max: 30 * 86400 }) * 1000,
        batchSize: envNumber("CATALOGUE_EVENT_BATCH_SIZE", 100, { min: 1, max: 500 }),
        logger,
      });
    }
  } else {
    logger.warn("catalogue.worker_disabled", {
      reason: !supabaseUrl ? "missing_supabase_url" : "missing_service_role_key",
    });
  }

  const adminToken = (process.env.CATALOGUE_ADMIN_TOKEN || "").trim();
  const port = envNumber("PORT", 3000, { min: 1, max: 65535 });
  const host = process.env.HOST?.trim() || "0.0.0.0";
  const server = createCatalogueHttpServer({
    store,
    generator,
    supabase,
    worker,
    logger,
    config: {
      distDir,
      bucket,
      adminToken,
      signedUrlTtlSeconds: envNumber("CATALOGUE_SIGNED_URL_TTL_SECONDS", 3600, { min: 60, max: 7 * 86400 }),
      signedCacheMaxEntries: envNumber("CATALOGUE_SIGNED_URL_CACHE_ENTRIES", 1000, { min: 50, max: 10000 }),
    },
  });
  server.headersTimeout = 30_000;
  server.requestTimeout = 60_000;

  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, host, resolve);
  });
  logger.info("catalogue.server_started", {
    host,
    port,
    distDir,
    storageDir,
    staticPath,
    clientPath,
    workerEnabled: Boolean(worker),
    manualRegenerateEnabled: Boolean(generator && adminToken),
    mediaProxyEnabled: Boolean(supabase),
  });
  worker?.start({ runImmediately: true });

  let shuttingDown = false;
  const shutdown = async (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info("catalogue.server_stopping", { signal });
    worker?.stop();
    const force = setTimeout(() => process.exit(0), 10_000);
    force.unref();
    await new Promise((resolve) => server.close(resolve));
    clearTimeout(force);
    process.exit(0);
  };
  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
  process.on("unhandledRejection", (reason) => {
    logger.error("catalogue.unhandled_rejection", { message: reason instanceof Error ? reason.message : String(reason) });
  });
  process.on("uncaughtException", (error) => {
    logger.error("catalogue.uncaught_exception", { message: error?.message });
    process.exit(1);
  });
}

main().catch((error) => {
  console.error(JSON.stringify({ level: "error", event: "catalogue.startup_failed", message: error?.message }));
  process.exit(1);
});
