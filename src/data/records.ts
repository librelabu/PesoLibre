/** Past results and PRs. */

import { beats, heavier, point, sum } from './model';
import type { Data, Entry, Exercise, Point } from './model';

/** The latest logged result of an exercise. */
export function last(data: Data, id: number): Entry | undefined {
  for (let i = data.history.length - 1; i >= 0; i--) {
    const entry = data.history[i].entries.find((e) => e.id === id);
    if (entry) return entry;
  }
  return undefined;
}

/** The result of every workout that included the exercise, oldest first. */
export function points(data: Data, id: number): Point[] {
  const out: Point[] = [];
  for (const s of data.history) {
    for (const e of s.entries) {
      if (e.id !== id) continue;
      const p = point(s.time, e.weight, e.reps);
      if (p.weight >= 0 && sum(p.reps) > 0) out.push(p);
    }
  }
  return out;
}

/** Every result, and what the routine started with. */
export function past(data: Data, e: Exercise): Point[] {
  const start = e.startWeight >= 0 ? [point(0, e.startWeight, e.startReps)] : [];
  return [...points(data, e.id), ...start];
}

/** The PR, or null. Lowering the working weight never changes it. */
export function best(data: Data, e: Exercise): Point | null {
  let pr: Point | null = null;
  if (e.prFrom !== 0) pr = point(0, e.prWeight, e.prReps);
  else if (e.startWeight >= 0) pr = point(0, e.startWeight, e.startReps);
  for (const p of points(data, e.id)) {
    if (p.time >= e.prFrom && (!pr || beats(p, pr))) pr = p;
  }
  return pr;
}

/** The best result lighter than the PR, which is the likely real one if the PR was a mistake. */
export function nextBest(data: Data, e: Exercise): Point | null {
  const pr = best(data, e);
  let next: Point | null = null;
  for (const p of past(data, e)) {
    if (pr && heavier(pr, p) && (!next || beats(p, next))) next = p;
  }
  return next ?? pr;
}

/** Replaces the PR. Only workouts from now on can beat it. */
export function resetBest(data: Data, e: Exercise, weight: number, reps: number[], now: number): void {
  e.prWeight = weight;
  e.prReps = reps;
  // A workout in progress isn't logged yet, so it still counts towards the new PR.
  e.prFrom = data.startedAt || now;
}

/** Exercises whose PR was set in the latest workout. A first result is not a PR. */
export function newBests(data: Data): Exercise[] {
  const latest = data.history[data.history.length - 1];
  const before: Data = { ...data, history: data.history.slice(0, -1) };
  return data.exercises.filter((e) => {
    const entry = latest.entries.find((x) => x.id === e.id);
    const pr = best(before, e);
    if (!entry || !pr) return false;
    const now = point(latest.time, entry.weight, entry.reps);
    return sum(now.reps) > 0 && beats(now, pr) && (heavier(now, pr) || pr.reps.length > 0);
  });
}
