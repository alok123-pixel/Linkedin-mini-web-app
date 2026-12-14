
import { useState } from "react";
import { Send } from "lucide-react";
import api from "../../services/api";
import { useAuth } from "../../context/authContextObject";
import ImageUploadField from "../ImageUploadField";
import UserAvatar from "../common/UserAvatar";

function PostComposer({ onPostCreated, embedded = false }) {
  const { user } = useAuth();

  const [content, setContent] = useState("");
  const [image, setImage] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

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
    <div
      className={
        embedded
          ? "p-4 sm:p-5"
          : "rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6"
      }
    >

      {/* User Information */}
      <div className="mb-5 flex items-center gap-3">

        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-blue-100 text-lg font-bold text-blue-700 ring-1 ring-gray-200">
          <UserAvatar
            src={user?.profileImage}
            name={user?.name}
            role={user?.role}
            fallbackIconSize={20}
          />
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

        {/* Image Upload or URL */}
        <div className="mt-4">
          <ImageUploadField
            label="Add an image (Optional)"
            value={image}
            onChange={setImage}
            onUploadingChange={setUploadingImage}
            kind="post"
            placeholder="Paste an image URL or upload..."
          />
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
            disabled={loading || uploadingImage || !content.trim()}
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
