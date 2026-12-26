/** The shape of the data. Weights are always in kg. */

import type { Muscles } from './muscles';

/** Stands for a weight or a number of reps that isn't known yet. */
export const UNKNOWN = -1;

export interface Day {
  id: number;
  name: string;
  /** Exercise ids in this day's own order. Ones not listed come last. */
  order: number[];
}

export interface Exercise {
  id: number;
  name: string;
  /** Short code from the first routine. Empty for exercises added since. */
  tag: string;
  /** Part of every day, including days added later. */
  every: boolean;
  /** The days it belongs to when it isn't an every-day exercise. */
  days: number[];
  /** Held for a time, like a plank. Its reps are seconds. */
  timed: boolean;
  weight: number;
  reps: number[];
  /** Which sets are ticked in the workout in progress. */
  done: boolean[];
  /** What the routine started with, shown until there is history. */
  startWeight: number;
  startReps: number[];
  /** A PR set by hand. Only workouts from prFrom on can beat it. 0 means it was never reset. */
  prFrom: number;
  prWeight: number;
  prReps: number[];
  /** The muscles the user chose for it, or null to go by its name. */
  chosenMuscles: Muscles | null;
}

/** What was done of one exercise in one workout. */
export interface Entry {
  id: number;
  name: string;
  weight: number;
  reps: number[];
  /** Whether it was timed, for when the exercise has since been deleted. */
  timed?: true;
}

/** A finished workout. */
export interface Session {
  time: number;
  day: number;
  /** The day's name at the time, for when the day has since been deleted. */
  dayName: string;
  entries: Entry[];
}

/** One workout's result for an exercise, or a PR. Its time is 0 when it isn't from a workout. */
export interface Point {
  time: number;
  weight: number;
  /** Reps of each set, without the unknown ones. */
  reps: number[];
}

/** How tight the spacing is, from the most room to the most on screen. */
export type Layout = 'comfortable' | 'compact' | 'dense';

export interface Data {
  /** In the order they are done. */
  days: Day[];
  exercises: Exercise[];
  /** Oldest first. */
  history: Session[];
  /** The id of the day picked last. */
  day: number;
  /** Show weights in lb. */
  pounds: boolean;
  theme: string;
  /** The color of the app's icon. */
  icon: string;
  layout: Layout;
  /** Start a rest when a set is ticked. */
  autoRest: boolean;
  /** Remind the user to save a backup now and then. */
  reminders: boolean;
  /** When to remind the user to save a backup. */
  remindAt: number;
  /** When the first set of the current workout was ticked, or 0. */
  startedAt: number;
  nextId: number;
  nextDayId: number;
}

export const sum = (numbers: number[]): number => numbers.reduce((a, b) => a + b, 0);

export const onDay = (e: Exercise, day: number): boolean => e.every || e.days.includes(day);

export const doneCount = (e: Exercise): number => e.done.filter(Boolean).length;

export function point(time: number, weight: number, reps: number[]): Point {
  return { time, weight, reps: reps.filter((n) => n !== UNKNOWN) };
}

/** Ignores the tiny differences that converting from lb leaves behind. */
export const heavier = (a: Point, b: Point): boolean => a.weight > b.weight + 0.01;

/** Heavier wins, then more reps in total at the same weight. */
export const beats = (a: Point, b: Point): boolean =>
  heavier(a, b) || (!heavier(b, a) && sum(a.reps) > sum(b.reps));
