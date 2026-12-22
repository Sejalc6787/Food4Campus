import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Response } from 'express';

vi.mock('../../config/database.js', () => ({ prisma: { restaurant: { findFirst: vi.fn(), updateMany: vi.fn() } } }));
vi.mock('../../config/tenant.resolver.js', () => ({ getTenantIdFromRequest: () => 'dharfar' }));
vi.mock('./kitchen.service.js', () => ({ kitchenService: {} }));

import { prisma } from '../../config/database.js';
import { getRestaurantLocation, updateRestaurantLocation } from './kitchen.controller.js';

const location = { latitude: 23.25, longitude: 77.45, address: 'Bhopal restaurant', city: 'Bhopal', state: 'Madhya Pradesh', pincode: '462001' };
type LocationRequest = Parameters<typeof updateRestaurantLocation>[0];

function request(role: string, restaurantId?: string): LocationRequest {
  return { user: { id: 'owner', email: 'owner@example.test', role, restaurantId }, query: { restaurantId: 'other-restaurant' }, body: { ...location, restaurantId: 'other-restaurant' } } as unknown as LocationRequest;
}

describe('restaurant panel location permissions', () => {
  beforeEach(() => vi.resetAllMocks());

  it.each(['RESTAURANT_OWNER', 'RESTAURANT_MANAGER'])('%s can save only the linked restaurant location', async role => {
    vi.mocked(prisma.restaurant.updateMany).mockResolvedValue({ count: 1 });
    const json = vi.fn();
    const next = vi.fn();
    await updateRestaurantLocation(request(role, 'own-restaurant'), { json } as unknown as Response, next);
    expect(next).not.toHaveBeenCalled();
    expect(prisma.restaurant.updateMany).toHaveBeenCalledWith({
      where: { id: 'own-restaurant', tenantId: 'dharfar' },
      data: { latitude: 23.25, longitude: 77.45, addressLine1: location.address, city: location.city, state: location.state, pincode: location.pincode },
    });
    expect(json).toHaveBeenCalledWith({ success: true, message: 'Restaurant location updated' });
  });

  it('loads only the linked restaurant even when another restaurant is requested', async () => {
    vi.mocked(prisma.restaurant.findFirst).mockResolvedValue({ ...location, addressLine1: location.address } as never);
    const json = vi.fn();
    const next = vi.fn();
    await getRestaurantLocation(request('RESTAURANT_OWNER', 'own-restaurant'), { json } as unknown as Response, next);
    expect(next).not.toHaveBeenCalled();
    expect(prisma.restaurant.findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { id: 'own-restaurant', tenantId: 'dharfar' } }));
    expect(json).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ address: location.address }) }));
  });

  it('does not allow an unlinked owner to choose another restaurant', async () => {
    const next = vi.fn();
    await updateRestaurantLocation(request('RESTAURANT_OWNER'), {} as Response, next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ message: 'Restaurant access required' }));
    expect(prisma.restaurant.updateMany).not.toHaveBeenCalled();
  });

  it('rejects invalid coordinates before modifying the restaurant', async () => {
    const req = request('RESTAURANT_OWNER', 'own-restaurant');
    req.body.latitude = 91;
    const next = vi.fn();
    await updateRestaurantLocation(req, {} as Response, next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ message: 'Select a valid restaurant address' }));
    expect(prisma.restaurant.updateMany).not.toHaveBeenCalled();
  });

  it('does not report success if the restaurant is not in the current tenant', async () => {
    vi.mocked(prisma.restaurant.updateMany).mockResolvedValue({ count: 0 });
    const next = vi.fn();
    const json = vi.fn();
    await updateRestaurantLocation(request('RESTAURANT_OWNER', 'own-restaurant'), { json } as unknown as Response, next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ message: 'Restaurant not found' }));
    expect(json).not.toHaveBeenCalled();
  });
});
