import { Router } from "express";
import { body } from "express-validator";
import { register, login, me, forgotPassword, resetPassword } from "../controllers/authController.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { requireAuth } from "../middleware/auth.js";
import { authLimiter } from "../middleware/rateLimiter.js";

const router = Router();

router.post(
  "/register",
  authLimiter,
  [
    body("email").isEmail().normalizeEmail(),
    body("password").isLength({ min: 8 }).withMessage("Password min 8 characters"),
    body("name").trim().isLength({ min: 1, max: 80 }),
  ],
  asyncHandler(register)
);

router.post(
  "/login",
  authLimiter,
  [body("email").isEmail().normalizeEmail(), body("password").notEmpty()],
  asyncHandler(login)
);

router.get("/me", requireAuth, asyncHandler(me));

router.post(
  "/forgot-password",
  authLimiter,
  [body("email").isEmail().normalizeEmail()],
  asyncHandler(forgotPassword)
);

router.post(
  "/reset-password",
  authLimiter,
  [
    body("token").notEmpty(),
    body("password").isLength({ min: 8 }).withMessage("Password min 8 characters")
  ],
  asyncHandler(resetPassword)
);

export default router;
