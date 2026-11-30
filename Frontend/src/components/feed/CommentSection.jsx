
import { useEffect, useState } from "react";
import { Send, Trash2 } from "lucide-react";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";

function CommentSection({ postId }) {
  const { user } = useAuth();

  const [isOpen, setIsOpen] = useState(false);
  const [comments, setComments] = useState([]);
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const fetchComments = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get(`/posts/${postId}/comments`);
      setComments(response.data.comments || []);
    } catch (error) {
      setError(
        error.response?.data?.message || "Unable to load comments."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchComments();
    }
  }, [isOpen, postId]);

  const handleAddComment = async (e) => {
    e.preventDefault();

    if (!content.trim() || submitting) return;

    try {
      setSubmitting(true);
      setError("");

      const response = await api.post(`/posts/${postId}/comments`, {
        content: content.trim(),
      });

      setComments((previous) => [
        response.data.comment,
        ...previous,
      ]);

      setContent("");
    } catch (error) {
      setError(
        error.response?.data?.message || "Unable to add comment."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteComment = async (commentId) => {
    try {
      setError("");

      await api.delete(`/posts/comments/${commentId}`);

      setComments((previous) =>
        previous.filter((comment) => comment._id !== commentId)
      );
    } catch (error) {
      setError(
        error.response?.data?.message || "Unable to delete comment."
      );
    }
  };

  return (
    <div className="mt-3">
      <button
        onClick={() => setIsOpen((previous) => !previous)}
        className="text-sm font-medium text-blue-600 hover:underline"
      >
        {isOpen ? "Hide comments" : "View comments"}
      </button>

      {isOpen && (
        <div className="mt-4 space-y-4">
          <form onSubmit={handleAddComment} className="flex gap-2">
            <input
              type="text"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write a comment..."
              maxLength={1000}
              className="min-w-0 flex-1 rounded-lg border border-gray-300 px-4 py-2 text-sm outline-none focus:border-blue-500"
            />

            <button
              type="submit"
              disabled={submitting || !content.trim()}
              className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
            >
              <Send size={18} />
            </button>
          </form>

          {error && (
            <p className="text-sm text-red-600">{error}</p>
          )}

          {loading ? (
            <p className="text-sm text-gray-500">Loading comments...</p>
          ) : comments.length === 0 ? (
            <p className="text-sm text-gray-500">
              No comments yet. Start the conversation!
            </p>
          ) : (
            <div className="space-y-3">
              {comments.map((comment) => (
                <div
                  key={comment._id}
                  className="flex items-start justify-between gap-3 rounded-lg bg-gray-50 p-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-gray-900">
                      {comment.author?.name}
                    </p>

                    <p className="mt-1 break-words text-sm text-gray-700">
                      {comment.content}
                    </p>

                    <p className="mt-1 text-xs text-gray-400">
                      {new Date(comment.createdAt).toLocaleString()}
                    </p>
                  </div>

                  {user?.id === comment.author?._id && (
                    <button
                      onClick={() => handleDeleteComment(comment._id)}
                      className="rounded p-1 text-gray-400 hover:bg-red-50 hover:text-red-600"
                      title="Delete comment"
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>  
  );
}

export default CommentSection;
