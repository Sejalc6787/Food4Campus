import { describe, expect, it } from 'vitest';
import { computeRestaurantOpenStatus } from './restaurant-hours.js';

function at(hours: number, minutes: number): Date {
  const d = new Date(2026, 0, 1, hours, minutes);
  return d;
}

describe('computeRestaurantOpenStatus', () => {
  it('is closed when manually toggled off, regardless of hours', () => {
    const status = computeRestaurantOpenStatus(
      { isOpen: false, openingTime: '09:00', closingTime: '22:00' },
      at(12, 0)
    );
    expect(status).toMatchObject({ isOpenNow: false, reason: 'MANUALLY_CLOSED' });
  });

  it('is open within a same-day window', () => {
    const status = computeRestaurantOpenStatus(
      { isOpen: true, openingTime: '09:00', closingTime: '22:00' },
      at(12, 0)
    );
    expect(status).toMatchObject({ isOpenNow: true, reason: 'OPEN' });
  });

  it('is closed outside a same-day window', () => {
    const status = computeRestaurantOpenStatus(
      { isOpen: true, openingTime: '09:00', closingTime: '22:00' },
      at(23, 0)
    );
    expect(status).toMatchObject({ isOpenNow: false, reason: 'OUTSIDE_HOURS' });
  });

  it('handles an overnight window correctly', () => {
    const hours = { isOpen: true, openingTime: '18:00', closingTime: '02:00' };
    expect(computeRestaurantOpenStatus(hours, at(23, 0))).toMatchObject({ isOpenNow: true });
    expect(computeRestaurantOpenStatus(hours, at(1, 30))).toMatchObject({ isOpenNow: true });
    expect(computeRestaurantOpenStatus(hours, at(10, 0))).toMatchObject({ isOpenNow: false });
  });

  it('defaults to open when hours are not configured yet', () => {
    const status = computeRestaurantOpenStatus(
      { isOpen: true, openingTime: null, closingTime: null },
      at(3, 0)
    );
    expect(status).toMatchObject({ isOpenNow: true, reason: 'HOURS_NOT_SET' });
  });
});
