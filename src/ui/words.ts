/** Dates and numbers as the screens say them. */

import type { Point } from '../data/model';
import { showSets, showWeight } from '../data/units';

const startOfDay = (d: Date): number => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

export function ago(time: number): string {
  // Rounded, because days are an hour shorter or longer when the clocks change.
  const days = Math.round((startOfDay(new Date()) - startOfDay(new Date(time))) / 86_400_000);
  return days <= 0 ? 'today' : days === 1 ? 'yesterday' : `${days} days ago`;
}

export function date(time: number): string {
  const d = new Date(time);
  const thisYear = d.getFullYear() === new Date().getFullYear();
  const style: Intl.DateTimeFormatOptions = thisYear
    ? { weekday: 'short', day: 'numeric', month: 'short' }
    : { day: 'numeric', month: 'short', year: 'numeric' };
  return d.toLocaleDateString(undefined, style).replace(/,/g, '');
}

export const shortDate = (time: number): string =>
  new Date(time).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

export const workouts = (n: number): string => `${n} ${n === 1 ? 'workout' : 'workouts'}`;

/** "12 sets" or "12.5 sets" */
export const sets = (n: number): string =>
  `${n.toLocaleString(undefined, { maximumFractionDigits: 1 })} ${n === 1 ? 'set' : 'sets'}`;

/** "+12%", rounded. No change is "0%". */
export function percent(share: number): string {
  const n = Math.round(share * 100);
  return `${n > 0 ? '+' : n < 0 ? '\u2212' : ''}${Math.abs(n)}%`;
}

export const countedIn = (timed: boolean): string => (timed ? 'seconds' : 'reps');

/** An exercise's working weight in a list. */
export const weightNow = (kg: number): string =>
  kg < 0 ? 'No weight yet' : kg === 0 ? 'Bodyweight' : `Now ${showWeight(kg)}`;

export const pr = (best: Point, timed: boolean): string => `PR ${showSets(best.weight, best.reps, timed)}`;

/** Minutes and seconds, rounded up. */
export function clock(millis: number): string {
  const s = Math.ceil(millis / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
