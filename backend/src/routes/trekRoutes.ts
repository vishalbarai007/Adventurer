import { Router, Request, Response } from 'express';
import { authenticateToken, checkRole, AuthRequest } from '../middleware/auth';
import { db } from '../config/firebase';

const router = Router();

// Public catalog of all published trek listings
router.get('/listings', async (_req: Request, res: Response) => {
  try {
    const snapshot = await db.collection('listings').orderBy('createdAt', 'desc').get();
    const listings: any[] = [];
    snapshot.forEach((doc) => {
      const data = doc.data();
      listings.push({
        id: doc.id,
        ...data,
        createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : data.createdAt,
      });
    });
    return res.status(200).json(listings);
  } catch (error: any) {
    console.error(`Error fetching listings: ${error}`);
    return res.status(500).json({ error: 'Failed to fetch listings' });
  }
});

// Authenticated organizer's own listings — strictly scoped to req.user.id (prevents IDOR)
router.get('/my-listings', authenticateToken, async (req: AuthRequest, res: Response) => {
  const userId = req.user?.id;
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  try {
    const snapshot = await db.collection('listings').where('organizerId', '==', userId).get();
    const listings: any[] = [];
    snapshot.forEach((doc) => {
      const data = doc.data();
      listings.push({
        id: doc.id,
        ...data,
        createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : data.createdAt,
      });
    });
    return res.status(200).json(listings);
  } catch (error: any) {
    console.error(`Error fetching my listings: ${error}`);
    return res.status(500).json({ error: 'Failed to fetch your listings' });
  }
});

// Create listing — enforce organizer role and derive organizerId strictly from authenticated token
router.post(
  '/listings',
  authenticateToken,
  checkRole(['organizer']),
  async (req: AuthRequest, res: Response) => {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    try {
      const data = req.body || {};
      const title = typeof data.title === 'string' ? data.title.trim() : '';
      const price = Number(data.price);
      const slots = Number(data.slots);

      if (!title) {
        return res.status(400).json({ error: 'Listing title is required' });
      }
      if (!Number.isFinite(price) || price < 0) {
        return res.status(400).json({ error: 'Price must be a non-negative number' });
      }
      if (!Number.isFinite(slots) || slots < 1) {
        return res.status(400).json({ error: 'Slots must be at least 1' });
      }

      const listingRef = db.collection('listings').doc();
      const listingData = {
        listingId: listingRef.id,
        organizerId: userId,
        type: typeof data.type === 'string' ? data.type.trim().slice(0, 40) : 'trek',
        title: title.slice(0, 120),
        price,
        location: data.location && typeof data.location === 'object' ? data.location : {},
        slots: Math.round(slots),
        images: Array.isArray(data.images) ? data.images.slice(0, 10) : [],
        createdAt: new Date().toISOString(),
      };

      await listingRef.set(listingData);
      return res.status(201).json({ id: listingRef.id, ...listingData });
    } catch (error: any) {
      console.error(`Error creating listing: ${error}`);
      return res.status(500).json({ error: 'Failed to create listing' });
    }
  }
);

export default router;
