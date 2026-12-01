import mongoose from "mongoose";
import Post from "../models/post.model.js";
import SavedPost from "../models/savedPost.model.js";
import { enrichPostsWithEngagement } from "../utils/postEnrichment.js";

// SAVE A POST
export const savePost = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid post ID",
      });
    }

    const post = await Post.findOne({ _id: id, status: "active" });

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found",
      });
    }

    await SavedPost.findOneAndUpdate(
      { user: req.user._id, post: id },
      { user: req.user._id, post: id },
      { upsert: true, returnDocument: "after" }
    );

    return res.status(200).json({
      success: true,
      message: "Post saved",
    });
  } catch (error) {
    next(error);
  }
};

// UNSAVE A POST
export const unsavePost = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid post ID",
      });
    }

    await SavedPost.findOneAndDelete({
      user: req.user._id,
      post: id,
    });

    return res.status(200).json({
      success: true,
      message: "Post removed from saved posts",
    });
  } catch (error) {
    next(error);
  }
};

// GET SAVED POSTS FOR LOGGED-IN USER
export const getSavedPosts = async (req, res, next) => {
  try {
    const savedEntries = await SavedPost.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .populate({
        path: "post",
        match: { status: "active" },
        populate: {
          path: "author",
          select: "name email role",
        },
      })
      .lean();

    const activePosts = savedEntries
      .map((entry) => entry.post)
      .filter(Boolean);

    const postsWithDetails = await enrichPostsWithEngagement(
      activePosts,
      req.user._id
    );

    return res.status(200).json({
      success: true,
      posts: postsWithDetails,
    });
  } catch (error) {
    next(error);
  }
};
