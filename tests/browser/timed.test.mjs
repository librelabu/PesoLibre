import assert from 'node:assert/strict';
import { test } from 'node:test';
import { open } from './start.mjs';

test('a plank is logged in seconds, and holding longer is a PR', async (t) => {
  const phone = await open(t, { file: null });
  await phone.tap(/^Build my own/, 'Add exercise');
  await phone.page.getByLabel('Exercise name').fill('Plank');
  await phone.tap('Seconds', 'Back');
  await phone.tapIn(1, 'Set 1, \u2013 seconds, not done', 'More seconds', 'More seconds', /^Set 2, /, /^Set 3, /, 'Fewer seconds');
  await phone.tap('Log Day 1');
  await phone.pick(1);
  await phone.card(1).getByText('Last 40 40 35 s').waitFor();
  await phone.tapIn(1, 'Set 1, 40 seconds, not done', 'More seconds', /^Set 2, /, /^Set 3, /);
  await phone.tap('Log Day 1');
  await phone.toast('Day 1 logged. New PR: Plank');
  await phone.tap('History');
  await phone.sees('45 40 35 s');
  await phone.tap(/^Plank\. Bodyweight/);
  await phone.sees('PR 45 40 35 s');
  await phone.page.locator('.chart.large text', { hasText: /^120 s$/ }).waitFor();
  await phone.tap('Reset PR');
  await phone.page.getByLabel('Set 1 seconds').fill('42');
  await phone.confirm();
  await phone.sees('PR 42 40 35 s');

  // Deleted or not, past workouts still say seconds. So does a copy.
  const before = await phone.saved();
  await phone.tap('Delete exercise');
  await phone.confirm();
  await phone.tap('History');
  await phone.sees('45 40 35 s');
  assert.equal(before.exercises[0].timed, true);
  assert.ok(before.history.every((s) => s.entries[0].timed === true));
  assert.deepEqual(phone.errors, []);
});

test('a plank that was logged as reps before can be switched to seconds', async (t) => {
  const phone = await open(t, { file: null });
  await phone.tap(/^Build my own/, 'Add exercise');
  await phone.page.getByLabel('Exercise name').fill('Plank');
  await phone.tap('Back');
  await phone.tapIn(1, /^Set 1, /, 'More reps');
  await phone.log(1);
  await phone.pick(1);
  await phone.card(1).getByText('Last No weight × 9').waitFor();
  await phone.tapIn(1, /^Plank\. /);
  await phone.tap('Seconds', 'Back');
  await phone.card(1).getByText('Last 9 s').waitFor();
  await phone.card(1).getByText('PR 9 s').waitFor();
  // Weight can be added to a hold.
  await phone.tapIn(1, 'More weight', /^Set 1, /);
  await phone.log(1);
  await phone.pick(1);
  await phone.card(1).getByText('Last 2.5 kg × 9 s').waitFor();
});
