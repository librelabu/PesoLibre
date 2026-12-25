import assert from 'node:assert/strict';
import { test } from 'node:test';
import { open } from './start.mjs';

test('a bodyweight exercise is measured by its reps', async (t) => {
  const phone = await open(t, { file: null });
  await phone.tap(/^Build my own/, 'Add exercise');
  await phone.page.getByLabel('Exercise name').fill('Pull up');
  await phone.tap('Back');
  await phone.tapIn(1, /^Weight /);
  await phone.page.getByLabel('Weight in kg').fill('0');
  await phone.confirm();
  for (const more of [0, 1]) {
    await phone.tapIn(1, /^Set 1, /);
    if (more) await phone.tapIn(1, 'More reps', 'More reps');
    await phone.tapIn(1, /^Set 2, /, /^Set 3, /);
    await phone.tap('Log Day 1');
    if (more) await phone.toast('Day 1 logged. New PR: Pull up');
    else await phone.pick(1);
  }
  await phone.tap('History');
  await phone.sees('BW × 10 8 8');
  await phone.tap(/^Pull up\. Bodyweight/);
  await phone.sees('PR BW × 10 8 8');
  await phone.page.locator('.chart.large text', { hasText: /^26$/ }).waitFor();
  assert.deepEqual(phone.errors, []);
});
