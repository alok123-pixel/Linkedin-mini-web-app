import express from "express";
import {
  savePost,
  unsavePost,
  getSavedPosts,
} from "../controllers/savedPost.controller.js";
import { protect } from "../middlewares/auth.middleware.js";

const router = express.Router();

router.get("/saved", protect, getSavedPosts);
router.post("/:id/save", protect, savePost);
router.delete("/:id/save", protect, unsavePost);

export default router;
