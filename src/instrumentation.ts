/**
 * Next.js instrumentation — runs once when the Node.js server starts (Cloud Run / Docker).
 * @see https://nextjs.org/docs/app/building-your-application/optimizing/instrumentation
 */
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const { warmupCeaDataset } = await import("@/lib/cea/warmupCeaDataset");
  warmupCeaDataset().then((result) => {
    if (result.ok) {
      console.log(
        `[cea] Warmup OK — ${result.rowCount ?? "?"} rows at ${result.path}${result.skipped ? " (skipped)" : ""}`
      );
    } else {
      console.error(`[cea] Warmup failed — ${result.error ?? "unknown"} (${result.path})`);
    }
  });

  const { seedAdminsOnStartup } = await import("@/lib/adminLogin");
  seedAdminsOnStartup()
    .then(() => {
      console.log("[admin] Startup seed OK — super admin + sub-admin records ensured");
    })
    .catch((err: unknown) => {
      console.error("[admin] Startup seed failed:", err);
    });

  const { ensureDefaultPlatformSettings } = await import("@/lib/planLimits");
  ensureDefaultPlatformSettings()
    .then(() => {
      console.log("[plans] Platform settings OK — plan listing limits ensured");
    })
    .catch((err: unknown) => {
      console.error("[plans] Platform settings seed failed:", err);
    });
}
