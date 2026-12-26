/** 1:1 metric Y-up layout. North = -Z. Roof datum is 0; ground -30. */
export const OBSERVATION_POINTS = {
  'terrace-center': { position: [11, 0, 4] as const, yaw: Math.PI, panel: [13, 1.15, 5.75] as const, panelYaw: 180 },
  observe: { position: [11, 0, 4] as const, yaw: Math.PI, panel: [13, 1.15, 5.75] as const, panelYaw: 180 },
  entrance: { position: [-10, -30, 15] as const, yaw: 0, panel: [-8.4, -28.7, 13.5] as const, panelYaw: 0 },
  table: { position: [12, -10, 6.65] as const, yaw: 0, panel: [13.75, -8.85, 5.0] as const, panelYaw: 0 },
  meridian: { position: [5.35, -20, 3.3] as const, yaw: Math.PI / 2, panel: [4.75, -18.8, 1.85] as const, panelYaw: 90 },
  west: { position: [-11, 0, -4] as const, yaw: -Math.PI / 2, panel: [-12.8, 1.15, -2.2] as const, panelYaw: -90 },
  'city-entry': { position: [-270, -54.97, 230] as const, yaw: 0, panel: [-270, -53.8, 228.6] as const, panelYaw: 180 },
  'city-market': { position: [-270, -54.97, 221] as const, yaw: 0, panel: [-270, -53.8, 219.6] as const, panelYaw: 180 },
  'city-north': { position: [-270, -54.97, 204] as const, yaw: Math.PI, panel: [-270, -53.8, 205.4] as const, panelYaw: 0 },
  grounds: { position: [24, -29.96, 0] as const, yaw: -Math.PI / 2, panel: [22.4, -28.7, 0] as const, panelYaw: -90 },
} as const;
export type ObservationPointId = keyof typeof OBSERVATION_POINTS;
export const ENVIRONMENT_IDS = ['a02-arches','heritage-interior','heritage-meridian','heritage-cart','a08-table','a09-astrolabe','heritage-roof-instruments','heritage-terrain','a11-skyline','heritage-nav-galleries'] as const;
export const SKY_RADIUS = 1700;
export const PICK_RADIUS = 70;
