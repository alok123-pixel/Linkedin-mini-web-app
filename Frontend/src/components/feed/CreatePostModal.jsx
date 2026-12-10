import { useEffect } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import toast from "react-hot-toast";
import PostComposer from "./PostComposer";

function CreatePostModal({ open, onClose, onPostCreated }) {
  useEffect(() => {
    if (!open) return undefined;

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [open, onClose]);

  if (!open) return null;

  const handlePublished = () => {
    window.dispatchEvent(new Event("post:created"));
    onPostCreated?.();
    toast.success("Post published!");
    onClose();
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-gray-900/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-gray-900">Create Post</h2>
            <p className="text-xs text-gray-500">
              Share an update, insight, or announcement with your network.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close create post modal"
            className="rounded-full p-2 text-gray-500 transition hover:bg-gray-100 hover:text-gray-700"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-2">
          <PostComposer onPostCreated={handlePublished} embedded />
        </div>
      </div>
    </div>,
    document.body
  );
}

export default CreatePostModal;
