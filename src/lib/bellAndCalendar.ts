import type { BellPeriod, DayKey } from '../types/school';

/**
 * 8:00 AM to 2:00 PM Bell Schedule:
 * - Periods 1–4: 45 minutes each (08:00–11:00)
 * - Period 5 (Lunch): 30 minutes (11:00–11:30)
 * - Periods 6–8: 50 minutes each (11:30–14:00)
 */
export const BELL_SCHEDULE: BellPeriod[] = [
  {
    period: 1,
    label: 'Period 1',
    startTime: '08:00',
    endTime: '08:45',
    displayRange: '08:00 – 08:45',
    durationMinutes: 45,
    isLunch: false,
  },
  {
    period: 2,
    label: 'Period 2',
    startTime: '08:45',
    endTime: '09:30',
    displayRange: '08:45 – 09:30',
    durationMinutes: 45,
    isLunch: false,
  },
  {
    period: 3,
    label: 'Period 3',
    startTime: '09:30',
    endTime: '10:15',
    displayRange: '09:30 – 10:15',
    durationMinutes: 45,
    isLunch: false,
  },
  {
    period: 4,
    label: 'Period 4',
    startTime: '10:15',
    endTime: '11:00',
    displayRange: '10:15 – 11:00',
    durationMinutes: 45,
    isLunch: false,
  },
  {
    period: 5,
    label: 'Lunch Break',
    startTime: '11:00',
    endTime: '11:30',
    displayRange: '11:00 – 11:30',
    durationMinutes: 30,
    isLunch: true,
  },
  {
    period: 6,
    label: 'Period 6',
    startTime: '11:30',
    endTime: '12:20',
    displayRange: '11:30 – 12:20',
    durationMinutes: 50,
    isLunch: false,
  },
  {
    period: 7,
    label: 'Period 7',
    startTime: '12:20',
    endTime: '13:10',
    displayRange: '12:20 – 01:10',
    durationMinutes: 50,
    isLunch: false,
  },
  {
    period: 8,
    label: 'Period 8',
    startTime: '13:10',
    endTime: '14:00',
    displayRange: '01:10 – 02:00',
    durationMinutes: 50,
    isLunch: false,
  },
];

export const INSTRUCTIONAL_PERIODS = [1, 2, 3, 4, 6, 7, 8] as const;

export const DAY_KEYS: DayKey[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const DAY_LABELS: Record<DayKey, string> = {
  Mon: 'Monday',
  Tue: 'Tuesday',
  Wed: 'Wednesday',
  Thu: 'Thursday',
  Fri: 'Friday',
  Sat: 'Saturday',
};

export function toDateStr(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateStr(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 9, 0, 0);
}

export function addDays(dateStr: string, offset: number): string {
  const d = parseDateStr(dateStr);
  d.setDate(d.getDate() + offset);
  return toDateStr(d);
}

export function formatReadableDate(dateStr: string): string {
  const d = parseDateStr(dateStr);
  return d.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export interface HolidayStatus {
  isHoliday: boolean;
  reason: string;
  dayKey: DayKey | null;
  saturdayOrdinal: number | null; // 1..5 if Saturday
}

/**
 * Checks whether a date is a Sunday or a 2nd / 4th Saturday school holiday.
 */
export function getHolidayStatus(dateStr: string): HolidayStatus {
  const d = parseDateStr(dateStr);
  const dow = d.getDay(); // 0=Sun .. 6=Sat

  if (dow === 0) {
    return {
      isHoliday: true,
      reason: 'Sunday Weekly Holiday (Students & Teachers)',
      dayKey: null,
      saturdayOrdinal: null,
    };
  }

  const dayKey = DAY_KEYS[dow - 1];

  if (dow === 6) {
    const ordinal = Math.ceil(d.getDate() / 7);
    if (ordinal === 2 || ordinal === 4) {
      return {
        isHoliday: true,
        reason: `${ordinal === 2 ? '2nd' : '4th'} Saturday School Leave (Students & Teachers)`,
        dayKey,
        saturdayOrdinal: ordinal,
      };
    }
    return {
      isHoliday: false,
      reason: `${ordinal === 1 ? '1st' : ordinal === 3 ? '3rd' : '5th'} Saturday Working Day`,
      dayKey,
      saturdayOrdinal: ordinal,
    };
  }

  return {
    isHoliday: false,
    reason: 'Regular School Day',
    dayKey,
    saturdayOrdinal: null,
  };
}

/**
 * Finds the next working school date (skipping Sundays and 2nd/4th Saturdays).
 */
export function getNextWorkingDate(dateStr: string): string {
  let candidate = addDays(dateStr, 1);
  for (let i = 0; i < 7; i++) {
    if (!getHolidayStatus(candidate).isHoliday) {
      return candidate;
    }
    candidate = addDays(candidate, 1);
  }
  return candidate;
}

/**
 * Lists all 2nd and 4th Saturday holidays for a given month.
 */
export function getMonthSaturdaySchedule(year: number, monthIndex: number): Array<{
  dateStr: string;
  ordinal: number;
  isHoliday: boolean;
  label: string;
}> {
  const results: Array<{
    dateStr: string;
    ordinal: number;
    isHoliday: boolean;
    label: string;
  }> = [];
  const d = new Date(year, monthIndex, 1);
  let satCount = 0;
  while (d.getMonth() === monthIndex) {
    if (d.getDay() === 6) {
      satCount += 1;
      const isHoliday = satCount === 2 || satCount === 4;
      const suffix = satCount === 1 ? '1st' : satCount === 2 ? '2nd' : satCount === 3 ? '3rd' : satCount === 4 ? '4th' : '5th';
      results.push({
        dateStr: toDateStr(d),
        ordinal: satCount,
        isHoliday,
        label: `${suffix} Saturday · ${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`,
      });
    }
    d.setDate(d.getDate() + 1);
  }
  return results;
}

export interface LiveBellState {
  status: 'before_school' | 'in_period' | 'after_school' | 'holiday';
  currentPeriod: BellPeriod | null;
  nextPeriod: BellPeriod | null;
  minutesRemaining: number;
  label: string;
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export function getLiveBellState(dateStr: string, now: Date = new Date()): LiveBellState {
  const holiday = getHolidayStatus(dateStr);
  if (holiday.isHoliday) {
    return {
      status: 'holiday',
      currentPeriod: null,
      nextPeriod: null,
      minutesRemaining: 0,
      label: holiday.reason,
    };
  }

  const nowMins = now.getHours() * 60 + now.getMinutes();
  const firstStart = toMinutes(BELL_SCHEDULE[0].startTime);
  const lastEnd = toMinutes(BELL_SCHEDULE[BELL_SCHEDULE.length - 1].endTime);

  if (nowMins < firstStart) {
    return {
      status: 'before_school',
      currentPeriod: null,
      nextPeriod: BELL_SCHEDULE[0],
      minutesRemaining: firstStart - nowMins,
      label: `School begins at 08:00 AM`,
    };
  }

  if (nowMins >= lastEnd) {
    return {
      status: 'after_school',
      currentPeriod: null,
      nextPeriod: null,
      minutesRemaining: 0,
      label: 'School hours concluded (02:00 PM)',
    };
  }

  for (let i = 0; i < BELL_SCHEDULE.length; i++) {
    const slot = BELL_SCHEDULE[i];
    const s = toMinutes(slot.startTime);
    const e = toMinutes(slot.endTime);
    if (nowMins >= s && nowMins < e) {
      return {
        status: 'in_period',
        currentPeriod: slot,
        nextPeriod: BELL_SCHEDULE[i + 1] || null,
        minutesRemaining: e - nowMins,
        label: `${slot.label} (${slot.displayRange})`,
      };
    }
  }

  return {
    status: 'after_school',
    currentPeriod: null,
    nextPeriod: null,
    minutesRemaining: 0,
    label: 'School hours concluded',
  };
}
