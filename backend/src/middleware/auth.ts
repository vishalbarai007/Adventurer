import { Request, Response, NextFunction, CookieOptions } from 'express';
import jwt from 'jsonwebtoken';

const RAW_SECRET = process.env.SECRET_KEY;

if (!RAW_SECRET && process.env.NODE_ENV === 'production') {
  throw new Error('CRITICAL: SECRET_KEY environment variable must be set in production.');
}
if (!RAW_SECRET) {
  console.warn('WARNING: SECRET_KEY is not set. Using insecure development fallback secret.');
}

export const JWT_SECRET = RAW_SECRET || 'dev_only_insecure_secret_change_me';

export const getAuthCookieOptions = (): CookieOptions => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  maxAge: 3 * 24 * 60 * 60 * 1000, // 3 days
});

export const setAuthCookie = (res: Response, token: string) => {
  res.cookie('token', token, getAuthCookieOptions());
};

export const clearAuthCookie = (res: Response) => {
  res.clearCookie('token', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  });
};

export interface AuthPayload {
  id: string;
  email: string;
  role: string;
  iat?: number;
  exp?: number;
}

export interface AuthRequest extends Request {
  user?: AuthPayload;
}

export const authenticateToken = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers['authorization'];
  const bearerToken = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;
  const token = req.cookies?.token || bearerToken;

  if (!token) {
    return res.status(401).json({ error: 'Unauthorized: No token provided' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as AuthPayload;
    req.user = decoded;

    // Sliding session window refresh with consistent cross-site cookie attributes
    if (decoded.exp) {
      const currentTime = Math.floor(Date.now() / 1000);
      const remainingTime = decoded.exp - currentTime;

      if (remainingTime < 24 * 60 * 60) {
        const newToken = jwt.sign(
          { id: decoded.id, email: decoded.email, role: decoded.role || 'traveler' },
          JWT_SECRET,
          { expiresIn: '3d' }
        );
        setAuthCookie(res, newToken);
      }
    }

    next();
  } catch {
    return res.status(403).json({ error: 'Forbidden: Invalid or expired token' });
  }
};

export const checkRole = (roles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized: No user found' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Forbidden: Insufficient privileges' });
    }
    next();
  };
};
