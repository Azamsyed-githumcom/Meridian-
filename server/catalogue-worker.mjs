import { CatalogueBusyError } from "./catalogue-store.mjs";

export function createCatalogueWorker({
  supabase,
  generator,
  store,
  pollIntervalMs = 30_000,
  maxAgeMs = 60 * 60 * 1000,
  batchSize = 100,
  eventRetentionMs = 7 * 24 * 60 * 60 * 1000,
  logger = console,
}) {
  if (!supabase) throw new Error("Catalogue worker requires a Supabase client.");
  if (!generator) throw new Error("Catalogue worker requires a generator.");
  if (!store) throw new Error("Catalogue worker requires a store.");

  let timer = null;
  let running = false;
  let inFlight = null;
  let lastSuccessAt = null;
  let lastRunReason = null;
  let lastError = null;
  let lastPruneAt = 0;

  async function pendingEventIds() {
    const { data, error } = await supabase
      .from("catalogue_change_events")
      .select("id")
      .is("processed_at", null)
      .order("id", { ascending: true })
      .limit(Math.min(500, Math.max(1, batchSize)));
    if (error) {
      const wrapped = new Error(`Could not read catalogue outbox: ${error.message}`);
      wrapped.code = error.code;
      throw wrapped;
    }
    return (data ?? []).map((row) => row.id);
  }

  async function markProcessed(ids) {
    if (!ids.length) return;
    const { error } = await supabase
      .from("catalogue_change_events")
      .update({ processed_at: new Date().toISOString() })
      .in("id", ids)
      .is("processed_at", null);
    if (error) {
      const wrapped = new Error(`Could not mark catalogue events processed: ${error.message}`);
      wrapped.code = error.code;
      throw wrapped;
    }
  }

  async function pruneEvents() {
    if (eventRetentionMs <= 0) return;
    if (Date.now() - lastPruneAt < 60 * 60 * 1000) return;
    lastPruneAt = Date.now();
    const cutoff = new Date(Date.now() - eventRetentionMs).toISOString();
    const { error } = await supabase
      .from("catalogue_change_events")
      .delete()
      .not("processed_at", "is", null)
      .lt("processed_at", cutoff);
    if (error) logger.warn?.("catalogue.event_prune_failed", { message: error.message });
  }

  async function tick() {
    if (inFlight) return inFlight;
    inFlight = (async () => {
      try {
        const pendingIds = await pendingEventIds();
        const manifest = await store.readManifest();
        const generatedMs = manifest ? Date.parse(manifest.generatedAt) : Number.NaN;
        const stale = !manifest || !Number.isFinite(generatedMs) || Date.now() - generatedMs > maxAgeMs;
        if (!pendingIds.length && !stale) {
          lastError = null;
          return { skipped: true };
        }

        const reason = !manifest ? "initial" : pendingIds.length ? "outbox" : "max-age";
        lastError = null;
        const result = await generator.generate({ reason });

        if (pendingIds.length) {
          try {
            await markProcessed(pendingIds);
          } catch (markError) {
            lastError = { message: markError.message, code: markError.code ?? null, at: new Date().toISOString() };
            logger.error?.("catalogue.outbox_mark_failed", lastError);
          }
        }

        lastSuccessAt = new Date().toISOString();
        lastRunReason = reason;
        await pruneEvents();
        return { skipped: false, reason, manifest: result.manifest, pending: pendingIds.length };
      } catch (error) {
        if (error instanceof CatalogueBusyError) {
          logger.info?.("catalogue.worker_busy", { message: error.message });
          return { skipped: true, busy: true };
        }
        lastError = {
          message: error?.message ?? "Unknown catalogue worker error.",
          code: error?.code ?? null,
          at: new Date().toISOString(),
        };
        logger.error?.("catalogue.worker_tick_failed", lastError);
        return { skipped: false, error: lastError };
      } finally {
        inFlight = null;
      }
    })();
    return inFlight;
  }

  function start({ runImmediately = true } = {}) {
    if (running) return;
    running = true;
    timer = setInterval(() => {
      void tick();
    }, Math.max(1000, pollIntervalMs));
    timer.unref?.();
    logger.info?.("catalogue.worker_started", { pollIntervalMs, maxAgeMs });
    if (runImmediately) {
      setTimeout(() => {
        void tick();
      }, 0).unref?.();
    }
  }

  function stop() {
    running = false;
    if (timer) clearInterval(timer);
    timer = null;
  }

  function status() {
    return {
      running,
      inFlight: Boolean(inFlight),
      lastSuccessAt,
      lastRunReason,
      lastError,
      pollIntervalMs,
      maxAgeMs,
    };
  }

  return { start, stop, tick, status };
}
