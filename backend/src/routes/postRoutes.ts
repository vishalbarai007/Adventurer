import { Router, Request, Response } from 'express';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { db, admin } from '../config/firebase';

const router = Router();

const serializeTimestamp = (value: any): string => {
  if (!value) return new Date().toISOString();
  if (typeof value === 'string') return value;
  if (typeof value.toDate === 'function') return value.toDate().toISOString();
  if (typeof value._seconds === 'number') return new Date(value._seconds * 1000).toISOString();
  return new Date().toISOString();
};

const isSafeHttpUrl = (value: unknown): value is string => {
  if (typeof value !== 'string') return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
};

router.get('/posts', async (_req: Request, res: Response) => {
  try {
    const snapshot = await db.collection('posts').orderBy('createdAt', 'desc').get();
    const posts: any[] = [];
    snapshot.forEach((doc) => {
      const data = doc.data();
      posts.push({
        id: doc.id,
        ...data,
        createdAt: serializeTimestamp(data.createdAt),
      });
    });
    return res.status(200).json(posts);
  } catch (error: any) {
    console.error(`Error fetching posts: ${error}`);
    return res.status(500).json({ error: 'Failed to fetch posts' });
  }
});

router.post('/posts', authenticateToken, async (req: AuthRequest, res: Response) => {
  const userId = req.user?.id;
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  const {
    secure_url,
    mediaUrl,
    public_id,
    locationName,
    locationTag,
    description,
    caption,
    locationCoords,
    contentType,
  } = req.body || {};

  const finalImageUrl = secure_url || mediaUrl;

  if (!isSafeHttpUrl(finalImageUrl)) {
    return res.status(400).json({ error: 'A valid HTTP(S) media URL is required' });
  }

  try {
    // Derive authorName & avatar from the authenticated user's profile
    const userDoc = await db.collection('users').doc(userId).get();
    const userData = userDoc.exists ? userDoc.data() : null;
    const verifiedAuthorName =
      userData?.name || req.user?.email?.split('@')[0] || 'Adventurer';

    let validCoords: { latitude: number; longitude: number } | null = null;
    if (
      locationCoords &&
      typeof locationCoords === 'object' &&
      Number.isFinite(Number(locationCoords.latitude)) &&
      Number.isFinite(Number(locationCoords.longitude))
    ) {
      validCoords = {
        latitude: Number(locationCoords.latitude),
        longitude: Number(locationCoords.longitude),
      };
    }

    const postRef = db.collection('posts').doc();
    const nowIso = new Date().toISOString();
    const postData = {
      postId: postRef.id,
      imageUrl: finalImageUrl,
      mediaUrl: finalImageUrl,
      public_id: typeof public_id === 'string' ? public_id : null,
      contentType: typeof contentType === 'string' ? contentType : 'photo',
      userId,
      authorId: userId,
      authorName: verifiedAuthorName,
      authorAvatar: userData?.profile_picture || null,
      locationName: String(locationName || locationTag || '').trim().slice(0, 120),
      locationTag: String(locationTag || locationName || '').trim().slice(0, 120),
      description: String(description || caption || '').trim().slice(0, 2000),
      caption: String(caption || description || '').trim().slice(0, 2000),
      locationCoords: validCoords,
      likes: [] as string[],
      comments: [] as any[],
      createdAt: nowIso,
    };

    await postRef.set(postData);

    return res.status(201).json({
      id: postRef.id,
      postId: postRef.id,
      message: 'Post created successfully!',
      post: postData,
    });
  } catch (error: any) {
    console.error(`Error saving post: ${error}`);
    return res.status(500).json({ error: 'Failed to save post to database' });
  }
});

// Toggle like on a post
router.post('/posts/:id/like', authenticateToken, async (req: AuthRequest, res: Response) => {
  const userId = req.user?.id;
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  try {
    const postRef = db.collection('posts').doc(String(req.params.id));
    const postDoc = await postRef.get();
    if (!postDoc.exists) {
      return res.status(404).json({ error: 'Post not found' });
    }

    const likes: string[] = Array.isArray(postDoc.data()?.likes) ? postDoc.data()!.likes : [];
    const alreadyLiked = likes.includes(userId);

    await postRef.update({
      likes: alreadyLiked
        ? admin.firestore.FieldValue.arrayRemove(userId)
        : admin.firestore.FieldValue.arrayUnion(userId),
    });

    return res.json({
      liked: !alreadyLiked,
      likesCount: alreadyLiked ? Math.max(0, likes.length - 1) : likes.length + 1,
    });
  } catch (error: any) {
    console.error('Toggle like error:', error);
    return res.status(500).json({ error: 'Failed to update like' });
  }
});

// Add a comment to a post
router.post('/posts/:id/comment', authenticateToken, async (req: AuthRequest, res: Response) => {
  const userId = req.user?.id;
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
  if (!text) {
    return res.status(400).json({ error: 'Comment text is required' });
  }

  try {
    const postRef = db.collection('posts').doc(String(req.params.id));
    const postDoc = await postRef.get();
    if (!postDoc.exists) {
      return res.status(404).json({ error: 'Post not found' });
    }

    const userDoc = await db.collection('users').doc(userId).get();
    const authorName =
      userDoc.data()?.name || req.user?.email?.split('@')[0] || 'Adventurer';

    const newComment = {
      id: db.collection('posts').doc().id,
      userId,
      username: authorName,
      text: text.slice(0, 500),
      timestamp: new Date().toISOString(),
    };

    await postRef.update({
      comments: admin.firestore.FieldValue.arrayUnion(newComment),
    });

    return res.status(201).json(newComment);
  } catch (error: any) {
    console.error('Add post comment error:', error);
    return res.status(500).json({ error: 'Failed to add comment' });
  }
});

export default router;
