import Like from "../models/like.model.js";
import Comment from "../models/comment.model.js";
import SavedPost from "../models/savedPost.model.js";
import { attachAuthorProfileImages } from "./authorProfileEnrichment.js";

/**
 * Enrich plain post objects with likesCount, isLiked, commentsCount, isSaved, and author profileImage.
 */
export async function enrichPostsWithEngagement(posts, userId) {
  if (!posts.length) return [];

  const postIds = posts.map((post) => post._id);

  const [postsWithAuthors, likeCounts, userLikes, commentCounts, userSaves] =
    await Promise.all([
      attachAuthorProfileImages(posts),
      Like.aggregate([
        { $match: { post: { $in: postIds } } },
        { $group: { _id: "$post", count: { $sum: 1 } } },
      ]),
      Like.find({ post: { $in: postIds }, user: userId })
        .select("post")
        .lean(),
      Comment.aggregate([
        { $match: { post: { $in: postIds } } },
        { $group: { _id: "$post", count: { $sum: 1 } } },
      ]),
      SavedPost.find({ post: { $in: postIds }, user: userId })
        .select("post")
        .lean(),
    ]);

  const likeCountMap = new Map(
    likeCounts.map((item) => [item._id.toString(), item.count])
  );
  const likedPostIds = new Set(
    userLikes.map((like) => like.post.toString())
  );
  const commentCountMap = new Map(
    commentCounts.map((item) => [item._id.toString(), item.count])
  );
  const savedPostIds = new Set(
    userSaves.map((saved) => saved.post.toString())
  );

  return postsWithAuthors.map((post) => {
    const postId = post._id.toString();
    return {
      ...post,
      likesCount: likeCountMap.get(postId) || 0,
      isLiked: likedPostIds.has(postId),
      commentsCount: commentCountMap.get(postId) || 0,
      isSaved: savedPostIds.has(postId),
    };
  });
}
