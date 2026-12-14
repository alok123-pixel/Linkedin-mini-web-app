
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowLeft, Loader2 } from "lucide-react";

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
  const [page, setPage] = useState(1);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const handleRetry = async () => {
    setLoading(true);
    setError("");
    try {
      const response = focusedPostId
        ? await api.get(`/posts/${focusedPostId}`)
        : await api.get("/posts", { params: { page: 1, limit: 10 } });

      setPosts(
        focusedPostId
          ? response.data.post
            ? [response.data.post]
            : []
          : response.data.posts || []
      );
      setPage(1);
      setHasNextPage(
        focusedPostId ? false : Boolean(response.data.pagination?.hasNextPage)
      );
    } catch (err) {
      setPosts([]);
      setHasNextPage(false);
      setError(err.response?.data?.message || "Unable to load posts.");
    } finally {
      setLoading(false);
    }
  };

  const handleLoadMore = async () => {
    if (loadingMore || !hasNextPage || focusedPostId) return;

    const nextPage = page + 1;
    setLoadingMore(true);
    try {
      const response = await api.get("/posts", {
        params: { page: nextPage, limit: 10 },
      });
      const nextPosts = response.data.posts || [];
      setPosts((previousPosts) => {
        const existingIds = new Set(previousPosts.map((item) => item._id));
        const incoming = nextPosts.filter((item) => !existingIds.has(item._id));
        return [...previousPosts, ...incoming];
      });
      setPage(nextPage);
      setHasNextPage(Boolean(response.data.pagination?.hasNextPage));
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load more posts.");
    } finally {
      setLoadingMore(false);
    }
  };

  const handleShowAllPosts = () => {
    setLoading(true);
    setPage(1);
    setHasNextPage(false);
    setSearchParams({});
  };

  // Fetch posts when Feed component loads
  useEffect(() => {
    let ignore = false;

    const loadPosts = async () => {
      try {
        const response = focusedPostId
          ? await api.get(`/posts/${focusedPostId}`)
          : await api.get("/posts", { params: { page: 1, limit: 10 } });

        if (ignore) return;
        setError("");
        setPosts(
          focusedPostId
            ? response.data.post
              ? [response.data.post]
              : []
            : response.data.posts || []
        );
        setPage(1);
        setHasNextPage(
          focusedPostId ? false : Boolean(response.data.pagination?.hasNextPage)
        );
      } catch (error) {
        if (ignore) return;
        setPosts([]);
        setHasNextPage(false);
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
    <>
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
                onClick={handleRetry}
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

          {!loading && !focusedPostId && hasNextPage && (
            <div className="flex justify-center pt-1">
              <button
                type="button"
                onClick={handleLoadMore}
                disabled={loadingMore}
                className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-5 py-2.5 text-sm font-semibold text-gray-700 shadow-sm transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loadingMore && <Loader2 size={15} className="animate-spin" />}
                {loadingMore ? "Loading more posts..." : "Load More Posts"}
              </button>
            </div>
          )}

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

    </>
  );
}

export default Feed;
