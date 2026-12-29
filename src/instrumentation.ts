export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.NEXT_PHASE === "phase-production-build") return;
  try {
    const { bootstrapDatabase } = await import("./db/bootstrap");
    await bootstrapDatabase();
  } catch (error) {
    // Keep serving: /api/health reports the database state on its own.
    console.error("Database setup failed", error);
  }
}
