import { Router, Request, Response } from 'express';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { db } from '../config/firebase';

const router = Router();

// GET /api/user/profile -> Authenticated user's full profile
router.get('/profile', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const userDoc = await db.collection('users').doc(userId).get();
    if (!userDoc.exists) {
      return res.status(404).json({ error: 'User not found' });
    }

    const userData: any = userDoc.data();
    return res.json({
      id: userId,
      uid: userId,
      email: userData.email,
      profile_picture: userData.profile_picture || null,
      name: userData.name || '',
      bio: userData.bio || '',
      role: userData.role || 'traveler',
      profileCompleted: userData.profileCompleted ?? false,
      onboardingCompleted: userData.onboardingCompleted ?? false,
      onboardingDismissed: userData.onboardingDismissed ?? false,
      onboardingProgress: userData.onboardingProgress ?? 33,
      socialLinks: userData.socialLinks || {
        instagramUsername: null,
        instagramProfileUrl: null,
        isInstagramLinked: false,
      },
      gender: userData.gender || userData.travelerProfile?.gender || null,
      dateOfBirth: userData.dateOfBirth || userData.travelerProfile?.dateOfBirth || null,
      residentialAddress: userData.residentialAddress || null,
      emergencyContact: userData.emergencyContact ||
        userData.travelerProfile?.emergencyContact || {
          name: '',
          phone: '',
          relation: '',
        },
      travelerProfile: userData.travelerProfile || null,
      organizationProfile: userData.organizationProfile || null,
      guideProfile: userData.guideProfile || null,
      businessDetails: userData.businessDetails || null,
    });
  } catch (error: any) {
    console.error('Get profile error:', error);
    return res.status(500).json({ error: 'Failed to load profile' });
  }
});

// PUT /api/user/profile -> Update safe profile fields (Instagram, personal details, bio, etc.)
router.put('/profile', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const userRef = db.collection('users').doc(userId);
    const userDoc = await userRef.get();
    if (!userDoc.exists) {
      return res.status(404).json({ error: 'User not found' });
    }

    const currentData: any = userDoc.data() || {};
    const body = req.body || {};

    // Whitelist safe updatable fields only — never allow overriding role, email, password, etc.
    const updateData: Record<string, any> = {
      last_updated: new Date().toISOString(),
    };

    if (typeof body.name === 'string') updateData.name = body.name.trim().slice(0, 100);
    if (typeof body.bio === 'string') updateData.bio = body.bio.trim().slice(0, 500);
    if (typeof body.profile_picture === 'string' && body.profile_picture.length <= 1000) {
      updateData.profile_picture = body.profile_picture;
    }
    if (typeof body.gender === 'string') updateData.gender = body.gender.trim().slice(0, 30);
    if (typeof body.dateOfBirth === 'string') updateData.dateOfBirth = body.dateOfBirth.trim().slice(0, 30);
    if (typeof body.residentialAddress === 'string') {
      updateData.residentialAddress = body.residentialAddress.trim().slice(0, 300);
    }
    if (typeof body.profileCompleted === 'boolean') {
      updateData.profileCompleted = body.profileCompleted;
    }
    if (typeof body.onboardingCompleted === 'boolean') {
      updateData.onboardingCompleted = body.onboardingCompleted;
    }
    if (body.emergencyContact && typeof body.emergencyContact === 'object') {
      updateData.emergencyContact = {
        name: String(body.emergencyContact.name || '').trim().slice(0, 100),
        phone: String(body.emergencyContact.phone || '').trim().slice(0, 30),
        relation: String(body.emergencyContact.relation || '').trim().slice(0, 50),
      };
    }

    // Keep travelerProfile in sync when personal traveler details are updated
    if (
      currentData.role === 'traveler' &&
      (updateData.gender !== undefined ||
        updateData.dateOfBirth !== undefined ||
        updateData.emergencyContact !== undefined)
    ) {
      updateData.travelerProfile = {
        ...(currentData.travelerProfile || {}),
        ...(updateData.gender !== undefined ? { gender: updateData.gender } : {}),
        ...(updateData.dateOfBirth !== undefined ? { dateOfBirth: updateData.dateOfBirth } : {}),
        ...(updateData.emergencyContact !== undefined
          ? { emergencyContact: updateData.emergencyContact }
          : {}),
      };
    }

    if (body.socialLinks && typeof body.socialLinks === 'object') {
      updateData.socialLinks = {
        instagramUsername:
          typeof body.socialLinks.instagramUsername === 'string'
            ? body.socialLinks.instagramUsername.trim().slice(0, 60)
            : null,
        instagramProfileUrl:
          typeof body.socialLinks.instagramProfileUrl === 'string'
            ? body.socialLinks.instagramProfileUrl.trim().slice(0, 200)
            : null,
        isInstagramLinked: Boolean(body.socialLinks.isInstagramLinked),
      };
    }

    // Retain server-controlled isVerified flag on businessDetails
    if (body.businessDetails && typeof body.businessDetails === 'object') {
      updateData.businessDetails = {
        companyName: String(body.businessDetails.companyName || '').trim().slice(0, 120),
        registrationId: String(body.businessDetails.registrationId || '').trim().slice(0, 80),
        experienceYears: Number(body.businessDetails.experienceYears) || 0,
        treksHosted: Number(body.businessDetails.treksHosted) || 0,
        aboutCompany: String(body.businessDetails.aboutCompany || '').trim().slice(0, 1000),
        isVerified: currentData?.businessDetails?.isVerified ?? false,
      };
      if (currentData.role === 'organizer') {
        updateData.organizationProfile = {
          ...(currentData.organizationProfile || {}),
          companyName: updateData.businessDetails.companyName || currentData.organizationProfile?.companyName || '',
          experienceYears: updateData.businessDetails.experienceYears,
          tripsConducted: updateData.businessDetails.treksHosted,
          isVerified: currentData.organizationProfile?.isVerified ?? false,
        };
      }
    }

    await userRef.update(updateData);
    return res.json({ message: 'Profile updated successfully' });
  } catch (error: any) {
    console.error('Update profile error:', error);
    return res.status(500).json({ error: 'Failed to update profile' });
  }
});

// GET /api/user/:id/public-profile -> Public safe profile projection (no PII/secrets)
router.get('/:id/public-profile', async (req: Request, res: Response) => {
  try {
    const userId = String(req.params.id || '').trim();
    if (!userId) return res.status(400).json({ error: 'User ID is required' });

    const userDoc = await db.collection('users').doc(userId).get();
    if (!userDoc.exists) {
      return res.status(404).json({ error: 'User not found' });
    }

    const data: any = userDoc.data();
    return res.json({
      id: userId,
      name: data?.name || data?.organizationProfile?.companyName || '',
      role: data?.role || 'traveler',
      profile_picture: data?.profile_picture || null,
      socialLinks: data?.socialLinks || {
        instagramUsername: null,
        instagramProfileUrl: null,
        isInstagramLinked: false,
      },
      organizationProfile: data?.organizationProfile
        ? {
            companyName: data.organizationProfile.companyName || '',
            isVerified: Boolean(data.organizationProfile.isVerified),
          }
        : null,
    });
  } catch (error: any) {
    console.error('Get public profile error:', error);
    return res.status(500).json({ error: 'Failed to fetch public profile' });
  }
});

// PUT /api/user/profile/update -> Progressive onboarding tracking handler
router.put('/profile/update', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ error: 'Unauthorized: Missing session token payload' });

    const { step, isSkipped, ...formData } = req.body || {};
    const userRef = db.collection('users').doc(userId);
    const userDoc = await userRef.get();

    if (!userDoc.exists) return res.status(404).json({ error: 'User account not found' });
    const userData: any = userDoc.data();
    const role = userData?.role || 'traveler';

    const updates: Record<string, any> = {
      last_updated: new Date().toISOString(),
    };

    if (step === 2) {
      updates.onboardingProgress = 66;
    } else if (step === 3) {
      updates.onboardingProgress = 100;
      if (isSkipped) {
        updates.onboardingDismissed = true;
      } else if (role === 'traveler') {
        updates.profileCompleted = true;
        updates.onboardingCompleted = true;
      } else {
        updates.onboardingCompleted = true;
      }
    }

    if (isSkipped) {
      updates.onboardingDismissed = true;
    } else {
      if (role === 'traveler') {
        updates.travelerProfile = {
          ...(userData?.travelerProfile || {}),
          travelStyle: formData.travelStyle || userData?.travelerProfile?.travelStyle || '',
          budget: Number(formData.budget) || userData?.travelerProfile?.budget || 25000,
          duration: formData.duration || userData?.travelerProfile?.duration || '',
          userTags: Array.isArray(formData.tags)
            ? formData.tags
            : userData?.travelerProfile?.userTags || [],
        };
      } else if (role === 'organizer') {
        updates.organizationProfile = {
          ...(userData?.organizationProfile || {}),
          companyName: formData.companyName || userData?.organizationProfile?.companyName || '',
          gstNumber: formData.gstNumber || userData?.organizationProfile?.gstNumber || '',
          tripsConducted:
            Number(formData.tripsConducted) || userData?.organizationProfile?.tripsConducted || 0,
          touristsHelped:
            Number(formData.touristsHelped) || userData?.organizationProfile?.touristsHelped || 0,
          teamSize: Number(formData.teamSize) || userData?.organizationProfile?.teamSize || 1,
          experienceYears:
            Number(formData.experienceYears) || userData?.organizationProfile?.experienceYears || 0,
          specialityTags: Array.isArray(formData.tags)
            ? formData.tags
            : userData?.organizationProfile?.specialityTags || [],
          statesCovered: Array.isArray(formData.statesCovered)
            ? formData.statesCovered
            : userData?.organizationProfile?.statesCovered || [],
          languagesSpoken: Array.isArray(formData.languagesSpoken)
            ? formData.languagesSpoken
            : userData?.organizationProfile?.languagesSpoken || [],
          isVerified: userData?.organizationProfile?.isVerified ?? false,
        };
      } else if (role === 'guide') {
        const normalizedAvailability = Array.isArray(formData.availability)
          ? formData.availability.includes('Weekends') && formData.availability.includes('Weekdays')
            ? 'all'
            : formData.availability.includes('Weekends')
            ? 'weekends'
            : formData.availability.includes('Weekdays')
            ? 'weekdays'
            : 'all'
          : formData.availability || userData?.guideProfile?.availability || 'all';

        updates.guideProfile = {
          ...(userData?.guideProfile || {}),
          nativeLocation: formData.nativeLocation || userData?.guideProfile?.nativeLocation || '',
          languagesSpoken: Array.isArray(formData.languagesSpoken)
            ? formData.languagesSpoken
            : userData?.guideProfile?.languagesSpoken || [],
          availability: normalizedAvailability,
          pricePerTrek:
            Math.max(100, Number(formData.pricePerTrek) || userData?.guideProfile?.pricePerTrek || 1000),
          experienceYears:
            Number(formData.experienceYears) || userData?.guideProfile?.experienceYears || 0,
          statesCovered: Array.isArray(formData.statesCovered)
            ? formData.statesCovered
            : userData?.guideProfile?.statesCovered || [],
          specialityTags: Array.isArray(formData.tags)
            ? formData.tags
            : userData?.guideProfile?.specialityTags || [],
        };
      }
    }

    await userRef.update(updates);
    return res.status(200).json({
      message: 'Profile metrics updated successfully',
      onboardingProgress: updates.onboardingProgress ?? userData?.onboardingProgress ?? 33,
    });
  } catch (error: any) {
    console.error('Profile progressive update error:', error);
    return res.status(500).json({ error: 'Failed to update profile metrics' });
  }
});

export default router;
