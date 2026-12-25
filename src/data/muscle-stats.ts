/** Progress and training volume by muscle. */

import { onDay, point, sum } from './model';
import type { Data, Entry, Exercise, Point } from './model';
import { guessMuscles } from './muscle-guide';
import { allMuscles, listMuscles, musclesOf, ROLES } from './muscles';
import type { Muscle, Muscles } from './muscles';
import { points } from './records';
import { findExercise, isTimed } from './routine';

/** How much stronger a muscle's exercises had become by one workout. 0.1 is 10% since the first one. */
export interface Gain {
  time: number;
  value: number;
}

export type Sets = Map<Muscle, number>;

/** The muscles that the routine or a past workout has worked, in their usual order. */
export function workedMuscles(data: Data): Muscle[] {
  const any: Sets = setsInRoutine(data);
  for (const s of data.history) for (const e of s.entries) count(any, entryMuscles(data, e), 1);
  return allMuscles.filter((m) => any.has(m));
}

/** Exercises that no muscle is set for, which the numbers leave out. */
export const unsorted = (data: Data): Exercise[] =>
  data.exercises.filter((e) => listMuscles(musclesOf(e)).length === 0);

/** Sets for each muscle when every day of the routine is done once. */
export function setsInRoutine(data: Data): Sets {
  const sets: Sets = new Map();
  for (const d of data.days) {
    for (const e of data.exercises) if (onDay(e, d.id)) count(sets, musclesOf(e), e.reps.length);
  }
  return sets;
}

/** Sets logged for each muscle from a moment on. */
export function setsSince(data: Data, time: number): Sets {
  const sets: Sets = new Map();
  for (const s of data.history) {
    if (s.time < time) continue;
    for (const e of s.entries) count(sets, entryMuscles(data, e), point(s.time, e.weight, e.reps).reps.length);
  }
  return sets;
}

function count(sets: Sets, muscles: Muscles, n: number): void {
  for (const [m, role] of listMuscles(muscles)) sets.set(m, (sets.get(m) ?? 0) + n * ROLES[role].share);
}

/** An exercise that was deleted goes by the name it had. */
function entryMuscles(data: Data, entry: Entry): Muscles {
  const e = findExercise(data, entry.id);
  return e ? musclesOf(e) : guessMuscles(entry.name);
}

/**
 * A muscle's progress, one value for each workout that trained it.
 *
 * Kilograms on different machines can't be added up. Instead, each workout moves the line by how much its exercises
 * changed since they were last done, averaged over all exercises for the muscle. Supporting ones count half. That way
 * a new exercise doesn't make the line jump.
 */
export function progress(data: Data, muscle: Muscle): Gain[] {
  const out: Gain[] = [];
  const before = new Map<number, Point>();
  const shares = new Map<number, number>();
  let log = 0;
  for (const s of data.history) {
    let change = 0;
    let trained = false;
    for (const e of s.entries) {
      const role = entryMuscles(data, e)[muscle];
      const now = point(s.time, e.weight, e.reps);
      if (!role || now.weight < 0 || sum(now.reps) === 0) continue;
      trained = true;
      const share = ROLES[role].share;
      const earlier = before.get(e.id);
      if (earlier) change += share * Math.log(ratio(earlier, now, isTimed(data, e)));
      before.set(e.id, now);
      shares.set(e.id, share);
    }
    if (!trained) continue;
    log += change / sum([...shares.values()]);
    out.push({ time: s.time, value: Math.exp(log) - 1 });
  }
  return out;
}

/** How much stronger one exercise has become, or null before its second workout. */
export function gain(data: Data, e: Exercise): number | null {
  const all = points(data, e.id);
  return all.length < 2 ? null : ratio(all[0], all[all.length - 1], e.timed) - 1;
}

/** How many times as strong. Going from no weight to some can't be compared, and counts as no change. */
function ratio(before: Point, now: Point, timed: boolean): number {
  if ((before.weight === 0) !== (now.weight === 0)) return 1;
  return strength(now, timed) / strength(before, timed);
}

/**
 * Weight and reps as one number: Epley's estimate of the most that could be lifted once. Without weight only the reps
 * count. A hold counts one rep for every four seconds, about as long as a rep takes.
 */
function strength(p: Point, timed: boolean): number {
  const reps = sum(p.reps) / p.reps.length / (timed ? 4 : 1);
  return (p.weight === 0 ? 1 : p.weight) * (1 + reps / 30);
}
