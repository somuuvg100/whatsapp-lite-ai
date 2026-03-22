import { Router } from "express";
import multer from "multer";
import {
  listMessages,
  sendMessage,
  sendMessageWithUpload,
  markRead,
} from "../controllers/messageController.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { requireAuth } from "../middleware/auth.js";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 },
});

const router = Router({ mergeParams: true });

router.use(requireAuth);

router.get("/", asyncHandler(listMessages));
router.post("/", asyncHandler(sendMessage));
router.post("/upload", upload.single("file"), asyncHandler(sendMessageWithUpload));
router.post("/read", asyncHandler(markRead));

export default router;
