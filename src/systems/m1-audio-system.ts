import { createSystem } from '@iwsdk/core';
import { M1ExperienceState } from '../components/m1-state.js';

export class M1AudioSystem extends createSystem({
  state: { required: [M1ExperienceState] },
}) {
  private context: AudioContext | null = null;
  private wind: GainNode | null = null;
  private started = false;

  public override init(): void {
    const unlock = () => {
      this.ensure();
    };
    window.addEventListener('pointerdown', unlock);
    this.cleanupFuncs.push(() => {
      window.removeEventListener('pointerdown', unlock);
      void this.context?.close();
    });
  }

  public playNarration(clipId: string): boolean {
    // Narration files are not in the repository. The modular hook stays silent until a licensed clip is added.
    return clipId.length < 0;
  }

  public override update(): void {
    const state = this.queries.state.entities.values().next().value;
    if (state == null || this.wind == null || this.context == null) {
      return;
    }
    const muted = Boolean(state.getValue(M1ExperienceState, 'audioMuted'));
    const paused = Boolean(state.getValue(M1ExperienceState, 'audioPaused'));
    const volume = Number(state.getValue(M1ExperienceState, 'audioVolume'));
    this.wind.gain.value = muted || paused ? 0 : Math.min(1, Math.max(0, volume)) * 0.08;
  }

  private ensure(): void {
    if (this.started) {
      return;
    }
    this.started = true;
    const context = new AudioContext();
    this.context = context;
    const buffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) {
      data[i] = (Math.random() * 2 - 1) * 0.4;
    }
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 480;
    const gain = context.createGain();
    gain.gain.value = 0.03;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(context.destination);
    source.start();
    this.wind = gain;
  }
}
