import { FileText, Video } from "lucide-react";
import type { Post } from "@/types/posts";

interface PostGridProps {
  posts: Post[];
  isMobile: boolean;
}

const PostGrid = ({ posts }: PostGridProps) => {
  if (posts.length === 0) {
    return (
      <div className="py-12 text-center text-gray-500 dark:text-zinc-400 text-sm">
        No posts shared yet. Click Create to share your first adventure!
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 md:gap-4 pb-16 md:pb-4 px-2 md:px-4">
      {posts.map((post) => (
        <div
          key={post.id}
          className="group relative aspect-square overflow-hidden rounded-lg bg-zinc-100 dark:bg-zinc-900"
        >
          <img
            src={post.imageUrl || "/placeholder.svg"}
            alt={post.caption || post.title || "Post"}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />

          {post.contentType && (
            <div className="absolute top-2 right-2 bg-black/70 rounded-full p-1.5">
              {post.contentType === "blog" && <FileText className="w-4 h-4 text-white" />}
              {post.contentType === "video" && <Video className="w-4 h-4 text-white" />}
            </div>
          )}

          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-all duration-300 flex items-center justify-center p-2">
            <div className="text-white text-sm md:text-base font-bold opacity-0 group-hover:opacity-100 transition-opacity text-center line-clamp-2">
              {post.title}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default PostGrid;
