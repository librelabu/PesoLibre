/** What a new user can start with. */

import type { Data } from './model';
import { addDay, addExercise } from './routine';

/** Three days for the whole body, as sets, reps and names. The weights are left for the user to fill in. */
const FULL_BODY: [name: string, sets: number, reps: number, days: number[]][] = [
  ['Squat', 3, 8, [0]],
  ['Romanian deadlift', 3, 8, [1]],
  ['Leg press', 3, 10, [2]],
  ['Bench press', 3, 8, [0]],
  ['Overhead press', 3, 8, [1]],
  ['Incline bench press', 3, 10, [2]],
  ['Seated row', 3, 10, [0, 2]],
  ['Lat pulldown', 3, 10, [1]],
  ['Calf raise', 3, 12, [0]],
  ['Hip thrust', 3, 10, [1]],
  ['Hamstring curl', 3, 10, [2]],
];

/** Fills the empty data of a new user with the ready-made plan. */
export function useFullBodyPlan(data: Data): void {
  while (data.days.length < 3) addDay(data);
  for (const [name, sets, reps, days] of FULL_BODY) {
    addExercise(data, name, new Array<number>(sets).fill(reps)).days = days.map((d) => data.days[d].id);
  }
}
