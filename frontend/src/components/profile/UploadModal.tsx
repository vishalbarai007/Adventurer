import { useState, useRef, useEffect } from "react";
import { X, Upload, FileText, Image, Video, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import type { Post } from "@/types/posts";
import httpClient from "@/services/httpClient";

interface UploadModalProps {
  onClose: () => void;
  onUpload: (post: Post) => void;
  contentType: "blog" | "image" | "video";
}

const UploadModal = ({ onClose, onUpload, contentType }: UploadModalProps) => {
  const [title, setTitle] = useState("");
  const [caption, setCaption] = useState("");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !uploading) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose, uploading]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    if (file) {
      setError("");
      if (contentType === "video") {
        setPreviewUrl(URL.createObjectURL(file));
      } else {
        const reader = new FileReader();
        reader.onloadend = () => {
          setPreviewUrl(reader.result as string);
        };
        reader.readAsDataURL(file);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const file = fileInputRef.current?.files?.[0];
    if (!file) {
      setError("Please select a file to upload.");
      return;
    }

    setUploading(true);
    setUploadProgress(0);

    try {
      // 1. Upload media to Cloudinary via authenticated backend endpoint
      const formData = new FormData();
      formData.append("file", file);

      const uploadRes = await httpClient.post("/api/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            const percentCompleted = Math.round(
              (progressEvent.loaded * 100) / progressEvent.total
            );
            setUploadProgress(percentCompleted);
          }
        },
      });

      const finalImgUrl: string = uploadRes.data.url;
      const finalPublicId: string | null = uploadRes.data.public_id || null;

      // 2. Persist the post record to Firestore
      const postRes = await httpClient.post("/api/posts", {
        secure_url: finalImgUrl,
        public_id: finalPublicId,
        locationName: title.trim(),
        caption: caption.trim(),
        description: caption.trim(),
        contentType,
      });

      const createdId = postRes.data?.id || postRes.data?.postId || Date.now().toString();
      const newPost: Post = {
        id: createdId,
        imageUrl: finalImgUrl,
        title: title.trim(),
        caption: caption.trim(),
        likes: 0,
        comments: 0,
        contentType,
      };

      toast.success("Post published!");
      onUpload(newPost);
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { error?: string } } };
      const message = axiosErr.response?.data?.error || "Upload failed. Please try again.";
      setError(message);
      toast.error(message);
    } finally {
      setUploading(false);
    }
  };

  const getModalTitle = () => {
    switch (contentType) {
      case "blog":
        return "Create Blog Post";
      case "image":
        return "Upload Image";
      case "video":
        return "Upload Video";
      default:
        return "Create New Post";
    }
  };

  const getIcon = () => {
    switch (contentType) {
      case "blog":
        return <FileText className="w-6 h-6 text-blue-500" />;
      case "image":
        return <Image className="w-6 h-6 text-green-500" />;
      case "video":
        return <Video className="w-6 h-6 text-red-500" />;
      default:
        return <Upload className="w-6 h-6" />;
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-modal-title"
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !uploading) onClose();
      }}
    >
      <div className="bg-white dark:bg-gray-900 rounded-lg w-full max-w-md overflow-hidden shadow-2xl">
        <div className="flex justify-between items-center p-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center">
            {getIcon()}
            <h3 id="upload-modal-title" className="text-lg font-semibold ml-2">
              {getModalTitle()}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={uploading}
            aria-label="Close upload modal"
            className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4">
          {error && (
            <div className="mb-4 rounded-md bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 px-3 py-2 text-sm text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          <div className="mb-4">
            <label htmlFor="upload-title" className="block text-sm font-medium mb-1">
              Title / Location
            </label>
            <input
              id="upload-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full p-2 border border-gray-300 dark:border-gray-700 rounded-md bg-white dark:bg-gray-800"
              required
              disabled={uploading}
            />
          </div>

          <div className="mb-4">
            <label htmlFor="upload-caption" className="block text-sm font-medium mb-1">
              Caption
            </label>
            <textarea
              id="upload-caption"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              className="w-full p-2 border border-gray-300 dark:border-gray-700 rounded-md bg-white dark:bg-gray-800 min-h-20"
              required
              disabled={uploading}
            />
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium mb-1">
              {contentType === "blog"
                ? "Cover Image"
                : contentType === "video"
                ? "Video"
                : "Image"}
            </label>
            <div
              role="button"
              tabIndex={uploading ? -1 : 0}
              onKeyDown={(e) => {
                if ((e.key === "Enter" || e.key === " ") && !uploading) {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              className={`border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-md p-4 text-center ${
                uploading ? "cursor-not-allowed opacity-50" : "cursor-pointer"
              }`}
              onClick={() => !uploading && fileInputRef.current?.click()}
            >
              {previewUrl ? (
                <div className="relative">
                  {contentType === "video" ? (
                    <video
                      src={previewUrl}
                      controls
                      className="max-h-44 mx-auto rounded"
                    />
                  ) : (
                    <img
                      src={previewUrl}
                      alt="Selected preview"
                      className="max-h-40 mx-auto rounded"
                    />
                  )}
                  <p className="mt-2 text-sm text-gray-500">Click to change file</p>
                </div>
              ) : (
                <div className="py-4">
                  <Upload className="w-8 h-8 mx-auto text-gray-400" />
                  <p className="mt-2 text-sm text-gray-500">Click to select a file</p>
                </div>
              )}
              <input
                ref={fileInputRef}
                type="file"
                onChange={handleFileChange}
                accept={contentType === "video" ? "video/*" : "image/*"}
                className="hidden"
                disabled={uploading}
              />
            </div>
          </div>

          {uploading && (
            <div className="mb-4">
              <div className="flex justify-between mb-1">
                <span className="text-sm font-medium text-blue-700 dark:text-white">
                  Uploading...
                </span>
                <span className="text-sm font-medium text-blue-700 dark:text-white">
                  {uploadProgress}%
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2.5 dark:bg-gray-700">
                <div
                  className="bg-blue-600 h-2.5 rounded-full transition-all duration-300"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 mr-2 text-gray-600 dark:text-gray-400"
              disabled={uploading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 flex items-center justify-center min-w-[80px] disabled:opacity-60"
              disabled={uploading}
            >
              {uploading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Post"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default UploadModal;
