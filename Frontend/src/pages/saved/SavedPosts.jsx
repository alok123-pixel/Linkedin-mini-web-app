import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Bookmark, Loader2 } from "lucide-react";

import Navbar from "../../components/layout/Navbar";
import Sidebar from "../../components/layout/Sidebar";
import PostCard from "../../components/feed/PostCard";
import api from "../../services/api";

function SavedPosts() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let ignore = false;

    const loadSavedPosts = async () => {
      try {
        const response = await api.get("/posts/saved");
        if (!ignore) {
          setPosts(response.data.posts || []);
        }
      } catch (error) {
        if (!ignore) {
          toast.error(
            error.response?.data?.message || "Unable to load saved posts."
          );
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    loadSavedPosts();

    return () => {
      ignore = true;
    };
  }, []);

  const handlePostUpdated = (updatedPost) => {
    setPosts((prev) =>
      prev.map((post) =>
        post._id === updatedPost._id ? { ...post, ...updatedPost } : post
      )
    );
  };

  const handlePostRemoved = (postId) => {
    setPosts((prev) => prev.filter((post) => post._id !== postId));
  };

  return (
    <div className="min-h-screen bg-[#f3f5f8]">
      <Navbar />

      <main className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-6 px-4 py-6 md:grid-cols-12">
        <div className="w-full md:col-span-4 lg:col-span-3 lg:sticky lg:top-24 lg:self-start">
          <Sidebar />
        </div>

        <div className="min-w-0 space-y-5 md:col-span-8 lg:col-span-6">
          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            <h1 className="flex items-center gap-2 text-xl font-bold text-gray-900">
              <Bookmark size={21} className="text-blue-600" />
              Saved Posts
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Posts you bookmarked for quick reference.
            </p>
          </div>

          {loading ? (
            <div className="flex items-center justify-center gap-2 rounded-2xl border border-gray-200 bg-white py-16 text-gray-500 shadow-sm">
              <Loader2 className="animate-spin" size={20} />
              Loading saved posts...
            </div>
          ) : posts.length > 0 ? (
            <div className="space-y-5">
              {posts.map((post) => (
                <PostCard
                  key={post._id}
                  post={post}
                  onPostUpdated={handlePostUpdated}
                  onPostDeleted={handlePostRemoved}
                  onPostUnsaved={handlePostRemoved}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-gray-200 bg-white p-12 text-center shadow-sm">
              <p className="text-base font-semibold text-gray-800">
                No saved posts yet
              </p>
              <p className="mt-1 text-sm text-gray-500">
                Click Save on any post in your feed to find it here later.
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default SavedPosts;
