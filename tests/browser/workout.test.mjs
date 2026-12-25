import assert from 'node:assert/strict';
import { test } from 'node:test';
import { open } from './start.mjs';

const HT = 1, BSS = 6, Q = 8;

test('weight and reps carry over from day 2 to day 3', async (t) => {
  const phone = await open(t);
  await phone.sees('Ready when you are.');
  await phone.pick(2);
  await phone.card(BSS).getByText('Start 22.5 kg × 9 9').waitFor();
  await phone.tapIn(BSS, 'More weight', 'Set 1, 9 reps, not done', 'More reps', 'Set 2, 9 reps, not done', 'Fewer reps');
  await phone.log(2);
  await phone.page.reload();
  await phone.sees('Last time was Day 2, today.');
  await phone.sees('Up next');
  await phone.pick(3);
  await phone.card(BSS).getByText('Last 25 kg × 10 8').waitFor();
  await phone.button('Weight 25 kg. Type a weight', phone.card(BSS)).waitFor();
  await phone.button('Set 1, 10 reps, not done', phone.card(BSS)).waitFor();
  await phone.button('Set 2, 8 reps, not done', phone.card(BSS)).waitFor();
  assert.deepEqual(phone.errors, []);
});

test('a lowered weight carries to every later day', async (t) => {
  const phone = await open(t);
  for (const [day, weight] of [[1, '62.5'], [2, '60'], [3, '57.5']]) {
    await phone.pick(day);
    await phone.tapIn(HT, 'Less weight', /^Set 1, /);
    await phone.log(day);
    for (const later of [1, 2, 3]) {
      await phone.pick(later);
      await phone.button(`Weight ${weight} kg. Type a weight`, phone.card(HT)).waitFor();
      await phone.card(HT).getByText(`Last ${weight} kg`).waitFor();
      await phone.tap('Back');
    }
  }
});

test('the workout survives closing the app, and only ticked sets are logged', async (t) => {
  const phone = await open(t);
  await phone.pick(1);
  await phone.tap('Log Day 1');
  await phone.toast("Tap a set when you've done it.");
  await phone.tapIn(HT, 'Set 1, 9 reps, not done');
  await phone.page.reload();
  await phone.sees('1 of 23 sets');
  await phone.tapIn(HT, 'Set 1, 9 reps, done', 'Undo');
  await phone.sees('0 of 23 sets');
  await phone.tapIn(HT, 'Set 2, 9 reps, not done');
  await phone.log(1);
  await phone.toast('Day 1 logged.');
  const { history } = await phone.saved();
  assert.deepEqual(history[0].entries.map((e) => [e.id, e.weight, e.reps]), [[HT, 65, [9]]]);
});

test('typed weights accept a comma, and nonsense changes nothing', async (t) => {
  const phone = await open(t);
  await phone.pick(1);
  for (const [typed, weight] of [['61,25', 61.25], ['heavy', 61.25], ['', 61.25], ['70', 70]]) {
    await phone.tapIn(HT, /^Weight /);
    await phone.page.getByLabel('Weight in kg').fill(typed);
    await phone.confirm();
    assert.equal((await phone.exercise(HT)).weight, weight);
  }
});

test('a workout left open for hours can be logged later', async (t) => {
  const phone = await open(t);
  await phone.pick(1);
  await phone.tapIn(HT, /^Set 1, /);
  await phone.page.evaluate(() => {
    const data = JSON.parse(localStorage.getItem('pesolibre-workout'));
    data.startedAt -= 9 * 3600 * 1000;
    localStorage.setItem('pesolibre-workout', JSON.stringify(data));
  });
  await phone.page.reload();
  await phone.sees('Log your last workout?');
  await phone.confirm();
  assert.equal((await phone.saved()).history.length, 1);
});

test('the PR is the heaviest one until it is reset by hand', async (t) => {
  const phone = await open(t);
  await phone.pick(1);
  await phone.tapIn(HT, 'More weight', /^Set 1, /, /^Set 2, /, /^Set 3, /, 'More reps');
  await phone.log(1);
  await phone.toast('Day 1 logged. New PR: Hip thrust');
  await phone.pick(2);
  await phone.tapIn(HT, 'Less weight', 'Less weight', /^Set 1, /);
  await phone.log(2);
  await phone.pick(3);
  await phone.card(HT).getByText('PR 67.5 kg × 9 9 9').waitFor();
  await phone.card(HT).getByText('Last 62.5 kg × 9', { exact: true }).waitFor();

  await phone.tapIn(HT, /^Hip thrust\. /);
  await phone.sees('Working weight 62.5 kg, 5 kg below your PR');
  await phone.tap('Reset PR');
  await phone.page.getByLabel('PR weight').fill('64');
  await phone.page.getByLabel('Set 1 reps').fill('10');
  await phone.page.getByLabel('Set 2 reps').fill('9');
  await phone.page.getByLabel('Set 3 reps').fill('7');
  await phone.confirm();
  await phone.sees('PR 64 kg × 10 9 7');
  await phone.tap('Back');
  await phone.card(HT).getByText('PR 64 kg × 10 9 7').waitFor();
});

test('exercises can be added, changed and deleted', async (t) => {
  const phone = await open(t);
  await phone.pick(2);
  await phone.tap('Add exercise');
  await phone.page.getByLabel('Exercise name').fill('Calf raise');
  await phone.tap('More sets', 'Day 3');
  const added = (await phone.saved()).exercises.at(-1);
  assert.deepEqual([added.name, added.reps.length, added.dayIds], ['Calf raise', 4, [1, 2]]);
  await phone.tap('Back');
  await phone.tapIn(added.id, /^Calf raise\. /);
  await phone.tap('Change muscles', 'Quads, supporting');
  await phone.confirm();
  await phone.page.locator('.result', { hasText: 'Supporting' }).getByText('Quads').waitFor();
  await phone.tap('Delete exercise');
  await phone.confirm();
  await phone.sees('0 of 23 sets');
  assert.equal((await phone.saved()).exercises.length, 11);
});

test('a logged workout can be deleted from the history', async (t) => {
  const phone = await open(t);
  await phone.pick(1);
  await phone.tapIn(Q, /^Set 1, /);
  await phone.log(1);
  await phone.tap('History', 'Delete workout');
  await phone.confirm();
  await phone.sees('Workouts you log will show up here.');
  assert.equal((await phone.saved()).history.length, 0);
});
