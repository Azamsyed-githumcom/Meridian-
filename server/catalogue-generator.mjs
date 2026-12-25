import fs from "node:fs/promises";
import { createClient } from "@supabase/supabase-js";
import { buildCatalogueSnapshot } from "./catalogue-core.mjs";

export function createSupabaseServiceClient({ url, serviceRoleKey }) {
  if (!url) throw new Error("SUPABASE_URL is required.");
  if (!serviceRoleKey) throw new Error("SUPABASE_SERVICE_ROLE_KEY is required.");
  return createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

export function createFileStaticSource({ staticPath, clientPath }) {
  let cached;
  return {
    async fetch() {
      if (!cached) {
        const loaded = Promise.all([
          fs.readFile(staticPath, "utf8").then((raw) => JSON.parse(raw)),
          fs.readFile(clientPath, "utf8").then((raw) => JSON.parse(raw)),
        ]).then(([staticCatalogue, clientInventory]) => {
          if (!Array.isArray(staticCatalogue) || !Array.isArray(clientInventory)) {
            throw new Error("Static catalogue files must contain JSON arrays.");
          }
          cached = { staticCatalogue, clientInventory };
          return cached;
        });
        cached = await loaded.catch((error) => {
          cached = undefined;
          throw error;
        });
      }
      return cached;
    },
  };
}

export function createSupabaseCatalogueSource({ url, serviceRoleKey, pageSize = 1000, logger = console }) {
  const client = createSupabaseServiceClient({ url, serviceRoleKey });
  const size = Math.min(5000, Math.max(100, Number(pageSize) || 1000));

  async function fetchAllRows(table, select, orderColumns) {
    const rows = [];
    for (let from = 0; ; from += size) {
      let query = client.from(table).select(select);
      for (const [column, ascending] of orderColumns) {
        query = query.order(column, { ascending });
      }
      const { data, error } = await query.range(from, from + size - 1);
      if (error) {
        const wrapped = new Error(`Could not read ${table}: ${error.message}`);
        wrapped.code = error.code;
        wrapped.details = error.details;
        if (error.code === "42703" && /is_active/i.test(error.message)) {
          wrapped.message = "categories.is_active is missing. Apply supabase/migrations/012_catalogue_publication_and_snapshots.sql before generating snapshots.";
        }
        throw wrapped;
      }
      const batch = data ?? [];
      rows.push(...batch);
      if (batch.length < size) break;
    }
    logger.info?.("catalogue.source_rows", { table, rows: rows.length });
    return rows;
  }

  return {
    client,
    async fetchAll() {
      const [categories, products, profiles, productImages] = await Promise.all([
        fetchAllRows(
          "categories",
          "id,slug,name,description,image,image_url,position,subcategories,is_active",
          [["id", true]],
        ),
        fetchAllRows(
          "products",
          "id,slug,name,summary,description,category_id,supplier_id,part_number,manufacturer,equipment_brand,equipment_model,part_type,subcategory,availability,specifications,price,currency,moq,lead_time,origin,featured,status,is_published,created_at",
          [["created_at", true], ["id", true]],
        ),
        fetchAllRows("profiles", "id,active", [["id", true]]),
        fetchAllRows("product_images", "id,product_id,url,storage_path,position", [
          ["product_id", true],
          ["position", true],
          ["id", true],
        ]),
      ]);
      return { categories, products, profiles, productImages };
    },
  };
}

export function createCatalogueGenerator({
  source,
  staticSource,
  store,
  logger = console,
  now = () => new Date(),
}) {
  if (!source) throw new Error("Catalogue generator requires a source.");
  if (!staticSource) throw new Error("Catalogue generator requires a static source.");
  if (!store) throw new Error("Catalogue generator requires a store.");

  async function generate({ reason = "manual" } = {}) {
    const startedAt = Date.now();
    const lock = await store.acquireLock();
    try {
      const [staticData, database] = await Promise.all([staticSource.fetch(), source.fetchAll()]);
      const { snapshot, stats } = buildCatalogueSnapshot({
        staticCatalogue: staticData.staticCatalogue,
        clientInventory: staticData.clientInventory,
        categories: database.categories,
        products: database.products,
        profiles: database.profiles,
        productImages: database.productImages,
      });
      const generatedAt = now().toISOString();
      const manifest = await store.publish(snapshot, { generatedAt, stats, reason });
      logger.info?.("catalogue.published", {
        reason,
        revision: manifest.revision,
        generatedAt: manifest.generatedAt,
        durationMs: Date.now() - startedAt,
        ...stats,
      });
      return { manifest, stats };
    } catch (error) {
      logger.error?.("catalogue.generation_failed", {
        reason,
        message: error?.message,
        code: error?.code,
        durationMs: Date.now() - startedAt,
      });
      throw error;
    } finally {
      await lock.release();
    }
  }

  return { generate };
}
