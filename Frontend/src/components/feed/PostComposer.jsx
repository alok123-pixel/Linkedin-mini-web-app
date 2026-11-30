
import { useState } from "react";
import { Image, Send, X, UserRound } from "lucide-react";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";

function PostComposer({ onPostCreated }) {
  const { user } = useAuth();

  const [content, setContent] = useState("");
  const [image, setImage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const userInitial =
    user?.name?.charAt(0)?.toUpperCase() || "U";

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!content.trim()) {
      setError("Please write something before posting.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      await api.post("/posts", {
        content: content.trim(),
        image: image.trim() || undefined,
      });

      setContent("");
      setImage("");

      onPostCreated?.();
    } catch (error) {
      setError(
        error.response?.data?.message || "Unable to create post."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">

      {/* User Information */}
      <div className="mb-5 flex items-center gap-3">

        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-blue-100 text-lg font-bold text-blue-700">
          {userInitial}
        </div>

        <div className="min-w-0">
          <h3 className="truncate text-sm font-bold text-gray-900">
            {user?.name || "Your Name"}
          </h3>

          <p className="mt-0.5 text-xs capitalize text-gray-500">
            Posting as {user?.role || "Member"}
          </p>
        </div>

      </div>

      {/* Post Form */}
      <form onSubmit={handleSubmit}>

        {/* Text Area */}
        <textarea
          value={content}
          onChange={(e) => {
            setContent(e.target.value);
            if (error) setError("");
          }}
          placeholder="Share something with your professional network..."
          rows={4}
          maxLength={3000}
          className="w-full resize-none rounded-xl border border-gray-200 bg-gray-50/70 p-4 text-sm leading-relaxed text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-50"
        />

        {/* Character Counter */}
        <div className="mt-2 text-right text-xs text-gray-400">
          {content.length}/3000
        </div>

        {/* Image URL */}
        <div className="mt-4">

          <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-gray-700">
            <Image size={18} className="text-blue-600" />
            Add an image
            <span className="font-normal text-gray-400">
              (Optional)
            </span>
          </label>

          <div className="flex items-center gap-2 rounded-xl border border-gray-200 px-3 transition focus-within:border-blue-400 focus-within:ring-4 focus-within:ring-blue-50">

            <Image size={17} className="shrink-0 text-gray-400" />

            <input
              type="url"
              value={image}
              onChange={(e) => setImage(e.target.value)}
              placeholder="Paste an image URL..."
              className="w-full bg-transparent py-3 text-sm text-gray-700 outline-none placeholder:text-gray-400"
            />

            {image && (
              <button
                type="button"
                onClick={() => setImage("")}
                className="rounded-full p-1 text-gray-400 hover:bg-gray-100 hover:text-red-500"
                aria-label="Remove image URL"
              >
                <X size={17} />
              </button>
            )}

          </div>

          {/* Image Preview */}
          {image && (
            <div className="relative mt-3 overflow-hidden rounded-xl border border-gray-200">
              <img
                src={image}
                alt="Post preview"
                className="max-h-64 w-full object-cover"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
              />
            </div>
          )}

        </div>

        {/* Error Message */}
        {error && (
          <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
            {error}
          </p>
        )}

        {/* Footer */}
        <div className="mt-5 flex items-center justify-between border-t border-gray-100 pt-4">

          <p className="text-xs text-gray-400">
            Share your thoughts with your network.
          </p>

          <button
            type="submit"
            disabled={loading || !content.trim()}
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Send size={16} />
            {loading ? "Publishing..." : "Publish"}
          </button>

        </div>

      </form>
    </div>
  );
}

export default PostComposer;
