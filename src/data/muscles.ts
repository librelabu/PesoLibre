/** The muscle groups, and how much an exercise asks of them. */

import type { Exercise } from './model';
import { guessMuscles } from './muscle-guide';

/** Every muscle group and what it is called, in the order they are shown. */
export const MUSCLES = {
  GLUTES: 'Glutes',
  QUADS: 'Quads',
  HAMSTRINGS: 'Hamstrings',
  ADDUCTORS: 'Adductors',
  CALVES: 'Calves',
  LOWER_BACK: 'Lower back',
  ABS: 'Abs',
  BACK: 'Upper back',
  CHEST: 'Chest',
  SHOULDERS: 'Shoulders',
  BICEPS: 'Biceps',
  TRICEPS: 'Triceps',
} as const;

/**
 * How much an exercise asks of a muscle, and how much of a set that counts as. Half a set for a supporting muscle is
 * how training studies count it, for example https://sportrxiv.org/index.php/server/preprint/view/460
 */
export const ROLES = {
  MAIN: { label: 'Main', share: 1 },
  SUPPORTING: { label: 'Supporting', share: 0.5 },
} as const;

export type Muscle = keyof typeof MUSCLES;
export type Role = keyof typeof ROLES;
export type Muscles = Partial<Record<Muscle, Role>>;

export const allMuscles = Object.keys(MUSCLES) as Muscle[];
export const allRoles = Object.keys(ROLES) as Role[];

/** The muscles of an exercise in their usual order. */
export const listMuscles = (muscles: Muscles): [Muscle, Role][] =>
  allMuscles.flatMap((m): [Muscle, Role][] => {
    const role = muscles[m];
    return role ? [[m, role]] : [];
  });

export const musclesOf = (e: Exercise): Muscles => e.chosenMuscles ?? guessMuscles(e.name);
