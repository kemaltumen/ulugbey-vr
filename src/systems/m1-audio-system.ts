import { createSystem } from '@iwsdk/core';
import { M1ExperienceState } from '../components/m1-state.js';
import { HeritageAudio } from '../heritage-education/audio-controller.js';

export class M1AudioSystem extends createSystem({
  state: { required: [M1ExperienceState] },
}) {
  private audio: HeritageAudio | null = null;
  private unlocked = false;
  private ambienceWanted = false;
  private lastPaused = false;
  private lastMuted = false;
  private lastVolume = -1;
  private sessionWasActive = false;

  public override init(): void {
    const baseUrl = new URL(
      `${import.meta.env.BASE_URL}data/heritage-education/`,
      window.location.origin,
    ).href;
    this.audio = new HeritageAudio(baseUrl);
    const unlock = () => {
      this.unlocked = true;
    };
    window.addEventListener('pointerdown', unlock);
    const onHidden = () => {
      if (document.visibilityState === 'hidden') {
        this.audio?.pause();
        this.audio?.stopAmbience();
      }
    };
    document.addEventListener('visibilitychange', onHidden);
    this.cleanupFuncs.push(() => {
      window.removeEventListener('pointerdown', unlock);
      document.removeEventListener('visibilitychange', onHidden);
      this.audio?.dispose();
      this.audio = null;
    });
  }

  public stopNarration(): void {
    this.audio?.stopNarration();
  }

  public playNarration(path: string, onEnded?: () => void): boolean {
    if (!this.unlocked || this.audio == null) {
      return false;
    }
    void this.audio.play(path, onEnded);
    return true;
  }

  public async playNarrationAsync(path: string): Promise<boolean> {
    if (!this.unlocked || this.audio == null) {
      return false;
    }
    return this.audio.play(path);
  }

  public async startAmbience(): Promise<boolean> {
    this.ambienceWanted = true;
    if (!this.unlocked || this.audio == null) {
      return false;
    }
    return this.audio.startAmbience();
  }

  public stopAmbience(): void {
    this.ambienceWanted = false;
    this.audio?.stopAmbience();
  }

  public stopAll(): void {
    this.audio?.stopNarration();
    this.audio?.stopAmbience();
  }

  public override update(): void {
    const state = this.queries.state.entities.values().next().value;
    if (state == null || this.audio == null) {
      return;
    }
    const muted = Boolean(state.getValue(M1ExperienceState, 'audioMuted'));
    const paused = Boolean(state.getValue(M1ExperienceState, 'audioPaused'));
    const volume = Number(state.getValue(M1ExperienceState, 'audioVolume'));
    if (muted !== this.lastMuted) {
      this.audio.setMuted(muted);
      this.lastMuted = muted;
    }
    if (volume !== this.lastVolume) {
      this.audio.setVolume(volume);
      this.lastVolume = volume;
    }
    if (paused !== this.lastPaused) {
      if (paused) this.audio.pause();
      else void this.audio.resume();
      this.lastPaused = paused;
    }
    const sessionActive = this.world.session != null;
    if (this.sessionWasActive && !sessionActive) {
      this.stopAll();
    }
    this.sessionWasActive = sessionActive;
    if (this.ambienceWanted && this.unlocked && document.visibilityState === 'visible') {
      // Ambience is started from the user-facing button; keep the flag only.
    }
  }
}
