
import { useState } from "react";

import DashboardLayout from "../../components/DashboardLayout";
import PostComposer from "../../components/PostComposer";
import Postcard from "../../components/Postcard";
import ProfileCard from "../../components/ProfileCard";
import RightSidebar from "../../components/RightSidebar";

const Dashboard = () => {

  const user = {
    id: "user1",
    name: "Aman Sahu",
    role: "candidate",
    profession: "MERN Stack Developer",
    location: "Bengaluru, India",
  };

  const [posts, setPosts] = useState([]);

  const handleCreatePost = (postData) => {
    const newPost = {
      id: Date.now(),
      author: user.name,
      role: "Candidate",
      content: postData.content,
      image: postData.image
        ? URL.createObjectURL(postData.image)
        : null,
      likes: [],
      comments: [],
      createdAt: "Just now",
    };

    setPosts((prevPosts) => [newPost, ...prevPosts]);
  };

  const handleLike = (postId) => {
    setPosts((prevPosts) =>
      prevPosts.map((post) => {
        if (post.id !== postId) return post;

        const alreadyLiked = post.likes.includes(user.id);

        return {
          ...post,
          likes: alreadyLiked
            ? post.likes.filter((id) => id !== user.id)
            : [...post.likes, user.id],
        };
      })
    );
  };

  const handleComment = (postId, text) => {
    const newComment = {
      id: Date.now(),
      author: user.name,
      text,
    };

    setPosts((prevPosts) =>
      prevPosts.map((post) =>
        post.id === postId
          ? {
              ...post,
              comments: [...post.comments, newComment],
            }
          : post
      )
    );
  };

  return (
    <DashboardLayout role="candidate" user={user}>

      <div className="grid grid-cols-1 lg:grid-cols-[240px_minmax(0,1fr)] xl:grid-cols-[240px_minmax(0,1fr)_280px] gap-5 items-start">

        {/* Left Column */}
        <aside className="hidden lg:block lg:sticky lg:top-6">
          <ProfileCard user={user} />
        </aside>

        {/* Middle Column */}
        <main className="min-w-0 space-y-5">

          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Your Feed
            </h1>

            <p className="text-sm text-gray-500 mt-1">
              Stay connected with your professional network.
            </p>
          </div>

          <PostComposer
            user={user}
            onPost={handleCreatePost}
          />

          {posts.length > 0 ? (
            posts.map((post) => (
              <Postcard
                key={post.id}
                post={post}
                currentUser={user}
                onLike={handleLike}
                onComment={handleComment}
              />
            ))
          ) : (
            <div className="bg-white border border-gray-100 rounded-2xl p-10 text-center">
              <h3 className="font-semibold text-gray-800">
                Your feed is empty
              </h3>

              <p className="text-sm text-gray-500 mt-2">
                Create your first post to get started.
              </p>
            </div>
          )}

        </main>

        {/* Right Column */}
        <aside className="hidden xl:block xl:sticky xl:top-6">
          <RightSidebar />
        </aside>

      </div>

    </DashboardLayout>
  );
};

export default Dashboard;
