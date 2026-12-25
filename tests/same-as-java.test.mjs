// Compares every calculation with what the last Java version, 1.10, made of the same 60 random routines and histories.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';
import { load } from './load.mjs';

const app = await load('model', 'format', 'records', 'routine', 'muscles', 'muscle-stats', 'units');
const { cases, units } = JSON.parse(gunzipSync(readFileSync(new URL('results-of-1.10.json.gz', import.meta.url))));

const close = (a, b, what) => assert.ok(Math.abs(a - b) < 1e-9, `${what}: ${a} is not ${b}`);
const ids = (exercises) => exercises.map((e) => e.id);
/** Since then the arms were split into biceps and triceps, so they are left out here. */
const ARMS = ['ARMS', 'BICEPS', 'TRICEPS'];
const withoutArms = (o) => Object.fromEntries(Object.entries(o).filter(([k]) => !ARMS.includes(k)));
const muscleText = (m) =>
  '{' + app.listMuscles(m).filter(([k]) => !ARMS.includes(k)).map(([k, v]) => `${k}=${v}`).join(', ') + '}';
const textWithoutArms = (was) => was.replace(/(, )?ARMS=\w+/, '').replace('{, ', '{');

test('files from 1.10 come back out the same', () => {
  for (const { file } of cases) {
    const written = JSON.parse(app.write(app.read(JSON.stringify(file))));
    const was = structuredClone(file);
    for (const e of [...written.exercises, ...was.exercises]) if (e.muscles) e.muscles = withoutArms(e.muscles);
    assert.deepEqual(written, was);
  }
});

test('records, order and muscles are the same', () => {
  for (const { file, expected } of cases) {
    const data = app.read(JSON.stringify(file));
    data.exercises.forEach((e, i) => {
      const was = expected.exercises[i];
      assert.equal(app.label(data, e), was.label);
      assert.deepEqual(app.best(data, e), was.best);
      assert.deepEqual(app.nextBest(data, e), was.next);
      assert.equal(app.points(data, e.id).length, was.points);
      assert.equal(muscleText(app.musclesOf(e)), textWithoutArms(was.muscles));
      const gain = app.gain(data, e);
      if (was.gain === null) assert.equal(gain, null);
      else close(gain, was.gain, e.name);
    });
    const groups = data.days.map((d) => [ids(app.group(data, d.id, true)), ids(app.group(data, d.id, false))]);
    assert.deepEqual(groups, expected.groups);
    assert.equal(app.nextDay(data), expected.next);
    assert.equal(app.anyDone(data), expected.anyDone);
    assert.deepEqual(ids(app.unsorted(data)), expected.unsorted);
    if (expected.newBests) assert.deepEqual(ids(app.newBests(data)).sort(), expected.newBests.sort());
  }
});

test('muscle progress and focus are the same', () => {
  for (const { file, expected } of cases) {
    const data = app.read(JSON.stringify(file));
    assert.deepEqual(withoutArms(Object.fromEntries(app.setsInRoutine(data))), withoutArms(expected.routine));
    assert.deepEqual(withoutArms(Object.fromEntries(app.setsSince(data, 5000))), withoutArms(expected.since));
    assert.deepEqual(app.workedMuscles(data).filter((m) => !ARMS.includes(m)).sort(), Object.keys(withoutArms(expected.progress)).sort());
    for (const [muscle, was] of Object.entries(withoutArms(expected.progress))) {
      const now = app.progress(data, muscle);
      assert.equal(now.length, was.length);
      now.forEach((g, i) => close(g.value, was[i], muscle));
    }
  }
});

test('weights are shown and stepped the same', () => {
  for (const u of units) {
    app.usePounds(u.lb);

    if (u.kg > 0) assert.equal(app.showWeight(u.kg), u.show);
    close(app.stepWeight(u.kg, 1), u.up, `up from ${u.kg}`);
    close(app.stepWeight(u.kg, -1), u.down, `down from ${u.kg}`);
  }
});
