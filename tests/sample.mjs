// A made-up routine with three days, for the tests.
export const SAMPLE = [
  ['Hip thrust', 'Ht', 'every', 65, [9, 9, 8]],
  ['Leg press', 'Lp', 'every', 120, [8, 8, 8]],
  ['Romanian deadlift', 'Rdl', 'every', 45, [8, 8, 8]],
  ['Hamstring curl', 'H', 'every', 40, [9, 8, 8]],
  ['Adductor', 'Ad', 'every', 70, [8, 8, 8]],
  ['Bulgarian split squat', 'BSS', [1, 2], 22.5, [9, 9]],
  ['Kickback', 'KB', [0, 2], 30, [9, 8]],
  ['Quad extension', 'Q', [0, 1], 35, [-1, -1, -1]],
  ['Abductor, forward', 'A f', [0], 60, [-1, -1, -1]],
  ['Abductor, back', 'A b', [1], 75, [10, 10, 10]],
  ['Abductor, neutral', 'A n', [2], 80, [8, 8, 8]],
];

/** Takes the functions of src/data/routine.ts. */
export function sampleData({ newData, addDay, addExercise }) {
  const data = newData();
  addDay(data);
  addDay(data);
  for (const [name, tag, days, weight, reps] of SAMPLE) {
    const e = addExercise(data, name, [...reps]);
    Object.assign(e, { tag, weight, startWeight: weight, startReps: [...reps], every: days === 'every' });
    if (days !== 'every') e.days = [...days];
  }
  return data;
}
