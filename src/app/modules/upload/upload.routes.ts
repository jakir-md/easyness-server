import { Router } from "express";
import multer from "multer";
import { auth } from "../../middlewares/auth";
import { UploadController } from "./upload.controller";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 }, // 8MB max
});

const router = Router();

router.post(
  "/:folder",
  auth(),
  upload.single("file"),
  UploadController.uploadSingle,
);

export const UploadRoutes = router;
