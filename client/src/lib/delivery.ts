export interface DeliveryEstimate {
  zoneLabel: string;
  minDays: number;
  maxDays: number;
  daysText: string;
  dateRangeText: string;
}

const FAST_TN_CITIES = new Set([
  'dindigul',
  'palani',
  'madurai',
  'theni',
  'karur',
  'tiruchirappalli',
  'trichy',
  'coimbatore',
  'salem',
  'erode',
  'dharmapuri',
]);

const SOUTH_NEIGHBOR_STATES = new Set([
  'karnataka',
  'kerala',
  'andhra pradesh',
  'telangana',
]);

function addBusinessDays(startDate: Date, businessDays: number): Date {
  const result = new Date(startDate);
  let added = 0;
  while (added < businessDays) {
    result.setDate(result.getDate() + 1);
    // Skip Sunday (0)
    if (result.getDay() !== 0) {
      added += 1;
    }
  }
  return result;
}

function formatShortDate(date: Date): string {
  return date.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

export function getDeliveryEstimate(
  stateName?: string,
  cityName?: string,
  orderDate?: string | Date,
): DeliveryEstimate {
  const state = (stateName || '').trim().toLowerCase();
  const city = (cityName || '').trim().toLowerCase();
  const baseDate = orderDate ? new Date(orderDate) : new Date();

  let zoneLabel = 'Rest of India';
  let minDays = 5;
  let maxDays = 7;

  if ((state === 'tamil nadu' || state === 'tamilnadu') && FAST_TN_CITIES.has(city)) {
    zoneLabel = 'Nearby Tamil Nadu Dispatch';
    minDays = 1;
    maxDays = 2;
  } else if (state === 'tamil nadu' || state === 'tamilnadu' || state === 'puducherry') {
    zoneLabel = 'Tamil Nadu & Puducherry';
    minDays = 2;
    maxDays = 4;
  } else if (SOUTH_NEIGHBOR_STATES.has(state)) {
    zoneLabel = 'South India Metro & Towns';
    minDays = 3;
    maxDays = 5;
  }

  const minDate = addBusinessDays(baseDate, minDays);
  const maxDate = addBusinessDays(baseDate, maxDays);

  return {
    zoneLabel,
    minDays,
    maxDays,
    daysText: `${minDays}–${maxDays} business days`,
    dateRangeText: `${formatShortDate(minDate)} – ${formatShortDate(maxDate)}`,
  };
}
