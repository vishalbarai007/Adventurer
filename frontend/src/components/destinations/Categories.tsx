import { Link } from "react-router-dom";
import data from "@/data/CatagoriesData.json";

const TravelCategories = () => {
  return (
    <div className="px-4 py-8 sm:px-6 md:px-8 lg:px-16" id="adventure-activities">
      <h2
        className="text-3xl sm:text-4xl md:text-5xl font-light text-center capitalize pt-6 sm:pt-8 md:pt-10"
        data-aos="fade-up"
      >
        Your Travel Categories
      </h2>
      <p
        className="w-full sm:w-3/4 md:w-2/3 lg:w-1/2 mx-auto mt-4 sm:mt-6 md:mt-8 text-center leading-[25px] opacity-70"
        data-aos="fade-up"
      >
        Discover your next adventure with our curated selection of travel categories. Explore
        diverse destinations and unique experiences.
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6 md:gap-8 p-4 sm:p-6 md:p-8 mx-auto max-w-7xl">
        {data.map((item) => (
          <Link
            key={item.link}
            to={item.link}
            className="group block rounded-xl relative w-full h-64 sm:h-56 md:h-64 bg-zinc-700 overflow-hidden shadow-md hover:shadow-xl transition-shadow"
            data-aos="fade-up"
          >
            <div className="overflow-hidden rounded-xl w-full h-full">
              <img
                src={item.image}
                alt={item.heading}
                title={item.heading}
                loading="lazy"
                className="w-full h-full object-cover rounded-xl transition-transform duration-700 group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
            </div>
            <h3 className="text-center text-xl sm:text-2xl font-bold absolute bottom-6 left-1/2 -translate-x-1/2 w-full px-3 text-white drop-shadow">
              {item.heading}
            </h3>
          </Link>
        ))}
      </div>
    </div>
  );
};

export default TravelCategories;
