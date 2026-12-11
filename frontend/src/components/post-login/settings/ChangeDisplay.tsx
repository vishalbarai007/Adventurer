import type React from "react";
import { useState, useEffect } from "react";
import { Upload } from "lucide-react";
import toast from "react-hot-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useBackgroundStore } from "@/contexts/background-store";

interface ChangeDisplayModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const presetBackgrounds = [
  {
    id: 1,
    name: "Summer",
    url: "https://res.cloudinary.com/djk32h7rn/image/upload/q_auto,f_auto/v1778056280/adventurer_assets_migration/images/Summer1_e0gbfd.jpg",
  },
  {
    id: 2,
    name: "Autumn",
    url: "https://res.cloudinary.com/djk32h7rn/image/upload/q_auto,f_auto/v1778056383/adventurer_assets_migration/images/Autumn1_tfgfiu.jpg",
  },
  {
    id: 3,
    name: "Winter",
    url: "https://res.cloudinary.com/djk32h7rn/image/upload/q_auto,f_auto/v1778056314/adventurer_assets_migration/images/Winter1_uufysj.jpg",
  },
  {
    id: 4,
    name: "Spring",
    url: "https://res.cloudinary.com/djk32h7rn/image/upload/q_auto,f_auto/v1778056439/adventurer_assets_migration/images/Spring1_tvbmkx.jpg",
  },
  {
    id: 5,
    name: "Beach",
    url: "https://res.cloudinary.com/djk32h7rn/image/upload/q_auto,f_auto/v1778056266/adventurer_assets_migration/images/Alibaug_g2q8ci.png",
  },
  {
    id: 6,
    name: "Mountains",
    url: "https://res.cloudinary.com/djk32h7rn/image/upload/q_auto,f_auto/v1778056331/adventurer_assets_migration/images/Sahyadri_k5aodp.png",
  },
];

export default function ChangeDisplayModal({ isOpen, onClose }: ChangeDisplayModalProps) {
  const { setBackground, currentBackground } = useBackgroundStore();
  const [selectedBackground, setSelectedBackground] = useState<string>(currentBackground);
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setSelectedBackground(currentBackground);
    }
  }, [isOpen, currentBackground]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    // Cap at 1.5MB so localStorage persisted store never hits QuotaExceededError
    if (file.size > 1.5 * 1024 * 1024) {
      toast.error("Please choose a background image smaller than 1.5 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      setUploadedImage(result);
      setSelectedBackground(result);
    };
    reader.readAsDataURL(file);
  };

  const handleSave = () => {
    try {
      setBackground(selectedBackground);
      toast.success("Background updated!");
      onClose();
    } catch {
      toast.error("Image is too large to save locally. Try a smaller image or preset.");
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold">Change Display Background</DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="presets" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="presets">Preset Backgrounds</TabsTrigger>
            <TabsTrigger value="upload">Upload Image</TabsTrigger>
          </TabsList>

          <TabsContent value="presets" className="mt-4">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {presetBackgrounds.map((bg) => (
                <button
                  type="button"
                  key={bg.id}
                  className={`relative aspect-video rounded-md overflow-hidden cursor-pointer border-2 text-left ${
                    selectedBackground === bg.url ? "border-emerald-600" : "border-transparent"
                  }`}
                  onClick={() => setSelectedBackground(bg.url)}
                >
                  <img
                    src={bg.url || "/placeholder.svg"}
                    alt={bg.name}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-black/25 flex items-end">
                    <span className="text-white text-sm p-2 font-medium">{bg.name}</span>
                  </div>
                </button>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="upload" className="mt-4">
            <div className="flex flex-col items-center justify-center gap-4">
              <div className="w-full aspect-video bg-gray-100 dark:bg-zinc-800 rounded-md flex items-center justify-center overflow-hidden">
                {uploadedImage ? (
                  <img
                    src={uploadedImage || "/placeholder.svg"}
                    alt="Uploaded background"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="text-center p-6">
                    <Upload className="h-12 w-12 mx-auto text-gray-400" />
                    <p className="mt-2 text-sm text-gray-500">
                      Upload an image to use as background (max 1.5 MB)
                    </p>
                  </div>
                )}
              </div>

              <label className="w-full">
                <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                <div className="w-full py-2 px-4 bg-emerald-700 text-white rounded-md hover:bg-emerald-800 transition-colors text-center cursor-pointer text-sm font-semibold">
                  Choose Image
                </div>
              </label>
            </div>
          </TabsContent>
        </Tabs>

        <div className="flex justify-end gap-2 mt-4">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-gray-300 dark:border-zinc-700 rounded-md hover:bg-gray-50 dark:hover:bg-zinc-800 transition-colors text-sm"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-4 py-2 bg-emerald-700 text-white rounded-md hover:bg-emerald-800 transition-colors text-sm font-semibold"
          >
            Save Changes
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
