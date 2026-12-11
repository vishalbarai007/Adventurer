import { Router, Response } from 'express';
import crypto from 'crypto';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { db } from '../config/firebase';
import Razorpay from 'razorpay';

const router = Router();

const RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID || '';
const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || '';
const HAS_REAL_RAZORPAY = Boolean(
  RAZORPAY_KEY_ID &&
    RAZORPAY_KEY_SECRET &&
    !RAZORPAY_KEY_ID.includes('dummy') &&
    !RAZORPAY_KEY_SECRET.includes('dummy')
);

const razorpayClient = HAS_REAL_RAZORPAY
  ? new Razorpay({
      key_id: RAZORPAY_KEY_ID,
      key_secret: RAZORPAY_KEY_SECRET,
    })
  : null;

router.post('/create-order', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const data = req.body || {};
    let amount = Number(data.price);

    // If a listingId is supplied, prefer the authoritative DB price
    if (typeof data.listingId === 'string' && data.listingId.trim()) {
      const listingDoc = await db.collection('listings').doc(data.listingId.trim()).get();
      if (listingDoc.exists && typeof listingDoc.data()?.price === 'number') {
        amount = listingDoc.data()!.price;
      }
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({ error: 'Order price must be a positive number' });
    }

    const platformFee = Number((amount * 0.01).toFixed(2));
    const organizerShare = Number((amount - platformFee).toFixed(2));
    const amountInPaise = Math.round(amount * 100);

    if (razorpayClient) {
      const order = await razorpayClient.orders.create({
        amount: amountInPaise,
        currency: 'INR',
        receipt: `rcpt_${Date.now()}`,
      });
      return res.status(200).json({
        id: order.id,
        amount: order.amount,
        currency: order.currency,
        fee: platformFee,
        organizer_share: organizerShare,
        key_id: RAZORPAY_KEY_ID,
      });
    }

    if (process.env.NODE_ENV === 'production') {
      return res.status(503).json({ error: 'Payment gateway is not configured' });
    }

    // Development-only mock order when Razorpay credentials are not configured
    const mockOrder = {
      id: 'order_mock_' + Date.now().toString(),
      amount: amountInPaise,
      currency: 'INR',
      fee: platformFee,
      organizer_share: organizerShare,
      isMock: true,
    };

    return res.status(200).json(mockOrder);
  } catch (error: any) {
    console.error(`Razorpay Error: ${error}`);
    return res.status(500).json({ error: 'Failed to create payment order' });
  }
});

router.post('/verify-payment', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const data = req.body || {};
    const paymentMode = data.paymentMode === 'Cash' ? 'Cash' : 'Online';
    const amount = Number(data.amount);

    if (!Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({ error: 'Payment amount must be a positive number' });
    }

    // Verify Razorpay HMAC signature for online payments when gateway keys are configured
    if (paymentMode === 'Online') {
      const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = data;
      if (HAS_REAL_RAZORPAY) {
        if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
          return res.status(400).json({ error: 'Missing Razorpay payment verification fields' });
        }
        const expectedSig = crypto
          .createHmac('sha256', RAZORPAY_KEY_SECRET)
          .update(`${razorpay_order_id}|${razorpay_payment_id}`)
          .digest('hex');

        const expectedBuf = Buffer.from(expectedSig, 'hex');
        const actualBuf = Buffer.from(String(razorpay_signature), 'hex');

        if (
          expectedBuf.length !== actualBuf.length ||
          !crypto.timingSafeEqual(expectedBuf, actualBuf)
        ) {
          return res.status(400).json({ error: 'Invalid payment signature' });
        }
      } else if (process.env.NODE_ENV === 'production') {
        return res.status(503).json({ error: 'Payment verification unavailable: gateway not configured' });
      }
    }

    const transactionId =
      typeof data.razorpay_payment_id === 'string' && data.razorpay_payment_id.trim()
        ? data.razorpay_payment_id.trim()
        : typeof data.transactionId === 'string' && data.transactionId.trim()
        ? data.transactionId.trim()
        : 'txn_dev_' + Date.now().toString();

    const organizerId =
      typeof data.organizerId === 'string' && data.organizerId.trim()
        ? data.organizerId.trim()
        : 'unknown_organizer';

    const percentagePaid =
      paymentMode === 'Cash'
        ? 0
        : typeof data.percentagePaid === 'number' && data.percentagePaid >= 0 && data.percentagePaid <= 100
        ? data.percentagePaid
        : 100;

    const platformFee = Number((amount * 0.01).toFixed(2));

    const bookingRef = db.collection('bookings').doc();
    const bookingData = {
      bookingId: bookingRef.id,
      transactionId,
      amount,
      platformFee,
      escrowStatus: paymentMode === 'Cash' ? 'Pending_Cash' : 'Held',
      paymentMode,
      percentagePaid,
      userId,
      organizerId,
      verified: HAS_REAL_RAZORPAY && paymentMode === 'Online',
      createdAt: new Date().toISOString(),
    };

    await bookingRef.set(bookingData);
    return res.status(200).json({ success: true, bookingId: bookingRef.id });
  } catch (error: any) {
    console.error('Verify payment error:', error);
    return res.status(500).json({ error: 'Payment verification failed' });
  }
});

export default router;
