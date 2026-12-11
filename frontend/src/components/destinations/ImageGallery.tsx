import React, { useState } from "react";
// import { FcLike } from "react-icons/fc";
import galleryItemsData from '@/data/ImageGalleryItems.json';

type GalleryItem = {
  video: string | undefined;
  image: string;
  like: number;
  name: string;
};

const ImageGallery: React.FC = () => {
  const [items] = useState<GalleryItem[]>(galleryItemsData);
  const [currentVideoIndex, setCurrentVideoIndex] = useState<number>(0);

  // const handleLike = (index: number) => {
  //   setItems(prevItems =>
  //     prevItems.map((item, i) =>
  //       i === index ? { ...item, like: item.like + 1 } : item
  //     )
  //   );
  // };

  const handleImageClick = (index: number) => {
    setCurrentVideoIndex(index);
  };

  return (
    <div className="bg-[#EADED0] px-4 sm:px-4 lg:px-8 py-12">
      <h2 
        className="text-3xl sm:text-3xl lg:text-5xl font-light text-center capitalize text-[#1a1a1a]" 
        id="target-section" 
        data-aos="fade-up"
      >
        Most Famous in Maharashtra
      </h2>
      <p 
        className="w-full sm:w-full lg:w-1/2 block mx-auto mt-4 sm:mt-4 lg:mt-8 text-center leading-relaxed text-[#2d2d2d]/80 pb-6 sm:pb-6 lg:pb-10" 
        data-aos="fade-up"
      >
        Discover the unparalleled charm of Maharashtra, a treasure trove of culture, history, and natural beauty. From the majestic forts of Raigad and Sinhagad to the serene beaches of Alibaug and Ganpatipule, every destination tells a story. Explore the breathtaking Sahyadri hills, enchanting caves of Ajanta and Ellora, and vibrant cities like Mumbai and Pune. Whether you're seeking adventure, tranquility, or heritage, Maharashtra has something extraordinary for everyone. Start your unforgettable journey here!
      </p>
      
      <div className="flex flex-col lg:flex-row gap-6 image-gallery justify-center items-center w-full bg-[#EADED0]">
        <div 
          className="left-section relative w-full lg:w-1/2 bg-[#EADED0] flex flex-col justify-center items-center" 
          data-aos="fade-up"
        >
          <div className="grid grid-cols-2 gap-3 lg:gap-4 p-2 lg:p-6 w-full">
            {items.map((item, index) => (
              <button
                type="button"
                key={item.name || index}
                className={`overflow-hidden rounded-xl relative cursor-pointer text-left border-2 transition-all ${
                  currentVideoIndex === index ? "border-[#012c18] ring-2 ring-[#012c18]/30" : "border-transparent"
                }`}
                onClick={() => handleImageClick(index)}
                aria-label={`Preview ${item.name} video`}
              >
                <img
                  src={item.image}
                  alt={item.name}
                  title={item.name}
                  className="w-full h-[150px] lg:h-[200px] object-cover rounded-xl transition-transform duration-300 hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent rounded-xl" />
                <span className="block w-full text-center text-base lg:text-xl font-bold absolute bottom-3 left-0 px-2 text-[#EADED0] drop-shadow">
                  {item.name}
                </span>
              </button>
            ))}
          </div>
        </div>
        
        <div className="w-full lg:w-1/2 flex items-center justify-center p-2 lg:p-5">
          {items[currentVideoIndex]?.video && (
            <video
              key={currentVideoIndex}
              src={items[currentVideoIndex].video}
              className="w-full h-[300px] lg:h-[460px] object-cover rounded-2xl shadow-lg"
              autoPlay
              loop
              muted
              playsInline
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default ImageGallery;

