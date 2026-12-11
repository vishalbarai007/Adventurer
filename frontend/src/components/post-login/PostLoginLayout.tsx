import { Suspense } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import Sidebar from "./timeline/Sidebar";
import LargeSuccessLoader from "@/components/common/Loader";
import { useAuth } from "@/contexts/AuthContext";

export default function PostLoginLayout() {
  const { authState } = useAuth();
  const location = useLocation();

  if (authState === "checking") {
    return (
      <div className="min-h-screen flex justify-center items-center bg-[#edf2f7] dark:bg-[#0c130e]">
        <LargeSuccessLoader />
      </div>
    );
  }

  if (authState === "unauthenticated") {
    const redirectTarget = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?redirect=${redirectTarget}`} replace />;
  }

  return (
    <div className="flex h-screen w-full bg-[#edf2f7] dark:bg-[#0c130e] text-zinc-900 dark:text-zinc-100 overflow-hidden">
      {/* Left Sidebar - static */}
      <Sidebar />

      {/* Right Content Area - scrolls independently */}
      <div className="flex-1 h-full overflow-y-auto relative">
        <Suspense
          fallback={
            <div className="min-h-screen flex justify-center items-center">
              <LargeSuccessLoader />
            </div>
          }
        >
          <Outlet />
        </Suspense>
      </div>
    </div>
  );
}
