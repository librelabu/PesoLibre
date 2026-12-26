/** What the app needs from the phone. The Android app and a browser each have their own way to do it. */

import type { Theme } from '../ui/themes';

/** What happens when the rest is over. The numbers are saved, so they can't change. */
export const ALERT = { SILENT: 0, SOUND: 1, VIBRATE: 2, BOTH: 3 } as const;

export interface Rest {
  /** It also goes off with the app closed or the phone locked. */
  readonly inBackground: boolean;
  /** The usual length in seconds. */
  readonly seconds: number;
  readonly alert: number;
  /** Milliseconds left, or 0 when no timer is running. */
  left(): number;
  /** How much of the rest is left, from 1 down to 0. */
  share(): number;
  setSeconds(seconds: number): void;
  /** Saves the choice and lets the user hear or feel it. */
  setAlert(alert: number): void;
  /** Starts a rest, or moves the end of the one that is running. */
  start(millis: number): void;
  stop(): void;
  /** Forgets the length and the alert the user picked. */
  reset(): void;
}

export interface Updates {
  /** A new version is downloaded and can be installed. */
  readonly ready: boolean;
  onReady(tell: () => void): void;
  /** Looks for a new version, and says if there is one. */
  look(): Promise<boolean>;
  install(): void;
}

export interface Platform {
  readonly rest: Rest;
  /** Null where the app can't update itself. */
  readonly updates: Updates | null;
  /** Reads what was saved under a name, or null. */
  load(name: string): string | null;
  /** False if there was no space. */
  save(name: string, text: string): boolean;
  remove(name: string): void;
  /** A light tick for a button, or a stronger one for picking something up. */
  feel(strong: boolean): void;
  phoneIsDark(): boolean;
  /** Colours what is around the page. */
  showTheme(theme: Theme): void;
  /** Changes the app's icon, as far as that is possible. */
  showIcon(id: string): void;
  /** Whether home screens here usually cut icons into circles. */
  readonly roundIcons: boolean;
  /** What the user should know about changing the icon here. */
  iconNote(): string;
  /** Lets the user keep a file where they want. False if it failed, null if they changed their mind. */
  exportFile(name: string, text: string): Promise<boolean | null>;
  /** The text of a file the user picks, or null if they didn't. */
  importFile(): Promise<string | null>;
  /** Calls back when the user goes back. The answer says if there is anything left to go back to after that. */
  onBack(back: () => boolean, canGoBack: () => boolean): void;
  /** Called after every change of screen. */
  screenChanged(): void;
}

export const MIN_REST = 15;
export const MAX_REST = 600;

export const clampRest = (seconds: number): number => Math.max(MIN_REST, Math.min(MAX_REST, seconds));
