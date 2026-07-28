import http from "http";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { createApp } from "./app.js";
import { config, assertProdEnv } from "./config/index.js";
import { initSocket } from "./sockets/index.js";

assertProdEnv();

function listenHttp(server: http.Server, preferred: number): Promise<number> {
  return new Promise((resolve, reject) => {
    /** In production, bind only to `preferred` (e.g. Render’s PORT). In dev, try up to 10 consecutive ports. */
    const lastPort = config.nodeEnv === "production" ? preferred : preferred + 9;

    const tryPort = (p: number) => {
      const onError = (err: NodeJS.ErrnoException) => {
        server.removeListener("error", onError);
        if (err.code === "EADDRINUSE" && p < lastPort && config.nodeEnv !== "production") {
          console.warn(
            `[server] Port ${p} in use — trying ${p + 1}. Set VITE_API_URL / VITE_DEV_PROXY_TARGET to match the final line below.`
          );
          server.close(() => {
            setImmediate(() => tryPort(p + 1));
          });
          return;
        }
        reject(err);
      };

      const onListening = () => {
        server.removeListener("error", onError);
        const addr = server.address();
        const actualPort =
          addr && typeof addr === "object" && "port" in addr && typeof addr.port === "number" ? addr.port : p;
        if (actualPort !== preferred) {
          console.warn(`[server] Bound to :${actualPort} (PORT / preferred was :${preferred}).`);
        }
        resolve(actualPort);
      };

      server.once("error", onError);
      server.listen(p, "0.0.0.0", onListening);
    };

    tryPort(preferred);
  });
}

async function main() {
  try {
    let uri = config.mongodbUri;
    let inMemory = false;
    
    if (uri.includes("cluster.mongodb.net") && config.nodeEnv !== "production") {
      console.log("Dummy MONGODB_URI detected. Starting in-memory MongoDB...");
      const mongoServer = await MongoMemoryServer.create();
      uri = mongoServer.getUri();
      inMemory = true;
    }

    mongoose.set("strictQuery", true);
    await mongoose.connect(uri, {
      dbName: config.mongodbDbName,
      serverSelectionTimeoutMS: 20_000,
      maxPoolSize: 10,
    });
    console.log(`MongoDB connected (database: ${config.mongodbDbName}) ${inMemory ? '[In-Memory]' : ''}`);
  } catch (e) {
    console.error(
      "MongoDB connection failed. Check MONGODB_URI (user, password URL-encoded, db name in path), Atlas IP whitelist (0.0.0.0/0)."
    );
    console.error(e);
    process.exit(1);
  }

  const app = createApp();
  const httpServer = http.createServer(app);

  const io = initSocket(httpServer);
  app.set("io", io);

  const boundPort = await listenHttp(httpServer, config.port);
  console.log(`API + Socket.io listening on :${boundPort}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
