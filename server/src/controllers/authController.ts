import bcrypt from "bcryptjs";
import { validationResult } from "express-validator";
import { User } from "../models/User.js";
import { signToken } from "../utils/jwt.js";
import { ApiError } from "../utils/ApiError.js";
import type { AuthedRequest } from "../middleware/auth.js";
import type { Request, Response } from "express";

const SALT_ROUNDS = 12;

export async function register(req: Request, res: Response) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: "Validation failed", details: errors.array() });
  }

  const { email, password, name } = req.body as { email: string; password: string; name: string };

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) throw ApiError.conflict("Email already registered");

  const hash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await User.create({
    email: email.toLowerCase(),
    password: hash,
    name: name.trim(),
  });

  const token = signToken({ userId: String(user._id), email: user.email });

  return res.status(201).json({
    token,
    user: {
      id: String(user._id),
      email: user.email,
      name: user.name,
      avatarUrl: user.avatarUrl,
      isOnline: user.isOnline,
      lastSeen: user.lastSeen,
    },
  });
}

export async function login(req: Request, res: Response) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: "Validation failed", details: errors.array() });
  }

  const { email, password } = req.body as { email: string; password: string };

  const user = await User.findOne({ email: email.toLowerCase() }).select("+password");
  if (!user) throw ApiError.unauthorized("Invalid email or password");

  const match = await bcrypt.compare(password, user.password);
  if (!match) throw ApiError.unauthorized("Invalid email or password");

  const token = signToken({ userId: String(user._id), email: user.email });

  return res.json({
    token,
    user: {
      id: String(user._id),
      email: user.email,
      name: user.name,
      avatarUrl: user.avatarUrl,
      isOnline: user.isOnline,
      lastSeen: user.lastSeen,
    },
  });
}

export async function me(req: AuthedRequest, res: Response) {
  const user = await User.findById(req.userId);
  if (!user) throw ApiError.unauthorized("User not found");

  return res.json({
    user: {
      id: String(user._id),
      email: user.email,
      name: user.name,
      avatarUrl: user.avatarUrl,
      isOnline: user.isOnline,
      lastSeen: user.lastSeen,
    },
  });
}
