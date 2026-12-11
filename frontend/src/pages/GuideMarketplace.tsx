import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  Search,
  MapPin,
  Globe,
  DollarSign,
  Star,
  Shield,
  User,
  X,
  Check,
  Navigation,
  Clock,
  Award,
  MessageSquare,
} from "lucide-react";
import httpClient from "@/services/httpClient";
import { GuideReview, UserDocument } from "@/types/schema";
import { useAuth } from "@/contexts/AuthContext";
import { useSEO } from "@/hooks/useSEO";

type GuideItem = UserDocument & { id?: string };

export const GuideMarketplace: React.FC = () => {
  useSEO({
    title: "Local Guide Marketplace",
    description: "Hire verified local trekking guides with secure escrow protection.",
  });

  const { user, checkAuth } = useAuth();
  const [guides, setGuides] = useState<GuideItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Filter states
  const [nativeLocation, setNativeLocation] = useState("");
  const [language, setLanguage] = useState("");
  const [maxPrice, setMaxPrice] = useState("");

  // Booking Modal states
  const [selectedGuide, setSelectedGuide] = useState<GuideItem | null>(null);
  const [bookingDate, setBookingDate] = useState("");
  const [trekLocation, setTrekLocation] = useState("");
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [bookingError, setBookingError] = useState("");

  // Reviews Modal states
  const [reviewsModalGuide, setReviewsModalGuide] = useState<GuideItem | null>(null);
  const [guideReviews, setGuideReviews] = useState<GuideReview[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);

  const successTimerRef = useRef<number | null>(null);
  const todayStr = new Date().toISOString().split("T")[0];

  useEffect(() => {
    return () => {
      if (successTimerRef.current) {
        window.clearTimeout(successTimerRef.current);
      }
    };
  }, []);

  const fetchGuides = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const queryParams = new URLSearchParams();
      if (nativeLocation.trim()) queryParams.append("nativeLocation", nativeLocation.trim());
      if (language) queryParams.append("language", language);
      if (maxPrice.trim()) queryParams.append("maxPrice", maxPrice.trim());

      const response = await httpClient.get<GuideItem[]>(`/api/guides?${queryParams.toString()}`);
      setGuides(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      console.error(err);
      setError("Failed to fetch guides. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [nativeLocation, language, maxPrice]);

  // Debounce text filters so typing doesn't spam API requests
  useEffect(() => {
    const timer = window.setTimeout(() => {
      fetchGuides();
    }, 300);
    return () => window.clearTimeout(timer);
  }, [fetchGuides]);

  const handleOpenBooking = (guide: GuideItem) => {
    setSelectedGuide(guide);
    setTrekLocation(guide.guideProfile?.nativeLocation || "");
    setBookingDate("");
    setBookingSuccess(false);
    setBookingError("");
  };

  const handleOpenReviews = async (guide: GuideItem) => {
    const gid = guide.uid || guide.id;
    if (!gid) return;
    setReviewsModalGuide(guide);
    setReviewsLoading(true);
    setGuideReviews([]);
    try {
      const res = await httpClient.get<GuideReview[]>(`/api/guides/${encodeURIComponent(gid)}/reviews`);
      setGuideReviews(Array.isArray(res.data) ? res.data : []);
    } catch {
      setGuideReviews([]);
    } finally {
      setReviewsLoading(false);
    }
  };

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGuide) return;
    if (!bookingDate || !trekLocation.trim()) {
      setBookingError("Please select a date and enter the trek location.");
      return;
    }

    const guideId = selectedGuide.uid || selectedGuide.id;
    if (user?.id && guideId === user.id) {
      setBookingError("You cannot book yourself as a guide.");
      return;
    }

    setBookingLoading(true);
    setBookingError("");

    try {
      await httpClient.post("/api/bookings/guide-reserve", {
        guideId,
        trekLocation: trekLocation.trim(),
        bookingDate,
      });
      await checkAuth();
      setBookingSuccess(true);
      successTimerRef.current = window.setTimeout(() => {
        setSelectedGuide(null);
        setBookingSuccess(false);
      }, 2200);
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { error?: string } } };
      setBookingError(axiosErr.response?.data?.error || "Failed to book guide. Please try again.");
    } finally {
      setBookingLoading(false);
    }
  };

  const selectedGuideFee = selectedGuide?.guideProfile?.pricePerTrek || 1000;

  return (
    <>
      <div className="min-h-screen bg-[#edf2f7] dark:bg-[#0c130e] text-zinc-900 dark:text-zinc-100 pt-16 md:pt-8 pb-16 px-4 sm:px-8">
        <div className="max-w-7xl mx-auto">
          {/* Header Banner */}
          <div className="bg-gradient-to-r from-emerald-900 to-emerald-950 rounded-3xl p-8 md:p-12 text-white shadow-xl relative overflow-hidden mb-10 border border-emerald-800/30">
            <div className="absolute right-0 top-0 w-1/3 h-full opacity-10 bg-[radial-gradient(circle_at_center,rgba(52,211,153,0.3)_0%,transparent_70%)] pointer-events-none" />
            <span className="bg-emerald-800/60 border border-emerald-500/40 text-emerald-300 text-xs font-bold px-3.5 py-1.5 rounded-full uppercase tracking-wider">
              Local Guide Marketplace
            </span>
            <h1 className="text-3xl md:text-5xl font-serif font-bold mt-4 tracking-tight">
              Discover Hidden Paths with Expert Guidance
            </h1>
            <p className="mt-3 text-emerald-300/80 text-sm md:text-base max-w-2xl">
              Hire verified local guides who know every trail, peak, and legend. Payments are held in secure escrow and only released after your trek is complete.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/30 rounded-2xl p-4 text-sm text-red-600 dark:text-red-300 mb-6 flex justify-between items-center"
            >
              <span>{error}</span>
              <button
                type="button"
                onClick={fetchGuides}
                className="text-xs font-bold underline"
              >
                Retry
              </button>
            </div>
          )}

          <div className="flex flex-col lg:flex-row gap-8">
            {/* Filters Sidebar */}
            <div className="w-full lg:w-1/4 bg-white dark:bg-[#121c15] rounded-3xl p-6 shadow-md border border-emerald-900/10 h-fit">
              <h2 className="text-lg font-bold mb-5 flex items-center gap-2 border-b border-gray-100 dark:border-zinc-800 pb-3 font-serif">
                <Search size={18} className="text-emerald-500" /> Filter Guides
              </h2>

              <div className="space-y-5">
                <div>
                  <label htmlFor="filter-location" className="block text-xs font-bold text-emerald-600 uppercase tracking-wider mb-2">
                    Native Location
                  </label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-3.5 h-4 w-4 text-emerald-600/60" />
                    <input
                      id="filter-location"
                      type="text"
                      placeholder="e.g. Matheran"
                      value={nativeLocation}
                      onChange={(e) => setNativeLocation(e.target.value)}
                      className="w-full bg-[#f4f6f8] dark:bg-[#1b271f] border border-transparent dark:border-zinc-800/50 rounded-2xl py-3 pl-10 pr-4 text-sm focus:bg-white dark:focus:bg-zinc-900 focus:border-emerald-500 outline-none transition"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="filter-language" className="block text-xs font-bold text-emerald-600 uppercase tracking-wider mb-2">
                    Language Spoken
                  </label>
                  <div className="relative">
                    <Globe className="absolute left-3 top-3.5 h-4 w-4 text-emerald-600/60" />
                    <select
                      id="filter-language"
                      value={language}
                      onChange={(e) => setLanguage(e.target.value)}
                      className="w-full bg-[#f4f6f8] dark:bg-[#1b271f] border border-transparent dark:border-zinc-800/50 rounded-2xl py-3 pl-10 pr-4 text-sm focus:bg-white dark:focus:bg-zinc-900 focus:border-emerald-500 outline-none transition appearance-none"
                    >
                      <option value="">Any Language</option>
                      <option value="Marathi">Marathi</option>
                      <option value="Hindi">Hindi</option>
                      <option value="English">English</option>
                      <option value="Gujarati">Gujarati</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="filter-budget" className="block text-xs font-bold text-emerald-600 uppercase tracking-wider mb-2">
                    Max Budget (₹/Trek)
                  </label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-3.5 h-4 w-4 text-emerald-600/60" />
                    <input
                      id="filter-budget"
                      type="number"
                      min="0"
                      placeholder="e.g. 1500"
                      value={maxPrice}
                      onChange={(e) => setMaxPrice(e.target.value)}
                      className="w-full bg-[#f4f6f8] dark:bg-[#1b271f] border border-transparent dark:border-zinc-800/50 rounded-2xl py-3 pl-10 pr-4 text-sm focus:bg-white dark:focus:bg-zinc-900 focus:border-emerald-500 outline-none transition"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setNativeLocation("");
                    setLanguage("");
                    setMaxPrice("");
                  }}
                  className="w-full py-2.5 bg-gray-100 hover:bg-gray-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-xs font-bold rounded-xl transition text-center"
                >
                  Clear Filters
                </button>
              </div>
            </div>

            {/* Grid Container */}
            <div className="w-full lg:w-3/4">
              {loading ? (
                <div className="flex justify-center items-center py-20">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600" />
                </div>
              ) : guides.length === 0 ? (
                <div className="bg-white dark:bg-[#121c15] p-12 text-center rounded-3xl border border-emerald-950/10 shadow-md">
                  <p className="text-gray-500 dark:text-emerald-500/60 text-lg font-serif">
                    No verified guides match your search criteria.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {guides.map((guide) => {
                    const id = guide.uid || guide.id || guide.name;
                    const rating = guide.guideProfile?.averageRating || 0;
                    const reviewsCount = guide.guideProfile?.totalReviews || 0;
                    const isSelf = Boolean(user?.id && id === user.id);

                    return (
                      <div
                        key={id}
                        className="bg-white dark:bg-[#121c15] rounded-3xl p-6 border border-emerald-900/10 hover:border-emerald-500/30 hover:shadow-xl transition-all duration-300 flex flex-col justify-between"
                      >
                        <div>
                          <div className="flex justify-between items-start mb-4">
                            <div className="flex items-center gap-3">
                              <div className="h-12 w-12 rounded-2xl bg-emerald-950 border border-emerald-800/40 flex items-center justify-center text-emerald-400 font-bold overflow-hidden shadow-inner">
                                {guide.profile_picture ? (
                                  <img
                                    src={guide.profile_picture}
                                    alt={guide.name}
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <User size={20} />
                                )}
                              </div>
                              <div>
                                <h3 className="text-lg font-bold font-serif leading-tight">
                                  {guide.name}
                                </h3>
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-500 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-full uppercase mt-1">
                                  <Shield size={10} /> Verified Guide
                                </span>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleOpenReviews(guide)}
                              className="flex items-center gap-1 bg-amber-500/10 hover:bg-amber-500/20 text-amber-500 px-2.5 py-1 rounded-xl text-sm font-bold border border-amber-500/20 transition"
                              title="View guide reviews"
                            >
                              <Star size={14} className="fill-amber-500 text-amber-500" />
                              <span>{rating > 0 ? rating.toFixed(1) : "New"}</span>
                              {reviewsCount > 0 && (
                                <span className="text-[10px] text-amber-600/80">
                                  ({reviewsCount})
                                </span>
                              )}
                            </button>
                          </div>

                          <div className="space-y-2.5 my-5 text-sm text-zinc-600 dark:text-zinc-300">
                            <div className="flex items-center gap-2">
                              <MapPin size={16} className="text-emerald-500" />
                              <span>
                                Native Expertise:{" "}
                                <strong className="text-zinc-800 dark:text-white">
                                  {guide.guideProfile?.nativeLocation}
                                </strong>
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Globe size={16} className="text-emerald-500" />
                              <span>
                                Languages:{" "}
                                <strong className="text-zinc-800 dark:text-white">
                                  {guide.guideProfile?.languagesSpoken?.join(", ") ||
                                    "English, Hindi"}
                                </strong>
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Clock size={16} className="text-emerald-500" />
                              <span>
                                Availability:{" "}
                                <strong className="text-zinc-800 dark:text-white capitalize">
                                  {guide.guideProfile?.availability}
                                </strong>
                              </span>
                            </div>
                            {guide.guideProfile?.experienceYears !== undefined && (
                              <div className="flex items-center gap-2">
                                <Award size={16} className="text-emerald-500" />
                                <span>
                                  Experience:{" "}
                                  <strong className="text-zinc-800 dark:text-white">
                                    {guide.guideProfile.experienceYears} Years
                                  </strong>
                                </span>
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex justify-between items-center pt-4 border-t border-gray-100 dark:border-zinc-800 mt-4">
                          <div>
                            <span className="text-xs text-gray-500 uppercase tracking-wider block">
                              Booking Fee
                            </span>
                            <span className="text-2xl font-bold font-serif text-emerald-600 dark:text-emerald-400">
                              ₹{(guide.guideProfile?.pricePerTrek || 1000).toLocaleString()}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleOpenReviews(guide)}
                              className="p-2.5 rounded-xl border border-gray-200 dark:border-zinc-700 hover:bg-gray-100 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-300"
                              aria-label={`View reviews for ${guide.name}`}
                              title="View Reviews"
                            >
                              <MessageSquare size={15} />
                            </button>
                            <button
                              type="button"
                              disabled={isSelf}
                              onClick={() => handleOpenBooking(guide)}
                              className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold px-5 py-2.5 rounded-xl shadow-md transition-colors flex items-center gap-1.5 text-sm"
                            >
                              <Navigation size={14} /> {isSelf ? "Your Listing" : "Hire Guide"}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Booking Modal */}
      {selectedGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="guide-booking-title"
          className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget && !bookingLoading) setSelectedGuide(null);
          }}
        >
          <div className="bg-white dark:bg-[#121c15] text-zinc-950 dark:text-white w-full max-w-md rounded-3xl p-6 md:p-8 shadow-2xl relative border border-emerald-900/20">
            <button
              type="button"
              aria-label="Close booking modal"
              onClick={() => setSelectedGuide(null)}
              className="absolute right-4 top-4 text-gray-400 hover:text-gray-600 dark:hover:text-white"
            >
              <X size={20} />
            </button>

            {bookingSuccess ? (
              <div className="text-center py-8 space-y-4">
                <div className="mx-auto h-16 w-16 bg-emerald-100 dark:bg-emerald-950 flex items-center justify-center rounded-full text-emerald-600 dark:text-emerald-400">
                  <Check size={32} />
                </div>
                <h3 className="text-2xl font-bold font-serif">Booking Successful!</h3>
                <p className="text-sm text-emerald-700 dark:text-emerald-400/80">
                  ₹{selectedGuideFee.toLocaleString()} has been held securely in escrow. Check your Profile page under 'Bookings' for details.
                </p>
              </div>
            ) : (
              <form onSubmit={handleConfirmBooking} className="space-y-5">
                <div>
                  <h3 id="guide-booking-title" className="text-xl font-bold font-serif">
                    Confirm Guide Booking
                  </h3>
                  <p className="text-xs text-gray-500 mt-1">
                    Booking for guide: <strong>{selectedGuide.name}</strong>
                  </p>
                </div>

                {bookingError && (
                  <div
                    role="alert"
                    className="bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/30 rounded-xl p-3 text-xs text-red-600 dark:text-red-300"
                  >
                    {bookingError}
                  </div>
                )}

                <div>
                  <label htmlFor="booking-location" className="block text-xs font-bold text-emerald-600 uppercase tracking-wider mb-2">
                    Trek Location
                  </label>
                  <input
                    id="booking-location"
                    type="text"
                    required
                    value={trekLocation}
                    onChange={(e) => setTrekLocation(e.target.value)}
                    className="w-full bg-[#f4f6f8] dark:bg-[#1b271f] border border-gray-200 dark:border-zinc-800 rounded-xl py-3 px-4 text-sm focus:bg-white dark:focus:bg-zinc-900 focus:border-emerald-500 outline-none transition"
                  />
                </div>

                <div>
                  <label htmlFor="booking-date" className="block text-xs font-bold text-emerald-600 uppercase tracking-wider mb-2">
                    Date of Trek
                  </label>
                  <input
                    id="booking-date"
                    type="date"
                    required
                    min={todayStr}
                    value={bookingDate}
                    onChange={(e) => setBookingDate(e.target.value)}
                    className="w-full bg-[#f4f6f8] dark:bg-[#1b271f] border border-gray-200 dark:border-zinc-800 rounded-xl py-3 px-4 text-sm focus:bg-white dark:focus:bg-zinc-900 focus:border-emerald-500 outline-none transition"
                  />
                </div>

                <div className="bg-[#f4f6f8] dark:bg-[#1b271f] rounded-2xl p-4 space-y-2.5 text-sm border border-gray-100 dark:border-zinc-800/40">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Guide Escrow Fee</span>
                    <span className="font-semibold">₹{selectedGuideFee.toLocaleString()}.00</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Platform Handling Fee</span>
                    <span className="text-emerald-600 font-semibold">FREE</span>
                  </div>
                  <div className="h-[1px] bg-gray-200 dark:bg-zinc-800 my-1" />
                  <div className="flex justify-between font-bold">
                    <span>Total Held in Escrow</span>
                    <span className="text-emerald-600 dark:text-emerald-400">
                      ₹{selectedGuideFee.toLocaleString()}.00
                    </span>
                  </div>
                </div>

                <p className="text-[11px] text-gray-400 dark:text-emerald-500/60 leading-relaxed text-center">
                  Funds remain safely held inside Adventurer Escrow until you confirm trip completion.
                </p>

                <button
                  type="submit"
                  disabled={bookingLoading}
                  className="w-full py-3.5 bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-500 hover:to-green-500 text-white font-bold rounded-xl shadow-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {bookingLoading ? (
                    "Escrowing Funds..."
                  ) : (
                    <>
                      Confirm &amp; Escrow ₹{selectedGuideFee.toLocaleString()} <Check size={18} />
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Guide Reviews Modal */}
      {reviewsModalGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="guide-reviews-title"
          className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setReviewsModalGuide(null);
          }}
        >
          <div className="bg-white dark:bg-[#121c15] text-zinc-950 dark:text-white w-full max-w-lg max-h-[80vh] flex flex-col rounded-3xl p-6 shadow-2xl relative border border-emerald-900/20">
            <button
              type="button"
              aria-label="Close reviews modal"
              onClick={() => setReviewsModalGuide(null)}
              className="absolute right-4 top-4 text-gray-400 hover:text-gray-600 dark:hover:text-white"
            >
              <X size={20} />
            </button>
            <h3 id="guide-reviews-title" className="text-xl font-bold font-serif mb-4">
              Verified Reviews — {reviewsModalGuide.name}
            </h3>
            <div className="flex-1 overflow-y-auto space-y-3 pr-1">
              {reviewsLoading ? (
                <p className="text-sm text-gray-500 text-center py-8">Loading reviews...</p>
              ) : guideReviews.length === 0 ? (
                <p className="text-sm text-gray-500 text-center py-8">
                  No verified reviews yet for this guide.
                </p>
              ) : (
                guideReviews.map((rev) => (
                  <div
                    key={rev.reviewId}
                    className="rounded-xl border border-gray-100 dark:border-zinc-800 p-4 space-y-2 bg-gray-50 dark:bg-zinc-900/50"
                  >
                    <div className="flex justify-between items-center">
                      <span className="font-semibold text-sm">{rev.travelerName}</span>
                      <span className="text-xs font-bold text-amber-500 flex items-center gap-1">
                        <Star size={12} className="fill-amber-500" />
                        {rev.ratings.overall.toFixed(1)}
                      </span>
                    </div>
                    <p className="text-sm text-zinc-700 dark:text-zinc-300">{rev.reviewText}</p>
                    {rev.replyText && (
                      <div className="border-l-2 border-emerald-500 pl-3 text-xs text-zinc-600 dark:text-zinc-400">
                        <strong>Guide reply:</strong> {rev.replyText}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default GuideMarketplace;
