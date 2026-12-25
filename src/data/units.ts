/** Weights are always stored in kg. This shows and changes them in the unit picked in settings. */

import { UNKNOWN } from './model';

const LB_PER_KG = 2.2046226218;
let pounds = false;

export function usePounds(on: boolean): void {
  pounds = on;
}

export const unit = (): string => (pounds ? 'lb' : 'kg');

const fromKg = (kg: number): number => (pounds ? kg * LB_PER_KG : kg);

const toKg = (value: number): number => (pounds ? value / LB_PER_KG : value);

/** Without the unit, and with the decimal sign the phone's language uses. */
export const showNumber = (kg: number): string =>
  fromKg(kg).toLocaleString(undefined, { maximumFractionDigits: pounds ? 1 : 2, useGrouping: false });

/** Without any weight it is "BW", for bodyweight, which has to fit where a weight does. */
export const showWeight = (kg: number): string => (kg === 0 ? 'BW' : `${showNumber(kg)} ${unit()}`);

/** Weight and the reps of each set, such as "55 kg × 9 9 8". Timed sets without weight are just "45 45 30 s". */
export function showSets(kg: number, reps: number[], timed = false): string {
  const known = reps.filter((n) => n !== UNKNOWN);
  if (timed && known.length > 0) return `${kg > 0 ? `${showWeight(kg)} × ` : ''}${known.join(' ')} s`;
  const weight = kg < 0 ? 'No weight' : showWeight(kg);
  return known.length > 0 ? `${weight} × ${known.join(' ')}` : weight;
}

/** The typed weight in kg, or null. Both "17.5" and "17,5" are fine. */
export function parseWeight(typed: string): number | null {
  const text = typed.trim().replace(',', '.');
  if (!/^\d*\.?\d*$/.test(text) || !/\d/.test(text)) return null;
  return toKg(Math.min(Number(text), 9999));
}

/**
 * One step up or down: 2.5 kg or 5 lb. A weight that is off the usual 2.5 grid, for example after switching units,
 * goes to the nearest full step in that direction instead.
 */
export function stepWeight(kg: number, direction: 1 | -1): number {
  const step = pounds ? 5 : 2.5;
  const value = Math.max(0, fromKg(kg));
  const onGrid = Math.round(value / 2.5) * 2.5;
  let next: number;
  if (Math.abs(value - onGrid) < 0.01) next = onGrid + direction * step;
  else if (direction > 0) next = Math.ceil(value / step) * step;
  else next = Math.floor(value / step) * step;
  return toKg(Math.max(0, next));
}
