import assert from 'node:assert/strict';
import { test } from 'node:test';
import { open } from './start.mjs';

const names = async (phone) => (await phone.saved()).dayList.map((d) => d.name).join();

/** Puts a finger on a card and moves it, after holding it long enough to pick it up or right away. */
async function drag(phone, card, by, hold = 500) {
  await card.scrollIntoViewIfNeeded();
  const box = await card.boundingBox();
  const touch = await phone.page.context().newCDPSession(phone.page);
  const send = (type, points) => touch.send('Input.dispatchTouchEvent', { type, touchPoints: points });
  const x = box.x + 24;
  let y = box.y + box.height / 2;
  await send('touchStart', [{ x, y }]);
  await phone.page.waitForTimeout(hold);
  for (let i = 0; i < 8; i++) await send('touchMove', [{ x, y: (y += by / 8) }]);
  await send('touchEnd', []);
  // Letting go is not a tap, so for a moment nothing can be tapped.
  await phone.page.waitForTimeout(150);
}

test('days can be added, named, moved, copied and deleted', async (t) => {
  const phone = await open(t);
  await phone.tap('Edit', 'Add day');
  await phone.page.getByLabel('Day name').fill('Arms');
  await phone.page.getByRole('checkbox', { name: 'Kickback' }).click();
  await phone.tap('Duplicate');
  await phone.toast('Copied to Arms copy.');
  assert.equal(await names(phone), 'Day 1,Day 2,Day 3,Arms,Arms copy');
  await phone.tap('Back', 'Move Arms up', 'Move Arms up');
  assert.equal(await names(phone), 'Day 1,Arms,Day 2,Day 3,Arms copy');
  await phone.tap(/^Arms copy\. Kickback/, 'Delete day');
  await phone.confirm();
  await phone.tap('Done', /^Arms\. Kickback/);
  await phone.sees('Arms');
  assert.deepEqual((await phone.exercise(7)).dayIds, [0, 2, 3]);
  assert.deepEqual(phone.errors, []);
});

test('the last day and the day in progress stay', async (t) => {
  const phone = await open(t);
  await phone.pick(1);
  await phone.tapIn(1, /^Set 1, /);
  await phone.tap('Back', 'Edit', /^Day 1\. /, 'Delete day');
  await phone.toast('Log this workout first, or untick its sets.');
  await phone.tap('Back');
  for (const day of [2, 3]) {
    await phone.tap(new RegExp(`^Day ${day}\\. `), 'Delete day');
    await phone.confirm();
  }
  await phone.tap(/^Day 1\. /, 'Delete day');
  await phone.toast('This is your only day. Add another one first.');
});

test('a day can be deleted from the list of days, and changed from its workout', async (t) => {
  const phone = await open(t);
  await phone.tap('Edit', 'Delete Day 2');
  await phone.confirm();
  assert.equal(await names(phone), 'Day 1,Day 3');
  await phone.tap('Done');
  await phone.pick(3);
  await phone.tap('Edit day', 'Back');
  await phone.sees('Log Day 3');
  await phone.tap('Edit day', 'Delete day');
  await phone.confirm();
  await phone.sees('Pick your day');
  assert.equal(await names(phone), 'Day 1');
  assert.deepEqual(phone.errors, []);
});

test('a new day can get a new exercise right away', async (t) => {
  const phone = await open(t);
  await phone.tap('Edit', 'Add day', 'Add new exercise');
  await phone.page.getByLabel('Exercise name').fill('Hip thrust');
  await phone.page.keyboard.press('Enter');
  await phone.tap('Save exercise');
  await phone.sees('New day');
  assert.equal(await phone.page.getByRole('checkbox', { name: 'Hip thrust' }).getAttribute('aria-checked'), 'true');
  await phone.tap('Save day', 'Done', /^Day 4\. Hip thrust/);
  await phone.sees('Hip thrust');
  assert.deepEqual(phone.errors, []);
});

test('every day exercises are chosen on one page', async (t) => {
  const phone = await open(t);
  const box = (name) => phone.page.getByRole('checkbox', { name });
  const before = await phone.exercise(7);
  await phone.tap(/^Edit every day exercises/);
  assert.equal(await phone.page.getByRole('checkbox').first().getAttribute('aria-checked'), 'true');

  // Ticking and unticking puts it back on the days it was on.
  await box('Kickback').click();
  assert.equal((await phone.exercise(7)).every, true);
  await box('Kickback').click();
  assert.deepEqual((await phone.exercise(7)).dayIds, before.dayIds);

  // One that was done every day stays on each day.
  await phone.page.getByRole('checkbox').first().click();
  assert.deepEqual((await phone.exercise(1)).dayIds, [0, 1, 2]);

  await phone.tap('Add new exercise');
  await phone.page.getByLabel('Exercise name').fill('Plank');
  await phone.page.keyboard.press('Enter');
  await phone.tap('Back');
  assert.equal(await box('Plank').getAttribute('aria-checked'), 'true');
  await phone.tap('Back', /^Edit every day exercises.*Plank/);
  await phone.sees('Every day exercises');
  assert.deepEqual(phone.errors, []);
});

test('holding a day and dragging it moves it', async (t) => {
  const phone = await open(t);
  await drag(phone, phone.page.locator('.day').first(), 250);
  await phone.page.waitForFunction(() => document.querySelector('.day strong').textContent !== 'Day 1');
  assert.equal(await names(phone), 'Day 2,Day 3,Day 1');
  await phone.sees('Pick your day');
});

test("an every-session exercise moves on all days, and a day's own only on that day", async (t) => {
  const phone = await open(t);
  const order = () =>
    phone.page.locator('[data-exercise]').evaluateAll((all) => all.map((card) => Number(card.dataset.exercise)));
  await phone.pick(1);
  await drag(phone, phone.card(1), 170);
  assert.deepEqual(await order(), [2, 1, 3, 4, 5, 7, 8, 9]);
  await drag(phone, phone.card(9), -300);
  assert.deepEqual(await order(), [2, 1, 3, 4, 5, 9, 7, 8]);
  await phone.tap('Back');
  await phone.pick(3);
  assert.deepEqual(await order(), [2, 1, 3, 4, 5, 6, 7, 11]);
});

test('a quick swipe scrolls and moves nothing', async (t) => {
  const phone = await open(t);
  await phone.pick(1);
  await drag(phone, phone.card(3), -250, 0);
  assert.ok((await phone.page.locator('main').evaluate((m) => m.scrollTop)) > 150);
  assert.equal(await phone.page.locator('[data-exercise]').first().getAttribute('data-exercise'), '1');
});
