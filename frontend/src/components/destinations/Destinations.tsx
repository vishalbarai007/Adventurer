import React, { useState, useEffect, useRef, useCallback, FC } from 'react';
import { Link } from 'react-router-dom';
import ScrollDownButton from '@/components/common/ScrollDownButton';

interface CarouselItem {
  image: string;
  author: string;
  title: string;
  topic: string;
  url: string;
  description: string;
}

const INITIAL_ITEMS: CarouselItem[] = [
  {
    image: 'https://res.cloudinary.com/djk32h7rn/image/upload/q_auto,f_auto/v1778056494/adventurer_assets_migration/images/Rajmachi_hmbkia.jpg',
    author: 'FORTS',
    title: 'Freedom Begins from Here',
    topic: 'Trekking',
    url: '/destinations/historical',
    description:
      'Uncover the spirit of freedom as you trek across historic forts. Each step brings you closer to breathtaking views and unforgettable experiences.',
  },
  {
    image: 'https://res.cloudinary.com/djk32h7rn/image/upload/q_auto,f_auto/v1778056287/adventurer_assets_migration/images/Summer2_sq4skx.jpg',
    author: 'BEACHES',
    title: 'Ride the Waves',
    topic: 'Water Sports',
    url: '/destinations/beaches',
    description:
      'Dive into adventure with thrilling water sports. From jet skiing to surfing, feel the rush of adrenaline on serene beaches.',
  },
  {
    image: 'https://res.cloudinary.com/djk32h7rn/image/upload/q_auto,f_auto/v1778057683/adventurer_assets_migration/images/thoseghar_qaik9s.jpg',
    author: 'WATERFALLS',
    title: 'Dive Deep in Nature',
    topic: 'Plunging Adventures',
    url: '/destinations/waterfalls',
    description:
      'Experience the exhilarating plunge into nature’s wonders. Conquer waterfalls with a heart-pounding jump that connects you to the wild.',
  },
  {
    image: 'https://res.cloudinary.com/djk32h7rn/image/upload/q_auto,f_auto/v1778057442/adventurer_assets_migration/images/andheri_ycuval.jpg',
    author: 'SANCTUARY',
    title: 'Create Memories for a Lifetime',
    topic: 'Wildlife Safari',
    url: '/destinations/sanctuary',
    description:
      'Explore the untamed beauty of sanctuaries. Witness majestic animals in their natural habitats and create memories you’ll cherish forever.',
  },
  {
    image: 'https://res.cloudinary.com/djk32h7rn/image/upload/q_auto,f_auto/v1778056300/adventurer_assets_migration/images/Mahabaleshwar_yf3qxa.png',
    author: 'HILL STATIONS',
    title: 'Serene Escapes',
    topic: 'Family & Friends',
    url: '/destinations/family-friendly',
    description:
      'Rejuvenate in the tranquil beauty of hill stations. Perfect for bonding with loved ones amidst picturesque landscapes.',
  },
  {
    image: 'https://res.cloudinary.com/djk32h7rn/image/upload/q_auto,f_auto/v1778056188/adventurer_assets_migration/images/SoloTravelling_xywhrh.png',
    author: 'THE SOLO EXPLORER',
    title: 'Find Your Path',
    topic: 'Solo Adventures',
    url: '/destinations/solo-travel',
    description:
      'Embark on a journey of self-discovery. Perfect for independent adventurers seeking solitude and the thrill of uncharted paths.',
  },
  {
    image: 'https://res.cloudinary.com/djk32h7rn/image/upload/q_auto,f_auto/v1778056105/adventurer_assets_migration/images/EcoTrails_cqzkf1.png',
    author: 'THE NATURE LOVER',
    title: 'Harmony with Nature',
    topic: 'Eco Trails',
    url: '/destinations/wildlife',
    description:
      'Connect with the earth on peaceful eco trails. Immerse yourself in flora and fauna that will soothe your soul.',
  },
];

const Carousel: FC = () => {
  const [items, setItems] = useState<CarouselItem[]>(INITIAL_ITEMS);
  const slidingRef = useRef(false);
  const thumbnailRef = useRef<HTMLDivElement>(null);
  const slideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const rotateItems = useCallback((direction: number) => {
    setItems((prevItems) => {
      const next = [...prevItems];
      if (direction < 0) {
        const first = next.shift();
        if (first) next.push(first);
      } else {
        const last = next.pop();
        if (last) next.unshift(last);
      }
      return next;
    });
  }, []);

  const slideThumbnails = useCallback(
    (direction: number) => {
      if (slidingRef.current) return;
      slidingRef.current = true;

      const container = thumbnailRef.current;
      if (container && container.children.length > 0) {
        const itemWidth = (container.children[0] as HTMLElement).clientWidth || 160;
        const gap = 20;
        container.style.transition = 'transform 0.3s ease-in-out';
        container.style.transform = `translateX(${direction * (itemWidth + gap)}px)`;

        if (slideTimerRef.current) clearTimeout(slideTimerRef.current);
        slideTimerRef.current = setTimeout(() => {
          rotateItems(direction);
          if (thumbnailRef.current) {
            thumbnailRef.current.style.transition = 'none';
            thumbnailRef.current.style.transform = 'translateX(0)';
          }
          slidingRef.current = false;
        }, 300);
      } else {
        rotateItems(direction);
        slidingRef.current = false;
      }
    },
    [rotateItems]
  );

  const nextSlide = useCallback(() => slideThumbnails(-1), [slideThumbnails]);
  const prevSlide = useCallback(() => slideThumbnails(1), [slideThumbnails]);

  useEffect(() => {
    const interval = setInterval(nextSlide, 5000);
    return () => {
      clearInterval(interval);
      if (slideTimerRef.current) clearTimeout(slideTimerRef.current);
    };
  }, [nextSlide]);

  const activeItem = items[0];

  return (
    <div className="carousel relative h-screen w-full overflow-hidden">
      <div
        className="absolute inset-0 bg-cover bg-center transition-all duration-500 ease-in-out"
        style={{ backgroundImage: `url(${activeItem.image})` }}
      />

      <div className="list absolute inset-0">
        {items.map((item, index) => (
          <div
            key={item.author}
            className={`item absolute inset-0 transition-opacity duration-700 ${
              index === 0 ? 'z-10 opacity-100' : 'opacity-0 pointer-events-none'
            }`}
          >
            <img
              src={item.image}
              alt={`${item.title} - ${item.topic}`}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/40 to-black/35" />

            <div className="content absolute top-[14%] left-1/2 -translate-x-1/2 w-11/12 max-w-screen-lg text-white sm:top-[16%] md:top-[20%] lg:top-1/4">
              <div className="author font-bold tracking-[0.2em] text-brand-gold text-sm md:text-base">
                {item.author}
              </div>
              <h1 className="title text-3xl sm:text-4xl md:text-5xl text-white font-bold leading-tight drop-shadow-md mt-1">
                {item.title}
              </h1>
              <div className="topic text-2xl sm:text-3xl md:text-5xl font-bold leading-tight text-[#ffaa1c] drop-shadow-md mt-1">
                {item.topic}
              </div>
              <p className="description mt-4 text-base sm:text-lg md:text-xl text-white/90 max-w-2xl leading-relaxed drop-shadow">
                {item.description}
              </p>
              <div className="mt-6">
                <Link
                  to={item.url}
                  className="inline-flex items-center px-6 py-2.5 rounded-full bg-brand-gold text-[#012c18] font-semibold text-sm hover:brightness-110 transition-all shadow-lg"
                >
                  Explore {item.topic}
                </Link>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="thumbnail hidden sm:block overflow-hidden absolute bottom-6 left-[42%] right-4 z-20 p-3">
        <div ref={thumbnailRef} className="flex gap-5">
          {items.map((item) => (
            <div
              key={item.author}
              className="item w-40 h-56 shrink-0 relative rounded-xl overflow-hidden shadow-xl border border-white/15"
            >
              <Link to={item.url} className="block w-full h-full">
                <img
                  src={item.image}
                  alt={`${item.title} thumbnail`}
                  className="w-full h-full object-cover rounded-xl"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                <div className="content absolute bottom-2 left-2.5 right-2.5 text-white">
                  <div className="title font-semibold text-sm leading-tight">{item.title}</div>
                  <div className="description font-light text-xs text-white/80 mt-0.5">{item.topic}</div>
                </div>
              </Link>
            </div>
          ))}
        </div>
      </div>

      <div className="arrows absolute bottom-10 left-[5%] md:left-[10%] lg:left-[15%] z-20 flex gap-3 sm:gap-4">
        <button
          type="button"
          onClick={prevSlide}
          aria-label="Previous destination slide"
          className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-black/45 hover:bg-black/70 border border-white/25 text-white font-bold backdrop-blur-sm transition-colors"
        >
          &lt;
        </button>
        <button
          type="button"
          onClick={nextSlide}
          aria-label="Next destination slide"
          className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-black/45 hover:bg-black/70 border border-white/25 text-white font-bold backdrop-blur-sm transition-colors"
        >
          &gt;
        </button>
      </div>
    </div>
  );
};

const Destinations: React.FC = () => {
  return (
    <div className="destinations-page">
      <Carousel />
      <ScrollDownButton />
    </div>
  );
};

export default Destinations;
