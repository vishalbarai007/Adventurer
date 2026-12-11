import React, { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FiMessageSquare, FiSend, FiClock, FiUser, FiCalendar, FiX } from "react-icons/fi";
import { useAuth } from "@/contexts/AuthContext";
import httpClient from "@/services/httpClient";

interface Comment {
  id: string;
  name: string;
  text: string;
  timestamp: string;
}

interface BlogModalProps {
  id: string;
  image: string;
  title: string;
  author: string;
  topic: string;
  description: string;
  date: string;
  comments?: Comment[];
  onClose: () => void;
  onAddComment?: (blogId: string, comment: Comment) => void;
}

const formatCommentDate = (ts?: string): string => {
  if (!ts) return "Just now";
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return "Recent";
  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const BlogModal: React.FC<BlogModalProps> = ({
  id,
  image,
  title,
  author,
  topic,
  description,
  date,
  comments = [],
  onClose,
  onAddComment,
}) => {
  const { user } = useAuth();
  const [isClosing, setIsClosing] = useState(false);
  const [localComments, setLocalComments] = useState<Comment[]>(comments);
  const [commentName, setCommentName] = useState("");
  const [commentText, setCommentText] = useState("");
  const [commenting, setCommenting] = useState(false);
  const [error, setError] = useState("");
  const closeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setLocalComments(comments);
  }, [comments]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    };
  }, []);

  const handleClose = useCallback(() => {
    setIsClosing(true);
    closeTimerRef.current = window.setTimeout(onClose, 250);
  }, [onClose]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleClose]);

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;

    const finalName = user ? user.name || user.email : commentName.trim();
    if (!finalName) {
      setError("Please provide a name to comment.");
      return;
    }

    setCommenting(true);
    setError("");

    try {
      const response = await httpClient.post<Comment>(
        `/blog/${encodeURIComponent(id)}/comment`,
        { name: finalName, text: commentText.trim() }
      );

      const newComment = response.data;
      setLocalComments((prev) => [...prev, newComment]);
      onAddComment?.(id, newComment);
      setCommentText("");
      if (!user) setCommentName("");
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { error?: string } } };
      setError(axiosErr.response?.data?.error || "Failed to post comment. Please try again.");
    } finally {
      setCommenting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="blog-modal-title"
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex justify-center items-center z-50 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <AnimatePresence>
        {!isClosing && (
          <motion.div
            className="bg-white w-full max-w-4xl max-h-[90vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden relative"
            initial={{ scale: 0.92, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.92, opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            <button
              type="button"
              aria-label="Close article"
              className="absolute top-4 right-4 p-2 rounded-full bg-white/90 hover:bg-white text-gray-700 hover:text-black shadow-md border z-10 transition duration-200"
              onClick={handleClose}
            >
              <FiX size={20} />
            </button>

            <div className="flex-1 overflow-y-auto p-6 md:p-8">
              <div className="w-full h-64 md:h-96 rounded-xl overflow-hidden mb-6 shadow-sm">
                <img
                  src={image || "/placeholder.svg"}
                  alt={title}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="mb-6">
                <span className="inline-block bg-green-700 text-white text-xs font-semibold px-3 py-1 rounded-full mb-3 uppercase tracking-wider">
                  {topic}
                </span>
                <h2 id="blog-modal-title" className="text-2xl md:text-3xl font-bold text-gray-800 mb-3">
                  {title}
                </h2>
                <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500">
                  <span className="flex items-center gap-1">
                    <FiUser className="text-green-600" />
                    <strong>Author:</strong> {author}
                  </span>
                  <span className="flex items-center gap-1">
                    <FiCalendar className="text-green-600" />
                    <strong>Date:</strong> {date}
                  </span>
                </div>
              </div>

              <div className="text-gray-700 text-base leading-relaxed mb-8 border-b pb-8 whitespace-pre-wrap">
                {description}
              </div>

              <div className="mt-8">
                <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2 mb-6">
                  <FiMessageSquare className="text-green-600" />
                  Comments ({localComments.length})
                </h3>

                <form
                  onSubmit={handleCommentSubmit}
                  className="bg-gray-50 p-4 rounded-xl border border-gray-100 mb-8"
                >
                  <p className="text-sm font-medium text-gray-600 mb-3">
                    {user ? (
                      <span className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-green-500" />
                        Commenting as{" "}
                        <strong className="text-green-700">{user.name || user.email}</strong>
                      </span>
                    ) : (
                      "Post a comment as Guest"
                    )}
                  </p>
                  <div className="space-y-3">
                    {!user && (
                      <input
                        type="text"
                        aria-label="Your name"
                        placeholder="Your Name *"
                        required
                        value={commentName}
                        onChange={(e) => setCommentName(e.target.value)}
                        className="w-full px-4 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 bg-white text-gray-900"
                      />
                    )}
                    <textarea
                      aria-label="Comment text"
                      placeholder="Share your thoughts..."
                      required
                      rows={3}
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      className="w-full px-4 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 bg-white text-gray-900"
                    />

                    {error && (
                      <p role="alert" className="text-red-600 text-xs mt-1">
                        {error}
                      </p>
                    )}

                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={commenting}
                        className="bg-green-600 hover:bg-green-700 text-white px-5 py-2 rounded-lg text-sm font-medium transition duration-200 flex items-center gap-1.5 disabled:opacity-50"
                      >
                        {commenting ? (
                          "Posting..."
                        ) : (
                          <>
                            <FiSend size={14} />
                            Post Comment
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </form>

                {localComments.length === 0 ? (
                  <div className="text-center py-8 text-gray-500 text-sm bg-gray-50 rounded-xl border border-dashed">
                    No comments yet. Be the first to share your thoughts!
                  </div>
                ) : (
                  <div className="space-y-4">
                    {localComments.map((comment) => {
                      const safeName = comment.name?.trim() || "Guest";
                      return (
                        <div
                          key={comment.id}
                          className="flex gap-3 p-4 bg-white rounded-xl border border-gray-100 shadow-sm"
                        >
                          <div className="w-10 h-10 rounded-full bg-green-100 text-green-700 flex items-center justify-center font-bold text-lg flex-shrink-0 uppercase">
                            {safeName.charAt(0)}
                          </div>
                          <div className="flex-grow">
                            <div className="flex justify-between items-baseline mb-1 gap-2">
                              <h4 className="font-semibold text-gray-800 text-sm">{safeName}</h4>
                              <span className="text-xs text-gray-400 flex items-center gap-1">
                                <FiClock size={12} />
                                {formatCommentDate(comment.timestamp)}
                              </span>
                            </div>
                            <p className="text-gray-600 text-sm whitespace-pre-wrap">
                              {comment.text}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default BlogModal;
