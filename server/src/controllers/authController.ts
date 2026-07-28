import crypto from "node:crypto";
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

export async function forgotPassword(req: Request, res: Response) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: "Validation failed", details: errors.array() });
  }

  const { email } = req.body as { email: string };
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    // Return 200 to avoid email enumeration
    return res.json({ message: "If that email is registered, a reset link has been generated." });
  }

  const token = crypto.randomBytes(32).toString("hex");
  const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

  user.resetPasswordToken = hashedToken;
  user.resetPasswordExpires = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes
  await user.save();

  // In a real application, send an email here instead of returning the token in the response!
  return res.json({
    message: "If that email is registered, a reset link has been generated.",
    devResetToken: token, // Sent back ONLY for local testing purposes
  });
}

export async function resetPassword(req: Request, res: Response) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: "Validation failed", details: errors.array() });
  }

  const { token, password } = req.body as { token: string; password: string };
  const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpires: { $gt: new Date() },
  });

  if (!user) {
    throw ApiError.unauthorized("Token is invalid or has expired");
  }

  const hash = await bcrypt.hash(password, SALT_ROUNDS);
  user.password = hash;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();

  return res.json({ message: "Password has been successfully reset. You can now log in." });
}
