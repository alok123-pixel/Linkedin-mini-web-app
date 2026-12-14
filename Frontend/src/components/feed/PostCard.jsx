
import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import {
  MessageCircle,
  ThumbsUp,
  MoreHorizontal,
  Send,
  Trash2,
  Pencil,
  Share2,
  X,
  Check,
  Bookmark,
  Copy,
  ExternalLink,
} from "lucide-react";

import api from "../../services/api";
import { useAuth } from "../../context/authContextObject";
import ImageUploadField from "../ImageUploadField";
import UserAvatar from "../common/UserAvatar";
import { optimizeImageUrl } from "../../utils/imageUrl";

function PostCard({
  post,
  onPostUpdated,
  onPostDeleted,
  onPostUnsaved,
  defaultShowComments = false,
  highlighted = false,
}) {
  const { user } = useAuth();
  const commentsSectionRef = useRef(null);

  const [liked, setLiked] = useState(post.isLiked ?? false);
  const [saved, setSaved] = useState(post.isSaved ?? false);
  const [likesCount, setLikesCount] = useState(post.likesCount ?? 0);
  const [commentsCount, setCommentsCount] = useState(
    post.commentsCount ?? 0
  );

  const [showComments, setShowComments] = useState(defaultShowComments);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState("");

  const [showMenu, setShowMenu] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [editContent, setEditContent] = useState(post.content || "");
  const [editImage, setEditImage] = useState(post.image || "");

  const [likeLoading, setLikeLoading] = useState(false);
  const [saveLoading, setSaveLoading] = useState(false);
  const [commentLoading, setCommentLoading] = useState(false);
  const [commentsLoading, setCommentsLoading] = useState(defaultShowComments);
  const [editLoading, setEditLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const [error, setError] = useState("");

  const isOwner = user?.id === post.author?._id;
  const postAuthorAvatar = isOwner
    ? user?.profileImage || post.author?.profileImage
    : post.author?.profileImage;

  // Synchronize post data
  useEffect(() => {
    let ignore = false;
    Promise.resolve().then(() => {
      if (ignore) return;
      setLiked(post.isLiked ?? false);
      setSaved(post.isSaved ?? false);
      setLikesCount(post.likesCount ?? 0);
      setCommentsCount(post.commentsCount ?? 0);
      setEditContent(post.content || "");
      setEditImage(post.image || "");
    });
    return () => {
      ignore = true;
    };
  }, [
    post.isLiked,
    post.isSaved,
    post.likesCount,
    post.commentsCount,
    post.content,
    post.image,
  ]);

  // Auto-load comments when redirected to a post's comment section
  useEffect(() => {
    if (!defaultShowComments) return undefined;

    let ignore = false;

    const loadInitialComments = async () => {
      try {
        const response = await api.get(`/posts/${post._id}/comments`);
        if (ignore) return;

        const fetchedComments = response.data.comments || [];
        setComments(fetchedComments);
        setCommentsCount(fetchedComments.length);
      } catch (err) {
        if (!ignore) {
          setError(err.response?.data?.message || "Unable to load comments.");
        }
      } finally {
        if (!ignore) {
          setCommentsLoading(false);
          requestAnimationFrame(() => {
            commentsSectionRef.current?.scrollIntoView({
              behavior: "smooth",
              block: "nearest",
            });
          });
        }
      }
    };

    loadInitialComments();

    return () => {
      ignore = true;
    };
  }, [defaultShowComments, post._id]);

  // Listen for real-time Socket.IO comment events for this post
  useEffect(() => {
    const handleSocketCommentNew = (event) => {
      const detail = event.detail;
      if (!detail || detail.postId !== post._id || !detail.comment) return;

      setComments((previous) => {
        if (previous.some((item) => item._id === detail.comment._id)) {
          return previous;
        }
        return [detail.comment, ...previous];
      });

      if (typeof detail.totalComments === "number") {
        setCommentsCount(detail.totalComments);
      } else {
        setCommentsCount((count) => count + 1);
      }
    };

    const handleSocketCommentDeleted = (event) => {
      const detail = event.detail;
      if (!detail || detail.postId !== post._id || !detail.commentId) return;

      setComments((previous) =>
        previous.filter((item) => item._id !== detail.commentId)
      );

      if (typeof detail.totalComments === "number") {
        setCommentsCount(detail.totalComments);
      } else {
        setCommentsCount((count) => Math.max(0, count - 1));
      }
    };

    window.addEventListener("comment:new", handleSocketCommentNew);
    window.addEventListener("comment:deleted", handleSocketCommentDeleted);

    if (post._id) {
      window.dispatchEvent(
        new CustomEvent("socket:post:join", { detail: { postId: post._id } })
      );
    }

    return () => {
      window.removeEventListener("comment:new", handleSocketCommentNew);
      window.removeEventListener("comment:deleted", handleSocketCommentDeleted);
      if (post._id) {
        window.dispatchEvent(
          new CustomEvent("socket:post:leave", { detail: { postId: post._id } })
        );
      }
    };
  }, [post._id]);

  // Like / Unlike post
  const handleLike = async () => {
    if (likeLoading) return;

    try {
      setLikeLoading(true);
      setError("");

      if (liked) {
        await api.delete(`/posts/${post._id}/like`);

        setLiked(false);
        setLikesCount((count) => Math.max(0, count - 1));
      } else {
        await api.post(`/posts/${post._id}/like`);

        setLiked(true);
        setLikesCount((count) => count + 1);
      }
    } catch (error) {
      setError(
        error.response?.data?.message || "Unable to update like."
      );
    } finally {
      setLikeLoading(false);
    }
  };

  // Fetch comments
  const fetchComments = async () => {
    try {
      setCommentsLoading(true);
      setError("");

      const response = await api.get(
        `/posts/${post._id}/comments`
      );

      const fetchedComments = response.data.comments || [];

      setComments(fetchedComments);
      setCommentsCount(fetchedComments.length);
    } catch (error) {
      setError(
        error.response?.data?.message || "Unable to load comments."
      );
    } finally {
      setCommentsLoading(false);
    }
  };

  // Toggle comments
  const handleToggleComments = () => {
    const nextState = !showComments;
    setShowComments(nextState);

    if (nextState) {
      fetchComments();
    }
  };

  // Add comment
  const handleComment = async (e) => {
    e.preventDefault();

    if (!commentText.trim() || commentLoading) return;

    try {
      setCommentLoading(true);
      setError("");

      const response = await api.post(
        `/posts/${post._id}/comments`,
        { content: commentText.trim() }
      );

      const addedComment = response.data.comment;
      if (addedComment) {
        setComments((previous) => {
          if (previous.some((item) => item._id === addedComment._id)) {
            return previous;
          }
          return [addedComment, ...previous];
        });
      }

      if (typeof response.data.totalComments === "number") {
        setCommentsCount(response.data.totalComments);
      } else {
        setCommentsCount((count) => count + 1);
      }
      setCommentText("");
    } catch (error) {
      setError(
        error.response?.data?.message || "Unable to add comment."
      );
    } finally {
      setCommentLoading(false);
    }
  };

  // Delete comment
  const handleDeleteComment = async (commentId) => {
    try {
      setError("");

      const response = await api.delete(`/posts/comments/${commentId}`);

      setComments((previous) =>
        previous.filter((comment) => comment._id !== commentId)
      );

      if (typeof response.data?.totalComments === "number") {
        setCommentsCount(response.data.totalComments);
      } else {
        setCommentsCount((count) => Math.max(0, count - 1));
      }
    } catch (error) {
      setError(
        error.response?.data?.message || "Unable to delete comment."
      );
    }
  };

  // Open edit modal
  const handleEditClick = () => {
    setEditContent(post.content || "");
    setEditImage(post.image || "");
    setShowEditModal(true);
    setShowMenu(false);
    setError("");
  };

  // Update post
  const handleUpdatePost = async (e) => {
    e.preventDefault();

    if (!editContent.trim() || editLoading) return;

    try {
      setEditLoading(true);
      setError("");

      const response = await api.put(`/posts/${post._id}`, {
        content: editContent.trim(),
        image: editImage.trim(),
      });

      onPostUpdated?.(response.data.post);
      setShowEditModal(false);
    } catch (error) {
      setError(
        error.response?.data?.message || "Unable to update post."
      );
    } finally {
      setEditLoading(false);
    }
  };

  // Delete post
  const handleDeletePost = async () => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this post?"
    );

    if (!confirmed || deleteLoading) return;

    try {
      setDeleteLoading(true);
      setError("");

      await api.delete(`/posts/${post._id}`);

      onPostDeleted?.(post._id);
    } catch (error) {
      setError(
        error.response?.data?.message || "Unable to delete post."
      );
    } finally {
      setDeleteLoading(false);
    }
  };

  const postShareUrl = `${window.location.origin}/feed?postId=${post._id}`;

  useEffect(() => {
    if (!showShareModal) return undefined;

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setShowShareModal(false);
      }
    };

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [showShareModal]);

  // Share post
  const handleShare = () => {
    setCopiedLink(false);
    setShowShareModal(true);
    setError("");
  };

  const handleCopyShareLink = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(postShareUrl);
      } else {
        const tempInput = document.createElement("textarea");
        tempInput.value = postShareUrl;
        tempInput.setAttribute("readonly", "");
        tempInput.style.position = "absolute";
        tempInput.style.left = "-9999px";
        document.body.appendChild(tempInput);
        tempInput.select();
        document.execCommand("copy");
        document.body.removeChild(tempInput);
      }
      setCopiedLink(true);
      toast.success("Post link copied to clipboard!");
    } catch {
      toast.error("Unable to copy link.");
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator.share !== "function") return;
    try {
      await navigator.share({
        title: `${post.author?.name || "Post"} on Brighter`,
        text: (post.content || "").slice(0, 140),
        url: postShareUrl,
      });
    } catch (err) {
      if (err?.name !== "AbortError") {
        toast.error("Unable to open share dialog.");
      }
    }
  };

  // Save / Unsave post
  const handleSaveToggle = async () => {
    if (saveLoading) return;

    try {
      setSaveLoading(true);
      setError("");

      if (saved) {
        await api.delete(`/posts/${post._id}/save`);
        setSaved(false);
        onPostUnsaved?.(post._id);
      } else {
        await api.post(`/posts/${post._id}/save`);
        setSaved(true);
      }
    } catch (error) {
      setError(
        error.response?.data?.message || "Unable to update saved status."
      );
    } finally {
      setSaveLoading(false);
    }
  };

  return (
    <article
      className={`overflow-visible rounded-2xl border bg-white p-5 shadow-sm transition-shadow duration-200 hover:shadow-md sm:p-6 ${
        highlighted
          ? "border-blue-300 ring-2 ring-blue-100"
          : "border-gray-200"
      }`}
    >

      {/* Post Header */}
      <div className="flex items-start justify-between">

        <div className="flex min-w-0 items-center gap-3">

          {post.author?._id && user?.role !== "admin" ? (
            <Link
              to={`/profile/${post.author._id}`}
              className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-blue-100 text-lg font-bold text-blue-700 ring-1 ring-gray-200 transition hover:opacity-85"
            >
              <UserAvatar
                src={postAuthorAvatar}
                name={post.author?.name}
                role={post.author?.role}
                fallbackIconSize={20}
              />
            </Link>
          ) : (
            <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-blue-100 text-lg font-bold text-blue-700 ring-1 ring-gray-200">
              <UserAvatar
                src={postAuthorAvatar}
                name={post.author?.name}
                role={post.author?.role}
                fallbackIconSize={20}
              />
            </div>
          )}

          <div className="min-w-0">
            {post.author?._id && user?.role !== "admin" ? (
              <Link
                to={`/profile/${post.author._id}`}
                className="block truncate text-sm font-bold text-gray-900 hover:text-blue-600 hover:underline"
              >
                {post.author?.name || "Unknown User"}
              </Link>
            ) : (
              <h3 className="truncate text-sm font-bold text-gray-900">
                {post.author?.name || "Unknown User"}
              </h3>
            )}

            <p className="mt-0.5 text-xs capitalize text-gray-500">
              {post.author?.role || "Member"}
            </p>

            <p className="mt-1 text-xs text-gray-400">
              {new Date(post.createdAt).toLocaleString()}
            </p>
          </div>

        </div>

        {/* Three Dot Menu */}
        {isOwner && (
          <div className="relative shrink-0">

            <button
              onClick={() => setShowMenu((previous) => !previous)}
              aria-label="Post options"
              className="rounded-full p-2 text-gray-500 transition hover:bg-gray-100"
            >
              <MoreHorizontal size={21} />
            </button>

            {showMenu && (
              <div className="absolute right-0 top-10 z-30 w-44 rounded-xl border border-gray-100 bg-white py-2 shadow-xl">

                <button
                  onClick={handleEditClick}
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm font-medium text-gray-700 transition hover:bg-gray-50"
                >
                  <Pencil size={16} />
                  Edit Post
                </button>

                <button
                  onClick={handleDeletePost}
                  disabled={deleteLoading}
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                >
                  <Trash2 size={16} />
                  Delete Post
                </button>

              </div>
            )}

          </div>
        )}

      </div>

      {/* Post Content */}
      {post.content && (
        <p className="mt-5 whitespace-pre-wrap text-sm leading-7 text-gray-800">
          {post.content}
        </p>
      )}

      {/* Post Image */}
      {post.image && (
        <div className="mt-4 overflow-hidden rounded-xl border border-gray-100">
          <img
            src={optimizeImageUrl(post.image, { width: 1200 })}
            alt="Post attachment"
            loading="lazy"
            decoding="async"
            className="max-h-[500px] w-full object-cover"
          />
        </div>
      )}

      {/* Engagement Counts */}
      <div className="mt-4 flex items-center justify-between border-b border-gray-100 pb-3 text-xs text-gray-500">

        <span className="flex items-center gap-1.5">
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-50 text-blue-600">
            <ThumbsUp size={12} />
          </span>
          {likesCount} likes
        </span>

        <button
          onClick={handleToggleComments}
          className="transition hover:text-blue-600"
        >
          {commentsCount} comments
        </button>

      </div>

      {/* Error Message */}
      {error && (
        <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
          {error}
        </p>
      )}

      {/* Post Actions */}
      <div className="grid grid-cols-4 gap-2 border-b border-gray-100 py-2">

        <button
          onClick={handleLike}
          disabled={likeLoading}
          className={`flex items-center justify-center gap-2 rounded-lg py-3 text-sm font-semibold transition disabled:opacity-50 ${
            liked
              ? "bg-blue-50 text-blue-600"
              : "text-gray-600 hover:bg-gray-50 hover:text-blue-600"
          }`}
        >
          <ThumbsUp size={18} />
          <span className="hidden sm:inline">{liked ? "Liked" : "Like"}</span>
        </button>

        <button
          onClick={handleToggleComments}
          className="flex items-center justify-center gap-2 rounded-lg py-3 text-sm font-semibold text-gray-600 transition hover:bg-gray-50 hover:text-blue-600"
        >
          <MessageCircle size={18} />
          <span className="hidden sm:inline">Comment</span>
        </button>

        <button
          onClick={handleSaveToggle}
          disabled={saveLoading}
          className={`flex items-center justify-center gap-2 rounded-lg py-3 text-sm font-semibold transition disabled:opacity-50 ${
            saved
              ? "bg-blue-50 text-blue-600"
              : "text-gray-600 hover:bg-gray-50 hover:text-blue-600"
          }`}
        >
          <Bookmark size={18} className={saved ? "fill-blue-600" : ""} />
          <span className="hidden sm:inline">{saved ? "Saved" : "Save"}</span>
        </button>

        <button
          type="button"
          onClick={handleShare}
          className="flex items-center justify-center gap-2 rounded-lg py-3 text-sm font-semibold text-gray-600 transition hover:bg-gray-50 hover:text-blue-600"
        >
          <Share2 size={18} />
          <span className="hidden sm:inline">Share</span>
        </button>

      </div>

      {/* Comments Section */}
      {showComments && (
        <div ref={commentsSectionRef} className="mt-4 space-y-4">

          {/* Add Comment */}
          <form onSubmit={handleComment} className="flex items-center gap-2">

            <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-blue-100 text-sm font-semibold text-blue-700 ring-1 ring-gray-200">
              <UserAvatar
                src={user?.profileImage}
                name={user?.name}
                role={user?.role}
                fallbackIconSize={17}
              />
            </div>

            <input
              type="text"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Write a comment..."
              maxLength={1000}
              className="min-w-0 flex-1 rounded-full border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-50"
            />

            <button
              type="submit"
              disabled={!commentText.trim() || commentLoading}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white transition hover:bg-blue-700 disabled:opacity-50"
            >
              <Send size={16} />
            </button>

          </form>

          {/* Existing Comments */}
          <div className="space-y-3">

            {commentsLoading ? (
              <p className="py-4 text-center text-sm text-gray-400">
                Loading comments...
              </p>
            ) : comments.length > 0 ? (
              comments.map((comment) => {
                const isCommentOwner = user?.id === comment.author?._id;
                const commentAvatar = isCommentOwner
                  ? user?.profileImage || comment.author?.profileImage
                  : comment.author?.profileImage;

                return (
                <div
                  key={comment._id}
                  className="flex items-start gap-3 rounded-xl bg-gray-50 p-3"
                >

                  {comment.author?._id && user?.role !== "admin" ? (
                    <Link
                      to={`/profile/${comment.author._id}`}
                      className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-blue-100 text-sm font-bold text-blue-700 ring-1 ring-gray-200 transition hover:opacity-85"
                    >
                      <UserAvatar
                        src={commentAvatar}
                        name={comment.author?.name}
                        role={comment.author?.role}
                        fallbackIconSize={16}
                      />
                    </Link>
                  ) : (
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-blue-100 text-sm font-bold text-blue-700 ring-1 ring-gray-200">
                      <UserAvatar
                        src={commentAvatar}
                        name={comment.author?.name}
                        role={comment.author?.role}
                        fallbackIconSize={16}
                      />
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      {comment.author?._id && user?.role !== "admin" ? (
                        <Link
                          to={`/profile/${comment.author._id}`}
                          className="text-sm font-semibold text-gray-900 hover:text-blue-600 hover:underline"
                        >
                          {comment.author?.name || "Unknown User"}
                        </Link>
                      ) : (
                        <p className="text-sm font-semibold text-gray-900">
                          {comment.author?.name || "Unknown User"}
                        </p>
                      )}

                      {isCommentOwner && (
                        <button
                          onClick={() => handleDeleteComment(comment._id)}
                          title="Delete comment"
                          className="rounded-md p-1.5 text-gray-400 transition hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>

                    <p className="mt-1 break-words text-sm leading-6 text-gray-600">
                      {comment.content}
                    </p>

                    <p className="mt-1 text-xs text-gray-400">
                      {new Date(comment.createdAt).toLocaleString()}
                    </p>
                  </div>

                </div>
                );
              })
            ) : (
              <p className="py-4 text-center text-sm text-gray-400">
                No comments yet. Be the first to comment!
              </p>
            )}

          </div>
        </div>
      )}

      {/* Edit Post Modal */}
      {showEditModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-gray-900/50 p-4 backdrop-blur-sm">

          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">

            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  Edit Post
                </h2>
                <p className="mt-1 text-xs text-gray-500">
                  Update your post details.
                </p>
              </div>

              <button
                onClick={() => setShowEditModal(false)}
                className="rounded-full p-2 text-gray-500 transition hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleUpdatePost}>

              <label className="mb-2 block text-sm font-semibold text-gray-700">
                Post Content
              </label>

              <textarea
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                maxLength={3000}
                rows={5}
                className="w-full resize-none rounded-xl border border-gray-200 bg-gray-50 p-4 text-sm outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-50"
                placeholder="What would you like to share?"
              />

              <div className="mt-1 text-right text-xs text-gray-400">
                {editContent.length}/3000
              </div>

              <div className="mt-4">
                <ImageUploadField
                  label="Image (Optional)"
                  value={editImage}
                  onChange={setEditImage}
                  kind="post"
                  placeholder="Enter image URL or upload..."
                  showPreview={false}
                />
              </div>

              <div className="mt-6 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="rounded-xl border border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-600 transition hover:bg-gray-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={!editContent.trim() || editLoading}
                  className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
                >
                  <Check size={16} />
                  {editLoading ? "Saving..." : "Save Changes"}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {showShareModal &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-gray-900/60 p-4 backdrop-blur-sm"
            onClick={() => setShowShareModal(false)}
          >
            <div
              className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-gray-900">
                    Share Post
                  </h2>
                  <p className="mt-0.5 text-xs text-gray-500">
                    Copy the direct post link or share across apps.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowShareModal(false)}
                  aria-label="Close share modal"
                  className="rounded-full p-2 text-gray-500 transition hover:bg-gray-100"
                >
                  <X size={19} />
                </button>
              </div>

              <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 p-2">
                <input
                  type="text"
                  readOnly
                  value={postShareUrl}
                  onFocus={(e) => e.target.select()}
                  className="min-w-0 flex-1 bg-transparent px-2 text-xs text-gray-700 outline-none"
                />

                <button
                  type="button"
                  onClick={handleCopyShareLink}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold text-white transition ${
                    copiedLink
                      ? "bg-emerald-600 hover:bg-emerald-700"
                      : "bg-blue-600 hover:bg-blue-700"
                  }`}
                >
                  {copiedLink ? <Check size={14} /> : <Copy size={14} />}
                  {copiedLink ? "Copied!" : "Copy Link"}
                </button>
              </div>

              <div className="mt-5 grid grid-cols-3 gap-2.5">
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(
                    `${(post.content || "").slice(0, 100)} ${postShareUrl}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-gray-200 px-3 py-2.5 text-xs font-semibold text-gray-700 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
                >
                  WhatsApp
                  <ExternalLink size={12} />
                </a>

                <a
                  href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(
                    postShareUrl
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-gray-200 px-3 py-2.5 text-xs font-semibold text-gray-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                >
                  LinkedIn
                  <ExternalLink size={12} />
                </a>

                <a
                  href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(
                    (post.content || "Check out this post").slice(0, 120)
                  )}&url=${encodeURIComponent(postShareUrl)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-gray-200 px-3 py-2.5 text-xs font-semibold text-gray-700 transition hover:border-gray-300 hover:bg-gray-100"
                >
                  X
                  <ExternalLink size={12} />
                </a>
              </div>

              {typeof navigator !== "undefined" &&
                typeof navigator.share === "function" && (
                  <button
                    type="button"
                    onClick={handleNativeShare}
                    className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 py-2.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-100"
                  >
                    <Share2 size={14} />
                    More Share Options
                  </button>
                )}
            </div>
          </div>,
          document.body
        )}

    </article>
  );
}

export default PostCard;
