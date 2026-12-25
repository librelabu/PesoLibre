/** The rest timer where there is no alarm to set: it only goes off while the page is open. */

import { ALERT, clampRest } from './platform';
import type { Rest } from './platform';

const KEY = 'pesolibre-rest';

interface State {
  seconds: number;
  alert: number;
  endsAt: number;
  length: number;
}

const USUAL: State = { seconds: 90, alert: ALERT.BOTH, endsAt: 0, length: 1 };

export class BrowserRest implements Rest {
  readonly inBackground = false;
  private readonly state: State = { ...USUAL };
  private timer = 0;
  private audio: AudioContext | null = null;
  private awake: WakeLockSentinel | null = null;

  constructor() {
    try {
      Object.assign(this.state, JSON.parse(localStorage.getItem(KEY) ?? '{}'));
    } catch {
      // Start with the usual rest.
    }
    if (this.left() > 0) this.wait();
    // The screen lock is lifted when the page is hidden, so ask for it again.
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && this.left() > 0) void this.stayAwake();
    });
  }

  get seconds(): number {
    return this.state.seconds;
  }

  get alert(): number {
    return this.state.alert;
  }

  left(): number {
    return Math.max(0, this.state.endsAt - Date.now());
  }

  share(): number {
    return Math.min(1, this.left() / this.state.length);
  }

  setSeconds(seconds: number): void {
    this.change({ seconds: clampRest(seconds) });
  }

  setAlert(alert: number): void {
    this.change({ alert });
    this.unlockSound();
    this.signal();
  }

  start(millis: number): void {
    const length = this.left() > 0 ? Math.max(this.state.length, millis) : millis;
    this.change({ endsAt: Date.now() + millis, length });
    // Browsers only allow sound that starts with a tap, and this is one.
    this.unlockSound();
    if ('Notification' in window && Notification.permission === 'default') void Notification.requestPermission();
    this.wait();
  }

  stop(): void {
    clearTimeout(this.timer);
    this.change({ endsAt: 0 });
    void this.awake?.release();
    this.awake = null;
  }

  reset(): void {
    this.stop();
    this.change(USUAL);
  }

  private change(part: Partial<State>): void {
    Object.assign(this.state, part);
    try {
      localStorage.setItem(KEY, JSON.stringify(this.state));
    } catch {
      // It still works until the page is closed.
    }
  }

  private wait(): void {
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => this.over(), this.left());
    void this.stayAwake();
  }

  /** Keeps the screen on during a rest, because a locked phone stops the page. */
  private async stayAwake(): Promise<void> {
    try {
      if (!this.awake || this.awake.released) this.awake = (await navigator.wakeLock?.request('screen')) ?? null;
      if (this.left() === 0) await this.awake?.release();
    } catch {
      // Not allowed, for example with a low battery.
    }
  }

  private over(): void {
    // Longer ago than a moment: the phone was locked, and a late sound would only confuse.
    const late = Date.now() - this.state.endsAt > 5000;
    this.stop();
    if (late) return;
    this.signal();
    if (document.hidden) void this.notify();
  }

  private async notify(): Promise<void> {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    const registration = await navigator.serviceWorker?.getRegistration();
    await registration?.showNotification('Rest is over', {
      body: 'Time for your next set.',
      tag: 'rest',
      icon: './icon-192.png',
      silent: (this.state.alert & ALERT.SOUND) === 0,
    });
  }

  private signal(): void {
    if (this.state.alert & ALERT.SOUND) this.playSound();
    if (this.state.alert & ALERT.VIBRATE) navigator.vibrate?.([350, 200, 350, 200, 350]);
  }

  private unlockSound(): void {
    if (!('AudioContext' in window)) return;
    this.audio ??= new AudioContext();
    void this.audio.resume();
  }

  /** Three short, soft beeps. */
  private playSound(): void {
    const audio = this.audio;
    if (!audio) return;
    for (let i = 0; i < 3; i++) {
      const at = audio.currentTime + 0.05 + i * 0.3;
      const tone = audio.createOscillator();
      const volume = audio.createGain();
      tone.frequency.value = i === 2 ? 1175 : 880;
      volume.gain.setValueAtTime(0, at);
      volume.gain.linearRampToValueAtTime(0.4, at + 0.02);
      volume.gain.exponentialRampToValueAtTime(0.001, at + 0.25);
      tone.connect(volume).connect(audio.destination);
      tone.start(at);
      tone.stop(at + 0.3);
    }
  }
}
