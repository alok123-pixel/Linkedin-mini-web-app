
import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

import Navbar from "../../components/layout/Navbar";
import Sidebar from "../../components/layout/Sidebar";
import PostCard from "../../components/feed/PostCard";
import { PostCardSkeleton } from "../../components/common/PageSkeleton";

import api from "../../services/api";

function Feed() {
  const [searchParams, setSearchParams] = useSearchParams();
  const focusedPostId = searchParams.get("postId") || "";
  const shouldOpenComments = searchParams.get("openComments") === "true";

  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch all feed posts or single focused post from notification
  const fetchPosts = useCallback(async () => {
    try {
      const response = focusedPostId
        ? await api.get(`/posts/${focusedPostId}`)
        : await api.get("/posts");

      setError("");
      setPosts(
        focusedPostId
          ? response.data.post
            ? [response.data.post]
            : []
          : response.data.posts || []
      );
    } catch (error) {
      setPosts([]);
      setError(
        error.response?.data?.message || "Unable to load posts."
      );
    } finally {
      setLoading(false);
    }
  }, [focusedPostId]);

  const handleShowAllPosts = () => {
    setLoading(true);
    setSearchParams({});
  };

  // Fetch posts when Feed component loads
  useEffect(() => {
    let ignore = false;

    const loadPosts = async () => {
      try {
        const response = focusedPostId
          ? await api.get(`/posts/${focusedPostId}`)
          : await api.get("/posts");

        if (ignore) return;
        setError("");
        setPosts(
          focusedPostId
            ? response.data.post
              ? [response.data.post]
              : []
            : response.data.posts || []
        );
      } catch (error) {
        if (ignore) return;
        setPosts([]);
        setError(
          error.response?.data?.message || "Unable to load posts."
        );
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    loadPosts();
    window.addEventListener("post:created", loadPosts);

    return () => {
      ignore = true;
      window.removeEventListener("post:created", loadPosts);
    };
  }, [focusedPostId]);

  // Update post after editing
  const handlePostUpdated = (updatedPost) => {
    setPosts((previousPosts) =>
      previousPosts.map((post) =>
        post._id === updatedPost._id
          ? { ...post, ...updatedPost }
          : post
      )
    );
  };

  // Remove post after deletion
  const handlePostDeleted = (postId) => {
    setPosts((previousPosts) =>
      previousPosts.filter((post) => post._id !== postId)
    );
  };

  return (
    <div className="min-h-screen bg-[#f3f5f8]">

      {/* Navbar */}
      <Navbar />

      <main className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-6 px-4 py-6 md:grid-cols-12 lg:items-start">

        {/* Left Sidebar */}
        <div className="w-full md:col-span-4 lg:col-span-3 lg:sticky lg:top-24 lg:self-start">
          <Sidebar />
        </div>

        {/* Main Feed */}
        <div className="min-w-0 space-y-5 md:col-span-8 lg:col-span-6">

          {/* Feed Heading */}
          {focusedPostId ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-200 bg-blue-50/70 px-4 py-3">
              <div>
                <h2 className="text-sm font-bold text-gray-900">
                  {shouldOpenComments
                    ? "Post Comments"
                    : "Selected Post"}
                </h2>
                <p className="text-xs text-gray-600">
                  Opened from your notification
                </p>
              </div>

              <button
                type="button"
                onClick={handleShowAllPosts}
                className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-white px-3.5 py-2 text-xs font-semibold text-blue-700 transition hover:bg-blue-50"
              >
                <ArrowLeft size={14} />
                View All Posts
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-800">
                Your Feed
              </h2>

              <span className="text-sm text-gray-500">
                Latest posts
              </span>
            </div>
          )}

          {/* Loading Skeleton */}
          {loading && (
            <div className="space-y-5">
              <PostCardSkeleton showImage />
              {!focusedPostId && <PostCardSkeleton showImage={false} />}
              {!focusedPostId && <PostCardSkeleton showImage />}
            </div>
          )}

          {/* Error */}
          {!loading && error && (
            <div className="rounded-2xl border border-red-100 bg-red-50 p-5 text-center text-red-600">
              <p className="text-sm">{error}</p>

              <button
                onClick={fetchPosts}
                className="mt-2 font-semibold underline"
              >
                Retry
              </button>
            </div>
          )}

          {/* Empty Feed */}
          {!loading && !error && posts.length === 0 && (
            <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm">
              <h3 className="font-semibold text-gray-700">
                {focusedPostId ? "Post not found or unavailable" : "No posts yet"}
              </h3>

              <p className="mt-2 text-sm text-gray-500">
                {focusedPostId
                  ? "This post may have been removed or is no longer active."
                  : "Be the first to share something with your network!"}
              </p>

              {focusedPostId && (
                <button
                  type="button"
                  onClick={handleShowAllPosts}
                  className="mt-4 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  Back to Feed
                </button>
              )}
            </div>
          )}

          {/* Display Posts */}
          {!loading && !error && posts.map((post) => (
            <PostCard
              key={`${post._id}-${focusedPostId && shouldOpenComments ? "comments" : "post"}`}
              post={post}
              defaultShowComments={Boolean(focusedPostId && shouldOpenComments)}
              highlighted={Boolean(focusedPostId)}
              onPostUpdated={handlePostUpdated}
              onPostDeleted={handlePostDeleted}
            />
          ))}

        </div>

        {/* Right Sidebar */}
        <div className="hidden min-w-0 space-y-5 lg:col-span-3 lg:sticky lg:top-24 lg:block lg:self-start">

          {/* Trending Topics */}
          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            <h3 className="font-bold text-gray-800">
              Trending Topics
            </h3>

            <p className="mt-3 text-sm leading-relaxed text-gray-500">
              Professional discussions will appear here.
            </p>
          </div>

          {/* About */}
          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            <h3 className="font-bold text-gray-800">
              About Mini LinkedIn
            </h3>

            <p className="mt-3 text-sm leading-relaxed text-gray-500">
              Connect, share knowledge and discover opportunities.
            </p>
          </div>

        </div>

      </main>
    </div>
  );
}

export default Feed;
