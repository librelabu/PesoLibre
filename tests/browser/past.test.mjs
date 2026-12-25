// Correcting finished workouts, the rest that starts by itself, and the reminder to save a backup.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { open } from './start.mjs';

const field = (phone, name) => phone.page.getByLabel(name, { exact: true });

async function type(phone, name, value) {
  await field(phone, name).fill(value);
  await phone.page.keyboard.press('Enter');
}

test('a finished workout can be corrected', async (t) => {
  const phone = await open(t);
  await phone.pick(1);
  await phone.tapIn(1, /^Set 1, /, /^Set 2, /, /^Set 3, /);
  await phone.tapIn(2, /^Set 1, /);
  await phone.log(1);
  await phone.tap('History', 'Edit');
  const entry = async (i = 0) => (await phone.saved()).history[0].entries[i];

  await type(phone, 'Hip thrust, weight in kg', '72,5');
  await type(phone, 'Hip thrust, set 2, reps', '11');
  assert.deepEqual(await entry(), { id: 1, name: 'Hip thrust', weight: 72.5, reps: [9, 11, 8] });
  // It was the latest one, so the next workout starts from it.
  assert.equal((await phone.exercise(1)).weight, 72.5);
  assert.deepEqual((await phone.exercise(1)).reps, [9, 11, 8]);

  await type(phone, 'Hip thrust, weight in kg', 'heavy');
  await phone.toast("That isn't a weight. Nothing changed.");
  await type(phone, 'Hip thrust, set 1, reps', '');
  await phone.toast("That isn't a number of reps. Nothing changed.");
  assert.equal((await entry()).weight, 72.5);

  // What is being typed is kept when something else is tapped.
  await field(phone, 'Hip thrust, set 3, reps').fill('10');
  await phone.tap('Add set');
  assert.deepEqual((await entry()).reps, [9, 11, 10, 10]);
  await phone.tap('Remove last set', 'Delete Leg press from this workout');
  await phone.confirm();
  await phone.tap('Delete Hip thrust from this workout');
  await phone.toast('This is its only exercise. Delete the workout in History instead.');
  await field(phone, 'Hip thrust, weight in kg').fill('75');
  await phone.tap('Back');
  await phone.page.locator('.workout').getByText('75 kg × 9 11 10').waitFor();
  assert.equal((await phone.saved()).history[0].entries.length, 1);
  assert.deepEqual(phone.errors, []);
});

test('correcting an older workout leaves the weight for the next one', async (t) => {
  const phone = await open(t);
  for (const day of [1, 2]) {
    await phone.pick(day);
    if (day === 2) await phone.tapIn(1, 'More weight');
    await phone.tapIn(1, /^Set 1, /);
    await phone.log(day);
  }
  await phone.tap('History');
  await phone.page.getByRole('button', { name: 'Edit', exact: true }).nth(1).click();
  await type(phone, 'Hip thrust, weight in kg', '50');
  assert.deepEqual((await phone.saved()).history.map((s) => s.entries[0].weight), [50, 67.5]);
  assert.equal((await phone.exercise(1)).weight, 67.5);
});

test('ticking a set starts the rest, and unticking it, the last set or logging stops it', async (t) => {
  const phone = await open(t);
  const stop = () => phone.button('Stop rest timer').count();
  await phone.pick(1);
  await phone.tapIn(1, /^Set 1, /);
  assert.equal(await stop(), 1);
  await phone.tapIn(1, 'More reps');
  assert.equal(await stop(), 1);
  await phone.tapIn(1, 'Undo');
  assert.equal(await stop(), 0);
  await phone.tapIn(1, /^Set 1, /);
  await phone.log(1);
  await phone.pick(2);
  assert.equal(await stop(), 0);

  await phone.tap('Settings', 'Myself');
  assert.equal((await phone.saved()).autoRest, false);
  await phone.tap('Today');
  await phone.pick(2);
  await phone.tapIn(1, /^Set 1, /);
  assert.equal(await stop(), 0);
  assert.deepEqual(phone.errors, []);
});

test('the last set of a workout starts no rest', async (t) => {
  const phone = await open(t, { file: null });
  await phone.tap(/^Build my own/, 'Add exercise');
  await phone.page.getByLabel('Exercise name').fill('Squat');
  await phone.tap('Back');
  await phone.tapIn(1, /^Set 1, /, /^Set 2, /);
  assert.equal(await phone.button('Stop rest timer').count(), 1);
  await phone.tapIn(1, /^Set 3, /);
  assert.equal(await phone.button('Stop rest timer').count(), 0);
});

test('a backup is asked for after three workouts, and then not for weeks', async (t) => {
  const phone = await open(t);
  const title = phone.page.getByText('Save a backup?');
  for (const day of [1, 2, 3]) {
    assert.equal(await title.count(), 0);
    await phone.pick(day);
    await phone.tapIn(1, /^Set 1, /);
    await phone.log(day);
  }
  await title.waitFor();
  await phone.tap('Later');
  assert.equal(await title.count(), 0);
  const days = async () => Math.round(((await phone.saved()).remindAt - Date.now()) / 864e5);
  assert.equal(await days(), 14);
  await phone.page.clock.install({ time: Date.now() + 15 * 864e5 });
  await phone.page.reload();
  await title.waitFor();
  const download = phone.page.waitForEvent('download');
  await phone.tap('Save backup');
  await download;
  await phone.toast('Backup saved.');
  assert.equal(await title.count(), 0);
  assert.deepEqual(phone.errors, []);
});

test('backup reminders can be turned off and on', async (t) => {
  const phone = await open(t);
  const title = phone.page.getByText('Save a backup?');
  for (const day of [1, 2, 3]) {
    await phone.pick(day);
    await phone.tapIn(1, /^Set 1, /);
    await phone.log(day);
  }
  await phone.tap("Don't remind me again");
  await phone.toast('You can turn reminders on again in Settings.');
  await phone.page.reload();
  await phone.sees('Pick your day');
  assert.equal(await title.count(), 0);
  await phone.tap('Settings');
  assert.equal(await phone.button('Never').getAttribute('aria-pressed'), 'true');
  await phone.tap('Every few weeks', 'Today');
  await title.waitFor();
  await phone.tap('Settings', 'Never', 'Today');
  assert.equal(await title.count(), 0);
  assert.deepEqual(phone.errors, []);
});
