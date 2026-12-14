import { Suspense } from "react";
import { Outlet } from "react-router-dom";

import Navbar from "./Navbar";
import Sidebar from "./Sidebar";
import { PostCardSkeleton } from "../common/PageSkeleton";

function MainContentFallback() {
  return (
    <div className="min-w-0 space-y-5 md:col-span-8 lg:col-span-9">
      <PostCardSkeleton showImage={false} />
      <PostCardSkeleton />
    </div>
  );
}

function MainLayout() {
  return (
    <div className="min-h-screen bg-[#f3f5f8]">
      <Navbar />

      <main className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-6 px-4 py-6 md:grid-cols-12">
        <div className="w-full md:col-span-4 lg:col-span-3 lg:sticky lg:top-24 lg:self-start">
          <Sidebar />
        </div>

        <Suspense fallback={<MainContentFallback />}>
          <Outlet />
        </Suspense>
      </main>
    </div>
  );
}

export default MainLayout;
