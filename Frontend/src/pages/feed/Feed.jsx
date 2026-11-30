
import { useCallback, useEffect, useState } from "react";

import Navbar from "../../components/layout/Navbar";
import Sidebar from "../../components/layout/Sidebar";
import PostComposer from "../../components/feed/PostComposer";
import PostCard from "../../components/feed/PostCard";

import api from "../../services/api";

function Feed() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch posts from backend
  const fetchPosts = useCallback(async () => {
    try {
      setError("");

      const response = await api.get("/posts");

      setPosts(response.data.posts || []);
    } catch (error) {
      setError(
        error.response?.data?.message || "Unable to load posts."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch posts when Feed component loads
  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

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

          {/* Create Post */}
          <PostComposer onPostCreated={fetchPosts} />

          {/* Feed Heading */}
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-gray-800">
              Your Feed
            </h2>

            <span className="text-sm text-gray-500">
              Latest posts
            </span>
          </div>

          {/* Loading */}
          {loading && (
            <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm">
              <p className="text-sm text-gray-500">
                Loading posts...
              </p>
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
                No posts yet
              </h3>

              <p className="mt-2 text-sm text-gray-500">
                Be the first to share something with your network!
              </p>
            </div>
          )}

          {/* Display Posts */}
          {!loading && !error && posts.map((post) => (
            <PostCard
              key={post._id}
              post={post}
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
