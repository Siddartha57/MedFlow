import { format, isValid } from 'date-fns';

export function formatDateTime(value, pattern = 'PPp', fallback = 'Not scheduled') {
  if (!value) return fallback;
  try {
    const date = new Date(value);
    if (isNaN(date.getTime()) || !isValid(date)) return fallback;
    return format(date, pattern);
  } catch (err) {
    return fallback;
  }
}

export function getAppointmentDate(appointment) {
  return appointment?.scheduled_at || appointment?.scheduled_time || appointment?.scheduledAt || null;
}

export function toDate(value) {
  if (!value) return null;
  try {
    const date = new Date(value);
    return !isNaN(date.getTime()) && isValid(date) ? date : null;
  } catch (err) {
    return null;
  }
}

