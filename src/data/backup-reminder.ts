/** When to remind the user to save a backup. There is no server, so without one a lost phone means lost workouts. */

import type { Data } from './model';

const DAY = 86_400_000;
/** Before this many workouts there is little to lose. */
const ENOUGH_WORKOUTS = 3;
export const AFTER_BACKUP = 28;
export const AFTER_LATER = 14;

export const shouldRemind = (data: Data, now: number): boolean =>
  data.reminders && data.history.length >= ENOUGH_WORKOUTS && now >= data.remindAt;

export function remindIn(data: Data, days: number, now: number): void {
  data.remindAt = now + days * DAY;
}
