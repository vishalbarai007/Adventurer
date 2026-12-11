import React, { useState } from "react";
import httpClient from "@/services/httpClient";

type TouristSpot = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  description: string;
  rating: number;
  distance: number;
};

const ExplorePlaces: React.FC = () => {
  const [nearbySpots, setNearbySpots] = useState<TouristSpot[]>([]);
  const [userLocation, setUserLocation] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [locationStatus, setLocationStatus] = useState<string>("idle");

  const fetchNearbySpots = async (latitude?: number, longitude?: number) => {
    try {
      setLocationStatus("loading");
      const payload =
        latitude !== undefined && longitude !== undefined
          ? { coordinates: { latitude, longitude }, maxDistance: 20 }
          : { maxDistance: 20 };

      const response = await httpClient.post("/api/nearby-spots", payload);
      if (response.data?.user_location) {
        setUserLocation(response.data.user_location);
      }
      setNearbySpots(Array.isArray(response.data?.spots) ? response.data.spots : []);
      setLocationStatus("success");
    } catch (error) {
      console.error("Error fetching nearby spots:", error);
      setLocationStatus("error");
    }
  };

  const getUserLocation = () => {
    setLocationStatus("requesting");

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setUserLocation({ latitude, longitude });
          fetchNearbySpots(latitude, longitude);
        },
        () => {
          setLocationStatus("denied");
          fetchNearbySpots();
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
      );
    } else {
      setLocationStatus("unsupported");
      fetchNearbySpots();
    }
  };

  return (
    <div className="ExplorePlaces bg-[#EADED0] min-h-screen">
      <section
        className="relative w-full py-8 sm:py-12 md:py-16 lg:py-20 px-4 sm:px-6 md:px-8 lg:px-[10vw] text-black"
        id="explore-section"
      >
        <h2
          className="text-3xl sm:text-4xl md:text-5xl font-light text-center capitalize"
          data-aos="fade-up"
        >
          Explore Adventurous Spots Nearby
        </h2>

        <div className="w-full max-w-md mx-auto mt-8 bg-white p-5 rounded-xl shadow-md">
          <h3 className="text-xl font-semibold mb-2">Find nearby adventures</h3>
          <p className="mb-4 text-sm text-gray-600">
            Allow location access to discover tourist spots and adventure activities near you.
          </p>

          {(locationStatus === "idle" ||
            locationStatus === "denied" ||
            locationStatus === "unsupported") && (
            <button
              type="button"
              onClick={getUserLocation}
              className="w-full py-2.5 px-4 bg-[#012c18] text-white rounded-md hover:bg-[#024d2b] transition font-medium"
            >
              {locationStatus === "denied" ? "Try Again" : "Share My Location"}
            </button>
          )}
          {locationStatus === "requesting" && (
            <p className="text-emerald-700 text-sm">Requesting location access...</p>
          )}
          {locationStatus === "loading" && (
            <p className="text-emerald-700 text-sm">Finding nearby spots...</p>
          )}
          {locationStatus === "error" && (
            <div>
              <p className="text-red-600 text-sm mb-2">Unable to find nearby locations.</p>
              <button
                type="button"
                onClick={getUserLocation}
                className="w-full py-2 px-4 bg-[#012c18] text-white rounded-md hover:bg-[#024d2b] transition"
              >
                Try Again
              </button>
            </div>
          )}
        </div>

        {userLocation && (
          <div className="mt-4 text-center">
            <p className="text-sm text-gray-600">
              Your location: {userLocation.latitude.toFixed(4)},{" "}
              {userLocation.longitude.toFixed(4)}
            </p>
          </div>
        )}

        <div className="mt-8">
          {nearbySpots.length > 0 && (
            <h3 className="text-2xl font-bold mb-4">Nearby Tourist Spots</h3>
          )}
          {locationStatus === "success" && nearbySpots.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {nearbySpots.map((spot) => (
                <div key={spot.id} className="bg-white p-4 rounded-xl shadow-md">
                  <h4 className="text-lg font-semibold">{spot.name}</h4>
                  <p className="text-sm text-gray-600 mt-1">{spot.description}</p>
                  <p className="text-xs font-semibold text-emerald-700 mt-2">
                    Distance: {spot.distance} km
                  </p>
                </div>
              ))}
            </div>
          ) : locationStatus === "success" && nearbySpots.length === 0 ? (
            <p className="text-center text-gray-600">No nearby spots found in your area.</p>
          ) : null}
        </div>
      </section>
    </div>
  );
};

export default ExplorePlaces;
