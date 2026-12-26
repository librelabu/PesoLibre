/** The routine: its days, its exercises and the workout in progress. */

import { doneCount, onDay, UNKNOWN } from './model';
import type { Data, Day, Entry, Exercise, Session } from './model';

const DEFAULT_REPS = 8;
const DEFAULT_SECONDS = 30;
/** What an exercise is called until the user names it. */
export const NEW_NAME = 'New exercise';
export const MAX_SETS = 6;

/** One day without exercises. */
export function newData(): Data {
  const data: Data = {
    days: [],
    exercises: [],
    history: [],
    day: 0,
    pounds: false,
    theme: 'system',
    icon: 'green',
    layout: 'comfortable',
    autoRest: true,
    reminders: true,
    remindAt: 0,
    startedAt: 0,
    nextId: 1,
    nextDayId: 0,
  };
  addDay(data);
  return data;
}

// ---- Exercises ----

/** Adds an exercise that isn't on any day yet. */
export function addExercise(data: Data, name: string, reps: number[]): Exercise {
  const e: Exercise = {
    id: data.nextId++,
    name,
    tag: '',
    every: false,
    days: [],
    timed: false,
    weight: UNKNOWN,
    reps,
    done: reps.map(() => false),
    startWeight: UNKNOWN,
    startReps: [],
    prFrom: 0,
    prWeight: UNKNOWN,
    prReps: [],
    chosenMuscles: null,
  };
  data.exercises.push(e);
  return e;
}

/** Takes it out of the routine. Finished workouts keep their record of it. */
export function deleteExercise(data: Data, e: Exercise): void {
  data.exercises = data.exercises.filter((x) => x !== e);
  if (!anyDone(data)) data.startedAt = 0;
}

export const findExercise = (data: Data, id: number): Exercise | undefined => data.exercises.find((e) => e.id === id);

/** The name, with its days when another exercise has the same one. */
export function label(data: Data, e: Exercise): string {
  const twin = data.exercises.some((x) => x !== e && x.name === e.name);
  if (!twin || e.every) return e.name;
  const days = data.days.filter((d) => onDay(e, d.id)).map((d) => d.name);
  return days.length > 0 ? `${e.name}, ${days.join(' and ')}` : e.name;
}

/** Adds or takes away sets at the end. New ones start with the reps of the last one. */
export function setCount(data: Data, e: Exercise, n: number): void {
  if (n < 1 || n > MAX_SETS) return;
  const lastReps = e.reps[e.reps.length - 1] ?? UNKNOWN;
  e.reps = Array.from({ length: n }, (_, i) => e.reps[i] ?? lastReps);
  e.done = Array.from({ length: n }, (_, i) => e.done[i] ?? false);
  if (!anyDone(data)) data.startedAt = 0;
}

/** Counts the sets in seconds or in reps. Results that were logged before are read the new way too. */
export function setTimed(data: Data, e: Exercise, timed: boolean): void {
  e.timed = timed;
  const logged = data.history.flatMap((s) => s.entries.filter((x) => x.id === e.id));
  // A usual number of reps says nothing about seconds, and the other way around.
  if (logged.length === 0 && doneCount(e) === 0) e.reps = e.reps.map(() => UNKNOWN);
  if (!timed) return;
  // Most holds have no weight, so it doesn't have to be filled in.
  for (const x of [e, ...logged]) if (x.weight === UNKNOWN) x.weight = 0;
}

/** An exercise that was deleted goes by what it was then. */
export const isTimed = (data: Data, entry: Entry): boolean =>
  (findExercise(data, entry.id) ?? entry).timed === true;

/** Turning it off keeps today's days, so that one of them can be taken away. */
export function setEvery(data: Data, e: Exercise, every: boolean): void {
  e.every = every;
  e.days = every ? [] : data.days.map((d) => d.id);
}

export function toggleDay(e: Exercise, day: number): void {
  e.days = e.days.includes(day) ? e.days.filter((d) => d !== day) : [...e.days, day].sort((a, b) => a - b);
}

/** Exercises done in every session, or only the ones specific to a day, in the order they are done. */
export function group(data: Data, day: number, every: boolean): Exercise[] {
  const out = data.exercises.filter((e) => onDay(e, day) && e.every === every);
  if (every) return out;
  const order = findDay(data, day)?.order ?? [];
  const place = (e: Exercise): number => (order.includes(e.id) ? order.indexOf(e.id) : Number.MAX_SAFE_INTEGER);
  return out.sort((a, b) => place(a) - place(b));
}

/** Every-session exercises keep one order for all days. The rest are ordered day by day. */
export function reorder(data: Data, day: number, every: boolean, from: number, to: number): void {
  const moved = group(data, day, every);
  moved.splice(to, 0, ...moved.splice(from, 1));
  if (every) {
    data.exercises = data.exercises.map((e) => (e.every ? (moved.shift() as Exercise) : e));
  } else {
    const d = findDay(data, day);
    if (d) d.order = moved.map((e) => e.id);
  }
}

/** Moves an exercise one place in the list shown on the given day. False if it can't go further. */
export function moveExercise(data: Data, e: Exercise, day: number, step: number): boolean {
  const shown = onDay(e, day) || e.days.length === 0 ? day : e.days[0];
  const inGroup = group(data, shown, e.every);
  const from = inGroup.indexOf(e);
  const to = from + step;
  if (from < 0 || to < 0 || to >= inGroup.length) return false;
  reorder(data, shown, e.every, from, to);
  return true;
}

// ---- Days ----

export const findDay = (data: Data, id: number): Day | undefined => data.days.find((d) => d.id === id);

/** The day of the workout in progress, or the one picked last. */
export const currentDay = (data: Data): Day => findDay(data, data.day) ?? data.days[0];

export const dayName = (data: Data, s: Session): string => findDay(data, s.day)?.name ?? s.dayName;

const hasDayNamed = (data: Data, name: string): boolean => data.days.some((d) => d.name === name);

/** Adds a day at the end, with the first free name of the form "Day 4". */
export function addDay(data: Data): Day {
  let n = data.days.length + 1;
  while (hasDayNamed(data, `Day ${n}`)) n++;
  const day: Day = { id: data.nextDayId++, name: `Day ${n}`, order: [] };
  data.days.push(day);
  return day;
}

/** Adds a copy right after the day. Both share the same exercises, so weights carry over. */
export function duplicateDay(data: Data, from: Day): Day {
  let name = `${from.name} copy`;
  for (let n = 2; hasDayNamed(data, name); n++) name = `${from.name} copy ${n}`;
  const copy: Day = { id: data.nextDayId++, name, order: [...from.order] };
  data.days.splice(data.days.indexOf(from) + 1, 0, copy);
  for (const e of data.exercises) if (e.days.includes(from.id)) e.days.push(copy.id);
  return copy;
}

/** Removes a day. Its exercises and past workouts stay. */
export function deleteDay(data: Data, day: Day): void {
  data.days = data.days.filter((d) => d !== day);
  for (const e of data.exercises) e.days = e.days.filter((d) => d !== day.id);
  if (data.day === day.id) data.day = data.days[0].id;
}

export function moveDay(data: Data, from: number, to: number): void {
  if (to >= 0 && to < data.days.length) data.days.splice(to, 0, ...data.days.splice(from, 1));
}

/** The day after the last one that was logged. */
export function nextDay(data: Data): number {
  const last = lastSession(data);
  const at = last ? data.days.findIndex((d) => d.id === last.day) : -1;
  return data.days[(at + 1) % data.days.length].id;
}

// ---- The workout in progress ----

export const lastSession = (data: Data): Session | undefined => data.history[data.history.length - 1];

export const anyDone = (data: Data): boolean => data.exercises.some((e) => doneCount(e) > 0);

/** Ticks or unticks a set. A set without reps yet takes them from the one before. */
export function setDone(data: Data, e: Exercise, set: number, done: boolean, now: number): void {
  if (done && e.reps[set] === UNKNOWN) {
    const before = set > 0 ? e.reps[set - 1] : UNKNOWN;
    e.reps[set] = before !== UNKNOWN ? before : e.timed ? DEFAULT_SECONDS : DEFAULT_REPS;
  }
  e.done[set] = done;
  if (done && data.startedAt === 0) data.startedAt = now;
  if (!anyDone(data)) data.startedAt = 0;
}

function entryOf({ id, name, weight, reps, done, timed }: Exercise): Entry {
  return { id, name, weight, reps: reps.filter((_, i) => done[i]), ...(timed && { timed }) };
}

/** Saves the ticked sets as a workout and moves on to the next day. */
export function finish(data: Data): Session {
  const session: Session = {
    time: data.startedAt,
    day: data.day,
    dayName: currentDay(data).name,
    entries: data.exercises
      .filter((e) => doneCount(e) > 0)
      .map(entryOf),
  };
  data.history.push(session);
  for (const e of data.exercises) e.done = e.reps.map(() => false);
  data.startedAt = 0;
  data.day = nextDay(data);
  return session;
}
