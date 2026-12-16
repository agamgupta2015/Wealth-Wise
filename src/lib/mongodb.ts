import mongoose from "mongoose";

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose | null> | null;
  lastAttemptFailed: boolean;
  lastAttemptTime: number;
}

declare global {
  // eslint-disable-next-line no-var
  var __wealthwiseMongoose: MongooseCache | undefined;
}

const cached: MongooseCache = global.__wealthwiseMongoose || {
  conn: null,
  promise: null,
  lastAttemptFailed: false,
  lastAttemptTime: 0,
};

global.__wealthwiseMongoose = cached;

const RETRY_COOLDOWN_MS = 30_000;

export async function connectMongoDB(): Promise<typeof mongoose | null> {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    return null;
  }

  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  if (cached.lastAttemptFailed && Date.now() - cached.lastAttemptTime < RETRY_COOLDOWN_MS) {
    return null;
  }

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(uri, {
        bufferCommands: false,
        serverSelectionTimeoutMS: 2500,
        connectTimeoutMS: 2500,
      })
      .then((m) => {
        cached.conn = m;
        cached.lastAttemptFailed = false;
        return m;
      })
      .catch(() => {
        cached.lastAttemptFailed = true;
        cached.lastAttemptTime = Date.now();
        cached.promise = null;
        cached.conn = null;
        return null;
      });
  }

  return cached.promise;
}

export async function getDatabaseMode(): Promise<"mongodb" | "local-demo"> {
  const conn = await connectMongoDB();
  return conn ? "mongodb" : "local-demo";
}
