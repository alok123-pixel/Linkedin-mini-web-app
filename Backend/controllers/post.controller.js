
import mongoose from "mongoose";
import Post from "../models/post.model.js";
import { enrichPostsWithEngagement } from "../utils/postEnrichment.js";
import { attachAuthorProfileImages } from "../utils/authorProfileEnrichment.js";
import { uploadBufferToImageKit } from "../utils/imageUpload.js";
import { notifyAdmins } from "../utils/createNotification.js";

// CREATE POST
export const createPost = async (req, res, next) => {
  try {
    const { content } = req.body;
    let imageUrl = req.body.image;

    if (!content || !content.trim()) {
      return res.status(400).json({
        success: false,
        message: "Post content is required",
      });
    }

    if (req.file) {
      const uploaded = await uploadBufferToImageKit(req.file, "/brighter/posts");
      imageUrl = uploaded.url;
    }

    const post = await Post.create({
      author: req.user._id,
      content: content.trim(),
      image: imageUrl,
    });

    await post.populate("author", "name email role");
    const [enrichedPost] = await attachAuthorProfileImages([post.toObject()]);

    if (req.user.role === "candidate" || req.user.role === "company") {
      const actorName = enrichedPost?.author?.name || req.user.name || "A member";
      const actorRoleLabel =
        req.user.role === "company" ? "Company" : "Candidate";

      await notifyAdmins({
        actor: req.user._id,
        type: "post_created",
        message: `${actorName} (${actorRoleLabel}) published a new post.`,
        link: "/admin?tab=posts",
        entityType: "post",
        entityId: post._id,
      });
    }

    return res.status(201).json({
      success: true,
      message: "Post created successfully",
      post: enrichedPost,
    });
  } catch (error) {
    next(error);
  }
};


// GET ALL POSTS WITH PAGINATION, LIKES AND COMMENTS
export const getAllPosts = async (req, res, next) => {
  try {
    // Pagination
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

    // Total active posts
    const totalPosts = await Post.countDocuments({
      status: "active",
    });

    // Attach likes, comments, and saved status
    const postsWithDetails = await enrichPostsWithEngagement(
      posts,
      req.user._id
    );

    const totalPages = Math.ceil(totalPosts / limit);

    return res.status(200).json({
      success: true,
      posts: postsWithDetails,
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


// GET LOGGED-IN USER'S OWN POSTS (Candidate / Company)
export const getMyPosts = async (req, res, next) => {
  try {
    const posts = await Post.find({
      author: req.user._id,
      status: "active",
    })
      .populate("author", "name email role")
      .sort({ createdAt: -1 })
      .lean();

    const postsWithDetails = await enrichPostsWithEngagement(
      posts,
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


// GET SINGLE ACTIVE POST BY ID
export const getPostById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid post ID",
      });
    }

    const post = await Post.findOne({
      _id: id,
      status: "active",
    })
      .populate("author", "name email role")
      .lean();

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found or unavailable",
      });
    }

    const [enrichedPost] = await enrichPostsWithEngagement(
      [post],
      req.user._id
    );

    return res.status(200).json({
      success: true,
      post: enrichedPost,
    });
  } catch (error) {
    next(error);
  }
};


// UPDATE POST
export const updatePost = async (req, res, next) => {
  try {
    const { content, image } = req.body;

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

    // Validate content
    if (content !== undefined) {
      if (typeof content !== "string" || !content.trim()) {
        return res.status(400).json({
          success: false,
          message: "Post content cannot be empty",
        });
      }

      post.content = content.trim();
    }

    if (req.file) {
      const uploaded = await uploadBufferToImageKit(req.file, "/brighter/posts");
      post.image = uploaded.url;
    } else if (image !== undefined) {
      post.image = image;
    }

    await post.save();
    await post.populate("author", "name email role");
    const [enrichedPost] = await attachAuthorProfileImages([post.toObject()]);

    return res.status(200).json({
      success: true,
      message: "Post updated successfully",
      post: enrichedPost,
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
