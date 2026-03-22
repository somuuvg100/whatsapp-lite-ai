import { Router } from "express";
import { body } from "express-validator";
import { postRagQuery, postSmartReplies, postSummarize } from "../controllers/aiController.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { requireAuth } from "../middleware/auth.js";
import { aiLimiter } from "../middleware/rateLimiter.js";
import { validateRequest } from "../middleware/validateRequest.js";

const router = Router();

router.use(requireAuth);
router.use(aiLimiter);

router.post(
  "/rag",
  [body("query").trim().isLength({ min: 1, max: 4000 }).withMessage("Query must be 1–4000 characters")],
  validateRequest,
  asyncHandler(postRagQuery)
);

router.post(
  "/smart-replies",
  [body("conversationId").trim().isMongoId().withMessage("Invalid conversationId")],
  validateRequest,
  asyncHandler(postSmartReplies)
);

router.post(
  "/summarize",
  [body("conversationId").trim().isMongoId().withMessage("Invalid conversationId")],
  validateRequest,
  asyncHandler(postSummarize)
);

export default router;
