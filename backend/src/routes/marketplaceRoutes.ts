import { Router, Response, Request } from 'express';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { db, admin } from '../config/firebase';
import { GuideBooking, GuideReview } from '../types/schema';

const router = Router();

// Helper: update booking status inside a user's activity array
const updateActivityBooking = async (userId: string, bookingId: string, updates: Partial<any>) => {
  const userRef = db.collection('users').doc(userId);
  const userDoc = await userRef.get();
  if (userDoc.exists) {
    const data = userDoc.data();
    const activity = data?.activity || [];
    let updated = false;
    const newActivity = activity.map((act: any) => {
      if (act.bookingId === bookingId) {
        updated = true;
        return { ...act, ...updates };
      }
      return act;
    });
    if (updated) {
      await userRef.update({ activity: newActivity });
    }
  }
};

// 1. POST /api/users/onboarding-progression
router.post('/users/onboarding-progression', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const { onboardingProgress, isSkipped, travelerProfile, organizationProfile, guideProfile } =
      req.body || {};

    const userRef = db.collection('users').doc(userId);
    const userDoc = await userRef.get();

    if (!userDoc.exists) {
      return res.status(404).json({ error: 'User not found' });
    }

    const currentData: any = userDoc.data();
    // Always derive role from the database record — never trust req.body.role
    const role = currentData?.role || 'traveler';

    const clampedProgress =
      typeof onboardingProgress === 'number' && Number.isFinite(onboardingProgress)
        ? Math.min(100, Math.max(0, Math.round(onboardingProgress)))
        : 100;

    const updateData: any = {
      onboardingProgress: clampedProgress,
      onboardingCompleted: clampedProgress === 100 && !isSkipped,
      profileCompleted: clampedProgress === 100 && !isSkipped,
      ...(isSkipped ? { onboardingDismissed: true } : {}),
      last_updated: new Date().toISOString(),
    };

    if (!isSkipped) {
      if (role === 'traveler' && travelerProfile && typeof travelerProfile === 'object') {
        updateData.travelerProfile = {
          ...(currentData?.travelerProfile || {}),
          ...travelerProfile,
        };
      } else if (role === 'organizer' && organizationProfile && typeof organizationProfile === 'object') {
        updateData.organizationProfile = {
          ...(currentData?.organizationProfile || {}),
          ...organizationProfile,
          isVerified: currentData?.organizationProfile?.isVerified ?? false,
        };
      } else if (role === 'guide' && guideProfile && typeof guideProfile === 'object') {
        updateData.guideProfile = {
          ...(currentData?.guideProfile || {}),
          ...guideProfile,
          pricePerTrek: Math.max(
            100,
            Number(guideProfile.pricePerTrek) || currentData?.guideProfile?.pricePerTrek || 1000
          ),
          averageRating: currentData?.guideProfile?.averageRating ?? 0,
          totalReviews: currentData?.guideProfile?.totalReviews ?? 0,
          isActiveListing: guideProfile?.isActiveListing ?? true,
        };
      }
    }

    await userRef.update(updateData);
    return res.status(200).json({
      message: 'Onboarding progress updated successfully',
      onboardingProgress: updateData.onboardingProgress,
    });
  } catch (error: any) {
    console.error('Onboarding progression error:', error);
    return res.status(500).json({ error: 'Failed to update onboarding progress' });
  }
});

// 2. POST /api/bookings/guide-reserve
router.post('/bookings/guide-reserve', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const travelerId = req.user?.id;
    if (!travelerId) return res.status(401).json({ error: 'Unauthorized' });

    const { guideId, trekLocation, bookingDate } = req.body || {};
    if (!guideId || !trekLocation || !bookingDate) {
      return res
        .status(400)
        .json({ error: 'Guide ID, trek location and booking date are required' });
    }

    // Prevent self-booking to inflate ratings
    if (guideId === travelerId) {
      return res.status(400).json({ error: 'You cannot book yourself as a guide' });
    }

    // Validate bookingDate is a valid future/today date
    const parsedDate = new Date(bookingDate);
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    if (Number.isNaN(parsedDate.getTime()) || parsedDate < todayStart) {
      return res.status(400).json({ error: 'Booking date must be today or in the future' });
    }

    // Get traveler info
    const travelerDoc = await db.collection('users').doc(travelerId).get();
    if (!travelerDoc.exists) return res.status(404).json({ error: 'Traveler not found' });
    const travelerData = travelerDoc.data();
    const travelerName = travelerData?.name || 'Anonymous Traveler';

    // Get guide info and verify role & active listing
    const guideDoc = await db.collection('users').doc(guideId).get();
    if (!guideDoc.exists) return res.status(404).json({ error: 'Guide not found' });
    const guideData: any = guideDoc.data();

    if (guideData?.role !== 'guide' || !guideData?.guideProfile) {
      return res.status(400).json({ error: 'Target user is not a registered guide' });
    }
    if (guideData.guideProfile.isActiveListing === false) {
      return res.status(400).json({ error: 'This guide is currently not accepting bookings' });
    }

    const guideName = guideData?.name || 'Local Guide';
    // Derive escrow fee from guide's actual server-side price
    const serverAmount = Math.max(100, Number(guideData.guideProfile.pricePerTrek) || 1000);

    const bookingRef = db.collection('guideBookings').doc();
    const bookingId = bookingRef.id;

    const bookingData: GuideBooking = {
      bookingId,
      travelerId,
      travelerName,
      guideId,
      guideName,
      trekLocation: String(trekLocation).trim().slice(0, 120),
      bookingDate: String(bookingDate).trim(),
      amountPaid: serverAmount,
      escrowStatus: 'Held',
      hasLeftReview: false,
      createdAt: new Date().toISOString(),
    };

    await bookingRef.set(bookingData);

    const activityLog = {
      type: 'guide_booking',
      bookingId,
      travelerId,
      travelerName,
      guideId,
      guideName,
      trekLocation: bookingData.trekLocation,
      bookingDate: bookingData.bookingDate,
      amountPaid: serverAmount,
      escrowStatus: 'Held',
      hasLeftReview: false,
      timestamp: new Date().toISOString(),
    };

    await db.collection('users').doc(travelerId).update({
      activity: admin.firestore.FieldValue.arrayUnion(activityLog),
    });

    await db.collection('users').doc(guideId).update({
      activity: admin.firestore.FieldValue.arrayUnion(activityLog),
    });

    return res.status(201).json(bookingData);
  } catch (error: any) {
    console.error('Guide reservation error:', error);
    return res.status(500).json({ error: 'Failed to create guide reservation' });
  }
});

// 3. POST /api/bookings/release-escrow
router.post('/bookings/release-escrow', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const { bookingId } = req.body || {};
    if (!bookingId) return res.status(400).json({ error: 'Booking ID is required' });

    const bookingRef = db.collection('guideBookings').doc(bookingId);
    const bookingDoc = await bookingRef.get();

    if (!bookingDoc.exists) return res.status(404).json({ error: 'Booking not found' });
    const bookingData = bookingDoc.data() as GuideBooking;

    if (bookingData.travelerId !== userId) {
      return res.status(403).json({ error: 'You are not authorized to release this escrow' });
    }

    if (bookingData.escrowStatus !== 'Held') {
      return res
        .status(400)
        .json({ error: `Escrow status is already: ${bookingData.escrowStatus}` });
    }

    await bookingRef.update({ escrowStatus: 'Released' });
    await updateActivityBooking(bookingData.travelerId, bookingId, { escrowStatus: 'Released' });
    await updateActivityBooking(bookingData.guideId, bookingId, { escrowStatus: 'Released' });

    return res.status(200).json({ message: 'Escrow released successfully' });
  } catch (error: any) {
    console.error('Release escrow error:', error);
    return res.status(500).json({ error: 'Failed to release escrow' });
  }
});

// 4. POST /api/reviews/submit (Verified review loop with gatekeeper check)
router.post('/reviews/submit', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const travelerId = req.user?.id;
    if (!travelerId) return res.status(401).json({ error: 'Unauthorized' });

    const { guideId, ratings, reviewText } = req.body || {};
    if (!guideId || !ratings || typeof reviewText !== 'string' || !reviewText.trim()) {
      return res.status(400).json({ error: 'Guide ID, ratings, and review text are required' });
    }

    const { safety, womenSafety, languageClarity } = ratings;
    if (
      typeof safety !== 'number' ||
      safety < 1 ||
      safety > 5 ||
      typeof womenSafety !== 'number' ||
      womenSafety < 1 ||
      womenSafety > 5 ||
      typeof languageClarity !== 'number' ||
      languageClarity < 1 ||
      languageClarity > 5
    ) {
      return res.status(400).json({ error: 'Ratings must be numbers between 1 and 5' });
    }

    const bookingsSnapshot = await db
      .collection('guideBookings')
      .where('travelerId', '==', travelerId)
      .where('guideId', '==', guideId)
      .where('escrowStatus', '==', 'Released')
      .where('hasLeftReview', '==', false)
      .limit(1)
      .get();

    if (bookingsSnapshot.empty) {
      return res.status(403).json({
        error:
          'Anti-Fraud Gatekeeper: Review blocked. You must have a completed booking (Released escrow) with this guide and have not reviewed it yet.',
      });
    }

    const bookingDoc = bookingsSnapshot.docs[0];
    const bookingId = bookingDoc.id;

    const overall = parseFloat(((safety + womenSafety + languageClarity) / 3).toFixed(2));

    const travelerDoc = await db.collection('users').doc(travelerId).get();
    const travelerName = travelerDoc.data()?.name || 'Anonymous Traveler';

    const reviewRef = db.collection('guideReviews').doc();
    const reviewId = reviewRef.id;

    const reviewData: GuideReview = {
      reviewId,
      bookingId,
      travelerId,
      travelerName,
      guideId,
      ratings: {
        safety,
        womenSafety,
        languageClarity,
        overall,
      },
      reviewText: reviewText.trim().slice(0, 1000),
      createdAt: new Date().toISOString(),
    };

    await reviewRef.set(reviewData);
    await bookingDoc.ref.update({ hasLeftReview: true });
    await updateActivityBooking(travelerId, bookingId, { hasLeftReview: true });
    await updateActivityBooking(guideId, bookingId, { hasLeftReview: true });

    const reviewsSnapshot = await db
      .collection('guideReviews')
      .where('guideId', '==', guideId)
      .get();
    const allReviews = reviewsSnapshot.docs.map((doc) => doc.data() as GuideReview);
    const totalReviews = allReviews.length;
    const averageRating =
      totalReviews > 0
        ? parseFloat(
            (allReviews.reduce((sum, rev) => sum + rev.ratings.overall, 0) / totalReviews).toFixed(2)
          )
        : 0;

    await db.collection('users').doc(guideId).update({
      'guideProfile.averageRating': averageRating,
      'guideProfile.totalReviews': totalReviews,
    });

    return res.status(201).json(reviewData);
  } catch (error: any) {
    console.error('Review submit error:', error);
    return res.status(500).json({ error: 'Failed to submit review' });
  }
});

// 5. GET /api/guides (Filterable marketplace search — SAFE PUBLIC PROJECTION ONLY)
router.get('/guides', async (req: Request, res: Response) => {
  try {
    const { nativeLocation, language, maxPrice } = req.query;

    const snapshot = await db.collection('users').where('role', '==', 'guide').get();

    // Whitelist safe public fields ONLY — never leak password, email, activity, or reset tokens
    let guides = snapshot.docs
      .map((doc) => {
        const d: any = doc.data();
        return {
          id: doc.id,
          uid: doc.id,
          name: d.name || 'Local Guide',
          role: 'guide' as const,
          profile_picture: d.profile_picture || null,
          guideProfile: d.guideProfile || null,
        };
      })
      .filter((g) => g.guideProfile && g.guideProfile.isActiveListing !== false);

    if (typeof nativeLocation === 'string' && nativeLocation.trim()) {
      const locFilter = nativeLocation.trim().toLowerCase();
      guides = guides.filter((g) =>
        g.guideProfile?.nativeLocation?.toLowerCase().includes(locFilter)
      );
    }

    if (typeof language === 'string' && language.trim()) {
      const langFilter = language.trim().toLowerCase();
      guides = guides.filter((g) =>
        g.guideProfile?.languagesSpoken?.some((l: string) => l.toLowerCase() === langFilter)
      );
    }

    if (typeof maxPrice === 'string' && maxPrice.trim()) {
      const priceFilter = parseFloat(maxPrice);
      if (Number.isFinite(priceFilter) && priceFilter >= 0) {
        guides = guides.filter((g) => (g.guideProfile?.pricePerTrek ?? 0) <= priceFilter);
      }
    }

    return res.status(200).json(guides);
  } catch (error: any) {
    console.error('Get guides error:', error);
    return res.status(500).json({ error: 'Failed to fetch guides' });
  }
});

// 6. GET /api/guides/:id/reviews
router.get('/guides/:id/reviews', async (req: Request, res: Response) => {
  try {
    const guideId = req.params.id;
    const snapshot = await db.collection('guideReviews').where('guideId', '==', guideId).get();
    const reviews = snapshot.docs.map((doc) => doc.data() as GuideReview);
    return res.status(200).json(reviews);
  } catch (error: any) {
    console.error('Get guide reviews error:', error);
    return res.status(500).json({ error: 'Failed to fetch guide reviews' });
  }
});

// 7. POST /api/reviews/:id/reply
router.post('/reviews/:id/reply', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const guideId = req.user?.id;
    if (!guideId) return res.status(401).json({ error: 'Unauthorized' });

    const reviewId = req.params.id as string;
    const { replyText } = req.body || {};

    if (typeof replyText !== 'string' || !replyText.trim()) {
      return res.status(400).json({ error: 'Reply text is required' });
    }

    const reviewRef = db.collection('guideReviews').doc(reviewId);
    const reviewDoc = await reviewRef.get();

    if (!reviewDoc.exists) return res.status(404).json({ error: 'Review not found' });
    const reviewData = reviewDoc.data() as GuideReview;

    if (reviewData.guideId !== guideId) {
      return res.status(403).json({ error: 'Only the assigned guide can reply to this review' });
    }

    const sanitizedReply = replyText.trim().slice(0, 1000);
    await reviewRef.update({ replyText: sanitizedReply });
    return res.status(200).json({ message: 'Reply posted successfully', replyText: sanitizedReply });
  } catch (error: any) {
    console.error('Reply post error:', error);
    return res.status(500).json({ error: 'Failed to post reply' });
  }
});

export default router;
