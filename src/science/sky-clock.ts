import { M1_OBSERVATION } from './m1-observation.js';
import {
  gregorianJulianDay,
  HISTORICAL_EPOCH,
  todayEpoch,
  type Epoch,
} from './epoch-comparison.js';

export function epochWithHourOffset(base: Epoch, hourOffset: number): Epoch {
  const jdUt = base.jdUt + hourOffset / 24;
  return {
    ...base,
    jdUt,
    localMeanTime: shiftClock(base.localMeanTime, hourOffset),
    label: `${base.label} | saat kaymasi ${hourOffset.toFixed(2)} sa`,
  };
}

export function interpolateHistoricalToToday(t: number, now: Date = new Date()): Epoch {
  const clamped = Math.min(1, Math.max(0, t));
  const today = todayEpoch(now);
  const jdUt = HISTORICAL_EPOCH.jdUt + (today.jdUt - HISTORICAL_EPOCH.jdUt) * clamped;
  if (clamped <= 0) {
    return HISTORICAL_EPOCH;
  }
  if (clamped >= 1) {
    return today;
  }
  return {
    jdUt,
    label: `Gosterim interpolasyonu JD ${jdUt.toFixed(3)} | fiziksel gozlem gecesi degil`,
    date: today.date,
    localMeanTime: '22:00',
    calendar: 'gregorian',
  };
}

export function historicalNightEpoch(hourOffset: number): Epoch {
  return epochWithHourOffset(HISTORICAL_EPOCH, hourOffset);
}

function shiftClock(hhmm: string, hours: number): string {
  const [hRaw, mRaw] = hhmm.split(':');
  const start = Number(hRaw) + Number(mRaw) / 60;
  const wrapped = ((start + hours) % 24 + 24) % 24;
  const h = Math.floor(wrapped);
  const m = Math.round((wrapped - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function julianDayLabel(jdUt: number): string {
  const utHours = 22 - M1_OBSERVATION.longitudeDeg / 15;
  return `JD ${jdUt.toFixed(5)} UT, LMT ofseti ${utHours.toFixed(3)} sa`;
}

export function gregorianFromJdApprox(jdUt: number): { year: number; month: number; day: number } {
  // Inverse is used only for labels; observation maths stays on JD.
  const unix = (jdUt - 2440587.5) * 86400000;
  const date = new Date(unix + (M1_OBSERVATION.longitudeDeg / 15) * 3600000);
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
  };
}

export function modernEpochAt(year: number, month: number, day: number): Epoch {
  return {
    jdUt: gregorianJulianDay(year, month, day, 22 - M1_OBSERVATION.longitudeDeg / 15),
    label: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}, Semerkant 22:00 LMT`,
    date: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
    localMeanTime: '22:00',
    calendar: 'gregorian',
  };
}
