
import { useState } from "react";
import {
  Image,
  Smile,
  CalendarDays,
  X,
  Send,
  UserRound,
} from "lucide-react";

const PostComposer = ({ user, onPost }) => {
  const [content, setContent] = useState("");
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState("");

  // Handle image selection
  const handleImageChange = (e) => {
    const file = e.target.files[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please select a valid image.");
      return;
    }

    setImage(file);
    setPreview(URL.createObjectURL(file));
  };

  // Remove selected image
  const removeImage = () => {
    setImage(null);
    setPreview("");
  };

  // Create post
  const handleSubmit = (e) => {
    e.preventDefault();

    if (!content.trim() && !image) {
      alert("Please write something or select an image.");
      return;
    }

    const postData = {
      content: content.trim(),
      image,
    };

    onPost?.(postData);

    setContent("");
    removeImage();
  };

  return (
    <div className="bg-white border border-gray-100 rounded-2xl shadow-sm p-5">

      {/* User and Input */}
      <div className="flex gap-3">

        <div className="w-11 h-11 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 shrink-0">
          <UserRound size={22} />
        </div>

        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder={`What's on your mind, ${user?.name || "there"}?`}
          rows={3}
          className="w-full resize-none outline-none border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-700 placeholder:text-gray-400 focus:border-indigo-400 transition"
        />
      </div>

      {/* Image Preview */}
      {preview && (
        <div className="relative mt-4">
          <img
            src={preview}
            alt="Post preview"
            className="w-full max-h-72 object-cover rounded-xl"
          />

          <button
            type="button"
            onClick={removeImage}
            className="absolute top-2 right-2 bg-black/60 text-white p-1.5 rounded-full hover:bg-black/80"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* Actions */}
      <form onSubmit={handleSubmit}>
        <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-100">

          <div className="flex items-center gap-2">

            <label className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-gray-600 hover:bg-indigo-50 hover:text-indigo-600 cursor-pointer transition">
              <Image size={18} />
              <span className="hidden sm:inline">Photo</span>

              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleImageChange}
              />
            </label>

            <button
              type="button"
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-gray-600 hover:bg-indigo-50 hover:text-indigo-600 transition"
            >
              <Smile size={18} />
              <span className="hidden sm:inline">Feeling</span>
            </button>

          </div>

          <button
            type="submit"
            disabled={!content.trim() && !image}
            className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white rounded-full text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
          >
            <Send size={16} />
            Post
          </button>

        </div>
      </form>

    </div>
  );
};

export default PostComposer;
