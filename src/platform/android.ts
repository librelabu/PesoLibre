/** The phone, through the Android app. The other side of this is Bridge.java. */

import type { Theme } from '../ui/themes';
import { clampRest } from './platform';
import type { Platform, Rest } from './platform';

/** The methods of Bridge.java. */
interface Bridge {
  load(name: string): string | null;
  save(name: string, text: string): boolean;
  remove(name: string): void;
  feel(strong: boolean): void;
  isDark(): boolean;
  /** The text size that is set on the phone, where 1 is the usual one. */
  textSize(): number;
  showTheme(bg: string, paper: string, dark: boolean): void;
  showIcon(color: string): void;
  exportFile(name: string, text: string): void;
  importFile(): void;
  rest(): string;
  setRestSeconds(seconds: number): void;
  setRestAlert(alert: number): void;
  startRest(millis: number): void;
  stopRest(): void;
  resetRest(): void;
}

declare global {
  interface Window {
    PesoLibreAndroid?: Bridge;
    /** What the Android app calls. */
    pesolibre?: {
      back(): boolean;
      exported(ok: boolean | null): void;
      imported(text: string | null): void;
    };
  }
}

class AndroidRest implements Rest {
  readonly inBackground = true;

  constructor(private readonly bridge: Bridge) {}

  private get state(): { seconds: number; alert: number; endsAt: number; length: number } {
    return JSON.parse(this.bridge.rest());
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
    this.bridge.setRestSeconds(clampRest(seconds));
  }

  setAlert(alert: number): void {
    this.bridge.setRestAlert(alert);
  }

  start(millis: number): void {
    this.bridge.startRest(millis);
  }

  stop(): void {
    this.bridge.stopRest();
  }

  reset(): void {
    this.bridge.resetRest();
  }
}

export function androidPlatform(bridge: Bridge): Platform {
  document.documentElement.style.fontSize = `${100 * bridge.textSize()}%`;
  let exported: (ok: boolean | null) => void = () => {};
  let imported: (text: string | null) => void = () => {};
  return {
    rest: new AndroidRest(bridge),
    updates: null,
    load: (name) => bridge.load(name),
    save: (name, text) => bridge.save(name, text),
    remove: (name) => bridge.remove(name),
    feel: (strong) => bridge.feel(strong),
    phoneIsDark: () => bridge.isDark(),
    showTheme: ({ colors, dark }: Theme) => bridge.showTheme(colors.bg, colors.paper, dark),
    roundIcons: true,
    showIcon: (id) => bridge.showIcon(id),
    iconNote: () =>
      'Your home screen changes after you leave the app. If the icon is gone from there, add it again from your list of apps.',
    exportFile(name, text) {
      return new Promise((resolve) => {
        exported = resolve;
        bridge.exportFile(name, text);
      });
    },
    importFile() {
      return new Promise((resolve) => {
        imported = resolve;
        bridge.importFile();
      });
    },
    onBack(back) {
      window.pesolibre = { back, exported: (ok) => exported(ok), imported: (text) => imported(text) };
    },
    screenChanged() {},
  };
}
