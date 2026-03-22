import mongoose from "mongoose";
import { User } from "../models/User.js";
import type { AuthedRequest } from "../middleware/auth.js";
import type { Response } from "express";

export async function searchUsers(req: AuthedRequest, res: Response) {
  const q = String(req.query.q ?? "").trim();
  if (q.length < 2) {
    return res.json({ users: [] });
  }

  const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");

  const users = await User.find({
    _id: { $ne: new mongoose.Types.ObjectId(req.userId!) },
    $or: [{ name: rx }, { email: rx }],
  })
    .select("name email avatarUrl isOnline lastSeen")
    .limit(20)
    .lean();

  return res.json({
    users: users.map((u) => ({
      id: String(u._id),
      name: u.name,
      email: u.email,
      avatarUrl: u.avatarUrl,
      isOnline: u.isOnline,
      lastSeen: u.lastSeen,
    })),
  });
}
