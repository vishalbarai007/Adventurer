import { useState, useEffect } from "react";
import {
  Home,
  Compass,
  FileText,
  Menu,
  X,
  History,
  MessageSquare,
  MapPin,
  Bot,
  Settings,
  LogOut,
  CloudSun,
  Briefcase,
  Mountain,
  Users,
} from "lucide-react";
import { NavLink, useNavigate } from "react-router-dom";
import UserTimelineModal from "@/components/post-login/timeline/UserTimelineModal";
import { useAuth } from "@/contexts/AuthContext";

type SidebarProps = {
  logoUrl?: string;
};

interface SidebarItem {
  name: string;
  icon: React.ComponentType<{ className?: string }>;
  href: string;
  isModal?: boolean;
  roles?: string[];
}

const Sidebar: React.FC<SidebarProps> = ({
  logoUrl = "https://res.cloudinary.com/djk32h7rn/image/upload/q_auto,f_auto/v1778055972/adventurer_assets_migration/images/Faviconrans_r8yzq5.png",
}) => {
  const [isOpen, setIsOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const checkIfMobile = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      setIsOpen(!mobile);
    };
    checkIfMobile();
    window.addEventListener("resize", checkIfMobile);
    return () => window.removeEventListener("resize", checkIfMobile);
  }, []);

  const toggleSidebar = () => setIsOpen((prev) => !prev);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      navigate("/login", { replace: true });
    } finally {
      setLoggingOut(false);
    }
  };

  const menuItems: SidebarItem[] = [
    { name: "Explore", icon: Compass, href: "/explore" },
    { name: "Profile", icon: Home, href: "/profile" },
    { name: "My Chats", icon: MessageSquare, href: "/chat" },
    {
      name: "Partner Dashboard",
      icon: Briefcase,
      href: "/dashboard",
      roles: ["organizer", "guide"],
    },
    { name: "Book Trips", icon: Mountain, href: "/treks" },
    { name: "Guides Marketplace", icon: Users, href: "/marketplace" },
    { name: "Nearby Map", icon: MapPin, href: "/map" },
    { name: "Ask Trekky!", icon: Bot, href: "/assistant" },
    { name: "Blogs", icon: FileText, href: "/blogs" },
    { name: "My Timeline", icon: History, href: "#", isModal: true },
    {
      name: "Weather Report",
      icon: CloudSun,
      href: "https://weather-forecasts-wheat.vercel.app/",
    },
    { name: "Settings", icon: Settings, href: "/settings" },
  ];

  const visibleItems = menuItems.filter(
    (item) => !item.roles || (user?.role && item.roles.includes(user.role))
  );

  return (
    <>
      {/* Toggle button — visible only on mobile */}
      <button
        type="button"
        onClick={toggleSidebar}
        className={`fixed top-4 z-[60] flex items-center justify-center rounded-full bg-[#012c18] p-2.5 text-white shadow-lg transition-all duration-300 md:hidden ${
          isOpen ? "left-[255px]" : "left-4"
        }`}
        aria-label="Toggle sidebar"
      >
        {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>

      {/* Backdrop overlay — visible on mobile when open */}
      {isOpen && isMobile && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm transition-opacity duration-300 md:hidden"
          onClick={toggleSidebar}
        />
      )}

      {/* Sidebar panel */}
      <aside
        aria-label="Primary Sidebar"
        className={`fixed md:relative top-0 left-0 z-50 h-full w-[270px] flex-shrink-0 transform transition-transform duration-300 ease-in-out md:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        } border-r-2 border-[#012c18]/20 dark:border-white/10 bg-[#edf2f7] dark:bg-[#0f1a13] text-[#012c18] dark:text-zinc-100 shadow-2xl md:shadow-none`}
      >
        <div className="flex h-full flex-col overflow-y-auto custom-scrollbar p-6">
          {/* Logo */}
          <div className="mb-6 flex-shrink-0">
            <img
              src={logoUrl || "/placeholder.svg"}
              alt="Adventurer Logo"
              width={100}
              height={40}
              className="w-full rounded-2xl"
            />
          </div>

          {/* Navigation */}
          <nav className="flex-1" aria-label="Post-login navigation">
            <div className="mb-4 text-xs font-extrabold uppercase tracking-widest text-[#012c18]/50 dark:text-zinc-400">
              Menu
            </div>
            <div className="space-y-1">
              {visibleItems.map((item) => {
                const { name, icon: Icon, href, isModal } = item;

                if (isModal) {
                  return (
                    <div
                      key={name}
                      className="flex w-full"
                      onClick={() => isMobile && setIsOpen(false)}
                    >
                      <UserTimelineModal />
                    </div>
                  );
                }

                const isExternal = href.startsWith("http");

                if (isExternal) {
                  return (
                    <a
                      key={name}
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-[#012c18]/80 dark:text-zinc-300 transition-all duration-200 hover:bg-[#012c18]/10 dark:hover:bg-white/10 hover:translate-x-1 active:scale-[0.98]"
                      onClick={() => isMobile && setIsOpen(false)}
                    >
                      <Icon className="h-5 w-5 flex-shrink-0" />
                      <span>{name}</span>
                    </a>
                  );
                }

                return (
                  <NavLink
                    key={name}
                    to={href}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition-all duration-200 hover:bg-[#012c18]/10 dark:hover:bg-white/10 hover:translate-x-1 active:scale-[0.98] ${
                        isActive
                          ? "bg-[#012c18]/15 dark:bg-emerald-500/20 text-[#012c18] dark:text-emerald-300 border-l-4 border-[#012c18] dark:border-emerald-400 pl-3"
                          : "text-[#012c18]/80 dark:text-zinc-300 hover:text-[#012c18] dark:hover:text-white"
                      }`
                    }
                    onClick={() => isMobile && setIsOpen(false)}
                  >
                    <Icon className="h-5 w-5 flex-shrink-0" />
                    <span>{name}</span>
                  </NavLink>
                );
              })}
            </div>
          </nav>

          {/* Bottom section with Logout */}
          <div className="mt-auto flex-shrink-0 border-t border-[#012c18]/10 dark:border-white/10 pt-4 space-y-3">
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-semibold text-red-700 dark:text-red-400 transition-colors hover:bg-red-500/10 disabled:opacity-60"
            >
              <LogOut className="h-5 w-5 flex-shrink-0" />
              <span>{loggingOut ? "Logging out..." : "Log Out"}</span>
            </button>
            <p className="text-xs text-[#012c18]/40 dark:text-zinc-500 text-center">
              © {new Date().getFullYear()} Adventurer
            </p>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
