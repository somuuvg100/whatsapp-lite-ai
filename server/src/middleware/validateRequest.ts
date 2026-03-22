import type { Request, Response, NextFunction } from "express";
import { validationResult } from "express-validator";

export function validateRequest(req: Request, res: Response, next: NextFunction) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const first = errors.array()[0];
    return res.status(400).json({
      error: typeof first.msg === "string" ? first.msg : "Validation failed",
      details: errors.array(),
    });
  }
  next();
}
