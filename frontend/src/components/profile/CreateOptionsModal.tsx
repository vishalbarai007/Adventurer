import { useEffect } from "react";
import { FileText, Image, Video, X } from "lucide-react";

type ContentType = "blog" | "image" | "video";

interface CreateOptionsModalProps {
  onClose: () => void;
  onOptionSelect: (option: ContentType) => void;
}

const CreateOptionsModal = ({ onClose, onOptionSelect }: CreateOptionsModalProps) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-options-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white dark:bg-gray-900 rounded-xl w-80 max-w-full overflow-hidden shadow-2xl">
        <div className="flex justify-between items-center p-4 border-b border-gray-200 dark:border-gray-700">
          <h3 id="create-options-title" className="text-lg font-semibold">
            Create New
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close create options"
            className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-4">
          <button
            type="button"
            className="flex items-center w-full p-3 mb-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-800"
            onClick={() => onOptionSelect("blog")}
          >
            <FileText className="w-6 h-6 mr-3 text-blue-500" />
            <span className="font-medium">Blog</span>
          </button>

          <button
            type="button"
            className="flex items-center w-full p-3 mb-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-800"
            onClick={() => onOptionSelect("image")}
          >
            <Image className="w-6 h-6 mr-3 text-green-500" />
            <span className="font-medium">Image</span>
          </button>

          <button
            type="button"
            className="flex items-center w-full p-3 rounded-md hover:bg-gray-100 dark:hover:bg-gray-800"
            onClick={() => onOptionSelect("video")}
          >
            <Video className="w-6 h-6 mr-3 text-red-500" />
            <span className="font-medium">Video</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default CreateOptionsModal;
