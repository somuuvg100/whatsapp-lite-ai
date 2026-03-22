import { Router } from "express";
import {
  listConversations,
  createDirect,
  createGroup,
  getConversation,
} from "../controllers/conversationController.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.use(requireAuth);

router.get("/", asyncHandler(listConversations));
router.post("/direct", asyncHandler(createDirect));
router.post("/group", asyncHandler(createGroup));
router.get("/:id", asyncHandler(getConversation));

export default router;
