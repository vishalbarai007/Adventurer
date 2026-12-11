import { Router, Request, Response } from 'express';
import { db } from '../config/firebase';

const router = Router();
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.post('/', async (req: Request, res: Response) => {
  try {
    const { firstName, lastName, email, message } = req.body || {};

    if (
      typeof firstName !== 'string' ||
      !firstName.trim() ||
      typeof lastName !== 'string' ||
      !lastName.trim() ||
      typeof email !== 'string' ||
      !EMAIL_REGEX.test(email.trim()) ||
      typeof message !== 'string' ||
      !message.trim()
    ) {
      return res.status(400).json({
        error: 'Valid first name, last name, email, and message are required.',
      });
    }

    const contactRef = db.collection('contact_submissions');
    await contactRef.add({
      firstName: firstName.trim().slice(0, 80),
      lastName: lastName.trim().slice(0, 80),
      email: email.trim().toLowerCase().slice(0, 150),
      message: message.trim().slice(0, 2000),
      submitted_at: new Date().toISOString(),
    });

    return res.status(200).json({ message: 'Form submitted successfully' });
  } catch (error: any) {
    console.error(`Error saving contact form: ${error}`);
    return res.status(500).json({ error: 'Failed to submit form' });
  }
});

export default router;
