import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import fs from 'fs/promises';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { envConfig } from '../../config/env.js';

type StoredFile = {
  url: string;
  filename: string;
  storage: 'r2' | 'local';
};

const uploadDir = path.join(process.cwd(), 'public', 'uploads');

function mimetypeToExtension(mimetype: string): string {
  switch (mimetype) {
    case 'image/jpeg':
      return '.jpg';
    case 'image/png':
      return '.png';
    case 'image/webp':
      return '.webp';
    case 'image/gif':
      return '.gif';
    default:
      return '';
  }
}

function isR2Configured(): boolean {
  return Boolean(
    envConfig.R2_ACCOUNT_ID &&
    envConfig.R2_ACCESS_KEY_ID &&
    envConfig.R2_SECRET_ACCESS_KEY &&
    envConfig.R2_BUCKET &&
    envConfig.R2_PUBLIC_URL
  );
}

export function resolveR2Endpoint(accountIdOrEndpoint: string): string {
  const value = accountIdOrEndpoint.trim();
  const host = (value.replace(/^https?:\/\//i, '').split('/')[0] ?? '').replace(/\/+$/, '');

  if (host.endsWith('.r2.cloudflarestorage.com')) {
    return `https://${host}`;
  }

  if (!/^[a-z0-9-]+$/i.test(host)) {
    throw new Error('Invalid Cloudflare R2 account ID or endpoint');
  }

  return `https://${host}.r2.cloudflarestorage.com`;
}

function buildR2Client(): S3Client {
  return new S3Client({
    region: 'auto',
    endpoint: resolveR2Endpoint(envConfig.R2_ACCOUNT_ID as string),
    credentials: {
      accessKeyId: envConfig.R2_ACCESS_KEY_ID as string,
      secretAccessKey: envConfig.R2_SECRET_ACCESS_KEY as string,
    },
  });
}

export async function storeImage(file: Express.Multer.File): Promise<StoredFile> {
  const ext = path.extname(file.originalname) || mimetypeToExtension(file.mimetype);
  const filename = `${uuidv4()}${ext}`;

  if (isR2Configured()) {
    const key = `uploads/${filename}`;
    const client = buildR2Client();
    await client.send(
      new PutObjectCommand({
        Bucket: envConfig.R2_BUCKET as string,
        Key: key,
        Body: file.buffer,
        ContentType: file.mimetype,
        CacheControl: 'public, max-age=31536000, immutable',
      })
    );

    return {
      url: `${(envConfig.R2_PUBLIC_URL as string).replace(/\/$/, '')}/${key}`,
      filename,
      storage: 'r2',
    };
  }

  await fs.mkdir(uploadDir, { recursive: true });
  await fs.writeFile(path.join(uploadDir, filename), file.buffer);

  return {
    url: `/uploads/${filename}`,
    filename,
    storage: 'local',
  };
}
