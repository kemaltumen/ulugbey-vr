import { horizontalSeparationDeg } from './epoch-comparison.js';
import type { PropagatedStar } from './m1-sky.js';

export interface MeasurementRecord {
  isoTime: string;
  kind: 'altitude' | 'separation';
  target: string;
  measuredDeg: number;
  calculatedDeg: number;
  errorDeg: number;
  uncertaintyDeg: number;
}

export function degreesToArcminutes(deg: number): number {
  return deg * 60;
}

export function formatAngle(deg: number): string {
  const sign = deg < 0 ? '-' : '';
  const abs = Math.abs(deg);
  const whole = Math.floor(abs);
  const minutes = (abs - whole) * 60;
  return `${sign}${whole}° ${minutes.toFixed(1)}′`;
}

export function altitudeMeasurement(
  star: PropagatedStar,
  measuredAltDeg: number,
  uncertaintyDeg = 0.5,
): MeasurementRecord {
  const calculatedDeg = star.altDeg;
  return {
    isoTime: new Date().toISOString(),
    kind: 'altitude',
    target: star.catalog.proper ?? star.catalog.bayer ?? `HYG ${star.catalog.id}`,
    measuredDeg: measuredAltDeg,
    calculatedDeg,
    errorDeg: measuredAltDeg - calculatedDeg,
    uncertaintyDeg,
  };
}

export function separationMeasurement(
  a: PropagatedStar,
  b: PropagatedStar,
  measuredDeg: number,
  uncertaintyDeg = 0.5,
): MeasurementRecord {
  const calculatedDeg = horizontalSeparationDeg(a, b);
  return {
    isoTime: new Date().toISOString(),
    kind: 'separation',
    target: `${a.catalog.proper ?? a.catalog.id}–${b.catalog.proper ?? b.catalog.id}`,
    measuredDeg,
    calculatedDeg,
    errorDeg: measuredDeg - calculatedDeg,
    uncertaintyDeg,
  };
}

export function measurementsToCsv(rows: readonly MeasurementRecord[]): string {
  const header =
    'isoTime,kind,target,measuredDeg,calculatedDeg,errorDeg,uncertaintyDeg,errorArcmin';
  const body = rows.map((row) =>
    [
      row.isoTime,
      row.kind,
      `"${row.target.replaceAll('"', '""')}"`,
      row.measuredDeg.toFixed(4),
      row.calculatedDeg.toFixed(4),
      row.errorDeg.toFixed(4),
      row.uncertaintyDeg.toFixed(4),
      degreesToArcminutes(row.errorDeg).toFixed(2),
    ].join(','),
  );
  return [header, ...body].join('\n');
}
