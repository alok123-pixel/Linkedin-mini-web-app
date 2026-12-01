import express from "express";
import { protect } from "../middlewares/auth.middleware.js";
import { handleImageUpload } from "../config/multer.js";
import {
  uploadProfileImageController,
  uploadPostImageController,
} from "../controllers/upload.controller.js";

const router = express.Router();

// Max 2MB for candidate/company/resume profile images
router.post(
  "/profile",
  protect,
  handleImageUpload(2, "image"),
  uploadProfileImageController
);

// Max 5MB for feed post images
router.post(
  "/post",
  protect,
  handleImageUpload(5, "image"),
  uploadPostImageController
);

export default router;
