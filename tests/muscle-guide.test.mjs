// Names that are easy to take for something else, because they share a word with another exercise.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { load } from './load.mjs';

const { EXERCISES, guessMuscles, spelledOut, suggest } = await load('exercise-list', 'muscle-guide', 'spelling', 'suggestions');

const MAIN = {
  'Leg press': 'QUADS',
  'Machine press': 'CHEST',
  'Shoulder press': 'SHOULDERS',
  'Close grip bench press': 'TRICEPS',
  'Leg curl': 'HAMSTRINGS',
  'Hammer curl': 'BICEPS',
  'Leg extension': 'QUADS',
  'Overhead tricep extension': 'TRICEPS',
  'Back extension': 'LOWER_BACK',
  'Hip extension': 'GLUTES',
  'Tricep kickback': 'TRICEPS',
  'Cable kickback': 'GLUTES',
  'Chest fly': 'CHEST',
  'Rear delt fly': 'SHOULDERS',
  'Lat raise': 'SHOULDERS',
  'Leg raise': 'ABS',
  'Calf raise': 'CALVES',
  'Glute ham raise': 'HAMSTRINGS',
  'Lat pulldown': 'BACK',
  'Tricep pushdown': 'TRICEPS',
  'Upright row': 'SHOULDERS',
  'Chest supported row': 'BACK',
  'Push-ups': 'CHEST',
  'Pull-ups': 'BACK',
  'Handstand push up': 'SHOULDERS',
  'Hip abduction': 'GLUTES',
  'Hip adduction': 'ADDUCTORS',
  'Copenhagen plank': 'ADDUCTORS',
  'Side plank': 'ABS',
  'Ham curl': 'HAMSTRINGS',
  'Hip press': 'GLUTES',
  'Z press': 'SHOULDERS',
  'JM press': 'TRICEPS',
  Glutes: 'GLUTES',
  Back: 'BACK',
};

test('names that look alike go to the right muscle', () => {
  for (const [name, muscle] of Object.entries(MAIN)) {
    const main = Object.entries(guessMuscles(name)).filter(([, role]) => role === 'MAIN').map(([m]) => m);
    assert.deepEqual(main, [muscle], name);
  }
});

test('names that say nothing are left for the user', () => {
  for (const name of ['Mystery', 'New exercise', '', 'Wrist curl', 'Neck curl', 'Running', 'Yoga']) assert.deepEqual(guessMuscles(name), {});
});

test('short forms and typos are read as the exercise they stand for', () => {
  const meant = {
    BSS: 'Bulgarian split squat',
    HT: 'Hip thrust',
    LP: 'Leg press',
    SLDL: 'Stiff leg deadlift',
    RDL: 'Romanian deadlift',
    'Leg ext': 'Leg extension',
    'DB bench press': 'Dumbbell bench press',
    'Hip thurst': 'Hip thrust',
    Sqaut: 'Squat',
    Deadlfit: 'Deadlift',
    'Leg pres': 'Leg press',
    'Hamstirng curl': 'Hamstring curl',
    'Bulgraian split sqaut': 'Bulgarian split squat',
  };
  for (const [typed, name] of Object.entries(meant)) {
    assert.equal(spelledOut(typed), name.toLowerCase());
    assert.equal(suggest(typed)[0], name);
    assert.ok(Object.keys(guessMuscles(typed)).length > 0);
    assert.deepEqual(guessMuscles(typed), guessMuscles(name));
  }
  assert.deepEqual(guessMuscles('Dead lift'), guessMuscles('Deadlift'));
});

test('every suggested exercise has muscles and is found by its own name', () => {
  assert.equal(new Set(EXERCISES).size, EXERCISES.length);
  for (const name of EXERCISES) {
    assert.ok(Object.keys(guessMuscles(name)).length > 0, name);
    assert.deepEqual(suggest(name), []);
    if (name.length > 4) assert.ok(suggest(name.slice(0, -1)).includes(name), name);
  }
});

test('suggestions fit what was typed so far', () => {
  assert.equal(suggest('hip t')[0], 'Hip thrust');
  assert.equal(suggest('pullup')[0], 'Pull up');
  assert.equal(suggest('dead lift')[0], 'Deadlift');
  assert.equal(suggest('glutes')[0], 'Hip thrust');
  assert.equal(suggest('back')[0], 'Lat pulldown');
  assert.ok(!suggest('abdu').some((name) => /adduct/i.test(name)));
  for (const typed of ['', 'h', 'mystery', 'my own thing']) assert.deepEqual(suggest(typed), []);
});

test('other names and variants of an exercise are suggested too', () => {
  assert.equal(suggest('quad ext')[0], 'Quad extension');
  assert.equal(suggest('barbell hip')[0], 'Barbell hip thrust');
  assert.equal(suggest('tricep pushdown')[0], 'Triceps pushdown');
  // Not in the list, but a known way to do a known exercise.
  assert.ok(suggest('kettlebell hip thr').includes('Kettlebell hip thrust'));
  assert.ok(suggest('banded glute br').includes('Banded glute bridge'));
  assert.deepEqual(suggest('kettlebell hip thrust'), []);
});
