import { Home, Search, PlusSquare, Compass, User } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface MobileNavbarProps {
  setShowUploadModal: (show: boolean) => void;
}

const MobileNavbar = ({ setShowUploadModal }: MobileNavbarProps) => {
  const navigate = useNavigate();

  return (
    <nav
      aria-label="Mobile quick navigation"
      className="fixed bottom-0 left-0 right-0 z-30 bg-white dark:bg-black border-t border-gray-200 dark:border-gray-800 py-3 px-4 md:hidden"
    >
      <div className="flex justify-between items-center">
        <button
          type="button"
          aria-label="Explore feed"
          onClick={() => navigate("/explore")}
          className="flex flex-col items-center p-1"
        >
          <Home className="w-6 h-6" />
        </button>
        <button
          type="button"
          aria-label="Browse treks"
          onClick={() => navigate("/treks")}
          className="flex flex-col items-center p-1"
        >
          <Search className="w-6 h-6" />
        </button>
        <button
          type="button"
          aria-label="Create post"
          className="flex flex-col items-center p-1"
          onClick={() => setShowUploadModal(true)}
        >
          <PlusSquare className="w-6 h-6" />
        </button>
        <button
          type="button"
          aria-label="Guide marketplace"
          onClick={() => navigate("/marketplace")}
          className="flex flex-col items-center p-1"
        >
          <Compass className="w-6 h-6" />
        </button>
        <button
          type="button"
          aria-label="Profile"
          onClick={() => navigate("/profile")}
          className="flex flex-col items-center p-1"
        >
          <User className="w-6 h-6" />
        </button>
      </div>
    </nav>
  );
};

export default MobileNavbar;
