import { Router, Request, Response } from 'express';
import { db } from '../config/firebase';
import { authenticateToken, checkRole } from '../middleware/auth';

const router = Router();
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// POST /api/user-query - Submit a user query from the footer contact form
router.post('/', async (req: Request, res: Response) => {
  try {
    const { name, email, location, contact, message } = req.body || {};

    if (
      typeof name !== 'string' ||
      !name.trim() ||
      typeof email !== 'string' ||
      !EMAIL_REGEX.test(email.trim()) ||
      typeof message !== 'string' ||
      !message.trim()
    ) {
      return res
        .status(400)
        .json({ error: 'Valid name, email, and message are required fields.' });
    }

    const queryData = {
      name: name.trim().slice(0, 100),
      email: email.trim().toLowerCase().slice(0, 150),
      location: typeof location === 'string' ? location.trim().slice(0, 120) : '',
      contact: typeof contact === 'string' ? contact.trim().slice(0, 30) : '',
      message: message.trim().slice(0, 2000),
      status: 'unread',
      submitted_at: new Date().toISOString(),
      created_at: new Date(),
    };

    const docRef = await db.collection('user_queries').add(queryData);

    return res.status(201).json({
      message: 'Query submitted successfully',
      id: docRef.id,
    });
  } catch (error: any) {
    console.error(`Error saving user query: ${error}`);
    return res.status(500).json({ error: 'Failed to submit query. Please try again.' });
  }
});

// GET /api/user-query - Restricted to authenticated admins only
router.get('/', authenticateToken, checkRole(['admin']), async (_req: Request, res: Response) => {
  try {
    const snapshot = await db
      .collection('user_queries')
      .orderBy('created_at', 'desc')
      .limit(100)
      .get();

    const queries = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));

    return res.status(200).json(queries);
  } catch (error: any) {
    console.error(`Error fetching user queries: ${error}`);
    return res.status(500).json({ error: 'Failed to fetch queries.' });
  }
});

export default router;
