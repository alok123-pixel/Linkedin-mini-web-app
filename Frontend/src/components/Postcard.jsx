
import { useState } from "react";
import {
  ThumbsUp,
  MessageCircle,
  Share2,
  MoreHorizontal,
  UserRound,
  Send,
} from "lucide-react";

const PostCard = ({ post, currentUser, onLike, onComment }) => {
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState("");

  // Check whether current user has liked this post
  const isLiked = post.likes?.includes(currentUser?.id);

  // Handle comment submission
  const handleComment = (e) => {
    e.preventDefault();

    if (!commentText.trim()) return;

    onComment?.(post.id, commentText.trim());

    setCommentText("");
  };

  return (
    <article className="bg-white border border-gray-100 rounded-2xl shadow-sm p-5">

      {/* Post Header */}
      <div className="flex items-start justify-between">

        <div className="flex items-center gap-3">

          <div className="w-11 h-11 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 shrink-0">
            <UserRound size={22} />
          </div>

          <div>
            <h3 className="font-semibold text-gray-900 text-sm">
              {post.author}
            </h3>

            <p className="text-xs text-gray-500 mt-0.5">
              {post.role || "Member"} · {post.createdAt || "Just now"}
            </p>
          </div>

        </div>

        <button className="text-gray-500 hover:bg-gray-100 p-2 rounded-full transition">
          <MoreHorizontal size={20} />
        </button>

      </div>

      {/* Post Content */}
      {post.content && (
        <p className="text-sm text-gray-700 leading-relaxed mt-4 whitespace-pre-wrap">
          {post.content}
        </p>
      )}

      {/* Post Image */}
      {post.image && (
        <div className="mt-4">
          <img
            src={post.image}
            alt="Post attachment"
            className="w-full max-h-[450px] object-cover rounded-xl"
          />
        </div>
      )}

      {/* Like and Comment Count */}
      <div className="flex items-center justify-between text-xs text-gray-500 py-3 border-b border-gray-100 mt-3">

        <span>
          {post.likes?.length || 0} Likes
        </span>

        <button
          onClick={() => setShowComments(!showComments)}
          className="hover:text-indigo-600"
        >
          {post.comments?.length || 0} Comments
        </button>

      </div>

      {/* Post Actions */}
      <div className="grid grid-cols-3 gap-2 mt-2">

        <button
          onClick={() => onLike?.(post.id)}
          className={`flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition ${
            isLiked
              ? "text-indigo-600 bg-indigo-50"
              : "text-gray-600 hover:bg-gray-50"
          }`}
        >
          <ThumbsUp size={18} />
          Like
        </button>

        <button
          onClick={() => setShowComments(!showComments)}
          className="flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-50 transition"
        >
          <MessageCircle size={18} />
          Comment
        </button>

        <button
          className="flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-50 transition"
        >
          <Share2 size={18} />
          Share
        </button>

      </div>

      {/* Comments Section */}
      {showComments && (
        <div className="border-t border-gray-100 mt-3 pt-4">

          {/* Add Comment */}
          <form onSubmit={handleComment} className="flex gap-2">

            <div className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center shrink-0">
              <UserRound size={18} className="text-gray-500" />
            </div>

            <input
              type="text"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Write a comment..."
              className="flex-1 min-w-0 bg-gray-50 rounded-full px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-100"
            />

            <button
              type="submit"
              disabled={!commentText.trim()}
              className="bg-indigo-600 text-white p-2.5 rounded-full hover:bg-indigo-700 disabled:opacity-50 transition"
            >
              <Send size={16} />
            </button>

          </form>

          {/* Existing Comments */}
          <div className="mt-4 space-y-3">

            {post.comments?.length > 0 ? (
              post.comments.map((comment) => (
                <div key={comment.id} className="flex gap-2">

                  <div className="w-8 h-8 rounded-full bg-indigo-50 flex items-center justify-center shrink-0">
                    <UserRound size={16} className="text-indigo-600" />
                  </div>

                  <div className="bg-gray-50 rounded-xl px-3 py-2 flex-1">
                    <p className="text-xs font-semibold text-gray-900">
                      {comment.author}
                    </p>

                    <p className="text-sm text-gray-600 mt-1">
                      {comment.text}
                    </p>
                  </div>

                </div>
              ))
            ) : (
              <p className="text-center text-sm text-gray-400 py-3">
                No comments yet. Be the first to comment!
              </p>
            )}

          </div>

        </div>
      )}

    </article>
  );
};

export default PostCard;
