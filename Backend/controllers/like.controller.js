
import Like from "../models/like.model.js";
import Post from "../models/post.model.js";
import { createNotification } from "../utils/createNotification.js";

// LIKE POST
export const likePost = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Check whether post exists and is active
    const post = await Post.findOne({
      _id: id,
      status: "active",
    });

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found or unavailable",
      });
    }

    // Check whether user already liked the post
    const existingLike = await Like.findOne({
      post: id,
      user: req.user._id,
    });

    if (existingLike) {
      return res.status(409).json({
        success: false,
        message: "You have already liked this post",
      });
    }

    // Create like
    const like = await Like.create({
      post: id,
      user: req.user._id,
    });

    await createNotification({
      recipient: post.author,
      actor: req.user._id,
      type: "like",
      message: `${req.user.name} liked your post`,
      link: `/feed?postId=${post._id}`,
      entityType: "post",
      entityId: post._id,
    });

    return res.status(201).json({
      success: true,
      message: "Post liked successfully",
      like,
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "You have already liked this post",
      });
    }

    next(error);
  }
};


// UNLIKE POST
export const unlikePost = async (req, res, next) => {
  try {
    const { id } = req.params;

    const like = await Like.findOneAndDelete({
      post: id,
      user: req.user._id,
    });

    if (!like) {
      return res.status(404).json({
        success: false,
        message: "You have not liked this post",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Post unliked successfully",
    });

  } catch (error) {
    next(error);
  }
};
