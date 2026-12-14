export function PostCardSkeleton({ showImage = true }) {
  return (
    <div
      aria-hidden="true"
      className="animate-pulse rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6"
    >
      {/* Author Header */}
      <div className="flex items-center gap-3">
        <div className="h-12 w-12 shrink-0 rounded-full bg-gray-200" />
        <div className="flex-1 space-y-2">
          <div className="h-3.5 w-36 rounded-md bg-gray-200" />
          <div className="h-2.5 w-20 rounded-md bg-gray-100" />
          <div className="h-2 w-28 rounded-md bg-gray-100" />
        </div>
      </div>

      {/* Post Body Lines */}
      <div className="mt-5 space-y-2.5">
        <div className="h-3 w-full rounded-md bg-gray-200" />
        <div className="h-3 w-11/12 rounded-md bg-gray-200" />
        <div className="h-3 w-2/3 rounded-md bg-gray-100" />
      </div>

      {/* Optional Media Skeleton */}
      {showImage && (
        <div className="mt-4 h-48 w-full rounded-xl bg-gray-200/80" />
      )}

      {/* Engagement & Actions Row */}
      <div className="mt-4 flex items-center justify-between border-b border-gray-100 pb-3">
        <div className="h-3 w-16 rounded-md bg-gray-100" />
        <div className="h-3 w-20 rounded-md bg-gray-100" />
      </div>

      <div className="mt-3 grid grid-cols-4 gap-2">
        <div className="h-8 rounded-lg bg-gray-100" />
        <div className="h-8 rounded-lg bg-gray-100" />
        <div className="h-8 rounded-lg bg-gray-100" />
        <div className="h-8 rounded-lg bg-gray-100" />
      </div>
    </div>
  );
}

export function AppPageSkeleton() {
  return (
    <div aria-hidden="true" className="min-h-screen bg-[#f3f5f8]">
      {/* Top Navbar Skeleton */}
      <header className="sticky top-0 z-50 w-full border-b border-gray-200 bg-white">
        <div className="mx-auto flex h-[68px] max-w-7xl animate-pulse items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <div className="h-8 w-24 rounded-lg bg-gray-200" />
            <div className="hidden h-9 w-56 rounded-full bg-gray-100 sm:block" />
          </div>

          <div className="hidden items-center gap-6 md:flex">
            <div className="h-4 w-14 rounded-md bg-gray-200" />
            <div className="h-4 w-16 rounded-md bg-gray-200" />
            <div className="h-4 w-14 rounded-md bg-gray-200" />
            <div className="h-4 w-16 rounded-md bg-gray-200" />
          </div>

          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-full bg-gray-200" />
            <div className="h-9 w-9 rounded-full bg-gray-200" />
            <div className="hidden h-9 w-24 rounded-lg bg-gray-100 sm:block" />
          </div>
        </div>
      </header>

      {/* Main 3-Column Feed Layout Skeleton */}
      <main className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-6 px-4 py-6 md:grid-cols-12">
        {/* Left Sidebar Skeleton */}
        <div className="w-full animate-pulse space-y-4 md:col-span-4 lg:col-span-3">
          <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
            <div className="h-24 bg-gray-200" />
            <div className="px-5 pb-5 text-center">
              <div className="-mt-11 mx-auto h-20 w-20 rounded-full border-4 border-white bg-gray-300" />
              <div className="mx-auto mt-3 h-4 w-28 rounded-md bg-gray-200" />
              <div className="mx-auto mt-2 h-3 w-36 rounded-md bg-gray-100" />
              <div className="my-4 border-t border-gray-100" />
              <div className="h-9 w-full rounded-xl bg-gray-100" />
              <div className="mt-2.5 h-16 w-full rounded-xl bg-gray-100" />
            </div>
          </div>

          <div className="h-11 w-full rounded-2xl bg-gray-200" />

          <div className="space-y-2 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
            <div className="h-3 w-20 rounded-md bg-gray-200" />
            <div className="h-9 w-full rounded-xl bg-gray-100" />
            <div className="h-9 w-full rounded-xl bg-gray-100" />
            <div className="h-9 w-full rounded-xl bg-gray-100" />
            <div className="h-9 w-full rounded-xl bg-gray-100" />
          </div>
        </div>

        {/* Center Feed Column Skeleton */}
        <div className="min-w-0 space-y-5 md:col-span-8 lg:col-span-6">
          <div className="flex animate-pulse items-center justify-between">
            <div className="h-6 w-28 rounded-md bg-gray-200" />
            <div className="h-4 w-20 rounded-md bg-gray-200" />
          </div>

          <PostCardSkeleton showImage />
          <PostCardSkeleton showImage={false} />
        </div>

        {/* Right Sidebar Skeleton */}
        <div className="hidden animate-pulse space-y-5 lg:col-span-3 lg:block">
          <div className="space-y-3 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="h-4 w-32 rounded-md bg-gray-200" />
            <div className="h-3 w-full rounded-md bg-gray-100" />
            <div className="h-3 w-4/5 rounded-md bg-gray-100" />
          </div>

          <div className="space-y-3 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="h-4 w-36 rounded-md bg-gray-200" />
            <div className="h-3 w-full rounded-md bg-gray-100" />
            <div className="h-3 w-3/4 rounded-md bg-gray-100" />
          </div>
        </div>
      </main>
    </div>
  );
}
