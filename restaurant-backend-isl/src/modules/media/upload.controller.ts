import type { Request, Response, NextFunction } from 'express';
import { storeImage } from './storage.service.js';

export async function uploadFile(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.file) {
      res.status(400).json({
        success: false,
        message: 'No file uploaded',
      });
      return;
    }

    const stored = await storeImage(req.file);

    res.status(200).json({
      success: true,
      message: 'File uploaded successfully',
      data: {
        url: stored.url,
        filename: stored.filename,
        storage: stored.storage,
        mimetype: req.file.mimetype,
        size: req.file.size,
      },
    });
  } catch (error) {
    next(error);
  }
}
