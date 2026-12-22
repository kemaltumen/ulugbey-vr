/**
 * Observation parameters copied from the read-only reference application audit.
 * These values are preserved for later scientific work. They are not yet
 * independently revalidated against Stellarium in M0.
 */
export const REFERENCE_OBSERVATION = {
  siteNameTr: 'Semerkant',
  siteNameEn: 'Samarkand',
  latitudeDeg: 39.654,
  longitudeDeg: 66.975,
  latitudeDisplay: "39°39′K",
  longitudeDisplay: "66°58′D",
  localDate: '1437-07-05',
  localTime: '22:00',
  calendarConventionDeclared: false,
  timeScaleDeclared: false,
  provenance: {
    sourceProject: 'https://github.com/sevinctumen-wq/ulugbey_gokyuzu',
    sourceCommit: '56e5f3af4ff3cb8c717c0e3f566fead404b865f1',
    files: ['index.html', 'semerkant_1437_vr14_12_index.html26.html'],
    notes:
      'Coordinates and local civil time are stated by the reference app. Calendar (Julian/Gregorian) and time scale (LMT/UT) are not declared there.',
  },
} as const;

export type CatalogQuantityKind =
  | 'historical-catalog-measurement'
  | 'modern-catalog-measurement'
  | 'modern-propagated-to-historical-epoch'
  | 'simulated-apparent-sky';
