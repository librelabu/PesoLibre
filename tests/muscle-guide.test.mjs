// Names that are easy to take for something else, because they share a word with another exercise.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { load } from './load.mjs';

const { guessMuscles } = await load('muscle-guide');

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
};

test('names that look alike go to the right muscle', () => {
  for (const [name, muscle] of Object.entries(MAIN)) {
    const main = Object.entries(guessMuscles(name)).filter(([, role]) => role === 'MAIN').map(([m]) => m);
    assert.deepEqual(main, [muscle], name);
  }
});

test('names that say nothing are left for the user', () => {
  for (const name of ['Mystery', 'New exercise', '']) assert.deepEqual(guessMuscles(name), {});
});
