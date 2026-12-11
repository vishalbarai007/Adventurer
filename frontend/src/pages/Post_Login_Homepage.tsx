import { lazy, Suspense, useState } from "react";
import { useBackgroundStore } from "@/contexts/background-store";
import LargeSuccessLoader from "@/components/common/Loader";
import { useSEO } from "@/hooks/useSEO";

const PostHeader = lazy(() => import("@/components/post-login/timeline/Header"));
const ProfileCards = lazy(() =>
  import("@/components/post-login/timeline/ProfileCards").then((module) => ({
    default: module.ProfileCards,
  }))
);
const Suggestions = lazy(() => import("@/components/post-login/timeline/Suggestions"));
const Posts = lazy(() =>
  import("@/components/post-login/timeline/Posts").then((module) => ({
    default: module.Posts,
  }))
);
const CreatePostButton = lazy(() =>
  import("@/components/post-login/timeline/Posts").then((module) => ({
    default: module.CreatePostButton,
  }))
);

export default function PostLoginPage() {
  useSEO({
    title: "Explore Feed",
    description: "Discover community trek posts, stories, and adventure recommendations.",
  });

  const { currentBackground } = useBackgroundStore();
  const [rightSidebarOpen, setRightSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <div
      className="relative flex h-full min-h-screen w-full overflow-hidden bg-[#e2e4e6] dark:bg-[#0c130e]"
      style={{
        backgroundImage: currentBackground ? `url('${currentBackground}')` : undefined,
        backgroundSize: "cover",
        backgroundRepeat: "no-repeat",
        backgroundPosition: "center",
      }}
    >
      {/* Right Sidebar (overlay, toggleable) */}
      <Suspense fallback={null}>
        <Suggestions
          isOpen={rightSidebarOpen}
          onToggle={() => setRightSidebarOpen((prev) => !prev)}
        />
      </Suspense>

      {/* Main Content */}
      <div className="flex h-full w-full flex-col">
        <div className="flex-shrink-0">
          <Suspense fallback={<div className="p-8"><LargeSuccessLoader /></div>}>
            <PostHeader onSearchChange={setSearchQuery} />
          </Suspense>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar px-4 py-4">
          <div className="flex-shrink-0 border-b border-[#012c18]/10">
            <Suspense fallback={<div className="p-4"><LargeSuccessLoader /></div>}>
              <ProfileCards />
            </Suspense>
          </div>

          <Suspense fallback={<div><LargeSuccessLoader /></div>}>
            <Posts searchQuery={searchQuery} refreshKey={refreshKey} />
          </Suspense>
        </div>
      </div>

      {/* Create Post FAB */}
      <Suspense fallback={null}>
        <CreatePostButton onPostCreated={() => setRefreshKey((k) => k + 1)} />
      </Suspense>
    </div>
  );
}
