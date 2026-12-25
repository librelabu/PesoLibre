// Data saved by older versions of the Android app must open with nothing lost.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { load } from './load.mjs';
import { sampleData } from './sample.mjs';

const app = await load('format', 'routine', 'records');
const { read, write, finish, setDone, best, last, points, group } = app;

const byTag = (data, tag) => data.exercises.find((e) => e.tag === tag);
const tags = (data, day) => group(data, day, false).map((e) => e.tag).join();

/** Before version 1.5 there were three fixed days, and an exercise's days were bits of a number. */
function withFixedDays(data) {
  const json = JSON.parse(write(data));
  for (const e of json.exercises) {
    e.days = e.every ? 7 : e.dayIds.reduce((bits, id) => bits | (1 << id), 0);
    delete e.every;
    delete e.dayIds;
  }
  for (const s of json.history) delete s.dayName;
  delete json.dayList;
  delete json.nextDayId;
  return { ...json, version: 2 };
}

/** The first version had a kickback for day 1 and another one for day 3. */
function withTwoKickbacks() {
  const json = withFixedDays(sampleData(app));
  for (const e of json.exercises) for (const key of ['prFrom', 'prWeight', 'prReps', 'prSets']) delete e[key];
  const at = json.exercises.findIndex((e) => e.tag === 'KB');
  const third = Object.assign(json.exercises[at], { tag: 'kb', days: 0b100 });
  const none = [-1, -1];
  const first = { ...third, tag: 'KB', days: 0b001, id: 50, weight: 12.5, startWeight: 12.5, reps: none, startReps: none };
  json.exercises.splice(at - 1, 0, first);
  return { ...json, version: 1, nextId: 51 };
}

test('fixed days become a list of days', () => {
  const data = sampleData(app);
  data.day = 1;
  const bss = byTag(data, 'BSS');
  bss.weight -= 2.5;
  setDone(data, bss, 0, true, 5000);
  finish(data);
  assert.deepEqual(read(JSON.stringify(withFixedDays(data))), data);
});

test('the two kickbacks are joined and the latest one logged wins', () => {
  const json = withTwoKickbacks();
  const [first, third] = ['KB', 'kb'].map((tag) => json.exercises.find((e) => e.tag === tag));
  json.history = [
    { time: 1000, day: 2, entries: [{ id: third.id, name: 'Kickback', weight: 30, reps: [9, 8] }] },
    { time: 2000, day: 0, entries: [{ id: 50, name: 'Kickback', weight: 10, reps: [12] }] },
  ];
  Object.assign(first, { weight: 10, reps: [12, 8] });
  const data = read(JSON.stringify(json));
  const kb = byTag(data, 'KB');
  assert.equal(data.exercises.length, 11);
  assert.equal(tags(data, 0), 'KB,Q,A f');
  assert.equal(tags(data, 2), 'BSS,KB,A n');
  assert.equal(kb.weight, 10);
  assert.equal(points(data, kb.id).length, 2);
  assert.equal(best(data, kb).weight, 30);
  assert.deepEqual([...last(data, kb.id).reps], [12]);
});

test('before any workout, the day 3 kickback is kept', () => {
  const kb = byTag(read(JSON.stringify(withTwoKickbacks())), 'KB');
  assert.equal(kb.weight, 30);
  assert.deepEqual(kb.reps, [9, 8]);
  assert.deepEqual(kb.days, [0, 2]);
});

test('a PR that was reset before it had every set gets its sets back', () => {
  const json = JSON.parse(write(sampleData(app)));
  const [hipThrust, legPress] = json.exercises;
  for (const e of json.exercises) delete e.prSets;
  Object.assign(hipThrust, { prFrom: 5000, prWeight: 65, prReps: 9 });
  Object.assign(legPress, { prFrom: 5000, prWeight: 130, prReps: 9 });
  const data = read(JSON.stringify(json));
  assert.deepEqual([...best(data, data.exercises[0]).reps], [9, 9, 8]);
  assert.deepEqual([...best(data, data.exercises[1]).reps], [9]);
});

test('arms chosen before they were split become biceps and triceps', () => {
  const json = JSON.parse(write(sampleData(app)));
  json.exercises[0].muscles = { GLUTES: 'MAIN', ARMS: 'SUPPORTING' };
  const { chosenMuscles } = read(JSON.stringify(json)).exercises[0];
  assert.deepEqual(chosenMuscles, { GLUTES: 'MAIN', BICEPS: 'SUPPORTING', TRICEPS: 'SUPPORTING' });
});
