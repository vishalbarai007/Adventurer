import "./App.css";
import "./styles/custom-scrollbar.css";
import { BrowserRouter, Navigate, Route, Routes, useLocation as useRouterLocation } from "react-router-dom";
import { createContext, Suspense, useCallback, useContext, useState, lazy } from "react";
import { Toaster } from "react-hot-toast";
import LargeSuccessLoader from "@/components/common/Loader";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { GoogleOAuthProvider } from "@react-oauth/google";
import OnboardingWizard from "@/components/auth/OnboardingWizard";
import PostLoginLayout from "@/components/post-login/PostLoginLayout";

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || "";

const SplashScreen = lazy(() => import("@/components/common/SplashScreen"));
const Pre_login_homepage = lazy(() => import("@/pages/Pre_login_homepage"));
const Login_page = lazy(() => import("@/pages/Login_page"));
const About_us = lazy(() => import("@/pages/About_us.tsx"));
const Contact_us = lazy(() => import("@/pages/Contact_us"));
const Blogs = lazy(() => import("@/pages/Blogs"));
const Seasonal_destinations = lazy(() => import("@/pages/destinations"));
const PostLoginPage = lazy(() => import("@/pages/Post_Login_Homepage"));
const TravelTipsPage = lazy(() => import("@/pages/TravelTips"));
const ChatBot = lazy(() => import("@/components/chat/ChatBot"));
const Profile = lazy(() => import("@/pages/Profile"));
const SettingsPage = lazy(() => import("@/pages/Setting"));
const Map = lazy(() => import("@/pages/map"));
const BusinessDashboard = lazy(() => import("@/pages/BusinessDashboard"));
const ChatPage = lazy(() => import("@/pages/ChatPage"));
const TrekDetails = lazy(() => import("@/pages/TrekDetails"));
const DestinationCategory = lazy(() => import("@/pages/DestinationCategory"));
const NotFound = lazy(() => import("@/pages/NotFound"));
const GuideMarketplace = lazy(() => import("@/pages/GuideMarketplace"));
const ForgotPasswordPage = lazy(() => import("@/pages/ForgotPasswordPage"));
const ResetPasswordPage = lazy(() => import("@/pages/ResetPasswordPage"));

// Lazy geolocation context — never prompts on splash/marketing arrival
type LocationContextType = {
  location: { latitude: number; longitude: number } | null;
  isLoading: boolean;
  error: string | null;
  requestLocation: () => void;
};

const LocationContext = createContext<LocationContextType | null>(null);

// eslint-disable-next-line react-refresh/only-export-components
export const useUserLocation = () => {
  const context = useContext(LocationContext);
  if (!context) {
    throw new Error("useUserLocation must be used within a LocationProvider");
  }
  return context;
};

// Backwards-compatible alias for any callers importing useLocation from @/App
// eslint-disable-next-line react-refresh/only-export-components
export const useLocation = useUserLocation;

const LocationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [location, setLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const requestLocation = useCallback(() => {
    if (!("geolocation" in navigator)) {
      setError("Geolocation is not supported by your browser.");
      return;
    }
    setIsLoading(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
        setIsLoading(false);
      },
      (err) => {
        setError(err.message);
        setIsLoading(false);
      }
    );
  }, []);

  return (
    <LocationContext.Provider value={{ location, isLoading, error, requestLocation }}>
      {children}
    </LocationContext.Provider>
  );
};

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { authState } = useAuth();
  const routerLocation = useRouterLocation();

  if (authState === "checking") {
    return (
      <div className="min-h-screen flex justify-center items-center bg-[#112c1d]">
        <LargeSuccessLoader />
      </div>
    );
  }

  if (authState === "unauthenticated") {
    const redirectTarget = encodeURIComponent(routerLocation.pathname + routerLocation.search);
    return <Navigate to={`/login?redirect=${redirectTarget}`} replace />;
  }

  return <>{children}</>;
};

const AppRoutes = () => (
  <AuthProvider>
    <BrowserRouter>
      <LocationProvider>
        <Toaster position="top-right" />
        <Suspense
          fallback={
            <div className="min-h-screen flex justify-center items-center">
              <LargeSuccessLoader />
            </div>
          }
        >
          <Routes>
            {/* Public pre-login routes render immediately without blocking on /me */}
            <Route path="/" element={<SplashScreen />} />
            <Route path="/welcome" element={<Pre_login_homepage />} />
            <Route path="/about" element={<About_us />} />
            <Route path="/contact" element={<Contact_us />} />
            <Route path="/blogs" element={<Blogs />} />
            <Route path="/login" element={<Login_page />} />
            <Route path="/destinations" element={<Seasonal_destinations />} />
            <Route path="/destinations/:category" element={<DestinationCategory />} />
            <Route path="/tips" element={<TravelTipsPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />

            {/* Protected onboarding wizard */}
            <Route
              path="/onboarding"
              element={
                <ProtectedRoute>
                  <div className="min-h-screen w-full bg-[#112c1d] flex items-center justify-center p-4">
                    <OnboardingWizard />
                  </div>
                </ProtectedRoute>
              }
            />

            {/* Protected post-login pages with persistent static sidebar */}
            <Route element={<PostLoginLayout />}>
              <Route path="/explore" element={<PostLoginPage />} />
              <Route path="/map" element={<Map />} />
              <Route path="/assistant" element={<ChatBot />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/dashboard" element={<BusinessDashboard />} />
              <Route path="/chat" element={<ChatPage />} />
              <Route path="/chat/:chatId" element={<ChatPage />} />
              <Route path="/treks" element={<TrekDetails />} />
              <Route path="/marketplace" element={<GuideMarketplace />} />
            </Route>

            {/* Fallback 404 route last */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </LocationProvider>
    </BrowserRouter>
  </AuthProvider>
);

const App = () => {
  return (
    <ThemeProvider defaultTheme="light" storageKey="adventurer-theme">
      <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID || "disabled-client-id"}>
        <AppRoutes />
      </GoogleOAuthProvider>
    </ThemeProvider>
  );
};

export default App;
