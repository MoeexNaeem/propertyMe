import mongoose from "mongoose";

declare global {
  // eslint-disable-next-line no-var
  var __mongooseConn: { promise: Promise<typeof mongoose> | null } | undefined;
}

/**
 * Connect to MongoDB database.
 * Uses a global cached promise to avoid creating multiple connections in dev/HMR.
 */
export async function connectDB(): Promise<void> {
  if (mongoose.connection.readyState >= 1) return;

  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    throw new Error(
      "MONGO_URI is not defined. Add it to .env.local (see .env.example)."
    );
  }

  const cache = (globalThis.__mongooseConn ??= { promise: null });

  if (!cache.promise) {
    cache.promise = mongoose.connect(mongoUri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 10_000,
      socketTimeoutMS: 45_000,
    });
  }

  await cache.promise;
}
