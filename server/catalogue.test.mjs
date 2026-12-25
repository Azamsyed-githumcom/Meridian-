import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";
import {
  buildCatalogueSnapshot,
  createSnapshotPayload,
  decodeMediaStoragePath,
  encodeMediaStoragePath,
  mediaProxyUrl,
  validateSnapshot,
} from "./catalogue-core.mjs";
import { CatalogueBusyError, CatalogueStore } from "./catalogue-store.mjs";
import { createCatalogueGenerator, createFileStaticSource } from "./catalogue-generator.mjs";
import { createCatalogueWorker } from "./catalogue-worker.mjs";
import { createCatalogueHttpServer } from "./http-server.mjs";

const CATEGORY_A = "11111111-1111-4111-8111-111111111111";
const CATEGORY_B = "22222222-2222-4222-8222-222222222222";
const SUPPLIER_ACTIVE = "33333333-3333-4333-8333-333333333333";
const SUPPLIER_INACTIVE = "44444444-4444-4444-8444-444444444444";
const PRODUCT_1 = "55555555-5555-4555-8555-555555555555";
const PRODUCT_2 = "66666666-6666-4666-8666-666666666666";
const PRODUCT_3 = "77777777-7777-4777-8777-777777777777";
const PRODUCT_4 = "88888888-8888-4888-8888-888888888888";
const PRODUCT_5 = "99999999-9999-4999-8999-999999999999";
const PRODUCT_6 = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

const logger = { info() {}, warn() {}, error() {} };
const tempDirs = [];

async function makeTempDir(prefix = "hammer-catalogue-") {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

test.after(async () => {
  await Promise.all(tempDirs.map((dir) => fs.rm(dir, { recursive: true, force: true }).catch(() => undefined)));
});

function staticPart(overrides = {}) {
  return {
    id: "part-test-1",
    slug: "part-test-1-test-part",
    partNumber: "TEST-001",
    name: "Test Part",
    description: "A test catalogue part.",
    alternateDescriptions: [],
    type: "Seal",
    manufacturer: "TestCo",
    models: ["Model A"],
    categorySlug: "active-category",
    subcategory: null,
    image: "/images/test.webp",
    availability: "In Stock",
    specifications: [],
    sourceRows: [1],
    ...overrides,
  };
}

function minimalSnapshot(name = "Part One") {
  const part = staticPart({ id: "part-one", slug: "part-one", partNumber: "ONE-1", name });
  const snapshot = {
    schemaVersion: 1,
    categories: [{
      slug: "active-category",
      name: "Active Category",
      description: "Visible category.",
      image: "/images/test.webp",
      position: 1,
      subcategories: ["Seals"],
      isActive: true,
      productCount: 1,
    }],
    parts: [part],
  };
  validateSnapshot(snapshot);
  return snapshot;
}

test("static catalogue snapshot preserves all merged entries and category counts", async () => {
  const [staticCatalogue, clientInventory] = await Promise.all([
    fs.readFile(path.resolve("public/catalogue/products.json"), "utf8").then(JSON.parse),
    fs.readFile(path.resolve("public/catalogue/client-inventory.json"), "utf8").then(JSON.parse),
  ]);
  const slugs = new Set(["others"]);
  for (const part of [...staticCatalogue, ...clientInventory]) slugs.add(part.categorySlug);
  const categories = Array.from(slugs).map((slug, index) => ({
    id: `category-${index + 1}`,
    slug,
    name: slug.split("-").map((word) => word[0].toUpperCase() + word.slice(1)).join(" "),
    description: `${slug} description`,
    image: null,
    position: index + 1,
    subcategories: [],
    is_active: true,
  }));

  const { snapshot, stats } = buildCatalogueSnapshot({
    staticCatalogue,
    clientInventory,
    categories,
    products: [],
    profiles: [],
    productImages: [],
  });

  assert.equal(snapshot.parts.length, 3297);
  assert.equal(snapshot.categories.length, 21);
  assert.equal(stats.staticParts, 3297);
  assert.equal(stats.dynamicParts, 0);
  assert.equal(stats.skippedDuplicates, 0);

  const ids = new Set(snapshot.parts.map((part) => part.id));
  for (const part of staticCatalogue) assert.ok(ids.has(part.id), `static part ${part.id} missing`);
  const mergedIds = new Set(snapshot.parts.map((part) => part.id));
  assert.equal(mergedIds.size, snapshot.parts.length);
  const mergedSlugs = new Set(snapshot.parts.map((part) => part.slug));
  assert.equal(mergedSlugs.size, snapshot.parts.length);
});

test("snapshot eligibility, supplier state, category state, and media proxy mapping", () => {
  const part = staticPart();
  const categories = [
    { id: CATEGORY_A, slug: "active-category", name: "Active", description: "", image: null, position: 1, subcategories: [], is_active: true },
    { id: CATEGORY_B, slug: "inactive-category", name: "Inactive", description: "", image: null, position: 2, subcategories: [], is_active: false },
  ];
  const baseProduct = {
    category_id: CATEGORY_A,
    supplier_id: SUPPLIER_ACTIVE,
    description: "Dynamic product description",
    summary: "Dynamic summary",
    part_number: "",
    manufacturer: "DynamicCo",
    equipment_brand: null,
    equipment_model: "EQ-1",
    part_type: "Pump",
    subcategory: null,
    availability: "IN_STOCK",
    specifications: [{ label: "Flow", value: "10 L/min" }],
    price: 123.45,
    currency: "CAD",
    moq: 2,
    lead_time: "2 weeks",
    origin: "Canada",
    featured: true,
    status: "APPROVED",
    is_published: true,
    created_at: "2026-01-01T00:00:00.000Z",
  };
  const products = [
    { ...baseProduct, id: PRODUCT_1, slug: "dynamic-pump-one", name: "Dynamic Pump One", part_number: "DYN-001" },
    { ...baseProduct, id: PRODUCT_2, slug: "pending-pump", name: "Pending Pump", part_number: "DYN-002", status: "PENDING" },
    { ...baseProduct, id: PRODUCT_3, slug: "inactive-category-pump", name: "Inactive Category Pump", part_number: "DYN-003", category_id: CATEGORY_B },
    { ...baseProduct, id: PRODUCT_4, slug: "inactive-supplier-pump", name: "Inactive Supplier Pump", part_number: "DYN-004", supplier_id: SUPPLIER_INACTIVE },
    { ...baseProduct, id: PRODUCT_5, slug: "unpublished-pump", name: "Unpublished Pump", part_number: "DYN-005", is_published: false },
    { ...baseProduct, id: PRODUCT_6, slug: "internal-pump", name: "Internal Pump", part_number: "DYN-006", supplier_id: null },
    { ...baseProduct, id: randomUUID(), slug: "duplicate-static-part", name: "Duplicate", part_number: "TEST-001", category_id: CATEGORY_A, supplier_id: null },
  ];

  const { snapshot, stats } = buildCatalogueSnapshot({
    staticCatalogue: [part],
    clientInventory: [],
    categories,
    products,
    profiles: [
      { id: SUPPLIER_ACTIVE, active: true },
      { id: SUPPLIER_INACTIVE, active: false },
    ],
    productImages: [
      { id: randomUUID(), product_id: PRODUCT_1, storage_path: "supplier folder/uuid/Photo 1.jpg", url: null, position: 1 },
      { id: randomUUID(), product_id: PRODUCT_2, storage_path: "pending/image.jpg", url: null, position: 1 },
    ],
  });

  assert.equal(snapshot.parts.length, 3);
  assert.equal(stats.dynamicParts, 2);
  assert.equal(stats.skippedDuplicates, 1);
  assert.deepEqual(snapshot.categories.map((category) => category.slug), ["active-category"]);
  assert.equal(snapshot.categories[0].productCount, 3);

  const dynamicOne = snapshot.parts.find((item) => item.productId === PRODUCT_1);
  assert.ok(dynamicOne);
  assert.equal(dynamicOne.image, "/media/product-images/supplier%20folder/uuid/Photo%201.jpg");
  assert.equal(dynamicOne.price, 123.45);
  assert.equal(dynamicOne.moq, 2);
  assert.equal(dynamicOne.currency, "CAD");
  assert.equal(dynamicOne.featured, true);
  assert.equal(snapshot.parts.find((item) => item.slug === "dynamic-pump-one")?.availability, "In Stock");

  const internal = snapshot.parts.find((item) => item.productId === PRODUCT_6);
  assert.ok(internal);
  assert.equal(internal.image, null);
  assert.ok(!snapshot.parts.some((item) => item.slug === "pending-pump"));
  assert.ok(!snapshot.parts.some((item) => item.slug === "inactive-category-pump"));
  assert.ok(!snapshot.parts.some((item) => item.slug === "inactive-supplier-pump"));
  assert.ok(!snapshot.parts.some((item) => item.slug === "unpublished-pump"));
});

test("snapshot validation rejects malformed, duplicate, unknown-category, and mismatched data", () => {
  const base = minimalSnapshot();
  const duplicateCategory = structuredClone(base);
  duplicateCategory.categories.push(structuredClone(duplicateCategory.categories[0]));
  assert.throws(() => validateSnapshot(duplicateCategory), /Duplicate category slug/);

  const unknownCategory = structuredClone(base);
  unknownCategory.parts[0].categorySlug = "missing-category";
  assert.throws(() => validateSnapshot(unknownCategory), /unknown category/);

  const wrongCount = structuredClone(base);
  wrongCount.parts.push(staticPart({ id: "part-two", slug: "part-two" }));
  assert.throws(() => validateSnapshot(wrongCount), /productCount/);

  const badUrl = structuredClone(base);
  badUrl.parts[0].image = "javascript:alert(1)";
  assert.throws(() => validateSnapshot(badUrl), /invalid image/);

  assert.equal(mediaProxyUrl("../evil.jpg"), null);
  assert.equal(encodeMediaStoragePath("a/../b.jpg"), null);
  assert.equal(decodeMediaStoragePath("..%2fsecret.jpg"), null);
  assert.equal(decodeMediaStoragePath("folder%2Ffile.jpg"), null);
  assert.equal(decodeMediaStoragePath("folder/file%201.jpg"), "folder/file 1.jpg");
});

test("store publishes atomically, verifies hashes, recovers last-good, and enforces locking", async () => {
  const rootDir = await makeTempDir();
  const store = new CatalogueStore({ rootDir, historyLimit: 4, logger });
  await store.init();

  const manifest1 = await store.publish(minimalSnapshot("Part One"), { generatedAt: "2026-01-01T00:00:00.000Z" });
  const manifest2 = await store.publish(minimalSnapshot("Part Two Updated"), { generatedAt: "2026-01-02T00:00:00.000Z" });
  assert.notEqual(manifest1.revision, manifest2.revision);
  assert.equal(manifest2.sha256.slice(0, 32), manifest2.revision);

  const lastGood = JSON.parse(await fs.readFile(path.join(rootDir, "manifest.last-good.json"), "utf8"));
  assert.equal(lastGood.revision, manifest1.revision);
  assert.equal((await store.readVerifiedSnapshot()).manifest.revision, manifest2.revision);
  assert.equal((await store.readSnapshotByRevision(manifest1.revision)).snapshot.parts[0].name, "Part One");
  assert.equal((await store.readSnapshotByRevision("not-a-revision")), null);

  await fs.writeFile(path.join(rootDir, manifest2.snapshotFile), "{}");
  const recovered = await store.readVerifiedSnapshot();
  assert.equal(recovered.manifest.revision, manifest1.revision);
  assert.equal(recovered.source, "last-good");

  await fs.writeFile(path.join(rootDir, manifest1.snapshotFile), "corrupt");
  assert.equal(await store.readVerifiedSnapshot(), null);

  const lock = await store.acquireLock();
  await assert.rejects(() => store.acquireLock(), CatalogueBusyError);
  await lock.release();
  const nextLock = await store.acquireLock();
  await nextLock.release();

  const staleStore = new CatalogueStore({ rootDir: await makeTempDir(), lockStaleMs: 1000, logger });
  await fs.mkdir(path.dirname(staleStore.lockPath), { recursive: true });
  await fs.writeFile(staleStore.lockPath, JSON.stringify({ token: "stale", pid: 1, startedAt: "2020-01-01T00:00:00.000Z" }));
  const past = new Date(Date.now() - 60_000);
  await fs.utimes(staleStore.lockPath, past, past);
  const recoveredLock = await staleStore.acquireLock();
  await recoveredLock.release();
});

test("generator uses file static source and publishes once per invocation", async () => {
  const rootDir = await makeTempDir();
  const store = new CatalogueStore({ rootDir, logger });
  await store.init();
  const staticSource = createFileStaticSource({
    staticPath: path.resolve("public/catalogue/products.json"),
    clientPath: path.resolve("public/catalogue/client-inventory.json"),
  });
  const staticData = await staticSource.fetch();
  const slugs = new Set(["others"]);
  for (const part of [...staticData.staticCatalogue, ...staticData.clientInventory]) slugs.add(part.categorySlug);
  const categories = Array.from(slugs).map((slug, index) => ({
    id: `cat-${index}`,
    slug,
    name: slug,
    description: "",
    image: null,
    position: index,
    subcategories: [],
    is_active: true,
  }));
  const source = { async fetchAll() { return { categories, products: [], profiles: [], productImages: [] }; } };
  const generator = createCatalogueGenerator({ source, staticSource, store, logger, now: () => new Date("2026-02-01T00:00:00.000Z") });
  const result = await generator.generate({ reason: "test" });
  assert.equal(result.manifest.counts.parts, 3297);
  assert.equal(result.manifest.generatedAt, "2026-02-01T00:00:00.000Z");
  const stored = await store.readVerifiedSnapshot();
  assert.equal(stored.manifest.revision, result.manifest.revision);
  assert.equal(stored.snapshot.parts.length, 3297);
});

function createFakeOutbox(initialEvents) {
  const events = initialEvents.map((event) => ({ processed_at: null, ...event }));
  let lastPruneAt = null;

  function queryFor(table, kind, payload) {
    assert.equal(table, "catalogue_change_events");
    const state = { kind, payload, ids: null, limit: null };
    const resolve = () => {
      if (kind === "select") {
        const pending = events.filter((event) => event.processed_at === null).slice(0, state.limit ?? 100);
        return { data: pending.map(({ id }) => ({ id })), error: null };
      }
      if (kind === "update") {
        for (const event of events) {
          if (event.processed_at === null && state.ids?.includes(event.id)) event.processed_at = payload.processed_at;
        }
        return { data: null, error: null };
      }
      lastPruneAt = new Date().toISOString();
      return { data: null, error: null };
    };
    const query = {
      is() { return query; },
      order() { return query; },
      limit(value) { state.limit = value; return query; },
      in(_column, values) { state.ids = values; return query; },
      not() { return query; },
      lt() { return query; },
      then(onFulfilled, onRejected) { return Promise.resolve(resolve()).then(onFulfilled, onRejected); },
    };
    return query;
  }

  return {
    events,
    lastPruned: () => lastPruneAt,
    client: {
      from(table) {
        return {
          select: () => queryFor(table, "select"),
          update: (payload) => queryFor(table, "update", payload),
          delete: () => queryFor(table, "delete"),
        };
      },
    },
  };
}

test("worker regenerates for outbox events and only marks the IDs it listed", async () => {
  const rootDir = await makeTempDir();
  const store = new CatalogueStore({ rootDir, logger });
  await store.publish(minimalSnapshot("Fresh"), { generatedAt: new Date().toISOString() });

  const outbox = createFakeOutbox([{ id: 1, entity_type: "product", entity_id: PRODUCT_1, change_type: "update" }]);
  const reasons = [];
  const generator = {
    async generate({ reason }) {
      reasons.push(reason);
      outbox.events.push({ id: 2, entity_type: "product", entity_id: PRODUCT_2, change_type: "update", processed_at: null });
      await store.publish(minimalSnapshot(`Generated ${reasons.length}`), { generatedAt: new Date().toISOString() });
      return { manifest: await store.readManifest() };
    },
  };
  const worker = createCatalogueWorker({
    supabase: outbox.client,
    generator,
    store,
    batchSize: 50,
    pollIntervalMs: 60_000,
    maxAgeMs: 3_600_000,
    logger,
  });

  const first = await worker.tick();
  assert.equal(first.skipped, false);
  assert.equal(first.reason, "outbox");
  assert.deepEqual(reasons, ["outbox"]);
  assert.ok(outbox.events[0].processed_at);
  assert.equal(outbox.events[1].processed_at, null);
  assert.ok(outbox.lastPruned());

  const second = await worker.tick();
  assert.equal(second.skipped, false);
  assert.equal(second.reason, "outbox");
  assert.deepEqual(reasons, ["outbox", "outbox"]);
  assert.ok(outbox.events[1].processed_at);

  outbox.events.push({ id: 3, entity_type: "product", entity_id: PRODUCT_3, change_type: "update", processed_at: new Date().toISOString() });
  const third = await worker.tick();
  assert.equal(third.skipped, true);
  assert.equal(reasons.length, 2);
  assert.equal(worker.status().lastSuccessAt !== null, true);
});

test("HTTP server serves snapshots, static SPA, protected media, and regenerate auth", async () => {
  const rootDir = await makeTempDir();
  const distDir = await makeTempDir("hammer-dist-");
  await fs.mkdir(path.join(distDir, "assets"), { recursive: true });
  await fs.writeFile(path.join(distDir, "index.html"), "<!doctype html><title>Hammer</title>");
  await fs.writeFile(path.join(distDir, "assets", "app.js"), "console.log('ok');");
  await fs.writeFile(path.join(path.dirname(distDir), "outside-secret.txt"), "secret").catch(() => undefined);

  const store = new CatalogueStore({ rootDir, logger });
  const manifest = await store.publish(minimalSnapshot("HTTP Part"), { generatedAt: "2026-03-01T00:00:00.000Z" });
  const signedRequests = [];
  const supabase = {
    storage: {
      from(bucket) {
        return {
          async createSignedUrl(storagePath, ttl) {
            signedRequests.push({ bucket, storagePath, ttl });
            return { data: { signedUrl: `https://storage.example/${storagePath}?ttl=${ttl}` }, error: null };
          },
        };
      },
    },
  };
  let regenerateCalls = 0;
  const generator = {
    async generate() {
      regenerateCalls += 1;
      return { manifest };
    },
  };
  const server = createCatalogueHttpServer({
    store,
    generator,
    supabase,
    logger,
    config: { distDir, bucket: "product-images", adminToken: "super-secret-token", signedUrlTtlSeconds: 3600 },
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const health = await fetch(`${base}/healthz`);
    assert.equal(health.status, 200);
    assert.equal(health.headers.get("x-content-type-options"), "nosniff");
    const healthBody = await health.json();
    assert.equal(healthBody.status, "ok");
    assert.equal(healthBody.catalogue.revision, manifest.revision);

    const manifestResponse = await fetch(`${base}/catalogue/manifest.json`);
    assert.equal(manifestResponse.status, 200);
    assert.equal(manifestResponse.headers.get("cache-control"), "no-cache, must-revalidate");
    assert.equal((await manifestResponse.json()).revision, manifest.revision);

    const versionResponse = await fetch(`${base}/catalogue/${manifest.snapshotFile}`);
    assert.equal(versionResponse.status, 200);
    assert.equal(versionResponse.headers.get("etag"), `"${manifest.revision}"`);
    assert.match(versionResponse.headers.get("cache-control"), /immutable/);
    const raw = await versionResponse.text();
    assert.equal((await fetch(`${base}/catalogue/${manifest.snapshotFile}`, { headers: { "If-None-Match": `"${manifest.revision}"` } })).status, 304);

    const spoofed = await fetch(`${base}/catalogue/versions/${"0".repeat(32)}.json`, { headers: { "If-None-Match": `"${"0".repeat(32)}"` } });
    assert.equal(spoofed.status, 404);

    const media = await fetch(`${base}/media/product-images/folder/image.jpg`, { redirect: "manual" });
    assert.equal(media.status, 302);
    assert.equal(media.headers.get("location"), "https://storage.example/folder/image.jpg?ttl=3600");
    const traversal = await fetch(`${base}/media/product-images/..%2Fsecret.jpg`, { redirect: "manual" });
    assert.equal(traversal.status, 400);

    const spa = await fetch(`${base}/products/some/public/slug`);
    assert.equal(spa.status, 200);
    assert.match(await spa.text(), /Hammer/);
    const asset = await fetch(`${base}/assets/app.js`);
    assert.equal(asset.status, 200);
    assert.match(asset.headers.get("cache-control"), /immutable/);
    assert.equal((await fetch(`${base}/%2e%2e/outside-secret.txt`)).status, 404);
    assert.equal((await fetch(`${base}/.env`)).status, 404);
    assert.equal((await fetch(`${base}/assets/missing.js`)).status, 404);

    const apiMissing = await fetch(`${base}/api/unknown`);
    assert.equal(apiMissing.status, 404);
    assert.deepEqual(await apiMissing.json(), { error: "API route not found." });

    const unauthorized = await fetch(`${base}/api/internal/catalogue/regenerate`, { method: "POST", headers: { Authorization: "Bearer wrong" } });
    assert.equal(unauthorized.status, 401);
    const missingAuth = await fetch(`${base}/api/internal/catalogue/regenerate`, { method: "POST" });
    assert.equal(missingAuth.status, 401);
    const authorized = await fetch(`${base}/api/internal/catalogue/regenerate`, { method: "POST", headers: { Authorization: "Bearer super-secret-token" } });
    assert.equal(authorized.status, 200);
    assert.equal(regenerateCalls, 1);
    assert.equal((await authorized.json()).status, "ok");
    assert.equal((await fetch(`${base}/api/internal/catalogue/regenerate`)).status, 405);
    assert.ok(signedRequests.length === 1);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test("HTTP server degrades clearly without Supabase credentials and hides disabled regenerate", async () => {
  const rootDir = await makeTempDir();
  const distDir = await makeTempDir("hammer-dist-empty-");
  const store = new CatalogueStore({ rootDir, logger });
  const server = createCatalogueHttpServer({ store, logger, config: { distDir, adminToken: "" } });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const health = await fetch(`${base}/healthz`);
    assert.equal((await health.json()).status, "degraded");
    assert.equal((await fetch(`${base}/catalogue/manifest.json`)).status, 404);
    assert.equal((await fetch(`${base}/media/product-images/a.jpg`)).status, 503);
    assert.equal((await fetch(`${base}/api/internal/catalogue/regenerate`, { method: "POST" })).status, 503);
    assert.equal((await fetch(`${base}/`)).status, 503);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
