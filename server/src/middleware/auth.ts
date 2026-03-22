import type { Request, Response, NextFunction } from "express";
import { verifyToken } from "../utils/jwt.js";
import { ApiError } from "../utils/ApiError.js";
import { User } from "../models/User.js";

export type AuthedRequest = Request & { userId?: string; user?: { id: string; email: string; name: string } };

export async function requireAuth(req: AuthedRequest, _res: Response, next: NextFunction) {
  try {
    const header = req.headers.authorization;
    const token = header?.startsWith("Bearer ") ? header.slice(7) : undefined;
    if (!token) throw ApiError.unauthorized("Missing bearer token");

    const payload = verifyToken(token);
    const user = await User.findById(payload.userId).select("email name");
    if (!user) throw ApiError.unauthorized("User not found");

    req.userId = String(user._id);
    req.user = { id: String(user._id), email: user.email, name: user.name };
    next();
  } catch (e) {
    if (e instanceof ApiError) return next(e);
    next(ApiError.unauthorized("Invalid or expired token"));
  }
}
