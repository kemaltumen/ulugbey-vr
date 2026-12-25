import type { FootPose } from './navigation-guard.js';

type InputSample = { handedness: string; axes: number[] };
export type NavTraceSample = {
  ms: number;
  dtMs: number;
  rigY: number;
  hmdLocalY: number;
  navmesh: { x: number; y: number; z: number };
  physics: FootPose;
  accepted: FootPose;
  floorY: number | null;
  wallContact: boolean;
  sweepSafe: boolean;
  before: FootPose;
  candidate: FootPose;
  applied: { x: number; y: number; z: number };
  head: { x: number; y: number; z: number };
  requestedM: number;
  acceptedM: number;
  appliedM: number;
  correctionM: number;
  floorChanged: boolean;
  candidateSafe: boolean;
  inputs: InputSample[];
};
type DebugWindow = Window & { __ulugBeyNavTrace?: NavTraceSample[] };
export class NavTrace {
  public readonly enabled =
    new URLSearchParams(window.location.search).get('navdebug') === '1' ||
    new URLSearchParams(window.location.search).get('review') === '1' ||
    window.location.hostname === 'localhost';
  private readonly samples: NavTraceSample[] = [];
  private previousMs = 0;
  public constructor() {
    if (this.enabled) (window as DebugWindow).__ulugBeyNavTrace = this.samples;
  }
  public record(
    before: FootPose,
    candidate: FootPose,
    accepted: FootPose,
    applied: { x: number; y: number; z: number },
    head: { x: number; y: number; z: number },
    candidateSafe: boolean,
    inputs: InputSample[],
    extra?: {
      rigY: number;
      hmdLocalY: number;
      navmesh: { x: number; y: number; z: number };
      physics: FootPose;
      floorY: number | null;
      wallContact: boolean;
      sweepSafe: boolean;
    },
  ): void {
    if (!this.enabled) return;
    const ms = performance.now();
    const dist = (a: { x: number; z: number }, b: { x: number; z: number }) =>
      Math.hypot(a.x - b.x, a.z - b.z);
    this.samples.push({
      ms,
      dtMs: this.previousMs === 0 ? 0 : ms - this.previousMs,
      rigY: extra?.rigY ?? applied.y,
      hmdLocalY: extra?.hmdLocalY ?? head.y,
      navmesh: extra?.navmesh ?? { x: candidate.x, y: candidate.y, z: candidate.z },
      physics: extra?.physics ?? candidate,
      accepted: { ...accepted },
      floorY: extra?.floorY ?? null,
      wallContact: extra?.wallContact ?? false,
      sweepSafe: extra?.sweepSafe ?? candidateSafe,
      before: { ...before },
      candidate: { ...candidate },
      applied: { x: applied.x, y: applied.y, z: applied.z },
      head: { x: head.x, y: head.y, z: head.z },
      requestedM: dist(before, candidate),
      acceptedM: dist(before, accepted),
      appliedM: dist(before, applied),
      correctionM: dist(candidate, accepted),
      floorChanged: before.floorId !== candidate.floorId,
      candidateSafe,
      inputs,
    });
    this.previousMs = ms;
    if (this.samples.length > 1800) this.samples.splice(0, 300);
    const sample = this.samples[this.samples.length - 1];
    if (sample != null && sample.wallContact && this.samples.length % 8 === 0) {
      console.info(
        'nav-trace',
        JSON.stringify({
          dtMs: sample.dtMs,
          rigY: sample.rigY,
          hmdLocalY: sample.hmdLocalY,
          navmesh: sample.navmesh,
          physics: sample.physics,
          accepted: sample.accepted,
          applied: sample.applied,
          floorY: sample.floorY,
          wallContact: sample.wallContact,
          sweepSafe: sample.sweepSafe,
        }),
      );
    }
  }
}
