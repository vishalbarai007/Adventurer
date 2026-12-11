import { useMemo } from "react";
import { Settings, ChevronLeft, PlusSquare } from "lucide-react";
import type { ProfileData } from "@/types/posts";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "@/contexts/AuthContext";

interface ProfileHeaderProps {
  isMobile: boolean;
  onCreateClick: () => void;
  onCompleteProfileClick?: () => void;
  postsCount?: number;
}

const ProfileHeader = ({
  isMobile,
  onCreateClick,
  onCompleteProfileClick,
  postsCount,
}: ProfileHeaderProps) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const progressPercent = user?.onboardingProgress ?? 100;

  const profileData: ProfileData = useMemo(() => {
    const displayName = user?.name?.trim() || user?.email?.split("@")[0] || "Adventurer";
    const bioLines = user?.bio
      ? user.bio.split("\n").filter(Boolean)
      : [
          user?.role
            ? `${user.role.charAt(0).toUpperCase() + user.role.slice(1)} on Adventurer`
            : "Exploring trails & new horizons",
        ];

    return {
      username: displayName,
      fullName: user?.name?.trim() || displayName,
      bio: bioLines,
      postsCount: postsCount ?? 0,
      followersCount: 0,
      followingCount: 0,
      profilePicture:
        user?.profile_picture ||
        `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(displayName)}`,
      isVerified: Boolean(user?.organizationProfile?.isVerified),
      highlights: [
        {
          id: "1",
          imageUrl:
            "https://res.cloudinary.com/djk32h7rn/image/upload/q_auto,f_auto/v1778056616/adventurer_assets_migration/images/Winter3_yhneuh.jpg",
          title: "Winter Trails",
        },
        {
          id: "2",
          imageUrl:
            "https://images.unsplash.com/photo-1551632811-561732d1e306?auto=format&fit=crop&w=400&q=80",
          title: "Trekking",
        },
      ],
    };
  }, [user, postsCount]);

  const handleShareProfile = async () => {
    const shareUrl = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${profileData.fullName} on Adventurer`,
          url: shareUrl,
        });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success("Profile link copied!");
    } catch {
      toast.error("Could not copy profile link.");
    }
  };

  if (isMobile) {
    return (
      <div className="p-4 pt-14 pb-2">
        <div className="flex items-center mb-4">
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label="Go back"
            className="p-1 mr-2"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <h2 className="text-xl font-semibold flex-1 truncate">{profileData.username}</h2>
          <button
            type="button"
            aria-label="Create new post"
            className="p-1 mr-2"
            onClick={onCreateClick}
          >
            <PlusSquare className="w-6 h-6" />
          </button>

          {progressPercent < 100 && (
            <button
              type="button"
              onClick={onCompleteProfileClick}
              className="mr-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-[10px] font-bold px-2.5 py-1 rounded-full shadow-md transition whitespace-nowrap"
            >
              Finish update
            </button>
          )}

          <Link to="/settings" aria-label="Settings" className="p-1 inline-flex items-center">
            <Settings className="w-6 h-6" />
          </Link>
        </div>

        <div className="flex items-center mb-6">
          <div className="mr-6">
            <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-gray-300 dark:border-gray-700">
              <img
                src={profileData.profilePicture || "/placeholder.svg"}
                alt={profileData.username}
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="flex justify-between flex-1">
            <div className="text-center">
              <div className="font-semibold">{profileData.postsCount}</div>
              <div className="text-sm text-gray-500 dark:text-gray-400">Posts</div>
            </div>
            <div className="text-center">
              <div className="font-semibold">{profileData.followersCount}</div>
              <div className="text-sm text-gray-500 dark:text-gray-400">Followers</div>
            </div>
            <div className="text-center">
              <div className="font-semibold">{profileData.followingCount}</div>
              <div className="text-sm text-gray-500 dark:text-gray-400">Following</div>
            </div>
          </div>
        </div>

        <div className="mb-4">
          <h1 className="font-semibold">{profileData.fullName}</h1>
          {profileData.bio.map((line, index) => (
            <p key={index} className="text-sm text-zinc-600 dark:text-zinc-300">
              {line}
            </p>
          ))}
        </div>

        <div className="flex gap-2 mb-6">
          <Link
            to="/settings"
            className="flex-1 text-center bg-gray-200 dark:bg-gray-800 py-1.5 rounded-md font-semibold"
          >
            Edit Profile
          </Link>
          <button
            type="button"
            onClick={handleShareProfile}
            className="flex-1 bg-gray-200 dark:bg-gray-800 py-1.5 rounded-md font-semibold"
          >
            Share Profile
          </button>
        </div>

        <div className="flex overflow-x-auto gap-4 pb-4">
          {profileData.highlights.map((highlight) => (
            <div key={highlight.id} className="flex flex-col items-center shrink-0">
              <div className="w-16 h-16 rounded-full overflow-hidden border border-gray-300 dark:border-gray-700 mb-1">
                <img
                  src={highlight.imageUrl || "/placeholder.svg"}
                  alt={highlight.title}
                  className="w-full h-full object-cover"
                />
              </div>
              <span className="text-xs">{highlight.title}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-10 border-b-2 border-[#012c18] dark:border-gray-800">
      <div className="flex">
        <div className="mr-12">
          <div className="w-36 h-36 rounded-full overflow-hidden border-2 border-gray-300 dark:border-gray-700">
            <img
              src={profileData.profilePicture || "/placeholder.svg"}
              alt={profileData.username}
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-2 mb-4">
            <h1 className="text-xl font-normal mr-2">{profileData.username}</h1>
            <Link
              to="/settings"
              className="bg-gray-200 dark:bg-gray-800 px-4 py-1.5 rounded-md font-semibold inline-flex items-center"
            >
              Edit profile
            </Link>
            <button
              type="button"
              className="bg-gray-200 dark:bg-gray-800 px-4 py-1.5 rounded-md font-semibold flex items-center"
              onClick={onCreateClick}
            >
              <PlusSquare className="w-5 h-5 mr-1" />
              Create
            </button>
            <button
              type="button"
              onClick={handleShareProfile}
              className="bg-gray-200 dark:bg-gray-800 px-4 py-1.5 rounded-md font-semibold"
            >
              Share
            </button>

            <Link
              to="/settings"
              aria-label="Open settings"
              className="p-1 inline-flex items-center"
            >
              <Settings className="w-6 h-6" />
            </Link>

            {progressPercent < 100 && (
              <button
                type="button"
                onClick={onCompleteProfileClick}
                className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-bold px-3.5 py-1.5 rounded-full shadow-md transition whitespace-nowrap"
              >
                Finish update
              </button>
            )}
          </div>

          <div className="flex mb-4">
            <div className="mr-8">
              <span className="font-semibold">{profileData.postsCount}</span> posts
            </div>
            <div className="mr-8">
              <span className="font-semibold">{profileData.followersCount}</span> followers
            </div>
            <div>
              <span className="font-semibold">{profileData.followingCount}</span> following
            </div>
          </div>

          <div>
            <h2 className="font-semibold">{profileData.fullName}</h2>
            {profileData.bio.map((line, index) => (
              <p key={index} className="text-sm text-zinc-600 dark:text-zinc-300">
                {line}
              </p>
            ))}
          </div>
        </div>
      </div>

      <div className="flex mt-8 gap-8">
        {profileData.highlights.map((highlight) => (
          <div key={highlight.id} className="flex flex-col items-center">
            <div className="w-20 h-20 rounded-full overflow-hidden border border-gray-300 dark:border-gray-700 mb-1">
              <img
                src={highlight.imageUrl || "/placeholder.svg"}
                alt={highlight.title}
                className="w-full h-full object-cover"
              />
            </div>
            <span className="text-xs">{highlight.title}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ProfileHeader;
