import { Router, Request, Response } from 'express';
import { LocationRecommender } from '../utils/geo';

const router = Router();
const recommender = new LocationRecommender();

router.post('/nearby-spots', async (req: Request, res: Response) => {
  try {
    const data = req.body || {};
    const userCoords = data.coordinates;
    let userLocation: { latitude: number; longitude: number; city?: string; region?: string } | null =
      null;

    if (userCoords && (userCoords.latitude !== undefined || userCoords.longitude !== undefined)) {
      const hasValidLat =
        typeof userCoords.latitude === 'number' ||
        (typeof userCoords.latitude === 'string' && userCoords.latitude.trim() !== '');
      const hasValidLng =
        typeof userCoords.longitude === 'number' ||
        (typeof userCoords.longitude === 'string' && userCoords.longitude.trim() !== '');

      const lat = hasValidLat ? Number(userCoords.latitude) : NaN;
      const lng = hasValidLng ? Number(userCoords.longitude) : NaN;

      if (
        !Number.isFinite(lat) ||
        !Number.isFinite(lng) ||
        lat < -90 ||
        lat > 90 ||
        lng < -180 ||
        lng > 180
      ) {
        return res.status(400).json({
          error: 'Invalid coordinates. Latitude must be between -90 and 90, longitude between -180 and 180.',
        });
      }

      userLocation = { latitude: lat, longitude: lng };
    } else {
      let ipAddress = req.ip || req.socket.remoteAddress;
      if (ipAddress && ipAddress.includes('::ffff:')) {
        ipAddress = ipAddress.split('::ffff:')[1];
      }

      if (ipAddress === '127.0.0.1' || ipAddress === '::1' || !ipAddress) {
        userLocation = {
          latitude: 19.076,
          longitude: 72.8777,
          city: 'Mumbai',
          region: 'Maharashtra',
        };
      } else {
        userLocation = await recommender.getLocationFromIp(ipAddress);
      }

      if (!userLocation) {
        userLocation = {
          latitude: 28.6139,
          longitude: 77.209,
          city: 'New Delhi',
          region: 'Delhi',
        };
      }
    }

    const parsedDistance = Number(data.maxDistance);
    const maxDistance =
      Number.isFinite(parsedDistance) && parsedDistance > 0
        ? Math.min(parsedDistance, 500)
        : 20;

    const nearbySpots = await recommender.findNearbySpots(userLocation, maxDistance);

    return res.json({
      user_location: userLocation,
      spots: nearbySpots,
    });
  } catch (error: any) {
    console.error(`Error in nearby-spots endpoint: ${error}`);
    return res.status(500).json({ error: 'Failed to find nearby spots' });
  }
});

export default router;
