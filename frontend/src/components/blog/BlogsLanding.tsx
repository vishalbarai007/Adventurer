import { Button } from "@/components/ui/button-slate";
import { ChevronRight } from "lucide-react";
import BlogsCarousel from "@/components/blog/BlogsCarousel";
import { IoIosArrowDropright } from "react-icons/io";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";

const destinations = [
  {
    id: 1,
    title: "Travel in Nashik",
    image:
      "https://res.cloudinary.com/djk32h7rn/image/upload/q_auto,f_auto/v1778056869/adventurer_assets_migration/images/hariharfort_oybyue.jpg",
    description:
      "Nashik, where Godavari’s waters gleam and vineyards weave a fragrant dream. Temples whisper tales of old, and in hills and ghats, secrets unfold!",
  },
  {
    id: 2,
    title: "Travel in Pune",
    image:
      "https://res.cloudinary.com/djk32h7rn/image/upload/q_auto,f_auto/v1778056673/adventurer_assets_migration/images/sinhagad_fort_y51vys.jpg",
    description:
      "Nestled where the hills embrace the sky, Pune whispers tales of days gone by — of forts, of wisdom, and flavors divine.",
  },
  {
    id: 3,
    title: "Travel in Mumbai",
    image:
      "https://res.cloudinary.com/djk32h7rn/image/upload/q_auto,f_auto/v1778056315/adventurer_assets_migration/images/MarineDrive_aybgsr.png",
    description:
      "Mumbai, where the sea meets the sky, dreams take wings and never die — a coastal heartbeat full of charm and energy.",
  },
];

export default function BlogsLanding() {
  const { authState } = useAuth();
  const navigate = useNavigate();

  const handleBookNow = () => {
    if (authState === "authenticated") {
      navigate("/treks");
    } else {
      navigate("/login?redirect=/treks");
    }
  };

  return (
    <div className="BlogsLanding w-full overflow-x-hidden grid grid-cols-1 lg:grid-cols-2 gap-6 px-4 sm:px-6 pt-24 pb-10">
      <div className="min-h-[70vh] lg:min-h-screen flex items-center justify-center">
        <section className="relative px-4 sm:px-8 py-10 w-full">
          <div className="max-w-4xl mx-auto">
            <div className="space-y-6">
              <h1 className="text-4xl sm:text-6xl xl:text-7xl font-bold border-l-8 border-white pl-4 sm:pl-5 text-white break-words">
                EXPLORE
                <br />
                <span className="text-[#98D8D3]">MAHARASHTRA</span>
              </h1>
              <p className="text-white/85 text-lg sm:text-xl md:text-2xl max-w-2xl">
                Feel the Essence of Maharashtra Beyond the Ordinary. Heritage, Hills, and the
                Arabian Waves Await — A Journey Through Tradition, Taste, and Tranquility!
              </p>
              <Button
                type="button"
                className="bg-[#8B8F3D] text-lg sm:text-xl rounded-full font-extrabold px-6 py-6 hover:bg-[#8B8F3D]/90 text-white"
                onClick={handleBookNow}
              >
                BOOK NOW
                <IoIosArrowDropright className="ml-2 h-8 w-8" />
              </Button>
            </div>
          </div>

          <div className="hidden md:grid absolute -top-10 right-6 grid-cols-5 gap-2 opacity-60 pointer-events-none">
            {Array.from({ length: 25 }).map((_, i) => (
              <div key={i} className="w-2 h-2 bg-white rounded-full" />
            ))}
          </div>
          <div className="hidden md:block absolute -top-10 left-6 pointer-events-none">
            {Array.from({ length: 5 }).map((_, i) => (
              <ChevronRight key={i} className="inline text-white/80 h-7 w-5" />
            ))}
          </div>
        </section>
      </div>

      <BlogsCarousel destinations={destinations} />
    </div>
  );
}
