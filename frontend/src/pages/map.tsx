import React, { useState, useEffect, useCallback, useMemo } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import httpClient from "@/services/httpClient";
import { useSEO } from "@/hooks/useSEO";
import icon from "leaflet/dist/images/marker-icon.png";
import iconShadow from "leaflet/dist/images/marker-shadow.png";

const DefaultIcon = L.icon({
  iconUrl: icon,
  shadowUrl: iconShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

L.Marker.prototype.options.icon = DefaultIcon;

interface TouristSpot {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  description: string;
  rating: number;
  distance: number;
}

interface UserLocation {
  latitude: number;
  longitude: number;
  city?: string;
  region?: string;
}

const MapRecenter = ({ position }: { position: [number, number] }) => {
  const map = useMap();
  useEffect(() => {
    map.setView(position, map.getZoom());
  }, [position, map]);
  return null;
};

const MapRef = ({ setMapRef }: { setMapRef: (map: L.Map) => void }) => {
  const map = useMap();
  useEffect(() => {
    setMapRef(map);
  }, [map, setMapRef]);
  return null;
};

const Map: React.FC = () => {
  useSEO({
    title: "Nearby Adventure Map",
    description: "Explore nearby trekking trails and tourist spots around your location.",
  });

  const [userLocation, setUserLocation] = useState<UserLocation | null>(null);
  const [spots, setSpots] = useState<TouristSpot[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [maxDistance, setMaxDistance] = useState<number>(20);
  const [mapInstance, setMapInstance] = useState<L.Map | null>(null);

  const fetchNearbySpots = useCallback(
    async (
      coordinates: { latitude: number; longitude: number } | null,
      radiusKm: number
    ) => {
      try {
        const response = await httpClient.post("/api/nearby-spots", {
          coordinates,
          maxDistance: radiusKm,
        });

        if (response.data && Array.isArray(response.data.spots)) {
          setSpots(response.data.spots);
          if (!coordinates && response.data.user_location) {
            setUserLocation(response.data.user_location);
          }
        }
      } catch (err) {
        console.error("Error fetching nearby spots:", err);
        setError("Failed to fetch nearby tourist spots. Please try again shortly.");
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const getUserLocation = useCallback(() => {
    setLoading(true);
    setError(null);

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const userCoords = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          };
          setUserLocation(userCoords);
          fetchNearbySpots(userCoords, maxDistance);
        },
        () => {
          setUserLocation(null);
          fetchNearbySpots(null, maxDistance);
          setError("Could not access GPS location. Showing spots near your approximate IP location.");
        }
      );
    } else {
      setUserLocation(null);
      fetchNearbySpots(null, maxDistance);
      setError("Geolocation is unavailable. Showing spots near your approximate IP location.");
    }
  }, [fetchNearbySpots, maxDistance]);

  // Initial load once
  useEffect(() => {
    getUserLocation();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Debounce radius slider refetches
  useEffect(() => {
    if (!userLocation) return;
    const timer = window.setTimeout(() => {
      fetchNearbySpots(
        { latitude: userLocation.latitude, longitude: userLocation.longitude },
        maxDistance
      );
    }, 300);
    return () => window.clearTimeout(timer);
  }, [maxDistance, userLocation, fetchNearbySpots]);

  const userIcon = useMemo(
    () =>
      L.divIcon({
        className: "",
        html: `<div style="width:18px;height:18px;border-radius:9999px;background:#2563eb;border:3px solid #ffffff;box-shadow:0 2px 8px rgba(0,0,0,0.4);"></div>`,
        iconSize: [18, 18],
        iconAnchor: [9, 9],
      }),
    []
  );

  const touristIcon = useMemo(
    () =>
      L.divIcon({
        className: "",
        html: `<div style="width:18px;height:18px;border-radius:9999px;background:#dc2626;border:3px solid #ffffff;box-shadow:0 2px 8px rgba(0,0,0,0.4);"></div>`,
        iconSize: [18, 18],
        iconAnchor: [9, 9],
      }),
    []
  );

  const formatDesc = (desc?: string) => {
    if (!desc || !desc.trim()) return "No description available.";
    return desc.length > 150 ? `${desc.slice(0, 150)}...` : desc;
  };

  return (
    <div className="flex flex-col h-full min-h-screen bg-white dark:bg-[#0c130e] text-zinc-900 dark:text-zinc-100">
      <div className="bg-white dark:bg-[#121c15] shadow p-4 pt-16 md:pt-4 border-b border-gray-200 dark:border-zinc-800">
        <h1 className="text-2xl font-bold text-gray-800 dark:text-white">
          Nearby Tourist Spots
        </h1>
        <div className="mt-3 flex flex-wrap gap-4 items-center">
          <div className="min-w-[180px]">
            <label
              htmlFor="maxDistance"
              className="block text-sm font-medium text-gray-700 dark:text-zinc-300"
            >
              Search Radius: <strong>{maxDistance} km</strong>
            </label>
            <input
              type="range"
              id="maxDistance"
              min="5"
              max="50"
              step="5"
              value={maxDistance}
              onChange={(e) => setMaxDistance(Number(e.target.value))}
              className="mt-1 block w-full accent-emerald-600"
            />
          </div>
          <button
            type="button"
            onClick={getUserLocation}
            className="px-4 py-2 bg-emerald-700 text-white rounded-lg hover:bg-emerald-800 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            Refresh Location
          </button>
        </div>
      </div>

      {error && (
        <div
          className="bg-amber-50 dark:bg-amber-950/40 border-l-4 border-amber-500 text-amber-800 dark:text-amber-200 p-3 text-sm"
          role="alert"
        >
          <p>{error}</p>
        </div>
      )}

      <div className="flex flex-col lg:flex-row flex-1 overflow-hidden">
        {/* Map */}
        <div className="w-full lg:w-2/3 h-[50vh] lg:h-auto relative">
          {loading ? (
            <div className="flex items-center justify-center h-full bg-gray-100 dark:bg-zinc-900">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-emerald-600" />
            </div>
          ) : userLocation ? (
            <MapContainer
              center={[userLocation.latitude, userLocation.longitude]}
              zoom={12}
              style={{ height: "100%", width: "100%" }}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <MapRef setMapRef={setMapInstance} />
              <MapRecenter position={[userLocation.latitude, userLocation.longitude]} />

              <Marker position={[userLocation.latitude, userLocation.longitude]} icon={userIcon}>
                <Popup>
                  <div>
                    <h3 className="font-bold">Your Location</h3>
                    {userLocation.city && (
                      <p>
                        {userLocation.city}, {userLocation.region}
                      </p>
                    )}
                  </div>
                </Popup>
              </Marker>

              {spots.map((spot) => {
                const safeRating = Number(spot.rating || 0);
                return (
                  <Marker
                    key={spot.id}
                    position={[spot.latitude, spot.longitude]}
                    icon={touristIcon}
                  >
                    <Popup>
                      <div className="max-w-xs">
                        <h3 className="font-bold text-base">{spot.name}</h3>
                        <p className="text-xs text-amber-600 font-semibold my-1">
                          Rating: {safeRating.toFixed(1)} / 5
                        </p>
                        <p className="text-gray-700 text-xs mb-2">{formatDesc(spot.description)}</p>
                        <p className="text-xs font-semibold">Distance: {spot.distance} km</p>
                      </div>
                    </Popup>
                  </Marker>
                );
              })}
            </MapContainer>
          ) : (
            <div className="flex items-center justify-center h-full bg-gray-100 dark:bg-zinc-900">
              <p>Location data is unavailable</p>
            </div>
          )}
        </div>

        {/* Sidebar with spot list */}
        <div className="w-full lg:w-1/3 bg-white dark:bg-[#121c15] border-t lg:border-t-0 lg:border-l border-gray-200 dark:border-zinc-800 overflow-y-auto max-h-[45vh] lg:max-h-none">
          <div className="p-4">
            <h2 className="text-lg font-semibold mb-4">Tourist Spots ({spots.length})</h2>

            {spots.length === 0 && !loading ? (
              <p className="text-gray-500 text-sm">No tourist spots found nearby.</p>
            ) : (
              <ul className="space-y-3">
                {spots.map((spot) => {
                  const safeRating = Number(spot.rating || 0);
                  return (
                    <li key={spot.id}>
                      <button
                        type="button"
                        className="w-full text-left border border-gray-200 dark:border-zinc-800 rounded-xl p-3 hover:bg-gray-50 dark:hover:bg-zinc-800/60 transition"
                        onClick={() => {
                          if (mapInstance) {
                            mapInstance.setView([spot.latitude, spot.longitude], 15);
                          }
                        }}
                      >
                        <h3 className="font-bold text-sm">{spot.name}</h3>
                        <p className="text-xs text-amber-600 font-medium my-1">
                          ★ {safeRating.toFixed(1)}
                        </p>
                        <p className="text-xs text-gray-600 dark:text-zinc-400 line-clamp-2">
                          {spot.description || "No description available."}
                        </p>
                        <div className="mt-2 flex justify-between items-center">
                          <span className="text-xs font-medium bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 px-2 py-0.5 rounded-full">
                            {spot.distance} km away
                          </span>
                          <span className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold">
                            View on map
                          </span>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Map;
