import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import { admin, db } from '../config/firebase';
import {
  authenticateToken,
  AuthRequest,
  JWT_SECRET,
  setAuthCookie,
  clearAuthCookie,
} from '../middleware/auth';
import * as fs from 'fs';
import * as path from 'path';
import nodemailer from 'nodemailer';
import crypto from 'crypto';

const router = Router();
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';
const BACKEND_URL =
  process.env.BACKEND_URL ||
  (process.env.NODE_ENV === 'production'
    ? 'https://adventurer-backend.onrender.com'
    : 'http://localhost:5000');

const ALLOWED_ROLES = new Set(['traveler', 'organizer', 'guide']);
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Short-lived one-time exchange codes so JWTs never appear in URLs
const oauthExchangeCodes = new Map<string, { token: string; expiresAt: number }>();

const cleanupExchangeCodes = () => {
  const now = Date.now();
  for (const [code, entry] of oauthExchangeCodes.entries()) {
    if (entry.expiresAt <= now) {
      oauthExchangeCodes.delete(code);
    }
  }
};

// Load Google client secret from ENV or fallback to client_secret.json file
let GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '';
let GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET || '';

if (!GOOGLE_CLIENT_ID) {
  try {
    const clientSecretFile = fs.readFileSync(
      path.resolve(__dirname, '../../client_secret.json'),
      'utf8'
    );
    const clientSecretJson = JSON.parse(clientSecretFile);
    GOOGLE_CLIENT_ID = clientSecretJson.web.client_id;
    GOOGLE_CLIENT_SECRET = clientSecretJson.web.client_secret;
  } catch {
    console.warn('Could not load client_secret.json for Google OAuth');
  }
}

const REDIRECT_URI = `${BACKEND_URL}/google/callback`;

const oauth2Client = new OAuth2Client(GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, REDIRECT_URI);

const normalizeEmail = (email: unknown): string =>
  typeof email === 'string' ? email.trim().toLowerCase() : '';

const generateToken = (user: { id: string; email: string; role?: string }) => {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role || 'traveler' },
    JWT_SECRET,
    { expiresIn: '3d' }
  );
};

const saveUserToFirebase = async (userData: any) => {
  const usersRef = db.collection('users');
  const role = ALLOWED_ROLES.has(userData.role) ? userData.role : 'traveler';
  const documentData: any = {
    email: userData.email,
    password: userData.password,
    name: userData.name || '',
    role,
    authProvider: userData.authProvider || (userData.google_auth ? 'google' : 'password'),
    createdAt: new Date().toISOString(),
    last_login: new Date().toISOString(),
    onboardingProgress: 33,
    onboardingCompleted: false,
    onboardingDismissed: false,
    profileCompleted: false,
  };

  if (role === 'traveler') {
    documentData.travelerProfile = {
      userTags: [],
      travelStyle: '',
      budget: 25000,
      duration: '',
      gender: null,
      dateOfBirth: null,
      emergencyContact: { name: '', phone: '', relation: '' },
    };
  } else if (role === 'organizer') {
    documentData.organizationProfile = {
      companyName: userData.companyName || '',
      gstNumber: userData.gstNumber || '',
      tripsConducted: 0,
      touristsHelped: 0,
      teamSize: 1,
      specialityTags: [],
      statesCovered: [],
      isVerified: false,
      experienceYears: 0,
    };
  } else if (role === 'guide') {
    documentData.guideProfile = {
      nativeLocation: '',
      languagesSpoken: [],
      availability: 'all',
      pricePerTrek: 1000,
      averageRating: 0,
      totalReviews: 0,
      isActiveListing: true,
      experienceYears: 0,
    };
  }

  if (userData.google_auth) documentData.google_auth = true;
  if (userData.profile_picture) documentData.profile_picture = userData.profile_picture;

  await usersRef.doc(userData.id).set(documentData);
};

const getUserByEmail = async (email: string) => {
  const normalized = normalizeEmail(email);
  if (!normalized) return null;
  const usersRef = db.collection('users');
  const snapshot = await usersRef.where('email', '==', normalized).limit(1).get();
  if (snapshot.empty) return null;

  const doc = snapshot.docs[0];
  return { id: doc.id, ...doc.data() };
};

const updateUserLoginTime = async (userId: string) => {
  await db.collection('users').doc(userId).update({ last_login: new Date().toISOString() });
};

router.post('/register', async (req: Request, res: Response) => {
  try {
    const {
      email: rawEmail,
      password,
      role: rawRole = 'traveler',
      name = '',
      companyName = '',
      gstNumber = '',
    } = req.body || {};

    const email = normalizeEmail(rawEmail);

    if (!email || typeof password !== 'string' || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    if (!EMAIL_REGEX.test(email)) {
      return res.status(400).json({ error: 'Please provide a valid email address' });
    }

    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters long' });
    }

    if (!ALLOWED_ROLES.has(rawRole)) {
      return res
        .status(400)
        .json({ error: 'Invalid role. Allowed roles are traveler, organizer, or guide.' });
    }

    const existingUser = await getUserByEmail(email);
    if (existingUser) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const id = crypto.randomUUID ? crypto.randomUUID() : Date.now().toString() + crypto.randomBytes(4).toString('hex');

    const userData = {
      id,
      email,
      password: hashedPassword,
      role: rawRole,
      name: typeof name === 'string' ? name.trim().slice(0, 100) : '',
      companyName: typeof companyName === 'string' ? companyName.trim().slice(0, 120) : '',
      gstNumber: typeof gstNumber === 'string' ? gstNumber.trim().slice(0, 30) : '',
      authProvider: 'password',
    };

    await saveUserToFirebase(userData);

    const token = generateToken(userData);
    setAuthCookie(res, token);
    return res.status(201).json({
      id,
      email,
      role: rawRole,
      name: userData.name,
      token,
      onboardingProgress: 33,
      onboardingCompleted: false,
      onboardingDismissed: false,
    });
  } catch (error: any) {
    console.error('Register error:', error);
    return res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
});

router.post('/login', async (req: Request, res: Response) => {
  try {
    const { email: rawEmail, password } = req.body || {};
    const email = normalizeEmail(rawEmail);

    if (!email || typeof password !== 'string' || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const user: any = await getUserByEmail(email);

    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    if (user.authProvider === 'google' || user.google_auth === true) {
      return res.status(401).json({
        error: 'This email is registered using Google sign-in. Please click "Continue with Google".',
      });
    }

    if (typeof user.password !== 'string') {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    await updateUserLoginTime(user.id);
    const token = generateToken(user);
    setAuthCookie(res, token);

    return res.json({
      id: user.id,
      email: user.email,
      role: user.role,
      name: user.name || '',
      token,
      onboardingProgress: user.onboardingProgress ?? 33,
      onboardingCompleted: user.onboardingCompleted ?? false,
      onboardingDismissed: user.onboardingDismissed ?? false,
    });
  } catch (error: any) {
    console.error('Login error:', error);
    return res.status(500).json({ error: 'Authentication failed. Please try again.' });
  }
});

router.get('/google/login', (_req: Request, res: Response) => {
  if (!GOOGLE_CLIENT_ID) {
    return res.status(503).json({ error: 'Google OAuth is not configured on the server' });
  }

  const state = crypto.randomBytes(24).toString('hex');
  res.cookie('oauth_state', state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    maxAge: 10 * 60 * 1000, // 10 minutes
  });

  const url = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    state,
    scope: [
      'https://www.googleapis.com/auth/userinfo.profile',
      'https://www.googleapis.com/auth/userinfo.email',
      'openid',
    ],
  });
  return res.json({ url });
});

router.get('/google/callback', async (req: Request, res: Response) => {
  try {
    const code = typeof req.query.code === 'string' ? req.query.code : '';
    const returnedState = typeof req.query.state === 'string' ? req.query.state : '';
    const expectedState = req.cookies?.oauth_state;

    res.clearCookie('oauth_state', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    });

    if (!code) {
      return res.redirect(`${CLIENT_URL}/login?error=missing_oauth_code`);
    }

    if (expectedState && returnedState !== expectedState) {
      return res.redirect(`${CLIENT_URL}/login?error=invalid_oauth_state`);
    }

    const { tokens } = await oauth2Client.getToken(code);
    if (!tokens.id_token) {
      throw new Error('No ID token returned from Google');
    }

    const ticket = await oauth2Client.verifyIdToken({
      idToken: tokens.id_token,
      audience: GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    if (!payload || !payload.email) throw new Error('No email returned from Google');

    const email = normalizeEmail(payload.email);
    const pictureUrl = payload.picture || '';
    const name = payload.name || '';

    let user: any = await getUserByEmail(email);
    if (!user) {
      const hashedPassword = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 10);
      const id = crypto.randomUUID ? crypto.randomUUID() : Date.now().toString() + crypto.randomBytes(4).toString('hex');
      const userData = {
        id,
        email,
        password: hashedPassword,
        google_auth: true,
        profile_picture: pictureUrl,
        name,
        role: 'traveler',
        authProvider: 'google',
      };
      await saveUserToFirebase(userData);
      user = userData;
    } else {
      const updates: any = {};
      if (!user.profile_picture && pictureUrl) updates.profile_picture = pictureUrl;
      if (!user.name && name) updates.name = name;
      if (Object.keys(updates).length > 0) {
        await db.collection('users').doc(user.id).update(updates);
      }
      await updateUserLoginTime(user.id);
    }

    const token = generateToken(user);
    setAuthCookie(res, token);

    // Issue a short-lived one-time exchange code instead of putting JWT in URL
    cleanupExchangeCodes();
    const exchangeCode = crypto.randomBytes(24).toString('hex');
    oauthExchangeCodes.set(exchangeCode, { token, expiresAt: Date.now() + 60 * 1000 });

    return res.redirect(`${CLIENT_URL}/explore?oauth_code=${exchangeCode}`);
  } catch (error) {
    console.error('Google OAuth error:', error);
    return res.redirect(`${CLIENT_URL}/login?error=google_auth_failed`);
  }
});

router.post('/google/exchange', (req: Request, res: Response) => {
  cleanupExchangeCodes();
  const code = typeof req.body?.code === 'string' ? req.body.code : '';
  if (!code) {
    return res.status(400).json({ error: 'OAuth exchange code is required' });
  }

  const entry = oauthExchangeCodes.get(code);
  oauthExchangeCodes.delete(code);

  if (!entry || entry.expiresAt <= Date.now()) {
    return res.status(401).json({ error: 'Invalid or expired OAuth exchange code' });
  }

  setAuthCookie(res, entry.token);
  return res.json({ token: entry.token });
});

router.post('/google/one-tap', async (req: Request, res: Response) => {
  try {
    const { credential } = req.body || {};
    if (!credential || typeof credential !== 'string') {
      return res.status(400).json({ error: 'Google credential is required' });
    }

    const ticket = await oauth2Client.verifyIdToken({
      idToken: credential,
      audience: GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    if (!payload || !payload.email) throw new Error('No email from Google');

    const email = normalizeEmail(payload.email);
    const pictureUrl = payload.picture || '';
    const name = payload.name || '';

    let user: any = await getUserByEmail(email);
    if (!user) {
      const hashedPassword = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 10);
      const id = crypto.randomUUID ? crypto.randomUUID() : Date.now().toString() + crypto.randomBytes(4).toString('hex');
      const userData = {
        id,
        email,
        password: hashedPassword,
        google_auth: true,
        profile_picture: pictureUrl,
        name,
        role: 'traveler',
        authProvider: 'google',
      };
      await saveUserToFirebase(userData);
      user = userData;
    } else {
      const updates: any = {};
      if (!user.profile_picture && pictureUrl) updates.profile_picture = pictureUrl;
      if (!user.name && name) updates.name = name;
      if (Object.keys(updates).length > 0) {
        await db.collection('users').doc(user.id).update(updates);
      }
      await updateUserLoginTime(user.id);
    }

    const token = generateToken(user);
    setAuthCookie(res, token);

    return res.json({
      id: user.id,
      email: user.email,
      role: user.role || 'traveler',
      name: user.name || '',
      token,
      onboardingProgress: user.onboardingProgress ?? 33,
      onboardingCompleted: user.onboardingCompleted ?? false,
      onboardingDismissed: user.onboardingDismissed ?? false,
    });
  } catch (error: any) {
    console.error('Google One-Tap error:', error);
    return res.status(401).json({ error: 'Google authentication failed' });
  }
});

router.get('/me', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const userDoc = await db.collection('users').doc(user.id).get();
    if (userDoc.exists) {
      const userData: any = userDoc.data();
      return res.json({
        id: user.id,
        uid: user.id,
        email: userData.email || user.email,
        role: userData.role || 'traveler',
        name: userData.name || '',
        bio: userData.bio || '',
        profile_picture: userData.profile_picture || null,
        profileCompleted: userData.profileCompleted ?? false,
        onboardingCompleted: userData.onboardingCompleted ?? false,
        onboardingDismissed: userData.onboardingDismissed ?? false,
        onboardingProgress: userData.onboardingProgress ?? 33,
        gender: userData.gender || userData.travelerProfile?.gender || null,
        dateOfBirth: userData.dateOfBirth || userData.travelerProfile?.dateOfBirth || null,
        residentialAddress: userData.residentialAddress || null,
        emergencyContact: userData.emergencyContact ||
          userData.travelerProfile?.emergencyContact || {
            name: '',
            phone: '',
            relation: '',
          },
        activity: userData.activity || [],
        travelerProfile: userData.travelerProfile || null,
        organizationProfile: userData.organizationProfile || null,
        guideProfile: userData.guideProfile || null,
        socialLinks: userData.socialLinks || {
          instagramUsername: null,
          instagramProfileUrl: null,
          isInstagramLinked: false,
        },
      });
    }
    return res.status(404).json({ error: 'User not found' });
  } catch (error: any) {
    console.error('/me error:', error);
    return res.status(500).json({ error: 'Failed to load profile' });
  }
});

router.post('/logout', async (req: Request, res: Response) => {
  try {
    const authHeader = req.headers['authorization'];
    const bearerToken =
      authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;
    const token = req.cookies?.token || bearerToken;

    if (token) {
      try {
        const decoded: any = jwt.verify(token, JWT_SECRET);
        if (decoded?.id) {
          await db.collection('users').doc(decoded.id).update({
            last_logout: new Date().toISOString(),
          });
        }
      } catch {
        // Token already expired/invalid; still clear cookie cleanly
      }
    }

    clearAuthCookie(res);
    return res.status(200).json({ message: 'Logged out successfully' });
  } catch (error: any) {
    clearAuthCookie(res);
    return res.status(200).json({ message: 'Logged out successfully' });
  }
});

let transporter: nodemailer.Transporter;

const getTransporter = async () => {
  if (transporter) return transporter;

  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || '587', 10),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  } else {
    try {
      const testAccount = await nodemailer.createTestAccount();
      transporter = nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        secure: false,
        auth: {
          user: testAccount.user,
          pass: testAccount.pass,
        },
      });
      console.log('Created Ethereal SMTP test account:', testAccount.user);
    } catch (err) {
      console.warn('Failed to create Ethereal SMTP test account, falling back to console logger:', err);
      transporter = {
        sendMail: async (mailOptions: any) => {
          console.log('--- SENT DEV MOCK EMAIL ---');
          console.log('To:', mailOptions.to);
          console.log('Subject:', mailOptions.subject);
          console.log('---------------------------');
          return { messageId: 'mock-id' };
        },
      } as any;
    }
  }
  return transporter;
};

router.post('/forgot-password', async (req: Request, res: Response) => {
  try {
    const email = normalizeEmail(req.body?.email);
    if (!email || !EMAIL_REGEX.test(email)) {
      return res.status(400).json({ error: 'Please provide a valid email address' });
    }

    const genericSuccessMessage =
      'If an account with that email exists, a password reset link has been sent.';

    const user: any = await getUserByEmail(email);
    if (!user) {
      // Return 200 to prevent email enumeration
      return res.json({ message: genericSuccessMessage });
    }

    if (user.authProvider === 'google' || user.google_auth === true) {
      return res.status(400).json({
        error: 'This account is linked with Google sign-in. Password recovery is not available.',
      });
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = await bcrypt.hash(resetToken, 10);
    const resetExpires = Date.now() + 3600 * 1000; // 1 hour

    await db.collection('users').doc(user.id).update({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: resetExpires,
    });

    const resetLink = `${CLIENT_URL}/reset-password?token=${resetToken}&email=${encodeURIComponent(email)}`;

    const mailTransporter = await getTransporter();
    const mailOptions = {
      from: '"Adventurer Support" <no-reply@adventurer.com>',
      to: email,
      subject: 'Adventurer - Password Reset Link',
      text: `Hello Adventurer,\n\nYou requested a password reset. Please click on the link below (or copy and paste it into your browser) to reset your password within 1 hour:\n\n${resetLink}\n\nIf you did not request this, please ignore this email.\n\nHappy exploring,\nThe Adventurer Team`,
      html: `<p>Hello Adventurer,</p><p>You requested a password reset. Please click on the link below to reset your password within 1 hour:</p><p><a href="${resetLink}" style="padding: 10px 20px; background-color: #1B6630; color: white; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">Reset Password</a></p><p>Or copy and paste this URL into your browser:</p><p>${resetLink}</p><br/><p>Happy exploring,<br/>The Adventurer Team</p>`,
    };

    const info = await mailTransporter.sendMail(mailOptions);

    // Never leak resetLink/resetToken in API responses (security vulnerability).
    // Only return Ethereal preview URL in non-production local testing.
    let previewUrl = '';
    if (
      process.env.NODE_ENV !== 'production' &&
      info &&
      info.messageId &&
      mailTransporter.options &&
      (mailTransporter.options as any).host === 'smtp.ethereal.email'
    ) {
      previewUrl = nodemailer.getTestMessageUrl(info) || '';
      console.log('Preview URL for sent test email:', previewUrl);
    }

    return res.json({
      message: genericSuccessMessage,
      ...(previewUrl ? { previewUrl } : {}),
    });
  } catch (error: any) {
    console.error('Forgot password error:', error);
    return res.status(500).json({ error: 'Unable to process password reset request' });
  }
});

router.post('/reset-password', async (req: Request, res: Response) => {
  try {
    const email = normalizeEmail(req.body?.email);
    const { token, password } = req.body || {};

    if (!email || typeof token !== 'string' || !token || typeof password !== 'string' || !password) {
      return res.status(400).json({ error: 'Email, token, and password are required' });
    }

    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters long' });
    }

    const user: any = await getUserByEmail(email);
    if (!user || !user.resetPasswordToken || !user.resetPasswordExpires) {
      return res.status(400).json({ error: 'Invalid or expired password reset link' });
    }

    if (user.resetPasswordExpires < Date.now()) {
      return res.status(400).json({ error: 'Password reset link has expired' });
    }

    const isMatch = await bcrypt.compare(token, user.resetPasswordToken);
    if (!isMatch) {
      return res.status(400).json({ error: 'Invalid or expired password reset link' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await db.collection('users').doc(user.id).update({
      password: hashedPassword,
      resetPasswordToken: admin.firestore.FieldValue.delete(),
      resetPasswordExpires: admin.firestore.FieldValue.delete(),
    });

    return res.json({ message: 'Your password has been reset successfully.' });
  } catch (error: any) {
    console.error('Reset password error:', error);
    return res.status(500).json({ error: 'Failed to reset password' });
  }
});

export default router;
