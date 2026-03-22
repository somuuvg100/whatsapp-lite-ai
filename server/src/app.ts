import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { config, isAllowedClientOrigin } from "./config/index.js";
import { apiLimiter } from "./middleware/rateLimiter.js";
import { errorHandler } from "./middleware/errorHandler.js";

import authRoutes from "./routes/auth.routes.js";
import userRoutes from "./routes/user.routes.js";
import conversationRoutes from "./routes/conversation.routes.js";
import messageRoutes from "./routes/message.routes.js";
import aiRoutes from "./routes/ai.routes.js";

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        if (isAllowedClientOrigin(origin)) return callback(null, true);
        return callback(null, false);
      },
      credentials: true,
    })
  );
  app.use(morgan(config.nodeEnv === "production" ? "combined" : "dev"));
  app.use(express.json({ limit: "2mb" }));
  app.use(apiLimiter);

  app.get("/health", (_req, res) => {
    res.json({ ok: true, service: "whatsapp-lite-ai-api" });
  });

  app.use("/api/auth", authRoutes);
  app.use("/api/users", userRoutes);
  app.use("/api/conversations", conversationRoutes);
  app.use("/api/conversations/:id/messages", messageRoutes);
  app.use("/api/ai", aiRoutes);

  app.use(errorHandler);
  return app;
}
