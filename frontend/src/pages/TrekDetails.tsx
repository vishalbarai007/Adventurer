import React, { useState, useMemo, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { db, isFirebaseConfigured } from "@/firebaseConfig";
import { collection, query, where, getDocs, addDoc, serverTimestamp } from "firebase/firestore";
import { mockTrips } from "@/data/mockTrips";
import toast from "react-hot-toast";
import httpClient from "@/services/httpClient";
import {
  Search,
  Calendar,
  ChevronLeft,
  ChevronRight,
  MapPin,
  IndianRupee,
  X,
  Instagram,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useSEO } from "@/hooks/useSEO";

interface TripItem {
  id: string;
  title: string;
  type: string;
  price: number;
  startDate?: string;
  endDate?: string;
  description: string;
  image: string;
  organizerId: string;
  organizerName: string;
  createdAt?: string;
  isMock?: boolean;
}

interface ProfileCompletionPayload {
  gender: string;
  dateOfBirth: string;
  residentialAddress: string;
  emergencyName: string;
  emergencyPhone: string;
  emergencyRelation: string;
}

interface RazorpayResponse {
  razorpay_order_id?: string;
  razorpay_payment_id?: string;
  razorpay_signature?: string;
}

interface WindowWithRazorpay extends Window {
  Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
}

const loadRazorpayScript = (): Promise<boolean> => {
  return new Promise((resolve) => {
    if ((window as WindowWithRazorpay).Razorpay) {
      resolve(true);
      return;
    }
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(true), { once: true });
      existing.addEventListener("error", () => resolve(false), { once: true });
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

const ProfileCompletionModal = ({
  onSubmit,
  onClose,
}: {
  onSubmit: (data: ProfileCompletionPayload) => Promise<void>;
  onClose: () => void;
}) => {
  const [gender, setGender] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [residentialAddress, setResidentialAddress] = useState("");
  const [emergencyName, setEmergencyName] = useState("");
  const [emergencyPhone, setEmergencyPhone] = useState("");
  const [emergencyRelation, setEmergencyRelation] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !gender ||
      !dateOfBirth ||
      !residentialAddress ||
      !emergencyName ||
      !emergencyPhone ||
      !emergencyRelation
    ) {
      setError("All fields are required.");
      return;
    }
    const phoneRegex = /^[0-9]{10}$/;
    if (!phoneRegex.test(emergencyPhone.replace(/\s+/g, ""))) {
      setError("Please enter a valid 10-digit emergency contact phone number.");
      return;
    }

    setLoading(true);
    setError("");
    try {
      await onSubmit({
        gender,
        dateOfBirth,
        residentialAddress: residentialAddress.trim(),
        emergencyName: emergencyName.trim(),
        emergencyPhone: emergencyPhone.trim(),
        emergencyRelation: emergencyRelation.trim(),
      });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to submit.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-completion-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) onClose();
      }}
    >
      <div className="max-w-md w-full bg-white rounded-2xl p-8 shadow-2xl relative border border-gray-100 my-auto max-h-[90vh] overflow-y-auto custom-scrollbar">
        <button
          type="button"
          aria-label="Close modal"
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
        >
          <X className="w-6 h-6" />
        </button>
        <h2 id="profile-completion-title" className="text-2xl font-bold mb-2 text-gray-900">
          Complete Your Profile
        </h2>
        <p className="text-sm text-gray-600 mb-6 font-medium">
          For your safety during the trek, please provide your basic details and emergency contact information.
        </p>

        {error && (
          <div role="alert" className="mb-4 bg-red-50 border border-red-200 text-red-600 rounded-xl p-3 text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="pc-gender" className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
              Gender
            </label>
            <select
              id="pc-gender"
              value={gender}
              onChange={(e) => setGender(e.target.value)}
              className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm bg-white focus:ring-2 focus:ring-green-500/20 focus:border-green-500 outline-none transition"
              required
            >
              <option value="">Select Gender...</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </div>

          <div>
            <label htmlFor="pc-dob" className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
              Date of Birth
            </label>
            <input
              id="pc-dob"
              type="date"
              value={dateOfBirth}
              onChange={(e) => setDateOfBirth(e.target.value)}
              className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-green-500/20 focus:border-green-500 outline-none transition"
              required
            />
          </div>

          <div>
            <label htmlFor="pc-address" className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
              Residential Address
            </label>
            <input
              id="pc-address"
              type="text"
              placeholder="e.g. 123 Street Name, City"
              value={residentialAddress}
              onChange={(e) => setResidentialAddress(e.target.value)}
              className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-green-500/20 focus:border-green-500 outline-none transition"
              required
            />
          </div>

          <div className="border-t border-gray-100 pt-4 mt-4">
            <h3 className="text-sm font-bold text-gray-800 mb-3">Emergency Contact Information</h3>

            <div className="space-y-3">
              <div>
                <label htmlFor="pc-ec-name" className="block text-xs text-gray-600 mb-1">
                  Contact Name
                </label>
                <input
                  id="pc-ec-name"
                  type="text"
                  placeholder="e.g. John Doe"
                  value={emergencyName}
                  onChange={(e) => setEmergencyName(e.target.value)}
                  className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-green-500/20 focus:border-green-500 outline-none transition"
                  required
                />
              </div>

              <div>
                <label htmlFor="pc-ec-rel" className="block text-xs text-gray-600 mb-1">
                  Relation
                </label>
                <input
                  id="pc-ec-rel"
                  type="text"
                  placeholder="e.g. Father, Spouse"
                  value={emergencyRelation}
                  onChange={(e) => setEmergencyRelation(e.target.value)}
                  className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-green-500/20 focus:border-green-500 outline-none transition"
                  required
                />
              </div>

              <div>
                <label htmlFor="pc-ec-phone" className="block text-xs text-gray-600 mb-1">
                  Phone Number
                </label>
                <input
                  id="pc-ec-phone"
                  type="tel"
                  placeholder="10-digit number"
                  value={emergencyPhone}
                  onChange={(e) => setEmergencyPhone(e.target.value)}
                  className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-green-500/20 focus:border-green-500 outline-none transition"
                  required
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 rounded-xl shadow-lg transition mt-6 disabled:opacity-50"
          >
            {loading ? "Saving Details..." : "Save & Continue Booking"}
          </button>
        </form>
      </div>
    </div>
  );
};

const BookingModal = ({ trip, onClose }: { trip: TripItem; onClose: () => void }) => {
  const { user, checkAuth } = useAuth();
  const navigate = useNavigate();
  const [isInjecting, setIsInjecting] = useState(false);
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [isProcessingBooking, setIsProcessingBooking] = useState(false);
  const [showProfileCompletion, setShowProfileCompletion] = useState(false);
  const [organizerInstagram, setOrganizerInstagram] = useState<string | null>(null);
  const organizerId = trip.organizerId;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  useEffect(() => {
    // Skip public-profile requests for static mock organizer IDs to prevent 404 noise
    if (!organizerId || organizerId.startsWith("org_")) return;
    let active = true;
    const fetchOrgSocial = async () => {
      try {
        const res = await httpClient.get(`/api/user/${encodeURIComponent(organizerId)}/public-profile`);
        if (active && res.data?.socialLinks?.isInstagramLinked) {
          setOrganizerInstagram(res.data.socialLinks.instagramProfileUrl);
        }
      } catch {
        // Ignore if organizer has no linked social profile
      }
    };
    fetchOrgSocial();
    return () => {
      active = false;
    };
  }, [organizerId]);

  const trekName = trip.title;

  const handleBookNowClick = () => {
    if (!user) {
      toast.error("Please login to book a trek.");
      navigate("/login?redirect=/treks");
      return;
    }
    if (user.role === "traveler" && !user.profileCompleted) {
      setShowProfileCompletion(true);
    } else {
      setIsBookingModalOpen(true);
    }
  };

  const handleSubmitProfile = async (profileData: ProfileCompletionPayload) => {
    try {
      await httpClient.put("/api/user/profile", {
        profileCompleted: true,
        gender: profileData.gender,
        dateOfBirth: profileData.dateOfBirth,
        residentialAddress: profileData.residentialAddress,
        emergencyContact: {
          name: profileData.emergencyName,
          phone: profileData.emergencyPhone,
          relation: profileData.emergencyRelation,
        },
      });
      await checkAuth();
      setShowProfileCompletion(false);
      setIsBookingModalOpen(true);
    } catch (e: unknown) {
      const axiosErr = e as { response?: { data?: { error?: string } } };
      throw new Error(axiosErr.response?.data?.error || "Failed to update profile details.");
    }
  };

  const handleInquire = async () => {
    if (!user?.id) {
      toast.error("Please log in to message the organizer.");
      navigate("/login?redirect=/treks");
      return;
    }
    if (!isFirebaseConfigured) {
      toast.error("Organizer messaging is not configured in this environment.");
      return;
    }

    setIsInjecting(true);
    try {
      const chatsRef = collection(db, "chats");
      const q = query(chatsRef, where("participants", "array-contains", user.id));
      const snaps = await getDocs(q);

      let targetChatId: string | null = null;
      snaps.forEach((d) => {
        const data = d.data();
        if (Array.isArray(data.participants) && data.participants.includes(organizerId)) {
          targetChatId = d.id;
        }
      });

      if (!targetChatId) {
        const newChatRef = await addDoc(chatsRef, {
          participants: [user.id, organizerId],
          trekTitle: trekName,
          lastMessage: `Hi! I'm interested in the ${trekName}`,
          updatedAt: serverTimestamp(),
        });
        await addDoc(collection(db, "chats", newChatRef.id, "messages"), {
          senderId: user.id,
          text: `Hi! I'm interested in the ${trekName}. Can you share more details?`,
          timestamp: serverTimestamp(),
        });
        targetChatId = newChatRef.id;
        toast.success("Chat started!");
      } else {
        toast.success("Opening existing conversation...");
      }

      onClose();
      navigate(`/chat/${targetChatId}`);
    } catch (e) {
      console.error(e);
      toast.error("Failed to connect to organizer.");
    } finally {
      setIsInjecting(false);
    }
  };

  const verifyPayment = async (paymentData: RazorpayResponse | null, paymentMode: "Online" | "Cash") => {
    try {
      const verifyRes = await httpClient.post("/api/verify-payment", {
        razorpay_order_id: paymentData?.razorpay_order_id,
        razorpay_payment_id: paymentData?.razorpay_payment_id,
        razorpay_signature: paymentData?.razorpay_signature,
        transactionId: paymentData?.razorpay_payment_id || `txn_cash_${Date.now()}`,
        amount: trip.price,
        paymentMode,
        organizerId,
        percentagePaid: paymentMode === "Online" ? 100 : 0,
      });

      if (verifyRes.data?.success) {
        toast.success(
          `Booking Confirmed! Escrow status: ${paymentMode === "Online" ? "Held" : "Pending_Cash"}`,
          { id: "booking" }
        );
        setIsBookingModalOpen(false);
        onClose();
      } else {
        toast.error("Payment verification failed.", { id: "booking" });
      }
    } catch (e: unknown) {
      const axiosErr = e as { response?: { data?: { error?: string } } };
      toast.error(axiosErr.response?.data?.error || "Error verifying payment.", { id: "booking" });
    }
  };

  const handleOnlinePayment = async () => {
    setIsProcessingBooking(true);
    try {
      toast.loading("Preparing Escrow...", { id: "booking" });
      const orderRes = await httpClient.post("/api/create-order", {
        price: trip.price,
        listingId: trip.isMock ? undefined : trip.id,
        organizerId,
      });

      const orderId = orderRes.data.id;
      const razorpayKey = orderRes.data.key_id || import.meta.env.VITE_RAZORPAY_KEY_ID || "";

      if (orderRes.data.isMock || !razorpayKey) {
        // Development mock checkout path
        await verifyPayment({ razorpay_order_id: orderId, razorpay_payment_id: `pay_dev_${Date.now()}` }, "Online");
        return;
      }

      const loaded = await loadRazorpayScript();
      const RazorpayCtor = (window as WindowWithRazorpay).Razorpay;
      if (!loaded || !RazorpayCtor) {
        toast.error("Razorpay SDK failed to load.", { id: "booking" });
        return;
      }

      const options = {
        key: razorpayKey,
        amount: orderRes.data.amount || trip.price * 100,
        currency: "INR",
        name: "Adventurer",
        description: `Escrow Payment for ${trekName}`,
        order_id: orderId,
        handler: (response: RazorpayResponse) => {
          toast.loading("Verifying Payment...", { id: "booking" });
          verifyPayment(response, "Online");
        },
        prefill: {
          name: user?.name || "",
          email: user?.email || "",
        },
        theme: { color: "#16a34a" },
      };

      const paymentObject = new RazorpayCtor(options);
      paymentObject.open();
      toast.dismiss("booking");
    } catch (e: unknown) {
      const axiosErr = e as { response?: { data?: { error?: string } } };
      toast.error(axiosErr.response?.data?.error || "Failed to initialize payment.", {
        id: "booking",
      });
    } finally {
      setIsProcessingBooking(false);
    }
  };

  const handleCashPayment = async () => {
    setIsProcessingBooking(true);
    toast.loading("Registering Cash Booking...", { id: "booking" });
    await verifyPayment(null, "Cash");
    setIsProcessingBooking(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="trek-modal-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 md:p-8 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-w-4xl w-full bg-white shadow-2xl rounded-2xl overflow-hidden border border-gray-100 relative my-auto">
        <button
          type="button"
          aria-label="Close trek details"
          onClick={onClose}
          className="absolute top-4 right-4 z-50 bg-white/70 hover:bg-white backdrop-blur text-gray-800 p-2 rounded-full transition-colors"
        >
          <X className="w-6 h-6" />
        </button>
        <div className="relative">
          <img src={trip.image} alt={trekName} className="w-full h-[300px] md:h-[350px] object-cover" />
          <div className="absolute top-4 left-4 bg-white/90 backdrop-blur-sm px-4 py-2 rounded-full">
            <span className="font-bold text-green-700 text-sm tracking-widest uppercase">
              {trip.type}
            </span>
          </div>
        </div>
        <div className="p-6 md:p-10 max-h-[55vh] overflow-y-auto">
          <div className="flex flex-col md:flex-row justify-between items-start mb-6 gap-4">
            <div>
              <p className="text-green-600 uppercase tracking-widest text-sm font-bold mb-2">
                {trip.type}
              </p>
              <h2 id="trek-modal-title" className="text-3xl md:text-4xl font-extrabold text-gray-900 tracking-tight">
                {trekName}
              </h2>
              {trip.startDate && (
                <div className="flex items-center gap-4 mt-3 text-gray-600 font-medium text-sm">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-4 h-4" /> {trip.startDate}
                    {trip.endDate ? ` to ${trip.endDate}` : ""}
                  </span>
                </div>
              )}
            </div>
            <div className="bg-green-50 px-6 py-4 rounded-xl border border-green-100 whitespace-nowrap shadow-sm shrink-0">
              <p className="text-sm text-green-800 font-semibold mb-1">Starting from</p>
              <p className="text-4xl font-black text-green-700">₹{trip.price}</p>
            </div>
          </div>
          <div className="my-6 text-gray-600">
            <p className="leading-relaxed">{trip.description}</p>
          </div>
          <div className="border-t border-gray-200 pt-6 mt-6 flex flex-col sm:flex-row justify-between items-center bg-gray-50 -mx-6 sm:-mx-10 -mb-6 sm:-mb-10 px-6 sm:px-10 py-6 gap-6">
            <div className="flex items-center gap-4 w-full sm:w-auto">
              <div className="w-14 h-14 bg-gradient-to-br from-green-400 to-green-600 text-white rounded-full flex items-center justify-center font-bold text-2xl shadow-lg shrink-0">
                {trip.organizerName.charAt(0)}
              </div>
              <div>
                <p className="text-sm text-gray-500 font-medium">Organized professionally by</p>
                <div className="flex items-center gap-1.5">
                  <p className="font-bold text-gray-900 text-lg">{trip.organizerName}</p>
                  {organizerInstagram && (
                    <a
                      href={organizerInstagram}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${trip.organizerName} on Instagram`}
                      className="text-pink-600 hover:text-pink-700 transition"
                    >
                      <Instagram size={18} className="stroke-[2.5]" />
                    </a>
                  )}
                </div>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
              <button
                type="button"
                onClick={handleInquire}
                disabled={isInjecting}
                className="w-full sm:w-auto bg-gray-200 hover:bg-gray-300 text-gray-900 font-bold py-3 px-6 rounded-xl transition disabled:opacity-70 flex justify-center items-center gap-2 whitespace-nowrap"
              >
                {isInjecting ? "Connecting..." : "Contact Organizer"}
              </button>
              <button
                type="button"
                onClick={handleBookNowClick}
                className="w-full sm:w-auto bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-8 rounded-xl shadow-xl transition flex justify-center items-center gap-2 whitespace-nowrap"
              >
                Book Now
              </button>
            </div>
          </div>
        </div>
      </div>
      {isBookingModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="escrow-booking-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/60 backdrop-blur-sm p-4"
        >
          <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full relative">
            <h2 id="escrow-booking-title" className="text-2xl font-bold mb-2 text-zinc-900">
              Secure Escrow Booking
            </h2>
            <p className="text-gray-600 mb-6 text-sm">
              Choose your preferred payment method. Funds paid online are held safely in escrow until you meet the organizer.
            </p>
            <div className="space-y-4">
              <button
                type="button"
                onClick={handleOnlinePayment}
                disabled={isProcessingBooking}
                className="w-full flex justify-between items-center bg-zinc-900 hover:bg-black text-white p-4 rounded-xl transition shadow disabled:opacity-60"
              >
                <span className="font-bold text-lg">Pay Online (Escrow)</span>
                <span className="bg-green-500 text-white text-xs font-bold px-2 py-1 rounded uppercase">
                  100% Safe
                </span>
              </button>
              <button
                type="button"
                onClick={handleCashPayment}
                disabled={isProcessingBooking}
                className="w-full flex justify-center items-center bg-gray-100 hover:bg-gray-200 text-zinc-900 font-bold text-lg p-4 rounded-xl transition border border-gray-300 disabled:opacity-60"
              >
                Pay Cash on Arrival
              </button>
            </div>
            <button
              type="button"
              onClick={() => setIsBookingModalOpen(false)}
              className="mt-6 w-full text-center text-sm font-semibold text-gray-500 hover:text-gray-800"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
      {showProfileCompletion && (
        <ProfileCompletionModal
          onSubmit={handleSubmitProfile}
          onClose={() => setShowProfileCompletion(false)}
        />
      )}
    </div>
  );
};

const OrganizerLink = ({
  organizerId,
  organizerName,
}: {
  organizerId: string;
  organizerName: string;
}) => {
  const [instagramUrl, setInstagramUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!organizerId || organizerId.startsWith("org_")) return;
    let active = true;
    const fetchSocial = async () => {
      try {
        const res = await httpClient.get(`/api/user/${encodeURIComponent(organizerId)}/public-profile`);
        if (active && res.data?.socialLinks?.isInstagramLinked) {
          setInstagramUrl(res.data.socialLinks.instagramProfileUrl);
        }
      } catch {
        // Ignore
      }
    };
    fetchSocial();
    return () => {
      active = false;
    };
  }, [organizerId]);

  return (
    <div className="flex items-center gap-1.5">
      <span className="font-medium text-gray-700 dark:text-zinc-300">{organizerName}</span>
      {instagramUrl && (
        <a
          href={instagramUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${organizerName} on Instagram`}
          className="text-pink-600 hover:text-pink-700 transition"
          onClick={(e) => e.stopPropagation()}
        >
          <Instagram size={14} className="stroke-[2.5]" />
        </a>
      )}
    </div>
  );
};

interface BackendListing {
  id: string;
  title?: string;
  type?: string;
  price?: number;
  organizerId?: string;
  images?: string[];
  createdAt?: string;
}

const TrekDetails = () => {
  useSEO({
    title: "Book Treks & Adventures",
    description: "Browse and book upcoming treks with secure escrow protection on Adventurer.",
  });

  const [searchQuery, setSearchQuery] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedTrek, setSelectedTrek] = useState<TripItem | null>(null);
  const [liveListings, setLiveListings] = useState<TripItem[]>([]);
  const treksPerPage = 10;

  useEffect(() => {
    let active = true;
    const loadLiveListings = async () => {
      try {
        const res = await httpClient.get<BackendListing[]>("/api/listings");
        if (active && Array.isArray(res.data)) {
          const mapped: TripItem[] = res.data.map((item) => ({
            id: item.id,
            title: item.title || "Untitled Trek",
            type: item.type || "trek",
            price: Number(item.price) || 0,
            description: "Published organizer trek listing on Adventurer.",
            image:
              item.images?.[0] ||
              "https://images.unsplash.com/photo-1551632811-561732d1e306?auto=format&fit=crop&w=1000&q=80",
            organizerId: item.organizerId || "",
            organizerName: "Verified Organizer",
            createdAt: item.createdAt,
            isMock: false,
          }));
          setLiveListings(mapped);
        }
      } catch {
        // Fallback smoothly to curated mockTrips
      }
    };
    loadLiveListings();
    return () => {
      active = false;
    };
  }, []);

  const allTrips = useMemo<TripItem[]>(() => {
    const featured: TripItem[] = mockTrips.map((t) => ({ ...t, isMock: true }));
    return [...liveListings, ...featured];
  }, [liveListings]);

  const filteredAndSortedTreks = useMemo(() => {
    let result = [...allTrips];
    if (searchQuery.trim() !== "") {
      const lowerQuery = searchQuery.toLowerCase();
      result = result.filter(
        (t) =>
          t.title.toLowerCase().includes(lowerQuery) ||
          t.organizerName.toLowerCase().includes(lowerQuery)
      );
    }
    if (dateFilter) {
      result = result.filter((t) => t.startDate && new Date(t.startDate) >= new Date(dateFilter));
    }
    result.sort((a, b) => {
      const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return dateB - dateA;
    });
    return result;
  }, [allTrips, searchQuery, dateFilter]);

  const totalPages = Math.ceil(filteredAndSortedTreks.length / treksPerPage);
  const indexOfLastTrek = currentPage * treksPerPage;
  const indexOfFirstTrek = indexOfLastTrek - treksPerPage;
  const currentTreks = filteredAndSortedTreks.slice(indexOfFirstTrek, indexOfLastTrek);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, dateFilter]);

  return (
    <>
      <div className="min-h-screen bg-gray-50 dark:bg-[#0c130e] pt-16 md:pt-6 pb-12 font-sans text-zinc-900 dark:text-zinc-100 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-10 bg-white dark:bg-[#121c15] p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-zinc-800 flex flex-col md:flex-row gap-6 items-center justify-between">
            <div>
              <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight">
                Upcoming Treks
              </h1>
              <p className="text-gray-500 dark:text-zinc-400 mt-1">
                Discover and book your next adventure
              </p>
            </div>
            <div className="flex flex-col sm:flex-row w-full md:w-auto gap-4">
              <div className="relative w-full sm:w-64">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Search className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="search"
                  aria-label="Search treks or organizers"
                  placeholder="Search treks or organizers..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="block w-full pl-10 pr-3 py-2.5 border border-gray-300 dark:border-zinc-700 rounded-xl leading-5 bg-gray-50 dark:bg-zinc-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-500 focus:bg-white dark:focus:bg-zinc-900 sm:text-sm"
                />
              </div>
              <div className="relative w-full sm:w-48">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Calendar className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="date"
                  aria-label="Filter by start date"
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                  className="block w-full pl-10 pr-3 py-2.5 border border-gray-300 dark:border-zinc-700 rounded-xl leading-5 bg-gray-50 dark:bg-zinc-900 text-gray-700 dark:text-zinc-200 focus:outline-none focus:ring-2 focus:ring-green-500 sm:text-sm cursor-pointer"
                />
              </div>
            </div>
          </div>

          {currentTreks.length > 0 ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {currentTreks.map((trek) => (
                <div
                  key={trek.id}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelectedTrek(trek);
                    }
                  }}
                  onClick={() => setSelectedTrek(trek)}
                  className="group bg-white dark:bg-[#121c15] rounded-2xl shadow-sm hover:shadow-xl border border-gray-100 dark:border-zinc-800 overflow-hidden cursor-pointer transition-all duration-300 hover:-translate-y-1 flex flex-col sm:flex-row"
                >
                  <div className="relative sm:w-2/5 h-56 sm:h-auto overflow-hidden">
                    <img
                      src={trek.image}
                      alt={trek.title}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-md shadow-sm">
                      <span className="font-bold text-green-700 text-xs tracking-wider uppercase">
                        {trek.type}
                      </span>
                    </div>
                  </div>
                  <div className="p-6 sm:w-3/5 flex flex-col justify-between">
                    <div>
                      <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2 group-hover:text-green-600 transition-colors line-clamp-2">
                        {trek.title}
                      </h2>
                      <p className="text-sm text-gray-500 dark:text-zinc-400 line-clamp-2 mb-4">
                        {trek.description}
                      </p>
                    </div>
                    <div>
                      <div className="flex items-center text-sm text-gray-600 dark:text-zinc-300 mb-2">
                        <Calendar className="w-4 h-4 mr-2 text-green-600" />
                        <span className="font-medium">
                          {trek.startDate
                            ? new Date(trek.startDate).toLocaleDateString(undefined, {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                              })
                            : "Flexible Dates"}
                        </span>
                      </div>
                      <div className="flex items-center text-sm text-gray-600 dark:text-zinc-300 mb-4">
                        <MapPin className="w-4 h-4 mr-2 text-green-600" />
                        <OrganizerLink
                          organizerId={trek.organizerId}
                          organizerName={trek.organizerName}
                        />
                      </div>
                      <div className="flex items-center justify-between mt-auto pt-4 border-t border-gray-100 dark:border-zinc-800">
                        <div className="flex items-center text-gray-900 dark:text-white font-bold text-xl">
                          <IndianRupee className="w-5 h-5 mr-0.5" />
                          {trek.price}
                        </div>
                        <span className="text-sm font-bold text-green-600 bg-green-50 dark:bg-emerald-950/50 px-4 py-2 rounded-lg group-hover:bg-green-600 group-hover:text-white transition-colors">
                          View Details
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-20 bg-white dark:bg-[#121c15] rounded-2xl shadow-sm border border-gray-100 dark:border-zinc-800">
              <MapPin className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">No treks found</h2>
              <p className="text-gray-500 mt-2">Try adjusting your search or date filters.</p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setDateFilter("");
                }}
                className="mt-6 px-6 py-2 bg-green-50 text-green-700 font-bold rounded-xl hover:bg-green-100 transition-colors"
              >
                Clear Filters
              </button>
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-center mt-12 gap-4">
              <button
                type="button"
                aria-label="Previous page"
                onClick={() => currentPage > 1 && setCurrentPage((p) => p - 1)}
                disabled={currentPage === 1}
                className="p-3 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 rounded-full text-gray-600 hover:text-green-600 disabled:opacity-50 transition-all shadow-sm"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <span className="text-sm font-semibold text-gray-700 dark:text-zinc-200 bg-white dark:bg-zinc-900 px-4 py-2 rounded-full border border-gray-200 dark:border-zinc-700 shadow-sm">
                Page {currentPage} of {totalPages}
              </span>
              <button
                type="button"
                aria-label="Next page"
                onClick={() => currentPage < totalPages && setCurrentPage((p) => p + 1)}
                disabled={currentPage === totalPages}
                className="p-3 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 rounded-full text-gray-600 hover:text-green-600 disabled:opacity-50 transition-all shadow-sm"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>
      </div>
      {selectedTrek && (
        <BookingModal trip={selectedTrek} onClose={() => setSelectedTrek(null)} />
      )}
    </>
  );
};

export default TrekDetails;
