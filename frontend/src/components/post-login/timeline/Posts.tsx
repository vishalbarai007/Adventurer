import { useState, useEffect, useMemo } from "react";
import {
  Heart,
  MessageCircle,
  Send,
  Bookmark,
  Loader2,
  Grid,
  List,
  MapPin,
  X,
  Share2,
  Instagram,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";
import httpClient from "@/services/httpClient";
import { useAuth } from "@/contexts/AuthContext";

interface PostComment {
  id: string;
  userId?: string;
  username: string;
  text: string;
  timestamp?: string;
}

interface NormalizedPost {
  id: string;
  authorId: string;
  username: string;
  userAvatar: string;
  location: string;
  imageUrl: string;
  caption: string;
  likes: number;
  likedBy: string[];
  comments: PostComment[];
  timestamp: string;
  locationCoords: { latitude: number; longitude: number } | null;
}

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const itemVariants = {
  hidden: { y: 20, opacity: 0 },
  show: {
    y: 0,
    opacity: 1,
    transition: { type: "spring", bounce: 0.25, duration: 0.45 },
  },
};

const formatPostDate = (raw: unknown): string => {
  if (!raw) return "Just now";
  if (typeof raw === "string") {
    const parsed = new Date(raw);
    return Number.isNaN(parsed.getTime()) ? "Just now" : parsed.toLocaleDateString();
  }
  if (typeof raw === "object" && raw !== null) {
    const rec = raw as { _seconds?: number; seconds?: number };
    const secs = rec._seconds ?? rec.seconds;
    if (typeof secs === "number") {
      return new Date(secs * 1000).toLocaleDateString();
    }
  }
  return "Just now";
};

const hasValidCoords = (
  coords: unknown
): coords is { latitude: number; longitude: number } => {
  if (!coords || typeof coords !== "object") return false;
  const c = coords as { latitude?: unknown; longitude?: unknown };
  return (
    typeof c.latitude === "number" &&
    typeof c.longitude === "number" &&
    Number.isFinite(c.latitude) &&
    Number.isFinite(c.longitude)
  );
};

const handleShare = async (post: { id: string; location?: string; caption: string }) => {
  const shareUrl = `${window.location.origin}/explore?post=${encodeURIComponent(post.id)}`;
  if (navigator.share) {
    try {
      await navigator.share({
        title: `Check out this trip to ${post.location || "an amazing place"}!`,
        text: post.caption,
        url: shareUrl,
      });
      return;
    } catch {
      // Fall back to clipboard if user cancels or share fails
    }
  }
  try {
    await navigator.clipboard.writeText(shareUrl);
    toast.success("Post link copied to clipboard!");
  } catch {
    toast.error("Could not copy link.");
  }
};

export const Posts = ({
  profileOnly = false,
  username = "",
  searchQuery = "",
  refreshKey = 0,
}: {
  profileOnly?: boolean;
  username?: string;
  searchQuery?: string;
  refreshKey?: number;
}) => {
  const [posts, setPosts] = useState<NormalizedPost[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");
  const [selectedPost, setSelectedPost] = useState<NormalizedPost | null>(null);

  useEffect(() => {
    let active = true;
    const fetchPosts = async () => {
      setIsLoading(true);
      setError("");
      try {
        const response = await httpClient.get("/api/posts");
        if (active && Array.isArray(response.data)) {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const normalized: NormalizedPost[] = response.data.map((post: any) => {
            const likedBy = Array.isArray(post.likes) ? post.likes : [];
            const rawComments: PostComment[] = Array.isArray(post.comments) ? post.comments : [];
            const authorName = post.username || post.authorName || "Adventurer";
            return {
              id: String(post.id || post.postId || ""),
              authorId: String(post.authorId || post.userId || ""),
              username: authorName,
              userAvatar:
                post.authorAvatar ||
                post.userAvatar ||
                `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(authorName)}`,
              location: post.locationName || post.locationTag || "",
              imageUrl: post.imageUrl || post.mediaUrl || "/placeholder.svg",
              caption: post.caption || post.description || "",
              likes: likedBy.length || (typeof post.likes === "number" ? post.likes : 0),
              likedBy,
              comments: rawComments,
              timestamp: formatPostDate(post.createdAt),
              locationCoords: hasValidCoords(post.locationCoords) ? post.locationCoords : null,
            };
          });
          setPosts(normalized);
        }
      } catch (err) {
        console.error("Failed to fetch posts:", err);
        if (active) setError("Unable to load community posts right now.");
      } finally {
        if (active) setIsLoading(false);
      }
    };
    fetchPosts();
    return () => {
      active = false;
    };
  }, [refreshKey]);

  const filteredPosts = useMemo(() => {
    let result = posts;
    if (profileOnly && username) {
      result = result.filter((p) => p.username === username);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      result = result.filter(
        (p) =>
          p.caption.toLowerCase().includes(q) ||
          p.location.toLowerCase().includes(q) ||
          p.username.toLowerCase().includes(q)
      );
    }
    return result;
  }, [posts, profileOnly, username, searchQuery]);

  return (
    <div className="w-full max-w-2xl mx-auto">
      {!profileOnly && (
        <div className="flex items-center justify-end gap-1 mb-4 bg-white dark:bg-zinc-900 rounded-lg p-1 shadow-sm border border-gray-100 dark:border-zinc-800 w-fit ml-auto">
          <button
            type="button"
            onClick={() => setViewMode("list")}
            aria-label="List view"
            className={`p-2 rounded-md transition ${
              viewMode === "list"
                ? "bg-[#012c18] text-white shadow"
                : "text-gray-500 hover:text-gray-700 dark:text-zinc-400"
            }`}
            title="List View"
          >
            <List size={18} />
          </button>
          <button
            type="button"
            onClick={() => setViewMode("grid")}
            aria-label="Grid view"
            className={`p-2 rounded-md transition ${
              viewMode === "grid"
                ? "bg-[#012c18] text-white shadow"
                : "text-gray-500 hover:text-gray-700 dark:text-zinc-400"
            }`}
            title="Grid View"
          >
            <Grid size={18} />
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 p-4 text-sm text-red-700 dark:text-red-300"
        >
          {error}
        </div>
      )}

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-[#012c18] dark:text-emerald-400" />
          <span className="ml-2 text-sm text-gray-500">Loading posts...</span>
        </div>
      ) : filteredPosts.length === 0 ? (
        <div className="text-center py-12 bg-white/80 dark:bg-zinc-900/70 rounded-xl border border-gray-200 dark:border-zinc-800">
          <p className="text-gray-600 dark:text-zinc-400">
            {searchQuery
              ? `No posts matching "${searchQuery}".`
              : "No posts yet. Share your first adventure using the + button!"}
          </p>
        </div>
      ) : viewMode === "list" ? (
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="space-y-6"
        >
          {filteredPosts.map((post) => (
            <motion.div key={post.id} variants={itemVariants}>
              <PostCard post={post} />
            </motion.div>
          ))}
        </motion.div>
      ) : (
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1 rounded-lg overflow-hidden"
        >
          {filteredPosts.map((post) => (
            <motion.button
              type="button"
              key={`grid-${post.id}`}
              variants={itemVariants}
              whileHover={{ scale: 0.98 }}
              className="relative aspect-square overflow-hidden cursor-pointer group text-left"
              onClick={() => setSelectedPost(post)}
            >
              <img
                src={post.imageUrl}
                alt={post.caption || post.location || "Adventure post"}
                loading="lazy"
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity duration-300">
                <div className="text-white text-center space-y-1 px-2">
                  <p className="font-bold flex items-center gap-1 justify-center">
                    <Heart className="w-5 h-5 fill-white" /> {post.likes}
                  </p>
                  {post.location && (
                    <p className="text-xs flex items-center gap-1 justify-center">
                      <MapPin size={12} /> {post.location}
                    </p>
                  )}
                </div>
              </div>
            </motion.button>
          ))}
        </motion.div>
      )}

      {selectedPost && (
        <PostMapModal post={selectedPost} onClose={() => setSelectedPost(null)} />
      )}
    </div>
  );
};

const PostMapModal = ({ post, onClose }: { post: NormalizedPost; onClose: () => void }) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const coords = post.locationCoords;

  return (
    <AnimatePresence>
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={`Post by ${post.username}`}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.92, y: 20 }}
          animate={{ scale: 1, y: 0 }}
          exit={{ scale: 0.92, y: 20 }}
          transition={{ type: "spring", stiffness: 300, damping: 25 }}
          className="bg-white dark:bg-zinc-900 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between p-4 border-b border-gray-100 dark:border-zinc-800">
            <div className="flex items-center gap-3">
              <img
                src={post.userAvatar}
                alt={post.username}
                className="w-10 h-10 rounded-full object-cover"
              />
              <div>
                <p className="font-bold text-sm text-gray-900 dark:text-white">{post.username}</p>
                {post.location && (
                  <p className="text-xs text-gray-500 flex items-center gap-1">
                    <MapPin size={10} />
                    {post.location}
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close post details"
              className="p-2 hover:bg-gray-100 dark:hover:bg-zinc-800 rounded-full transition"
            >
              <X size={20} className="text-gray-500" />
            </button>
          </div>

          <img
            src={post.imageUrl}
            alt={post.caption || "Adventure photo"}
            className="w-full h-64 object-cover"
          />

          {coords && (
            <div className="h-48 w-full bg-gray-100 relative">
              <iframe
                title={`Map of ${post.location || "post location"}`}
                width="100%"
                height="100%"
                style={{ border: 0 }}
                loading="lazy"
                src={`https://www.openstreetmap.org/export/embed.html?bbox=${coords.longitude - 0.02}%2C${coords.latitude - 0.02}%2C${coords.longitude + 0.02}%2C${coords.latitude + 0.02}&layer=mapnik&marker=${coords.latitude}%2C${coords.longitude}`}
              />
            </div>
          )}

          <div className="p-4">
            <p className="text-sm text-gray-800 dark:text-zinc-200">
              <span className="font-bold">{post.username}</span> {post.caption}
            </p>
            <div className="flex items-center gap-4 mt-3 text-gray-500">
              <span className="flex items-center gap-1 text-sm">
                <Heart size={16} /> {post.likes}
              </span>
              <span className="flex items-center gap-1 text-sm">
                <MessageCircle size={16} /> {post.comments.length}
              </span>
              <button
                type="button"
                onClick={() => handleShare(post)}
                className="ml-auto flex items-center gap-1 text-sm hover:text-[#012c18] dark:hover:text-emerald-400 transition"
              >
                <Share2 size={16} /> Share
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

const PostCard = ({ post }: { post: NormalizedPost }) => {
  const { user } = useAuth();
  const [liked, setLiked] = useState(() =>
    Boolean(user?.id && post.likedBy.includes(user.id))
  );
  const [saved, setSaved] = useState(false);
  const [likeCount, setLikeCount] = useState(post.likes);
  const [comments, setComments] = useState<PostComment[]>(post.comments);
  const [commentText, setCommentText] = useState("");
  const [submittingComment, setSubmittingComment] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [instagramUrl, setInstagramUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!post.authorId || post.authorId === "anonymous") return;
    let active = true;
    const fetchSocial = async () => {
      try {
        const res = await httpClient.get(`/api/user/${encodeURIComponent(post.authorId)}/public-profile`);
        if (active && res.data?.socialLinks?.isInstagramLinked) {
          setInstagramUrl(res.data.socialLinks.instagramProfileUrl);
        }
      } catch {
        // Author profile may not exist for legacy posts
      }
    };
    fetchSocial();
    return () => {
      active = false;
    };
  }, [post.authorId]);

  const handleLike = async () => {
    const nextLiked = !liked;
    setLiked(nextLiked);
    setLikeCount((prev) => (nextLiked ? prev + 1 : Math.max(0, prev - 1)));
    try {
      const res = await httpClient.post(`/api/posts/${encodeURIComponent(post.id)}/like`);
      if (typeof res.data?.likesCount === "number") {
        setLikeCount(res.data.likesCount);
        setLiked(Boolean(res.data.liked));
      }
    } catch {
      // Rollback on failure
      setLiked(!nextLiked);
      setLikeCount((prev) => (nextLiked ? Math.max(0, prev - 1) : prev + 1));
    }
  };

  const handleComment = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = commentText.trim();
    if (!trimmed || submittingComment) return;
    setSubmittingComment(true);
    try {
      const res = await httpClient.post(`/api/posts/${encodeURIComponent(post.id)}/comment`, {
        text: trimmed,
      });
      setComments((prev) => [...prev, res.data]);
      setCommentText("");
      setShowComments(true);
    } catch {
      toast.error("Failed to post comment.");
    } finally {
      setSubmittingComment(false);
    }
  };

  return (
    <article className="bg-white dark:bg-zinc-900 rounded-lg shadow mb-6 overflow-hidden border border-gray-100 dark:border-zinc-800">
      <div className="flex items-center justify-between p-3">
        <div className="flex items-center space-x-2">
          <img
            src={post.userAvatar}
            alt={post.username}
            className="w-8 h-8 rounded-full object-cover"
          />
          <div>
            <div className="flex items-center gap-1.5">
              <p className="font-medium text-sm text-gray-900 dark:text-white">{post.username}</p>
              {instagramUrl && (
                <a
                  href={instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${post.username} on Instagram`}
                  className="text-pink-600 hover:text-pink-700 transition"
                >
                  <Instagram size={14} className="stroke-[2.5]" />
                </a>
              )}
            </div>
            {post.location && (
              <p className="text-xs text-gray-500 dark:text-zinc-400">{post.location}</p>
            )}
          </div>
        </div>
      </div>

      <img
        src={post.imageUrl}
        alt={post.caption || post.location || "Post content"}
        loading="lazy"
        onError={(e) => {
          e.currentTarget.onerror = null;
          e.currentTarget.src = "/placeholder.svg";
        }}
        className="w-full max-h-[540px] object-cover"
      />

      <div className="flex justify-between p-3">
        <div className="flex space-x-4">
          <motion.button
            type="button"
            aria-label={liked ? "Unlike post" : "Like post"}
            whileTap={{ scale: 0.85 }}
            onClick={handleLike}
            className={`${liked ? "text-red-500" : "text-gray-700 dark:text-zinc-300"} transition-colors`}
          >
            <Heart size={24} fill={liked ? "currentColor" : "none"} />
          </motion.button>
          <motion.button
            type="button"
            aria-label="Toggle comments"
            whileTap={{ scale: 0.85 }}
            onClick={() => setShowComments((prev) => !prev)}
            className="text-gray-700 dark:text-zinc-300"
          >
            <MessageCircle size={24} />
          </motion.button>
          <motion.button
            type="button"
            aria-label="Share post"
            whileTap={{ scale: 0.85 }}
            className="text-gray-700 dark:text-zinc-300 hover:text-[#012c18] dark:hover:text-emerald-400 transition"
            onClick={() => handleShare(post)}
          >
            <Send size={24} />
          </motion.button>
        </div>
        <motion.button
          type="button"
          aria-label={saved ? "Unsave post" : "Save post"}
          whileTap={{ scale: 0.85 }}
          onClick={() => setSaved((prev) => !prev)}
          className={`${saved ? "text-emerald-700 dark:text-emerald-400" : "text-gray-700 dark:text-zinc-300"}`}
        >
          <Bookmark size={24} fill={saved ? "currentColor" : "none"} />
        </motion.button>
      </div>

      <div className="px-3 pb-2">
        <p className="font-medium text-sm text-gray-900 dark:text-white">
          {likeCount} {likeCount === 1 ? "like" : "likes"}
        </p>
      </div>

      <div className="px-3 pb-2">
        <p className="text-sm text-gray-800 dark:text-zinc-200">
          <span className="font-medium">{post.username}</span> {post.caption}
        </p>
      </div>

      <div className="px-3 pb-2">
        <p className="text-xs text-gray-500 dark:text-zinc-400">{post.timestamp}</p>
      </div>

      {!showComments && comments.length > 0 && (
        <button
          type="button"
          className="px-3 pb-2 text-sm text-gray-500 hover:underline"
          onClick={() => setShowComments(true)}
        >
          View all {comments.length} {comments.length === 1 ? "comment" : "comments"}
        </button>
      )}

      {showComments && (
        <div className="px-3 pb-2 border-t border-gray-100 dark:border-zinc-800">
          <div className="py-2 space-y-1.5">
            {comments.length === 0 ? (
              <p className="text-xs text-gray-400">No comments yet. Be the first to comment!</p>
            ) : (
              comments.map((c) => (
                <p key={c.id} className="text-sm text-gray-800 dark:text-zinc-200">
                  <span className="font-medium">{c.username}</span> {c.text}
                </p>
              ))
            )}
          </div>
        </div>
      )}

      <form
        onSubmit={handleComment}
        className="flex items-center px-3 py-2 border-t border-gray-100 dark:border-zinc-800"
      >
        <input
          type="text"
          aria-label="Add a comment"
          placeholder="Add a comment..."
          className="flex-1 bg-transparent border-none outline-none text-sm text-gray-800 dark:text-zinc-100"
          value={commentText}
          onChange={(e) => setCommentText(e.target.value)}
          disabled={submittingComment}
        />
        {commentText.trim() && (
          <button
            type="submit"
            disabled={submittingComment}
            className="text-emerald-700 dark:text-emerald-400 font-semibold text-sm disabled:opacity-50"
          >
            Post
          </button>
        )}
      </form>
    </article>
  );
};

export const CreatePostButton = ({ onPostCreated }: { onPostCreated?: () => void }) => {
  const [showModal, setShowModal] = useState(false);

  return (
    <>
      <motion.button
        type="button"
        aria-label="Create new post"
        whileTap={{ scale: 0.9, rotate: -3 }}
        whileHover={{ scale: 1.08, rotate: 3 }}
        onClick={() => setShowModal(true)}
        className="fixed bottom-6 right-6 bg-[#012c18] text-white rounded-full p-4 shadow-lg hover:bg-[#024d2b] transition-all z-30"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="h-6 w-6"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
        </svg>
      </motion.button>

      <AnimatePresence>
        {showModal && (
          <CreatePostModal
            onClose={() => setShowModal(false)}
            onPostCreated={() => {
              setShowModal(false);
              onPostCreated?.();
            }}
          />
        )}
      </AnimatePresence>
    </>
  );
};

const CreatePostModal = ({
  onClose,
  onPostCreated,
}: {
  onClose: () => void;
  onPostCreated: () => void;
}) => {
  const [caption, setCaption] = useState("");
  const [mediaUrl, setMediaUrl] = useState("");
  const [nearbySpots, setNearbySpots] = useState<
    { name: string; id: string; distance?: number; latitude?: number; longitude?: number }[]
  >([]);
  const [selectedLocation, setSelectedLocation] = useState("");
  const [selectedCoords, setSelectedCoords] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [locLoading, setLocLoading] = useState(false);
  const [locError, setLocError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !submitting) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose, submitting]);

  const fetchNearbySpots = () => {
    setLocLoading(true);
    setLocError("");
    if (!navigator.geolocation) {
      setLocError("Geolocation not supported by your browser.");
      setLocLoading(false);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const res = await httpClient.post("/api/nearby-spots", {
            coordinates: {
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
            },
          });
          setNearbySpots(res.data.spots || []);
        } catch {
          setLocError("Failed to fetch nearby spots.");
        } finally {
          setLocLoading(false);
        }
      },
      () => {
        setLocError("Location access denied.");
        setLocLoading(false);
      }
    );
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!mediaUrl.trim()) {
      setSubmitError("Please provide an image URL.");
      return;
    }
    setSubmitError("");
    setSubmitting(true);
    try {
      await httpClient.post("/api/posts", {
        caption: caption.trim(),
        mediaUrl: mediaUrl.trim(),
        locationTag: selectedLocation.trim(),
        locationCoords: selectedCoords,
      });
      toast.success("Post shared!");
      onPostCreated();
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { error?: string } } };
      const msg = axiosErr.response?.data?.error || "Failed to create post.";
      setSubmitError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-post-modal-title"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <motion.div
        initial={{ scale: 0.9, y: 30, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.9, y: 30, opacity: 0 }}
        transition={{ type: "spring", bounce: 0.3 }}
        className="bg-white dark:bg-zinc-900 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl"
      >
        <div className="border-b border-gray-200 dark:border-zinc-800 p-4 flex items-center justify-between">
          <h3 id="create-post-modal-title" className="text-lg font-bold text-gray-900 dark:text-white">
            Create New Post
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1 hover:bg-gray-100 dark:hover:bg-zinc-800 rounded-full transition"
          >
            <X size={20} className="text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="p-4 space-y-4">
            {submitError && (
              <div role="alert" className="rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 px-3 py-2 text-xs text-red-700 dark:text-red-300">
                {submitError}
              </div>
            )}

            <div>
              <label htmlFor="create-post-url" className="block text-xs font-semibold text-gray-500 uppercase mb-1">
                Image URL *
              </label>
              <input
                id="create-post-url"
                type="url"
                required
                placeholder="https://example.com/trek-photo.jpg"
                className="w-full border border-gray-300 dark:border-zinc-700 dark:bg-zinc-800 rounded-lg px-4 py-3 focus:ring-2 focus:ring-[#012c18]/20 focus:border-[#012c18] outline-none transition text-sm"
                value={mediaUrl}
                onChange={(e) => setMediaUrl(e.target.value)}
              />
            </div>

            {mediaUrl && (
              <div className="rounded-lg overflow-hidden border border-gray-200 dark:border-zinc-700 h-40">
                <img
                  src={mediaUrl}
                  alt="Preview"
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = "/placeholder.svg";
                  }}
                />
              </div>
            )}

            <div>
              <label htmlFor="create-post-caption" className="block text-xs font-semibold text-gray-500 uppercase mb-1">
                Caption
              </label>
              <textarea
                id="create-post-caption"
                className="w-full border border-gray-300 dark:border-zinc-700 dark:bg-zinc-800 rounded-lg p-3 h-24 resize-none focus:ring-2 focus:ring-[#012c18]/20 focus:border-[#012c18] outline-none transition text-sm"
                placeholder="Write a caption..."
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="create-post-location" className="block text-xs font-semibold text-gray-500 uppercase">
                  Tag Location
                </label>
                <button
                  type="button"
                  onClick={fetchNearbySpots}
                  disabled={locLoading}
                  className="text-xs font-bold text-[#012c18] dark:text-emerald-400 hover:underline flex items-center gap-1 disabled:opacity-50"
                >
                  <MapPin size={12} /> {locLoading ? "Fetching..." : "Find Nearby Places"}
                </button>
              </div>
              {locError && <p className="text-red-500 text-xs mb-1">{locError}</p>}
              {nearbySpots.length > 0 ? (
                <select
                  id="create-post-location"
                  value={selectedLocation}
                  onChange={(e) => {
                    const name = e.target.value;
                    setSelectedLocation(name);
                    const match = nearbySpots.find((s) => s.name === name);
                    if (match && typeof match.latitude === "number" && typeof match.longitude === "number") {
                      setSelectedCoords({ latitude: match.latitude, longitude: match.longitude });
                    } else {
                      setSelectedCoords(null);
                    }
                  }}
                  className="w-full border border-gray-300 dark:border-zinc-700 dark:bg-zinc-800 rounded-lg px-4 py-3 text-sm focus:ring-2 focus:ring-[#012c18]/20 outline-none bg-white"
                >
                  <option value="">Select a location...</option>
                  {nearbySpots.map((spot) => (
                    <option key={spot.id} value={spot.name}>
                      {spot.name} {spot.distance ? `(${spot.distance} km away)` : ""}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id="create-post-location"
                  type="text"
                  placeholder="e.g. Kalsubai Peak, Maharashtra"
                  className="w-full border border-gray-300 dark:border-zinc-700 dark:bg-zinc-800 rounded-lg px-4 py-3 text-sm focus:ring-2 focus:ring-[#012c18]/20 outline-none"
                  value={selectedLocation}
                  onChange={(e) => setSelectedLocation(e.target.value)}
                />
              )}
            </div>
          </div>

          <div className="border-t border-gray-200 dark:border-zinc-800 p-4 flex justify-end space-x-2">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-5 py-2.5 border border-gray-300 dark:border-zinc-700 rounded-lg text-sm font-medium hover:bg-gray-50 dark:hover:bg-zinc-800 transition-colors"
            >
              Cancel
            </button>
            <motion.button
              whileTap={{ scale: 0.95 }}
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 bg-[#012c18] text-white rounded-lg text-sm font-bold hover:bg-[#024d2b] transition-colors disabled:opacity-60"
            >
              {submitting ? "Sharing..." : "Share Post"}
            </motion.button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
};
