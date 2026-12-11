import React, { useState, useEffect } from "react";
import {
  Settings,
  Image,
  User,
  Shield,
  HelpCircle,
  Upload,
  Bell,
  Instagram,
  Sun,
  Moon,
  Monitor,
  LogOut,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import ChangeDisplayModal from "@/components/post-login/settings/ChangeDisplay";
import LanguageSwitcher from "@/components/common/LanguageSwitcher";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import httpClient from "@/services/httpClient";
import toast from "react-hot-toast";
import { FaInstagram } from "react-icons/fa";
import { useSEO } from "@/hooks/useSEO";

type SettingsSection = "profile" | "display" | "social" | "general" | "privacy" | "help";

export default function SettingsPage() {
  useSEO({
    title: "Settings",
    description: "Manage your Adventurer profile, display theme, social links, and preferences.",
  });

  const { user, checkAuth, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();

  const [isDisplayModalOpen, setIsDisplayModalOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<SettingsSection>("profile");

  // Profile fields (controlled)
  const [fullName, setFullName] = useState(user?.name || "");
  const [bio, setBio] = useState(user?.bio || "");
  const [profilePhoto, setProfilePhoto] = useState<string | null>(user?.profile_picture || null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [selectedAvatar, setSelectedAvatar] = useState<number | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  // Social link
  const [instagramInput, setInstagramInput] = useState("");

  // General preferences (persisted in localStorage)
  const [notificationSettings, setNotificationSettings] = useState(() => {
    try {
      const saved = localStorage.getItem("adventurer_notifications");
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return {
      emailNotifications: true,
      pushNotifications: false,
      marketingEmails: true,
      activityDigest: false,
    };
  });
  const [timeZone, setTimeZone] = useState(() => localStorage.getItem("adventurer_timezone") || "IST");
  const [autoLogout, setAutoLogout] = useState(
    () => localStorage.getItem("adventurer_autologout") || "60"
  );

  // Upgraded DiceBear v7 URLs (v4 avatars.dicebear.com was shut down)
  const avatars = [
    "https://api.dicebear.com/7.x/bottts/svg?seed=TrekBot",
    "https://api.dicebear.com/7.x/identicon/svg?seed=PeakTrail",
    "https://api.dicebear.com/7.x/adventurer/svg?seed=TigerBot",
    "https://api.dicebear.com/7.x/lorelei/svg?seed=FoxMage",
    "https://api.dicebear.com/7.x/pixel-art/svg?seed=CyberCat",
    "https://api.dicebear.com/7.x/big-ears-neutral/svg?seed=MonkeyMind",
  ];

  useEffect(() => {
    if (user) {
      setFullName(user.name || "");
      setBio(user.bio || "");
      if (user.profile_picture) {
        setProfilePhoto(user.profile_picture);
      }
      if (user.socialLinks?.instagramProfileUrl) {
        setInstagramInput(user.socialLinks.instagramProfileUrl);
      }
    }
  }, [user]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Please select an image smaller than 5MB.");
      return;
    }
    setSelectedFile(file);
    const reader = new FileReader();
    reader.onload = (e) => {
      setProfilePhoto(e.target?.result as string | null);
      setSelectedAvatar(null);
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Please select an image smaller than 5MB.");
      return;
    }
    setSelectedFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => {
      if (typeof ev.target?.result === "string") {
        setProfilePhoto(ev.target.result);
      }
      setSelectedAvatar(null);
    };
    reader.readAsDataURL(file);
  };

  const handleAvatarSelect = (index: number) => {
    setSelectedAvatar(index);
    setSelectedFile(null);
    setProfilePhoto(avatars[index]);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      toast.loading("Saving profile...", { id: "profile-save" });
      let uploadedPhotoUrl = selectedAvatar !== null ? avatars[selectedAvatar] : profilePhoto;

      if (selectedFile) {
        const formData = new FormData();
        formData.append("file", selectedFile);
        const uploadRes = await httpClient.post("/api/upload", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        uploadedPhotoUrl = uploadRes.data.url;
        setSelectedFile(null);
      }

      const payload: Record<string, unknown> = {
        name: fullName.trim(),
        bio: bio.trim(),
      };
      if (uploadedPhotoUrl && !uploadedPhotoUrl.startsWith("data:")) {
        payload.profile_picture = uploadedPhotoUrl;
      }

      await httpClient.put("/api/user/profile", payload);
      await checkAuth();
      toast.success("Profile updated successfully!", { id: "profile-save" });
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { error?: string } } };
      toast.error(axiosErr.response?.data?.error || "Failed to update profile.", {
        id: "profile-save",
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveGeneral = () => {
    try {
      localStorage.setItem("adventurer_notifications", JSON.stringify(notificationSettings));
      localStorage.setItem("adventurer_timezone", timeZone);
      localStorage.setItem("adventurer_autologout", autoLogout);
      toast.success("General preferences saved!");
    } catch {
      toast.error("Failed to save preferences.");
    }
  };

  const toggleNotificationSetting = (setting: keyof typeof notificationSettings) => {
    setNotificationSettings((prev: typeof notificationSettings) => ({
      ...prev,
      [setting]: !prev[setting],
    }));
  };

  const handleSaveInstagram = async () => {
    if (!instagramInput.trim()) {
      toast.error("Please enter a link or username.");
      return;
    }

    const input = instagramInput.trim();
    let username = "";

    const regex = /^(https?:\/\/)?(www\.)?instagram\.com\/([a-zA-Z0-9_.]+)\/?/;
    const match = input.match(regex);

    if (match) {
      username = match[3];
    } else if (/^[a-zA-Z0-9_.]+$/.test(input)) {
      username = input;
    } else {
      toast.error("Please enter a valid Instagram URL or username.");
      return;
    }

    const profileUrl = `https://www.instagram.com/${username}/`;

    try {
      toast.loading("Saving social links...", { id: "social" });
      await httpClient.put("/api/user/profile", {
        socialLinks: {
          instagramUsername: username,
          instagramProfileUrl: profileUrl,
          isInstagramLinked: true,
        },
      });
      await checkAuth();
      toast.success("Instagram successfully linked!", { id: "social" });
    } catch (e: unknown) {
      const axiosErr = e as { response?: { data?: { error?: string } } };
      toast.error(axiosErr.response?.data?.error || "Failed to update social links.", {
        id: "social",
      });
    }
  };

  const handleDisconnectInstagram = async () => {
    try {
      toast.loading("Disconnecting Instagram...", { id: "social" });
      await httpClient.put("/api/user/profile", {
        socialLinks: {
          instagramUsername: null,
          instagramProfileUrl: null,
          isInstagramLinked: false,
        },
      });
      setInstagramInput("");
      await checkAuth();
      toast.success("Instagram disconnected.", { id: "social" });
    } catch (e: unknown) {
      const axiosErr = e as { response?: { data?: { error?: string } } };
      toast.error(axiosErr.response?.data?.error || "Failed to disconnect.", { id: "social" });
    }
  };

  const navItems: { id: SettingsSection; label: string; icon: React.ReactNode }[] = [
    { id: "profile", label: "Profile", icon: <User className="h-4 w-4" /> },
    { id: "display", label: "Display & Theme", icon: <Image className="h-4 w-4" /> },
    {
      id: "social",
      label: "Social Links",
      icon: <FaInstagram className="h-4 w-4 text-pink-600" />,
    },
    { id: "general", label: "General", icon: <Bell className="h-4 w-4" /> },
    { id: "privacy", label: "Privacy & Security", icon: <Shield className="h-4 w-4" /> },
    { id: "help", label: "Help & Support", icon: <HelpCircle className="h-4 w-4" /> },
  ];

  return (
    <div className="min-h-screen bg-white dark:bg-[#0c130e] text-zinc-900 dark:text-zinc-100 p-4 pt-16 md:p-8">
      <h1 className="text-2xl font-bold mb-6 flex items-center gap-2">
        <Settings className="h-6 w-6" />
        Settings
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 max-w-6xl">
        {/* Sidebar Menu */}
        <div className="lg:col-span-1">
          <div className="bg-gray-50 dark:bg-[#121c15] rounded-xl p-3 border border-gray-200 dark:border-zinc-800">
            <nav aria-label="Settings sections" className="space-y-1">
              {navItems.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => setActiveSection(item.id)}
                  className={`w-full text-left p-2.5 rounded-lg flex items-center gap-2.5 text-sm transition-colors ${
                    activeSection === item.id
                      ? "bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300 font-semibold"
                      : "hover:bg-gray-100 dark:hover:bg-zinc-800 text-gray-700 dark:text-zinc-300"
                  }`}
                >
                  {item.icon}
                  {item.label}
                </button>
              ))}
            </nav>
          </div>
        </div>

        {/* Section Content */}
        <div className="lg:col-span-3">
          {activeSection === "profile" && (
            <form
              onSubmit={handleSaveProfile}
              className="bg-gray-50 dark:bg-[#121c15] rounded-xl p-6 border border-gray-200 dark:border-zinc-800"
            >
              <h2 className="text-xl font-semibold mb-4">Profile Settings</h2>

              <div className="mb-6">
                <h3 className="text-base font-medium mb-3">Profile Photo</h3>
                <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
                  <div className="flex-shrink-0">
                    <div className="w-28 h-28 rounded-full bg-gray-200 dark:bg-zinc-800 flex items-center justify-center overflow-hidden border-2 border-gray-300 dark:border-zinc-700">
                      {profilePhoto ? (
                        <img
                          src={profilePhoto}
                          alt="Profile"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <User className="w-12 h-12 text-gray-400" />
                      )}
                    </div>
                  </div>

                  <div className="flex-grow w-full">
                    <div
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          document.getElementById("fileInput")?.click();
                        }
                      }}
                      className={`border-2 border-dashed rounded-lg p-5 mb-4 text-center cursor-pointer transition-colors ${
                        isDragging
                          ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30"
                          : "border-gray-300 dark:border-zinc-700 hover:bg-gray-100 dark:hover:bg-zinc-800/50"
                      }`}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsDragging(true);
                      }}
                      onDragLeave={() => setIsDragging(false)}
                      onDrop={handleDrop}
                      onClick={() => document.getElementById("fileInput")?.click()}
                    >
                      <Upload className="mx-auto h-7 w-7 text-gray-400 mb-2" />
                      <p className="text-sm text-gray-600 dark:text-zinc-300">
                        Drag and drop your photo here or click to select
                      </p>
                      <p className="text-gray-400 text-xs mt-1">JPG, PNG or GIF (max. 5MB)</p>
                      <input
                        type="file"
                        id="fileInput"
                        className="hidden"
                        accept="image/*"
                        onChange={handleFileChange}
                      />
                    </div>

                    <div>
                      <h4 className="text-sm font-medium mb-2">Or select a preset avatar:</h4>
                      <div className="grid grid-cols-6 gap-2 max-w-xs">
                        {avatars.map((avatar, index) => (
                          <button
                            type="button"
                            key={avatar}
                            aria-label={`Select avatar ${index + 1}`}
                            className={`w-11 h-11 rounded-full overflow-hidden ${
                              selectedAvatar === index
                                ? "ring-2 ring-emerald-500"
                                : "hover:opacity-80"
                            }`}
                            onClick={() => handleAvatarSelect(index)}
                          >
                            <img
                              src={avatar}
                              alt={`Avatar ${index + 1}`}
                              className="w-full h-full object-cover"
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label htmlFor="settings-name" className="block text-sm font-medium mb-1">
                    Full Name
                  </label>
                  <input
                    id="settings-name"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full p-2.5 border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 rounded-md text-sm"
                    placeholder="Enter your full name"
                  />
                </div>

                <div>
                  <label htmlFor="settings-email" className="block text-sm font-medium mb-1">
                    Email
                  </label>
                  <input
                    id="settings-email"
                    type="email"
                    value={user?.email || ""}
                    disabled
                    className="w-full p-2.5 border border-gray-300 dark:border-zinc-700 rounded-md bg-gray-100 dark:bg-zinc-800 text-gray-500 cursor-not-allowed text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="settings-bio" className="block text-sm font-medium mb-1">
                    Bio
                  </label>
                  <textarea
                    id="settings-bio"
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="w-full p-2.5 border border-gray-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 rounded-md text-sm"
                    rows={3}
                    placeholder="Write a short bio about yourself"
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="px-5 py-2.5 bg-emerald-700 text-white rounded-lg hover:bg-emerald-800 transition-colors text-sm font-semibold disabled:opacity-60"
                  >
                    {savingProfile ? "Saving..." : "Save Profile"}
                  </button>
                </div>
              </div>
            </form>
          )}

          {activeSection === "display" && (
            <div className="bg-gray-50 dark:bg-[#121c15] rounded-xl p-6 border border-gray-200 dark:border-zinc-800 space-y-6">
              <div>
                <h2 className="text-xl font-semibold mb-2">Appearance & Theme</h2>
                <p className="text-sm text-gray-600 dark:text-zinc-400 mb-4">
                  Choose light, dark, or match your system preference.
                </p>
                <div className="grid grid-cols-3 gap-3 max-w-md">
                  {[
                    { id: "light" as const, label: "Light", icon: <Sun className="h-4 w-4" /> },
                    { id: "dark" as const, label: "Dark", icon: <Moon className="h-4 w-4" /> },
                    { id: "system" as const, label: "System", icon: <Monitor className="h-4 w-4" /> },
                  ].map((opt) => (
                    <button
                      type="button"
                      key={opt.id}
                      onClick={() => setTheme(opt.id)}
                      className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg border text-sm font-medium transition ${
                        theme === opt.id
                          ? "bg-emerald-700 text-white border-emerald-700"
                          : "bg-white dark:bg-zinc-900 border-gray-300 dark:border-zinc-700 hover:bg-gray-100 dark:hover:bg-zinc-800"
                      }`}
                    >
                      {opt.icon}
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="border-t border-gray-200 dark:border-zinc-800 pt-6">
                <h3 className="text-lg font-semibold mb-2">Explore Feed Background</h3>
                <p className="text-sm text-gray-600 dark:text-zinc-400 mb-4">
                  Customize the backdrop shown on your Explore timeline.
                </p>
                <div className="bg-gray-200 dark:bg-zinc-900 rounded-lg p-6 flex items-center justify-center">
                  <button
                    type="button"
                    onClick={() => setIsDisplayModalOpen(true)}
                    className="px-4 py-2 bg-emerald-700 text-white rounded-lg hover:bg-emerald-800 transition-colors text-sm font-semibold"
                  >
                    Change Background
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeSection === "social" && (
            <div className="bg-gray-50 dark:bg-[#121c15] rounded-xl p-6 border border-gray-200 dark:border-zinc-800">
              <h2 className="text-xl font-semibold mb-3 flex items-center gap-2">
                <Instagram className="h-5 w-5 text-pink-600" />
                Social Links &amp; Proof
              </h2>
              <p className="text-gray-600 dark:text-zinc-400 text-sm mb-6">
                Link your Instagram account to display social proof on your posts and listings.
              </p>

              <div className="space-y-5">
                <div>
                  <label htmlFor="settings-ig" className="block text-sm font-semibold mb-2">
                    Instagram Profile Link
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Instagram size={18} className="h-5 w-5 text-pink-600" />
                    </span>
                    <input
                      id="settings-ig"
                      type="text"
                      placeholder="e.g. https://www.instagram.com/yourusername"
                      className="w-full bg-white dark:bg-zinc-900 border border-gray-300 dark:border-zinc-700 rounded-xl py-3 pl-10 pr-4 text-sm outline-none focus:border-emerald-500"
                      value={instagramInput}
                      onChange={(e) => setInstagramInput(e.target.value)}
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-2">
                    Enter your full profile link or just your Instagram handle.
                  </p>
                </div>

                {user?.socialLinks?.isInstagramLinked && (
                  <div className="rounded-xl bg-green-50 dark:bg-emerald-950/40 border border-green-200 dark:border-emerald-800 p-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-green-100 dark:bg-emerald-900 flex items-center justify-center text-green-600 dark:text-emerald-300">
                        <Instagram size={20} />
                      </div>
                      <div>
                        <p className="text-sm font-semibold">Instagram Account Linked</p>
                        <p className="text-xs text-green-700 dark:text-emerald-400 font-medium">
                          @{user.socialLinks.instagramUsername}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleDisconnectInstagram}
                      className="text-xs font-semibold text-red-600 hover:text-red-800"
                    >
                      Disconnect
                    </button>
                  </div>
                )}

                <div className="pt-3 border-t border-gray-200 dark:border-zinc-800">
                  <button
                    type="button"
                    onClick={handleSaveInstagram}
                    className="px-6 py-2.5 bg-emerald-700 text-white rounded-xl font-semibold hover:bg-emerald-800 transition text-sm"
                  >
                    Save Changes
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeSection === "general" && (
            <div className="bg-gray-50 dark:bg-[#121c15] rounded-xl p-6 border border-gray-200 dark:border-zinc-800 space-y-8">
              <div>
                <h2 className="text-xl font-semibold mb-4">General Settings</h2>
                <h3 className="text-base font-medium mb-3">Notification Preferences</h3>
                <div className="space-y-3">
                  {(
                    [
                      ["emailNotifications", "Email Notifications", "Receive notifications via email"],
                      ["pushNotifications", "Push Notifications", "Receive browser push notifications"],
                      ["marketingEmails", "Marketing Emails", "Receive trek offers and newsletters"],
                      ["activityDigest", "Activity Digest", "Receive weekly summary of your activity"],
                    ] as const
                  ).map(([key, label, desc]) => (
                    <div key={key} className="flex items-center justify-between gap-4">
                      <div>
                        <p className="font-medium text-sm">{label}</p>
                        <p className="text-xs text-gray-500 dark:text-zinc-400">{desc}</p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          className="sr-only peer"
                          checked={Boolean(notificationSettings[key])}
                          onChange={() => toggleNotificationSetting(key)}
                        />
                        <div className="w-11 h-6 bg-gray-300 dark:bg-zinc-700 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600" />
                      </label>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-base font-medium">Language &amp; Region</h3>
                <div>
                  <span className="block text-sm font-medium mb-1">Translate Interface</span>
                  <LanguageSwitcher />
                </div>
                <div>
                  <label htmlFor="settings-tz" className="block text-sm font-medium mb-1">
                    Time Zone
                  </label>
                  <select
                    id="settings-tz"
                    className="w-full p-2.5 border border-gray-300 dark:border-zinc-700 rounded-md bg-white dark:bg-zinc-900 text-sm"
                    value={timeZone}
                    onChange={(e) => setTimeZone(e.target.value)}
                  >
                    <option value="IST">IST (India Standard Time)</option>
                    <option value="UTC">UTC (Coordinated Universal Time)</option>
                    <option value="GMT">GMT (Greenwich Mean Time)</option>
                    <option value="EST">EST (Eastern Standard Time)</option>
                    <option value="PST">PST (Pacific Standard Time)</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="settings-autologout" className="block text-sm font-medium mb-1">
                    Auto-logout after inactivity
                  </label>
                  <select
                    id="settings-autologout"
                    value={autoLogout}
                    onChange={(e) => setAutoLogout(e.target.value)}
                    className="w-full p-2.5 border border-gray-300 dark:border-zinc-700 rounded-md bg-white dark:bg-zinc-900 text-sm"
                  >
                    <option value="15">15 minutes</option>
                    <option value="30">30 minutes</option>
                    <option value="60">1 hour</option>
                    <option value="120">2 hours</option>
                    <option value="never">Never</option>
                  </select>
                </div>
              </div>

              <div>
                <button
                  type="button"
                  onClick={handleSaveGeneral}
                  className="px-5 py-2.5 bg-emerald-700 text-white rounded-lg hover:bg-emerald-800 transition-colors text-sm font-semibold"
                >
                  Save General Settings
                </button>
              </div>
            </div>
          )}

          {activeSection === "privacy" && (
            <div className="bg-gray-50 dark:bg-[#121c15] rounded-xl p-6 border border-gray-200 dark:border-zinc-800 space-y-5">
              <h2 className="text-xl font-semibold">Privacy &amp; Security</h2>
              <p className="text-sm text-gray-600 dark:text-zinc-400">
                Your session is protected with HttpOnly cookies and JWT authentication.
              </p>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => navigate("/forgot-password")}
                  className="px-4 py-2 bg-emerald-700 text-white rounded-lg text-sm font-semibold hover:bg-emerald-800"
                >
                  Reset Password
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await logout();
                    navigate("/login", { replace: true });
                  }}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-semibold hover:bg-red-700 inline-flex items-center gap-2"
                >
                  <LogOut className="h-4 w-4" /> Log Out of Session
                </button>
              </div>
            </div>
          )}

          {activeSection === "help" && (
            <div className="bg-gray-50 dark:bg-[#121c15] rounded-xl p-6 border border-gray-200 dark:border-zinc-800 space-y-4">
              <h2 className="text-xl font-semibold">Help &amp; Support</h2>
              <p className="text-sm text-gray-600 dark:text-zinc-400">
                Need help with a booking, escrow release, or guide verification? Reach our support team directly.
              </p>
              <div className="text-sm space-y-1">
                <p>
                  Email:{" "}
                  <a href="mailto:hello@adventurer.com" className="text-emerald-700 dark:text-emerald-400 underline">
                    hello@adventurer.com
                  </a>
                </p>
                <p>Support Hours: Monday – Saturday, 9:00 AM – 7:00 PM IST</p>
              </div>
              <button
                type="button"
                onClick={() => navigate("/contact")}
                className="px-4 py-2 bg-emerald-700 text-white rounded-lg text-sm font-semibold hover:bg-emerald-800"
              >
                Open Contact Form
              </button>
            </div>
          )}
        </div>
      </div>

      <ChangeDisplayModal
        isOpen={isDisplayModalOpen}
        onClose={() => setIsDisplayModalOpen(false)}
      />
    </div>
  );
}
