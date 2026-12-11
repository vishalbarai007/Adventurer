import { useState, useEffect } from "react";
import MobileNavbar from "@/components/profile/MobileNavbar";
import ProfileHeader from "@/components/profile/ProfileHeader";
import ProfileTabs from "@/components/profile/ProfileTabs";
import PostGrid from "@/components/profile/PostGrid";
import SavedGrid from "@/components/profile/SavedGrid";
import TaggedTab from "@/components/profile/TaggedTab";
import UploadModal from "@/components/profile/UploadModal";
import CreateOptionsModal from "@/components/profile/CreateOptionsModal";
import type { Post } from "@/types/posts";
import { useAuth } from "@/contexts/AuthContext";
import httpClient from "@/services/httpClient";
import OnboardingWizard from "@/components/auth/OnboardingWizard";
import toast from "react-hot-toast";
import { useSEO } from "@/hooks/useSEO";
import {
  Star,
  Shield,
  MapPin,
  Calendar,
  DollarSign,
  X,
  Check,
  AlertTriangle,
  ArrowRight,
} from "lucide-react";

interface GuideBooking {
  bookingId: string;
  travelerId: string;
  travelerName: string;
  guideId: string;
  guideName: string;
  trekLocation: string;
  bookingDate: string;
  amountPaid: number;
  escrowStatus: "Held" | "Released" | "Disputed";
  hasLeftReview: boolean;
  createdAt: string;
}

interface RawPostRecord {
  id?: string;
  postId?: string;
  userId?: string;
  authorId?: string;
  imageUrl?: string;
  mediaUrl?: string;
  caption?: string;
  description?: string;
  likes?: unknown[] | number;
  comments?: unknown[] | number;
  locationName?: string;
  locationTag?: string;
  contentType?: "blog" | "image" | "video";
}

interface RawActivityRecord {
  type?: string;
  bookingId?: string;
  travelerId?: string;
  travelerName?: string;
  guideId?: string;
  guideName?: string;
  trekLocation?: string;
  bookingDate?: string;
  amountPaid?: number;
  escrowStatus?: "Held" | "Released" | "Disputed";
  hasLeftReview?: boolean;
  timestamp?: string;
}

const Profile = () => {
  useSEO({
    title: "My Profile",
    description: "Manage your posts, saved adventures, and guide bookings on Adventurer.",
  });

  const { user, checkAuth } = useAuth();
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const [activeTab, setActiveTab] = useState("posts");
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showCreateOptions, setShowCreateOptions] = useState(false);
  const [selectedContentType, setSelectedContentType] = useState<"blog" | "image" | "video">(
    "image"
  );

  // Escrow & review states
  const [releaseLoading, setReleaseLoading] = useState<Record<string, boolean>>({});
  const [confirmReleaseBooking, setConfirmReleaseBooking] = useState<GuideBooking | null>(null);
  const [selectedBookingForReview, setSelectedBookingForReview] = useState<GuideBooking | null>(
    null
  );
  const [showOnboardingModal, setShowOnboardingModal] = useState(false);
  const [showProgressDetailsModal, setShowProgressDetailsModal] = useState(false);

  // Review metrics
  const [safetyRating, setSafetyRating] = useState(5);
  const [womenSafetyRating, setWomenSafetyRating] = useState(5);
  const [languageClarityRating, setLanguageClarityRating] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewError, setReviewError] = useState("");
  const [reviewSuccess, setReviewSuccess] = useState(false);

  const [posts, setPosts] = useState<Post[]>([]);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    const fetchUserPosts = async () => {
      if (!user) return;
      try {
        const response = await httpClient.get<RawPostRecord[]>("/api/posts");
        if (Array.isArray(response.data)) {
          const userPosts: Post[] = response.data
            .filter((post) => post.userId === user.id || post.authorId === user.id)
            .map((post) => ({
              id: String(post.id || post.postId || ""),
              imageUrl: post.imageUrl || post.mediaUrl || "/placeholder.svg",
              caption: post.caption || post.description || "",
              likes: Array.isArray(post.likes) ? post.likes.length : Number(post.likes) || 0,
              comments: Array.isArray(post.comments)
                ? post.comments.length
                : Number(post.comments) || 0,
              title: post.locationName || post.locationTag || "Post",
              contentType: post.contentType || "image",
            }));
          setPosts(userPosts);
        }
      } catch (err) {
        console.error("Failed to fetch user posts:", err);
      }
    };
    fetchUserPosts();
  }, [user]);

  const handleCreateClick = () => setShowCreateOptions(true);

  const handleOptionSelect = (option: "blog" | "image" | "video") => {
    setSelectedContentType(option);
    setShowCreateOptions(false);
    setShowUploadModal(true);
  };

  const handleUpload = (newPost: Post) => {
    setPosts((prev) => [newPost, ...prev]);
    setShowUploadModal(false);
  };

  const handleReleaseEscrow = async (booking: GuideBooking) => {
    setReleaseLoading((prev) => ({ ...prev, [booking.bookingId]: true }));
    try {
      await httpClient.post("/api/bookings/release-escrow", { bookingId: booking.bookingId });
      await checkAuth();
      toast.success(`Escrow of ₹${booking.amountPaid} released to ${booking.guideName}.`);
      setConfirmReleaseBooking(null);
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { error?: string } } };
      toast.error(axiosErr.response?.data?.error || "Failed to release escrow. Please try again.");
    } finally {
      setReleaseLoading((prev) => ({ ...prev, [booking.bookingId]: false }));
    }
  };

  const handleOpenReviewModal = (booking: GuideBooking) => {
    setSelectedBookingForReview(booking);
    setSafetyRating(5);
    setWomenSafetyRating(5);
    setLanguageClarityRating(5);
    setReviewText("");
    setReviewError("");
    setReviewSuccess(false);
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBookingForReview) return;
    if (!reviewText.trim()) {
      setReviewError("Please write a small experience review first.");
      return;
    }

    setReviewLoading(true);
    setReviewError("");

    try {
      await httpClient.post("/api/reviews/submit", {
        guideId: selectedBookingForReview.guideId,
        ratings: {
          safety: safetyRating,
          womenSafety: womenSafetyRating,
          languageClarity: languageClarityRating,
        },
        reviewText: reviewText.trim(),
      });

      setReviewSuccess(true);
      await checkAuth();

      window.setTimeout(() => {
        setSelectedBookingForReview(null);
        setReviewSuccess(false);
      }, 2000);
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { error?: string } } };
      setReviewError(axiosErr.response?.data?.error || "Failed to submit review.");
    } finally {
      setReviewLoading(false);
    }
  };

  // Strictly filter bookings where the logged-in user is the traveler (prevents guides seeing release buttons on their own jobs)
  const travelerBookings: GuideBooking[] = ((user?.activity || []) as RawActivityRecord[])
    .filter((act) => act.type === "guide_booking" && act.travelerId === user?.id)
    .map((act) => ({
      bookingId: act.bookingId || "",
      travelerId: act.travelerId || "",
      travelerName: act.travelerName || "",
      guideId: act.guideId || "",
      guideName: act.guideName || "Local Guide",
      trekLocation: act.trekLocation || "",
      bookingDate: act.bookingDate || "",
      amountPaid: act.amountPaid || 1000,
      escrowStatus: act.escrowStatus || "Held",
      hasLeftReview: Boolean(act.hasLeftReview),
      createdAt: act.timestamp || "",
    }));

  const StarSelector = ({
    label,
    val,
    setVal,
  }: {
    label: string;
    val: number;
    setVal: (v: number) => void;
  }) => (
    <div>
      <span className="block text-xs font-bold text-emerald-600 uppercase tracking-wider mb-1.5">
        {label}
      </span>
      <div className="flex gap-1.5">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            aria-label={`Rate ${label} ${star} out of 5`}
            onClick={() => setVal(star)}
            className="hover:scale-110 transition-transform duration-100"
          >
            <Star
              className={`h-6 w-6 ${
                star <= val ? "fill-amber-500 text-amber-500" : "text-gray-300 dark:text-zinc-700"
              }`}
            />
          </button>
        ))}
      </div>
    </div>
  );

  const showProgressBanner =
    user?.onboardingProgress !== undefined && user.onboardingProgress < 100;
  const progressPercent = user?.onboardingProgress || 33;

  return (
    <div className="min-h-screen">
      <div className="flex flex-col md:flex-row bg-white dark:bg-black text-black dark:text-white min-h-screen pb-16 md:pb-0">
        <div className="flex-1">
          <ProfileHeader
            isMobile={isMobile}
            onCreateClick={handleCreateClick}
            onCompleteProfileClick={() => setShowProgressDetailsModal(true)}
            postsCount={posts.length}
          />

          {showProgressBanner && (
            <div className="mx-4 md:mx-6 my-4 p-5 rounded-3xl bg-gradient-to-r from-emerald-950 to-zinc-900 border border-emerald-800/30 text-white shadow-xl flex flex-col md:flex-row items-center justify-between gap-5">
              <div className="flex-1 w-full">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-400">
                    Profile Completion: {progressPercent}%
                  </span>
                  <span className="text-xs text-gray-400">
                    {progressPercent <= 33 ? "Step 1 of 3 complete" : "Step 2 of 3 complete"}
                  </span>
                </div>
                <div className="w-full bg-emerald-950/60 border border-emerald-900/30 h-3 rounded-full overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-emerald-500 to-green-500 h-full rounded-full transition-all duration-700 ease-out"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
                <p className="text-xs text-emerald-300/80 mt-2.5">
                  {progressPercent <= 33
                    ? "Complete your profile metrics and preferences to unlock trusted adventurer status."
                    : "Almost there! Complete your preferences and specialties to finish setting up your account."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowOnboardingModal(true)}
                className="w-full md:w-auto px-5 py-3 bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-500 hover:to-green-500 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center justify-center gap-1.5 whitespace-nowrap self-stretch md:self-center"
              >
                Complete Setup <ArrowRight size={14} />
              </button>
            </div>
          )}

          <ProfileTabs activeTab={activeTab} setActiveTab={setActiveTab} isMobile={isMobile} />

          {activeTab === "bookings" ? (
            <div className="px-6 py-4 max-w-4xl mx-auto space-y-6">
              <h2 className="text-xl font-bold font-serif border-b dark:border-zinc-800 pb-2">
                Hired Trek Guides &amp; Bookings
              </h2>

              {travelerBookings.length === 0 ? (
                <div className="bg-[#f8f9fa] dark:bg-[#121c15] p-12 text-center rounded-2xl border border-emerald-950/10 shadow-sm">
                  <p className="text-gray-500">You haven't hired any local guides yet.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {travelerBookings.map((b) => (
                    <div
                      key={b.bookingId}
                      className="bg-white dark:bg-[#121c15] p-5 rounded-2xl border border-emerald-900/10 shadow-sm flex flex-col justify-between"
                    >
                      <div className="space-y-3.5">
                        <div className="flex justify-between items-start">
                          <div>
                            <h3 className="font-bold text-lg font-serif">{b.guideName}</h3>
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded-full mt-1 uppercase border border-amber-500/20">
                              <Shield size={10} /> Local Guide
                            </span>
                          </div>

                          <span
                            className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full uppercase border ${
                              b.escrowStatus === "Held"
                                ? "bg-amber-500/10 border-amber-500/20 text-amber-500"
                                : "bg-emerald-500/10 border-emerald-500/20 text-emerald-500"
                            }`}
                          >
                            Escrow: {b.escrowStatus}
                          </span>
                        </div>

                        <div className="space-y-1.5 text-sm text-zinc-600 dark:text-zinc-300">
                          <div className="flex items-center gap-2">
                            <MapPin size={15} className="text-emerald-500" />
                            <span>
                              Trek:{" "}
                              <strong className="text-zinc-800 dark:text-white">
                                {b.trekLocation}
                              </strong>
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Calendar size={15} className="text-emerald-500" />
                            <span>
                              Date:{" "}
                              <strong className="text-zinc-800 dark:text-white">
                                {b.bookingDate}
                              </strong>
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <DollarSign size={15} className="text-emerald-500" />
                            <span>
                              Amount:{" "}
                              <strong className="text-zinc-800 dark:text-white">
                                ₹{b.amountPaid}
                              </strong>
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="border-t dark:border-zinc-800/80 pt-4 mt-4 flex gap-2">
                        {b.escrowStatus === "Held" && (
                          <button
                            type="button"
                            onClick={() => setConfirmReleaseBooking(b)}
                            disabled={releaseLoading[b.bookingId]}
                            className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow transition"
                          >
                            {releaseLoading[b.bookingId] ? "Releasing..." : "Release Escrow"}
                          </button>
                        )}

                        {b.escrowStatus === "Released" && !b.hasLeftReview && (
                          <button
                            type="button"
                            onClick={() => handleOpenReviewModal(b)}
                            className="flex-1 py-2 bg-amber-500 hover:bg-amber-400 text-white font-bold text-xs rounded-xl shadow transition flex items-center justify-center gap-1.5"
                          >
                            <Star size={12} className="fill-white" /> Leave Verified Review
                          </button>
                        )}

                        {b.hasLeftReview && (
                          <div className="w-full text-center py-2 bg-gray-100 dark:bg-zinc-800/40 text-gray-400 text-xs font-bold rounded-xl flex items-center justify-center gap-1">
                            <Check size={12} /> Feedback Submitted
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : activeTab === "saved" ? (
            <SavedGrid savedPosts={[]} isMobile={isMobile} />
          ) : activeTab === "tagged" ? (
            <TaggedTab taggedPosts={[]} isMobile={isMobile} />
          ) : (
            <PostGrid posts={posts} isMobile={isMobile} />
          )}
        </div>

        {isMobile && <MobileNavbar setShowUploadModal={handleCreateClick} />}

        {showCreateOptions && (
          <CreateOptionsModal
            onClose={() => setShowCreateOptions(false)}
            onOptionSelect={handleOptionSelect}
          />
        )}

        {showUploadModal && (
          <UploadModal
            onClose={() => setShowUploadModal(false)}
            onUpload={handleUpload}
            contentType={selectedContentType}
          />
        )}
      </div>

      {/* Confirm Release Escrow Modal */}
      {confirmReleaseBooking && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="release-escrow-title"
          className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmReleaseBooking(null);
          }}
        >
          <div className="bg-white dark:bg-[#121c15] text-zinc-950 dark:text-white w-full max-w-md rounded-2xl p-6 shadow-2xl border border-emerald-900/20 space-y-4">
            <h3 id="release-escrow-title" className="text-lg font-bold font-serif">
              Confirm Escrow Release
            </h3>
            <p className="text-sm text-zinc-600 dark:text-zinc-300">
              Release <strong>₹{confirmReleaseBooking.amountPaid}</strong> held in escrow to{" "}
              <strong>{confirmReleaseBooking.guideName}</strong> for{" "}
              <strong>{confirmReleaseBooking.trekLocation}</strong>? This action cannot be undone.
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmReleaseBooking(null)}
                className="px-4 py-2 rounded-lg text-sm font-medium text-gray-500 hover:bg-gray-100 dark:hover:bg-zinc-800"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={releaseLoading[confirmReleaseBooking.bookingId]}
                onClick={() => handleReleaseEscrow(confirmReleaseBooking)}
                className="px-4 py-2 rounded-lg text-sm font-bold bg-emerald-600 hover:bg-emerald-500 text-white disabled:opacity-60"
              >
                {releaseLoading[confirmReleaseBooking.bookingId] ? "Releasing..." : "Confirm Release"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Verified Rating Modal */}
      {selectedBookingForReview && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="review-modal-title"
          className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedBookingForReview(null);
          }}
        >
          <div className="bg-white dark:bg-[#121c15] text-zinc-950 dark:text-white w-full max-w-md rounded-3xl p-6 md:p-8 shadow-2xl relative border border-emerald-900/10">
            <button
              type="button"
              aria-label="Close review modal"
              onClick={() => setSelectedBookingForReview(null)}
              className="absolute right-4 top-4 text-gray-400 hover:text-gray-600 dark:hover:text-white"
            >
              <X size={20} />
            </button>

            {reviewSuccess ? (
              <div className="text-center py-8 space-y-4">
                <div className="mx-auto h-16 w-16 bg-emerald-100 dark:bg-emerald-950 flex items-center justify-center rounded-full text-emerald-600 dark:text-emerald-400">
                  <Check size={32} />
                </div>
                <h3 className="text-2xl font-bold font-serif">Review Posted!</h3>
                <p className="text-sm text-emerald-600 dark:text-emerald-400/80">
                  Thank you for rating guide safety and communication clarity.
                </p>
              </div>
            ) : (
              <form onSubmit={handleReviewSubmit} className="space-y-5">
                <div>
                  <h3 id="review-modal-title" className="text-xl font-bold font-serif">
                    Verified Guide Review
                  </h3>
                  <p className="text-xs text-gray-400 mt-1">
                    Reviewing: <strong>{selectedBookingForReview.guideName}</strong>
                  </p>
                </div>

                {reviewError && (
                  <div
                    role="alert"
                    className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/20 rounded-xl p-3 text-xs text-red-600 dark:text-red-300 flex items-center gap-1.5"
                  >
                    <AlertTriangle size={14} className="flex-shrink-0" />
                    <span>{reviewError}</span>
                  </div>
                )}

                <div className="space-y-3.5 bg-gray-50 dark:bg-[#1b271f] p-4 rounded-2xl border border-gray-100 dark:border-zinc-800/40">
                  <StarSelector label="Trek & Route Safety" val={safetyRating} setVal={setSafetyRating} />
                  <StarSelector label="Women Traveler Safety" val={womenSafetyRating} setVal={setWomenSafetyRating} />
                  <StarSelector label="Language / Communication" val={languageClarityRating} setVal={setLanguageClarityRating} />
                </div>

                <div>
                  <label htmlFor="review-experience-text" className="block text-xs font-bold text-emerald-600 uppercase tracking-wider mb-2">
                    Write Your Experience
                  </label>
                  <textarea
                    id="review-experience-text"
                    required
                    rows={4}
                    placeholder="Share your feedback on this guide's route knowledge, safety precautions, and communication..."
                    value={reviewText}
                    onChange={(e) => setReviewText(e.target.value)}
                    className="w-full bg-[#f4f6f8] dark:bg-[#1b271f] border border-gray-200 dark:border-zinc-800 rounded-xl p-3 text-sm outline-none focus:border-emerald-500 transition"
                  />
                </div>

                <button
                  type="submit"
                  disabled={reviewLoading}
                  className="w-full py-3.5 bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-500 hover:to-green-500 text-white font-bold rounded-xl shadow-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {reviewLoading ? (
                    "Submitting Review..."
                  ) : (
                    <>
                      Submit Verified Review <Check size={18} />
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Onboarding Wizard Modal */}
      {showOnboardingModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Complete profile onboarding"
          className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowOnboardingModal(false);
          }}
        >
          <div className="relative w-full max-w-2xl">
            <button
              type="button"
              aria-label="Close onboarding modal"
              onClick={() => setShowOnboardingModal(false)}
              className="absolute right-4 top-4 text-emerald-300 hover:text-white z-10 p-1.5 bg-emerald-950/60 hover:bg-emerald-900 rounded-full transition"
            >
              <X size={20} />
            </button>
            <OnboardingWizard
              onComplete={() => {
                setShowOnboardingModal(false);
                checkAuth();
              }}
            />
          </div>
        </div>
      )}

      {/* Profile Progress Details Modal */}
      {showProgressDetailsModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="progress-details-title"
          className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowProgressDetailsModal(false);
          }}
        >
          <div className="relative w-full max-w-md bg-white dark:bg-[#121c15] text-black dark:text-white rounded-3xl border border-emerald-800/20 p-6 shadow-2xl">
            <button
              type="button"
              aria-label="Close progress details"
              onClick={() => setShowProgressDetailsModal(false)}
              className="absolute right-4 top-4 text-gray-500 hover:text-gray-700 dark:text-emerald-400 dark:hover:text-white z-10 p-1 rounded-full"
            >
              <X size={20} />
            </button>

            <h3
              id="progress-details-title"
              className="text-xl font-bold mb-4 font-serif text-[#012c18] dark:text-emerald-400"
            >
              Profile Progress
            </h3>

            <div className="mb-6">
              <div className="flex justify-between text-xs font-semibold text-emerald-600 dark:text-emerald-400 mb-1.5">
                <span>Overall Completion</span>
                <span>{progressPercent}%</span>
              </div>
              <div className="w-full bg-gray-200 dark:bg-emerald-950/60 h-2.5 rounded-full overflow-hidden">
                <div
                  className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setShowProgressDetailsModal(false);
                setShowOnboardingModal(true);
              }}
              className="w-full py-3 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold rounded-xl shadow-lg transition-colors flex items-center justify-center gap-2 text-sm"
            >
              Complete your profile <ArrowRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Profile;
