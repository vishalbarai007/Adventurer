import express, { Response } from 'express';
import multer from 'multer';
import * as fs from 'fs';
import cloudinary from '../config/cloudinary';
import { authenticateToken, AuthRequest } from '../middleware/auth';

const router = express.Router();

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'video/mp4',
  'video/webm',
  'video/quicktime',
]);

// Save files temporarily to 'uploads/' directory with 50MB limit and MIME allowlist
const upload = multer({
  dest: 'uploads/',
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Unsupported file type. Only JPEG, PNG, WebP, GIF, MP4, WebM, and MOV are allowed.'));
    }
  },
});

// Require authentication before accepting uploads
router.post('/', authenticateToken, upload.single('file'), async (req: AuthRequest, res: Response) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file provided' });
  }

  try {
    let result: any;
    let optimizedUrl = '';

    if (req.file.mimetype.startsWith('video/')) {
      result = await cloudinary.uploader.upload_large(req.file.path, {
        resource_type: 'video',
        chunk_size: 6000000,
        folder: 'adventurer_videos',
      });
      optimizedUrl = result.secure_url.replace('/upload/', '/upload/q_auto/');
    } else {
      result = await cloudinary.uploader.upload(req.file.path, {
        resource_type: 'image',
        folder: 'adventurer_images',
      });
      optimizedUrl = result.secure_url.replace('/upload/', '/upload/q_auto,f_auto/');
    }

    if (fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }

    return res.json({
      url: optimizedUrl,
      public_id: result.public_id,
      resource_type: result.resource_type,
    });
  } catch (err) {
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    console.error('Cloudinary upload failed:', err);
    return res.status(500).json({ error: 'Media upload failed. Please try again.' });
  }
});

export default router;
