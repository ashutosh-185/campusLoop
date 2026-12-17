import path from 'node:path';
import crypto from 'node:crypto';
import { Router } from 'express';
import multer from 'multer';
import {
  createListing,
  deleteListing,
  getListingById,
  listListings,
  updateListing,
  uploadListingImages,
} from '../controllers/listingsController.ts';
import { optionalAuth, requireAuth, requireFirebaseUploadAuth } from '../middleware/authMiddleware.ts';
import { ENV } from '../config/env.ts';
import { isSupabaseConfigured } from '../config/supabase.ts';

const ALLOWED_EXTS = ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.avif', '.heic', '.heif'];

const storage = isSupabaseConfigured()
  ? multer.memoryStorage()
  : multer.diskStorage({
      destination: (_req, _file, cb) => {
        cb(null, ENV.UPLOADS_DIR);
      },
      filename: (_req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
        const safeExt = ALLOWED_EXTS.includes(ext) ? ext : '.jpg';
        cb(null, `${Date.now()}-${crypto.randomUUID().slice(0, 8)}${safeExt}`);
      },
    });

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024, files: 5 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (file.mimetype.startsWith('image/') || ALLOWED_EXTS.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Only image files (JPG, PNG, WEBP, GIF) are allowed.'));
    }
  },
});

const router = Router();

router.get('/listings', optionalAuth, listListings);
router.get('/listings/:id', optionalAuth, getListingById);
router.post('/listings', requireAuth, createListing);
router.put('/listings/:id', requireAuth, updateListing);
router.delete('/listings/:id', requireAuth, deleteListing);
router.post('/upload', requireFirebaseUploadAuth, upload.array('images', 5), uploadListingImages);

export default router;
