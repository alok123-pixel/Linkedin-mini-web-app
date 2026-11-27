
import Post from "../models/post.model.js";

// CREATE POST
export const createPost = async (req, res, next) => {
  try {
    const { content, image } = req.body;

    // Validate post content
    if (!content || !content.trim()) {
      return res.status(400).json({
        success: false,
        message: "Post content is required",
      });
    }

    // Create post
    const post = await Post.create({
      author: req.user._id,
      content: content.trim(),
      image,
    });

    // Populate author details
    await post.populate("author", "name email role");

    return res.status(201).json({
      success: true,
      message: "Post created successfully",
      post,
    });

  } catch (error) {
    next(error);
  }
};


// GET ALL POSTS WITH PAGINATION
export const getAllPosts = async (req, res, next) => {
  try {
    // Get page and limit from query parameters
    const page = Math.max(1, parseInt(req.query.page) || 1);

    const limit = Math.min(
      50,
      Math.max(1, parseInt(req.query.limit) || 10)
    );

    const skip = (page - 1) * limit;

    // Fetch active posts
    const posts = await Post.find({
      status: "active",
    })
      .populate("author", "name email role")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    // Get total number of active posts
    const totalPosts = await Post.countDocuments({
      status: "active",
    });

    const totalPages = Math.ceil(totalPosts / limit);

    return res.status(200).json({
      success: true,
      posts,
      pagination: {
        currentPage: page,
        totalPages,
        totalPosts,
        limit,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    });

  } catch (error) {
    next(error);
  }
};

// UPDATE POST
export const updatePost = async (req, res, next) => {
  try {
    const { content, image } = req.body;

    // Find post
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found",
      });
    }

    // Check post ownership
    if (post.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "You are not allowed to update this post",
      });
    }

    // Validate content if provided
    if (content !== undefined) {
      if (typeof content !== "string" || !content.trim()) {
        return res.status(400).json({
          success: false,
          message: "Post content cannot be empty",
        });
      }

      post.content = content.trim();
    }

    if (image !== undefined) {
      post.image = image;
    }

    await post.save();

    await post.populate("author", "name email role");

    return res.status(200).json({
      success: true,
      message: "Post updated successfully",
      post,
    });

  } catch (error) {
    next(error);
  }
};


// DELETE POST
export const deletePost = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found",
      });
    }

    // Check post ownership
    if (post.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "You are not allowed to delete this post",
      });
    }

    await post.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Post deleted successfully",
    });

  } catch (error) {
    next(error);
  }
};