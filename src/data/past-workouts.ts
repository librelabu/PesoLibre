/** Corrections to finished workouts. PRs and charts are calculated from them, so they follow by themselves. */

import { doneCount } from './model';
import type { Data, Entry, Exercise, Session } from './model';
import { last } from './records';
import { findExercise, MAX_SETS } from './routine';

/** The exercise, if what it is set to now came from this entry. Then a correction counts for the next workout too. */
function carriedTo(data: Data, entry: Entry): Exercise | undefined {
  const e = findExercise(data, entry.id);
  return e && last(data, e.id) === entry && doneCount(e) === 0 ? e : undefined;
}

export function correctWeight(data: Data, entry: Entry, kg: number): void {
  const e = carriedTo(data, entry);
  if (e && e.weight === entry.weight) e.weight = kg;
  entry.weight = kg;
}

export function correctReps(data: Data, entry: Entry, set: number, reps: number): void {
  const e = carriedTo(data, entry);
  // With a set left out, there is no telling which one this was.
  if (e && e.reps.length === entry.reps.length && e.reps[set] === entry.reps[set]) e.reps[set] = reps;
  entry.reps[set] = reps;
}

export function addPastSet(entry: Entry): void {
  if (entry.reps.length < MAX_SETS) entry.reps.push(entry.reps[entry.reps.length - 1]);
}

export function removePastSet(entry: Entry): void {
  if (entry.reps.length > 1) entry.reps.pop();
}

/** Takes an exercise out of one workout. */
export function removeEntry(session: Session, entry: Entry): void {
  session.entries = session.entries.filter((e) => e !== entry);
}
