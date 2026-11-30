
import Post from "../models/post.model.js";
import Like from "../models/like.model.js";
import Comment from "../models/comment.model.js";

// CREATE POST
export const createPost = async (req, res, next) => {
  try {
    const { content, image } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({
        success: false,
        message: "Post content is required",
      });
    }

    const post = await Post.create({
      author: req.user._id,
      content: content.trim(),
      image,
    });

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

    // Get post IDs
    const postIds = posts.map((post) => post._id);

    // Fetch likes, user's likes and comment counts
    const [likeCounts, userLikes, commentCounts] =
      await Promise.all([
        // Total likes per post
        Like.aggregate([
          {
            $match: {
              post: { $in: postIds },
            },
          },
          {
            $group: {
              _id: "$post",
              count: { $sum: 1 },
            },
          },
        ]),

        // Posts liked by current user
        Like.find({
          post: { $in: postIds },
          user: req.user._id,
        })
          .select("post")
          .lean(),

        // Total comments per post
        Comment.aggregate([
          {
            $match: {
              post: { $in: postIds },
            },
          },
          {
            $group: {
              _id: "$post",
              count: { $sum: 1 },
            },
          },
        ]),
      ]);

    // Create like count map
    const likeCountMap = new Map(
      likeCounts.map((item) => [
        item._id.toString(),
        item.count,
      ])
    );

    // Create liked post ID set
    const likedPostIds = new Set(
      userLikes.map((like) => like.post.toString())
    );

    // Create comment count map
    const commentCountMap = new Map(
      commentCounts.map((item) => [
        item._id.toString(),
        item.count,
      ])
    );

    // Attach likes and comments information
    const postsWithDetails = posts.map((post) => ({
      ...post,
      likesCount: likeCountMap.get(post._id.toString()) || 0,
      isLiked: likedPostIds.has(post._id.toString()),
      commentsCount: commentCountMap.get(post._id.toString()) || 0,
    }));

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
