import { createComponent, Types } from '@iwsdk/core';

export const M1ExperienceState = createComponent('M1ExperienceState', {
  selectedStar: { type: Types.String, default: '' },
  selectedStarInfo: { type: Types.String, default: '' },
  astrolabeResetToken: { type: Types.Int32, default: 0 },
  observationPoint: { type: Types.String, default: 'terrace-center' },
  reviewMode: { type: Types.Boolean, default: false },
  skyOnly: { type: Types.Boolean, default: false },
});
