import { useState, useRef, useEffect } from "react";
import { FaCopy, FaCheck } from "react-icons/fa";
import toast from "react-hot-toast";
import couponsData from "@/data/CouponsData.json";

type Coupon = {
  title: string;
  logo: string;
  description: string;
  code: string;
};

const CouponCard = ({ title, description, code, logo }: Coupon) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      toast.success(`Coupon ${code} copied to clipboard!`);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error(`Could not copy automatically. Code: ${code}`);
    }
  };

  return (
    <div className="bg-white shadow-md rounded-xl p-4 w-full h-full flex flex-col justify-between">
      <div>
        <div className="h-28 w-full mb-3 flex items-center justify-center">
          <img
            src={logo}
            alt={`${title} logo`}
            loading="lazy"
            className="max-h-full max-w-full object-contain"
          />
        </div>
        <div className="text-sm font-bold text-gray-900 mb-1">{title}</div>
        <div className="text-xs text-gray-600 mb-3">{description}</div>
      </div>
      <div className="flex justify-between items-center pt-2 border-t border-gray-100">
        <span className="text-gray-500 text-xs">Code</span>
        <div className="font-bold text-emerald-700 text-xs font-mono">{code}</div>
        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center gap-1 text-emerald-700 hover:text-emerald-900 text-xs font-semibold underline"
        >
          {copied ? <FaCheck /> : <FaCopy />} {copied ? "Copied" : "Copy"}
        </button>
      </div>
    </div>
  );
};

const CouponsAndDeals = () => {
  const [items] = useState<Coupon[]>(couponsData);
  const carouselRef = useRef<HTMLDivElement>(null);
  const [cardWidth, setCardWidth] = useState(260);
  const [visibleCards, setVisibleCards] = useState(1);

  useEffect(() => {
    const updateDimensions = () => {
      if (carouselRef.current) {
        const containerWidth = carouselRef.current.offsetWidth;
        let newVisibleCards = 1;
        if (containerWidth >= 1024) newVisibleCards = 4;
        else if (containerWidth >= 768) newVisibleCards = 3;
        else if (containerWidth >= 500) newVisibleCards = 2;
        setVisibleCards(newVisibleCards);
        setCardWidth(Math.max(220, (containerWidth - (newVisibleCards - 1) * 16) / newVisibleCards));
      }
    };

    updateDimensions();
    window.addEventListener("resize", updateDimensions);
    return () => window.removeEventListener("resize", updateDimensions);
  }, []);

  const slideCards = (direction: number) => {
    if (carouselRef.current) {
      const scrollAmount = cardWidth * visibleCards * direction;
      carouselRef.current.scrollBy({
        left: scrollAmount,
        behavior: "smooth",
      });
    }
  };

  return (
    <section
      id="coupons"
      className="bg-[#1F3D3B] p-4 sm:p-6 md:p-8 rounded-t-[50px] sm:rounded-t-[75px] md:rounded-t-[100px]"
      style={{ boxShadow: "0 -5px 40px black" }}
      data-aos="fade-up"
    >
      <h2 className="text-3xl sm:text-4xl md:text-5xl font-light mb-4 sm:mb-6 text-center capitalize text-white p-4 sm:p-6 md:p-10">
        Coupons &amp; Deals
      </h2>
      <div className="relative">
        <div
          ref={carouselRef}
          className="grid grid-flow-col auto-cols-max gap-4 overflow-x-auto scrollbar-hide scroll-smooth snap-x snap-mandatory pb-2"
          style={{ gridAutoColumns: `${cardWidth}px` }}
        >
          {items.map((item) => (
            <div key={`${item.title}-${item.code}`} className="w-full snap-start">
              <CouponCard
                title={item.title}
                logo={item.logo}
                description={item.description}
                code={item.code}
              />
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => slideCards(-1)}
          className="absolute left-2 top-1/2 -translate-y-1/2 bg-zinc-900/90 p-2 rounded-full hover:text-black hover:bg-white z-10 text-white"
          aria-label="Previous coupons"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            className="w-6 h-6"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <button
          type="button"
          onClick={() => slideCards(1)}
          className="absolute right-2 top-1/2 -translate-y-1/2 bg-zinc-900/90 p-2 rounded-full hover:text-black hover:bg-white z-10 text-white"
          aria-label="Next coupons"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            className="w-6 h-6"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>
    </section>
  );
};

export default CouponsAndDeals;
