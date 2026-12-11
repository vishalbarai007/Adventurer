import { ParallaxBanner } from "react-scroll-parallax";
import type { BannerLayer } from "react-scroll-parallax";
import ScrollDownButton from "@/components/common/ScrollDownButton";

const AdventurerParallax = () => {
  const background: BannerLayer = {
    image:
      "https://res.cloudinary.com/djk32h7rn/image/upload/q_auto,f_auto/v1778056757/adventurer_assets_migration/images/Bgmountains_vdanil.png",
    translateY: [0, 30],
    opacity: [1, 0.85],
    scale: [1.05, 1, "easeOutCubic"],
    shouldAlwaysCompleteAnimation: true,
  };

  const mountains: BannerLayer = {
    image:
      "https://res.cloudinary.com/djk32h7rn/image/upload/q_auto,f_auto/v1778056757/adventurer_assets_migration/images/Bgmountains_vdanil.png",
    translateY: [0, 60],
    scale: [1, 1.3, "easeOutCubic"],
    shouldAlwaysCompleteAnimation: true,
  };

  const birds1: BannerLayer = {
    translateX: [0, 40],
    opacity: [0.7, 0],
    scale: [0.6, 0.3, "easeOutCubic"],
    shouldAlwaysCompleteAnimation: true,
    children: (
      <div
        className="absolute top-[50%] inset-x-0 h-[300px]"
        style={{
          backgroundImage:
            "url(https://res.cloudinary.com/djk32h7rn/image/upload/q_auto,f_auto/v1778057063/adventurer_assets_migration/images/birds1_upwewj.png)",
          backgroundRepeat: "repeat-x",
          backgroundSize: "contain",
        }}
      />
    ),
  };

  const birds2: BannerLayer = {
    translateX: [0, -40],
    opacity: [0.7, 0],
    scale: [0.6, 0.3, "easeOutCubic"],
    shouldAlwaysCompleteAnimation: true,
    children: (
      <div
        className="absolute top-[15%] left-0 rotate-180 w-1/2 h-[240px]"
        style={{
          backgroundImage:
            "url(https://res.cloudinary.com/djk32h7rn/image/upload/q_auto,f_auto/v1778057066/adventurer_assets_migration/images/birds2_jtvgx9.svg)",
          backgroundRepeat: "repeat-x",
          backgroundSize: "contain",
        }}
      />
    ),
  };

  const adventurer: BannerLayer = {
    translateX: [0, 20],
    shouldAlwaysCompleteAnimation: true,
    expanded: false,
    children: (
      <div className="absolute left-0 bottom-[-5%] max-w-full h-[90%] z-30 pointer-events-none">
        <img
          src="https://res.cloudinary.com/djk32h7rn/image/upload/q_auto,f_auto/v1778057237/adventurer_assets_migration/images/man_q8evnw.png"
          alt="Adventurer overlooking mountains"
          className="h-full w-auto object-contain object-bottom"
        />
      </div>
    ),
  };

  const title: BannerLayer = {
    opacity: [0.85, 0],
    scale: [0.9, 1.15, "easeOutCubic"],
    shouldAlwaysCompleteAnimation: true,
    children: (
      <div className="absolute top-[38%] inset-x-0 px-4 text-center">
        <h2 className="font-bold text-5xl sm:text-7xl md:text-8xl lg:text-[150px] text-black/90 tracking-wider break-words">
          ADVENTURER
        </h2>
      </div>
    ),
  };

  const headline: BannerLayer = {
    opacity: [0.1, 1],
    scale: [0.9, 1, "easeOutCubic"],
    shouldAlwaysCompleteAnimation: true,
    expanded: false,
    children: (
      <div className="absolute bottom-24 inset-x-0 px-4 text-center">
        <p className="text-3xl sm:text-5xl md:text-6xl font-bold text-white drop-shadow-lg tracking-wider">
          EXPLORE. DREAM.
          <br />
          DISCOVER.
        </p>
      </div>
    ),
  };

  const scrollIndicator: BannerLayer = {
    opacity: [1, 0],
    shouldAlwaysCompleteAnimation: true,
    expanded: false,
    children: (
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 text-white z-40">
        <ScrollDownButton />
      </div>
    ),
  };

  const gradientOverlay: BannerLayer = {
    opacity: [0.15, 0.55],
    shouldAlwaysCompleteAnimation: true,
    expanded: false,
    children: <div className="absolute inset-0 bg-gradient-to-b from-transparent to-black/60" />,
  };

  return (
    <ParallaxBanner
      layers={[
        background,
        mountains,
        title,
        headline,
        birds1,
        birds2,
        adventurer,
        gradientOverlay,
        scrollIndicator,
      ]}
      className="h-screen w-full relative overflow-hidden"
    />
  );
};

export default AdventurerParallax;
