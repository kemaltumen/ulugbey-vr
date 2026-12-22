import { describe, expect, it } from 'vitest';
import { REFERENCE_OBSERVATION } from '../src/science/observation-parameters.js';

describe('REFERENCE_OBSERVATION', () => {
  it('preserves the reference site and local civil timestamp', () => {
    expect(REFERENCE_OBSERVATION.latitudeDeg).toBe(39.654);
    expect(REFERENCE_OBSERVATION.longitudeDeg).toBe(66.975);
    expect(REFERENCE_OBSERVATION.localDate).toBe('1437-07-05');
    expect(REFERENCE_OBSERVATION.localTime).toBe('22:00');
  });

  it('records that calendar and time-scale conventions are undeclared', () => {
    expect(REFERENCE_OBSERVATION.calendarConventionDeclared).toBe(false);
    expect(REFERENCE_OBSERVATION.timeScaleDeclared).toBe(false);
    expect(REFERENCE_OBSERVATION.provenance.sourceCommit).toHaveLength(40);
  });
});
