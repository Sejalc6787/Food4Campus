import { describe, expect, it } from 'vitest';
import { resolveR2Endpoint } from './storage.service.js';

describe('resolveR2Endpoint', () => {
  it('builds the Cloudflare endpoint from a bare account ID', () => {
    expect(resolveR2Endpoint('abc123')).toBe('https://abc123.r2.cloudflarestorage.com');
  });

  it('accepts a full Cloudflare endpoint URL without duplicating its host', () => {
    expect(resolveR2Endpoint('https://abc123.r2.cloudflarestorage.com')).toBe(
      'https://abc123.r2.cloudflarestorage.com'
    );
  });

  it('normalizes endpoint URLs with trailing slashes', () => {
    expect(resolveR2Endpoint('https://abc123.r2.cloudflarestorage.com/')).toBe(
      'https://abc123.r2.cloudflarestorage.com'
    );
  });

  it('rejects values that are neither account IDs nor R2 endpoints', () => {
    expect(() => resolveR2Endpoint('https://example.com')).toThrow(
      'Invalid Cloudflare R2 account ID or endpoint'
    );
  });
});
