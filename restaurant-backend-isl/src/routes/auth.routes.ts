import { Router, type Request, type Response } from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = Router();

// Placeholder routes — implement when ready

router.get('/', asyncHandler(async (_req: Request, res: Response) => {
  res.json({ status: 'success', message: 'Auth module ready' });
}));

export default router;
