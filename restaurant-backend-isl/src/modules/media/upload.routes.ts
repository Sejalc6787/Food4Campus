import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import { authMiddleware } from '../auth/auth.middleware.js';
import * as controller from './upload.controller.js';

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: (_req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|webp|gif/;
    const ext = path.extname(file.originalname).toLowerCase();
    const mimetype = file.mimetype;

    if ((ext === '' || allowedTypes.test(ext)) && allowedTypes.test(mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only images are allowed (jpeg, jpg, png, webp, gif)'));
    }
  },
});

// POST /api/media/upload
router.post('/upload', authMiddleware, upload.single('file'), controller.uploadFile);

export { router as mediaRoutes };
