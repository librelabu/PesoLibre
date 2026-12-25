import assert from 'node:assert/strict';
import { test } from 'node:test';
import { open, sample } from './start.mjs';

test('a new user can start with the ready-made plan', async (t) => {
  const phone = await open(t, { file: null });
  await phone.sees('Welcome');
  await phone.tap('Pounds');
  assert.equal(await phone.saved(), null);
  await phone.tap(/^Use a ready-made plan/);
  await phone.sees('Ready when you are.');
  const { exercises, history, pounds } = await phone.saved();
  assert.ok(pounds);
  assert.equal(history.length, 0);
  assert.ok(exercises.every((e) => e.weight === -1 && e.startReps.length === 0));
  await phone.pick(1);
  await phone.sees(/^Set your weight, then tap each set/);
  await phone.tapIn(1, 'Weight Set lb. Type a weight');
  await phone.page.getByLabel('Weight in lb').fill('100');
  await phone.confirm();
  await phone.tapIn(1, 'Set 1, 8 reps, not done');
  await phone.log(1);
  await phone.page.reload();
  await phone.sees('Last time was Day 1, today.');
  await phone.pick(2);
  assert.equal(await phone.page.getByText(/^Set your weight/).count(), 0);
  await phone.tap('History');
  await phone.sees('100 lb × 8');
  assert.deepEqual(phone.errors, []);
});

test('a new user can build their own routine', async (t) => {
  const phone = await open(t, { file: null });
  await phone.tap(/^Build my own/);
  await phone.sees('This day is empty. Add your first exercise.');
  assert.equal(await phone.button('Log Day 1').count(), 0);
  await phone.tap('Add exercise');
  // The cursor is already in the name.
  await phone.page.keyboard.type('Squat');
  await phone.tap('Back');
  await phone.tapIn(1, /^Weight /);
  await phone.page.getByLabel('Weight in kg').fill('40');
  await phone.confirm();
  await phone.tapIn(1, /^Set 1, /, /^Set 2, /, /^Set 3, /);
  await phone.tap('Log Day 1');
  await phone.toast('Day 1 logged.');
  await phone.tap('History');
  await phone.sees('40 kg × 8 8 8');
  await phone.tap('Today', 'Edit', 'Add day');
  assert.equal((await phone.saved()).dayList.length, 2);
  assert.deepEqual(phone.errors, []);
});

test('every screen works while the routine is still empty', async (t) => {
  const phone = await open(t, { file: null });
  await phone.tap(/^Build my own/, 'History');
  await phone.sees('Workouts you log will show up here.');
  await phone.tap('Settings', 'Today', 'Edit', /^Day 1\. /);
  await phone.sees('Nothing to choose from yet.');
  assert.deepEqual(phone.errors, []);
});

test('a new user can bring a backup, and a wrong file changes nothing', async (t) => {
  const phone = await open(t, { file: null });
  const choose = async (text) => {
    const picker = phone.page.waitForEvent('filechooser');
    await phone.tap(/^Import a backup/);
    await (await picker).setFiles({ name: 'backup.json', mimeType: 'application/json', buffer: Buffer.from(text) });
  };
  await choose('hello');
  await phone.toast("That file isn't a PesoLibre backup. Nothing changed.");
  assert.equal(await phone.saved(), null);
  await choose(sample);
  await phone.sees('Pick your day');
  const { remindAt, ...rest } = await phone.saved();
  assert.ok(remindAt > Date.now());
  assert.deepEqual(rest, JSON.parse(sample));
});

test('someone who already uses the app never sees the welcome', async (t) => {
  const phone = await open(t);
  await phone.sees('Pick your day');
  assert.equal(await phone.page.getByText('Welcome').count(), 0);
});

test('the muscles of a new exercise follow its name, until the user chooses them', async (t) => {
  const phone = await open(t, { file: null });
  const name = phone.page.getByLabel('Exercise name');
  const muscles = async () => (await phone.exercise(1)).muscles;
  await phone.tap(/^Build my own/, 'Add exercise');
  await phone.sees('Type the name first. The app fills in the muscles for most exercises.');
  assert.equal(await phone.button(/muscles$/).count(), 0);

  await name.fill('Hip');
  await phone.sees(/^No match for this name yet/);
  await name.fill('Hip thrust');
  await phone.sees('Muscles filled in from the name.');
  await phone.page.locator('.result', { hasText: 'Main' }).getByText('Glutes').waitFor();

  // Only looking at the choices doesn't fix them.
  await phone.tap('Change muscles');
  await phone.confirm();
  await phone.sees('Muscles filled in from the name.');
  assert.equal(await muscles(), undefined);

  await phone.tap('Change muscles', 'Quads, supporting');
  await phone.confirm();
  await phone.sees('You chose these muscles.');
  await name.fill('Bench press');
  assert.equal((await muscles()).GLUTES, 'MAIN');
  await phone.tap('Go by the name');
  await phone.page.locator('.result', { hasText: 'Main' }).getByText('Chest').waitFor();
  assert.equal(await muscles(), undefined);
  assert.deepEqual(phone.errors, []);
});

test('a new exercise can be picked from suggestions, also with a typo', async (t) => {
  const phone = await open(t, { file: null });
  await phone.tap(/^Build my own/, 'Add exercise');
  await phone.page.keyboard.type('hip thu');
  await phone.tap(/^Hip thrust\. Glutes/);
  assert.equal(await phone.page.getByLabel('Exercise name').inputValue(), 'Hip thrust');
  assert.equal(await phone.page.locator('.suggestions button').count(), 0);
  assert.equal((await phone.exercise(1)).name, 'Hip thrust');
  await phone.sees('Muscles filled in from the name.');

  // Any other name is fine too.
  await phone.page.getByLabel('Exercise name').fill('Squat jumps');
  await phone.page.keyboard.press('Enter');
  assert.equal(await phone.page.locator('.suggestions button').count(), 0);
  await phone.tap('Back');
  await phone.card(1).getByText('Squat jumps').waitFor();
  assert.deepEqual(phone.errors, []);
});
