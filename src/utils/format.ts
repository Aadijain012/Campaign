import type { ResultsPeriod } from '../types/campaign';

export const TIMEZONES = [
  'America/Chicago',
  'America/New_York',
  'America/Los_Angeles',
  'Asia/Kolkata',
  'Europe/London',
  'Asia/Singapore',
  'UTC',
] as const;

export const VALIDITY_OPTIONS: Array<{ value: number | null; label: string }> = [
  { value: 7, label: '7 days after signup' },
  { value: 14, label: '14 days after signup' },
  { value: 30, label: '30 days after signup' },
  { value: 45, label: '45 days after signup' },
  { value: 60, label: '60 days after signup' },
  { value: 90, label: '90 days after signup' },
  { value: 180, label: '180 days after signup' },
  { value: null, label: 'No expiration' },
];

export const PERIOD_OPTIONS: Array<{ value: ResultsPeriod; label: string }> = [
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
  { value: '90d', label: 'Last 90 days' },
  { value: 'ytd', label: 'This year' },
  { value: 'all', label: 'All time' },
  { value: 'custom', label: 'Custom range' },
];

// Reference "today" matches the workspace date (2026-12-29) so seeded analytics stay predictable
export function getReferenceNow(): Date {
  return new Date('2026-12-29T15:49:00+05:30');
}

const inNumberFormatter = new Intl.NumberFormat('en-IN');

export function formatCredits(value: number): string {
  return inNumberFormatter.format(Math.round(value));
}

export function formatValidity(days: number | null): string {
  if (days === null) return 'No expiration';
  return `${days} days after signup`;
}

export function formatDateTimeInZone(iso: string, timeZone: string): string {
  try {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return iso;
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone,
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).formatToParts(date);

    const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
    const day = get('day');
    const month = get('month');
    const year = get('year');
    const hour = get('hour');
    const minute = get('minute');
    const dayPeriod = get('dayPeriod').toLowerCase();
    return `${day}/${month}/${year}, ${hour}:${minute} ${dayPeriod}`;
  } catch {
    return iso;
  }
}

export function formatShortDate(iso: string, timeZone: string): string {
  try {
    const date = new Date(iso);
    return new Intl.DateTimeFormat('en-GB', {
      timeZone,
      day: 'numeric',
      month: 'short',
    }).format(date);
  } catch {
    return iso.slice(0, 10);
  }
}

export function isoToDatetimeLocal(iso: string, timeZone: string): string {
  try {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(date);
    const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '00';
    const hour = get('hour') === '24' ? '00' : get('hour');
    return `${get('year')}-${get('month')}-${get('day')}T${hour}:${get('minute')}`;
  } catch {
    return iso.slice(0, 16);
  }
}

export function datetimeLocalToIso(localValue: string, timeZone: string): string {
  if (!localValue) return new Date().toISOString();
  const [datePart, timePart = '00:00'] = localValue.split('T');
  const [year, month, day] = datePart.split('-').map(Number);
  const [hour, minute] = timePart.split(':').map(Number);

  // Convert wall-clock time in target timezone to exact UTC ISO timestamp
  const approxUtc = Date.UTC(year, month - 1, day, hour, minute, 0);
  const offsetAtApprox = getTimeZoneOffsetMs(new Date(approxUtc), timeZone);
  let utcMs = approxUtc - offsetAtApprox;
  const offsetVerified = getTimeZoneOffsetMs(new Date(utcMs), timeZone);
  if (offsetVerified !== offsetAtApprox) {
    utcMs = approxUtc - offsetVerified;
  }
  return new Date(utcMs).toISOString();
}

function getTimeZoneOffsetMs(date: Date, timeZone: string): number {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).formatToParts(date);
    const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
    const hour = get('hour') === 24 ? 0 : get('hour');
    const tzAsUtc = Date.UTC(
      get('year'),
      get('month') - 1,
      get('day'),
      hour,
      get('minute'),
      get('second')
    );
    return tzAsUtc - date.getTime();
  } catch {
    return 0;
  }
}

export function getPeriodBounds(
  period: ResultsPeriod,
  customStart?: string,
  customEnd?: string
): { start: Date | null; end: Date | null; label: string } {
  const now = getReferenceNow();
  const endOfToday = new Date(now);
  endOfToday.setHours(23, 59, 59, 999);

  if (period === 'all') {
    return { start: null, end: null, label: 'All time' };
  }
  if (period === 'custom') {
    const start = customStart ? new Date(`${customStart}T00:00:00`) : null;
    const end = customEnd ? new Date(`${customEnd}T23:59:59.999`) : null;
    return {
      start: start && !Number.isNaN(start.getTime()) ? start : null,
      end: end && !Number.isNaN(end.getTime()) ? end : null,
      label: `${customStart || 'Start'} – ${customEnd || 'End'}`,
    };
  }
  if (period === 'ytd') {
    return {
      start: new Date('2026-01-01T00:00:00'),
      end: endOfToday,
      label: 'This year',
    };
  }
  const days = period === '7d' ? 7 : period === '30d' ? 30 : 90;
  const start = new Date(endOfToday);
  start.setDate(start.getDate() - (days - 1));
  start.setHours(0, 0, 0, 0);
  return {
    start,
    end: endOfToday,
    label: `Last ${days} days`,
  };
}

export function slugifyCode(name: string): string {
  const cleaned = name
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '')
    .slice(0, 12);
  return cleaned ? `${cleaned}26` : `CAMP${Math.floor(100 + Math.random() * 900)}`;
}

export function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function formatRelativeTime(iso: string): string {
  const now = getReferenceNow().getTime();
  const ts = new Date(iso).getTime();
  const diffMin = Math.max(0, Math.round((now - ts) / 60000));
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.round(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return iso.slice(0, 10);
}
