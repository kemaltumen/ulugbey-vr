/**
 * Declared M1 observation conventions.
 * The M0 REFERENCE_OBSERVATION object remains undeclared on purpose so the
 * audit trail is preserved. M1 documents the choices used by the sky engine.
 */
export const M1_OBSERVATION = {
  siteNameTr: 'Semerkant',
  siteNameEn: 'Samarkand',
  latitudeDeg: 39.654,
  longitudeDeg: 66.975,
  elevationM: 705,
  civilDate: '1437-07-05',
  localTime: '22:00',
  calendar: 'julian',
  timeScale: 'local-mean-time',
  refraction: 'none-geometric',
  catalog: 'HYG-4.4',
  catalogEpoch: 'J2000.0',
  precession: 'IAU-1976-Lieske',
  julianDayUt: 2246108.230625,
  notes: [
    '5 July 1437 is treated as a Julian civil date. Stellarium 26.3 displays the same civil date when driven by JD 2246108.230625 and converts 22:00 LMT at 66.975 E to 17:32:06 UT.',
    'UNESCO/ICOMOS lists the surviving observatory remains at 39°40′29″ N, 67°00′20″ E. M1 keeps the user-specified reference 39.654 N, 66.975 E and records the ~2-3 km discrepancy.',
    'Atmospheric refraction is omitted in M1 and labeled geometric.',
  ],
} as const;
