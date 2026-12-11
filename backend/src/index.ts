import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import cookieParser from 'cookie-parser';
import multer from 'multer';

dotenv.config();

import { securityHeaders, createRateLimiter } from './middleware/security';
import authRoutes from './routes/authRoutes';
import userRoutes from './routes/userRoutes';
import trekRoutes from './routes/trekRoutes';
import postRoutes from './routes/postRoutes';
import paymentRoutes from './routes/paymentRoutes';
import locationRoutes from './routes/locationRoutes';
import blogRoutes from './routes/blogRoutes';
import chatbotRoutes from './routes/chatbotRoutes';
import contactRoutes from './routes/contactRoutes';
import uploadRoutes from './routes/uploadRoutes';
import userQueryRoutes from './routes/userQueryRoutes';
import marketplaceRoutes from './routes/marketplaceRoutes';

const app = express();

// Trust first proxy (Render/Vercel/Nginx) so req.ip reflects real client IP
app.set('trust proxy', 1);

const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';
const ALLOWED_ORIGINS = Array.from(
  new Set([
    CLIENT_URL,
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'https://adventurer-travel.vercel.app',
    'https://neo-adventurer.vercel.app',
  ])
);

// Core middleware
app.use(securityHeaders);
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || ALLOWED_ORIGINS.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
  })
);

// Rate limiters for sensitive / abuse-prone endpoints
const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: 'Too many authentication attempts. Please try again in 15 minutes.',
});
const formLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: 'Too many submissions. Please wait a few minutes before trying again.',
});
const aiLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 15,
  message: 'AI assistant rate limit reached. Please wait a minute.',
});

app.get('/', (_req: Request, res: Response) => {
  res.status(200).json({ message: 'Adventurer API server is running' });
});

// Rate limit auth write endpoints
app.use('/login', authLimiter);
app.use('/register', authLimiter);
app.use('/forgot-password', authLimiter);
app.use('/reset-password', authLimiter);

app.use('/', authRoutes);
app.use('/api/user', userRoutes);
app.use('/api', trekRoutes);
app.use('/api', postRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api', paymentRoutes);
app.use('/api', locationRoutes);
app.use('/blog', blogRoutes);
app.use('/chatbot', aiLimiter, chatbotRoutes);
app.use('/contact', formLimiter, contactRoutes);
app.use('/api/user-query', formLimiter, userQueryRoutes);
app.use('/api', marketplaceRoutes);

// JSON 404 handler
app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

// Global JSON error handler (handles malformed JSON, Multer errors, CORS errors, etc.)
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ error: `Upload error: ${err.message}` });
  }
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON request payload' });
  }
  if (err?.message === 'Not allowed by CORS') {
    return res.status(403).json({ error: 'Origin not allowed by CORS policy' });
  }
  if (err?.message?.startsWith('Unsupported file type')) {
    return res.status(400).json({ error: err.message });
  }
  console.error('Unhandled server error:', err);
  return res.status(500).json({ error: 'Internal server error' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
