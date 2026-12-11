import React, { useState } from "react";
import { Bell, MessageCircle, Search } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { UserTimelineModal } from "@/components/post-login/timeline/UserTimelineModal";
import { useAuth } from "@/contexts/AuthContext";

type HeaderProps = {
  placeholderText?: string;
  onSearchChange?: (query: string) => void;
};

const PostHeader: React.FC<HeaderProps> = ({
  placeholderText = "Search posts or destinations...",
  onSearchChange,
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [showNotifications, setShowNotifications] = useState(false);
  const navigate = useNavigate();
  const { user } = useAuth();

  const navLinks = [
    { name: "Timelines", href: "#", isModal: true },
    { name: "Discover", href: "/destinations/trekking" },
    { name: "Guides Marketplace", href: "/marketplace" },
  ];

  const recentActivity = Array.isArray(user?.activity) ? user.activity.slice(0, 5) : [];

  const handleSearchInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setSearchTerm(val);
    onSearchChange?.(val);
  };

  return (
    <div className="flex flex-col px-4 pt-16 pb-4 md:px-8 md:pt-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        {/* Left Section */}
        <div className="flex flex-wrap items-center gap-4 lg:gap-8">
          <nav className="flex flex-wrap items-center gap-2 sm:gap-4" aria-label="Explore quick links">
            {navLinks.map(({ name, href, isModal }) => {
              if (isModal) {
                return (
                  <div key={name} className="flex">
                    <UserTimelineModal />
                  </div>
                );
              }
              return (
                <Link
                  key={name}
                  to={href}
                  className="flex items-center px-3 py-2 text-sm font-semibold text-[#012c18] dark:text-zinc-100 hover:text-[#012c18]/80 dark:hover:text-emerald-300 transition-all duration-200"
                >
                  {name}
                </Link>
              );
            })}
          </nav>

          {/* Search Input */}
          <div className="relative w-full sm:w-auto">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#012c18]/60 dark:text-zinc-400" />
            <input
              type="search"
              value={searchTerm}
              onChange={handleSearchInput}
              aria-label="Search posts or destinations"
              className="h-10 w-full sm:w-[260px] lg:w-[300px] rounded-full bg-[#012c18]/10 dark:bg-white/10 pl-10 pr-4 text-sm text-[#012c18] dark:text-white placeholder-[#012c18]/60 dark:placeholder-zinc-400 outline-none focus:ring-2 focus:ring-[#012c18]/40"
              placeholder={placeholderText}
            />
          </div>
        </div>

        {/* Right Section */}
        <div className="relative flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate("/chat")}
            aria-label="Open messages"
            className="rounded-full bg-[#012c18] p-2 text-white hover:bg-[#012c18]/80 transition-colors"
          >
            <MessageCircle className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => setShowNotifications((prev) => !prev)}
            aria-label="Toggle notifications"
            aria-expanded={showNotifications}
            className="relative rounded-full bg-[#012c18] p-2 text-white hover:bg-[#012c18]/80 transition-colors"
          >
            <Bell className="h-5 w-5" />
            {recentActivity.length > 0 && (
              <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-amber-400" />
            )}
          </button>

          {showNotifications && (
            <div
              role="region"
              aria-label="Recent notifications"
              className="absolute right-0 top-12 z-40 w-72 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-4 shadow-xl"
            >
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#012c18] dark:text-white">Activity</h3>
                <button
                  type="button"
                  onClick={() => setShowNotifications(false)}
                  className="text-xs text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
                >
                  Close
                </button>
              </div>
              {recentActivity.length === 0 ? (
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  No recent notifications yet.
                </p>
              ) : (
                <ul className="space-y-2 max-h-60 overflow-y-auto">
                  {recentActivity.map((act, idx) => (
                    <li
                      key={String(act.bookingId || idx)}
                      className="rounded-lg bg-zinc-50 dark:bg-zinc-800 p-2 text-xs text-zinc-700 dark:text-zinc-300"
                    >
                      <p className="font-semibold">{String(act.trekLocation || "Booking Update")}</p>
                      <p className="text-zinc-500 dark:text-zinc-400">
                        Status: {String(act.escrowStatus || "Updated")}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PostHeader;
