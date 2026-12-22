export type RestaurantHoursInput = {
  isOpen: boolean;
  openingTime: string | null;
  closingTime: string | null;
};

export type RestaurantOpenStatus = {
  isOpenNow: boolean;
  openingTime: string | null;
  closingTime: string | null;
  reason: 'OPEN' | 'MANUALLY_CLOSED' | 'OUTSIDE_HOURS' | 'HOURS_NOT_SET';
};

function minutesSinceMidnight(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return (hours ?? 0) * 60 + (minutes ?? 0);
}

/**
 * Combines the manual isOpen toggle with the opening/closing time window.
 * Supports overnight windows (e.g. 18:00-02:00). Uses server local time,
 * consistent with the rest of the codebase (no multi-timezone handling).
 */
export function computeRestaurantOpenStatus(
  restaurant: RestaurantHoursInput,
  now: Date = new Date()
): RestaurantOpenStatus {
  const { openingTime, closingTime } = restaurant;

  if (!restaurant.isOpen) {
    return { isOpenNow: false, openingTime, closingTime, reason: 'MANUALLY_CLOSED' };
  }

  if (!openingTime || !closingTime) {
    return { isOpenNow: true, openingTime, closingTime, reason: 'HOURS_NOT_SET' };
  }

  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const openMinutes = minutesSinceMidnight(openingTime);
  const closeMinutes = minutesSinceMidnight(closingTime);

  const withinWindow =
    openMinutes === closeMinutes
      ? true // identical open/close time means "open 24 hours"
      : openMinutes < closeMinutes
        ? nowMinutes >= openMinutes && nowMinutes < closeMinutes
        : nowMinutes >= openMinutes || nowMinutes < closeMinutes; // overnight window

  return {
    isOpenNow: withinWindow,
    openingTime,
    closingTime,
    reason: withinWindow ? 'OPEN' : 'OUTSIDE_HOURS',
  };
}
