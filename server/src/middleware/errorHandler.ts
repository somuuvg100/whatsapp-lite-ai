import type { Request, Response, NextFunction } from "express";
import { ApiError } from "../utils/ApiError.js";
import { config } from "../config/index.js";

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({
      error: err.message,
      code: err.code,
    });
  }

  const message = err instanceof Error ? err.message : "Internal server error";
  if (config.nodeEnv !== "production") {
    console.error(err);
  } else {
    console.error(message);
  }

  return res.status(500).json({
    error: config.nodeEnv === "production" ? "Internal server error" : message,
  });
}
