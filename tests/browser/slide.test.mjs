// Sliding days and exercises to the left, and taking changes back.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { open } from './start.mjs';

const names = async (phone) => (await phone.saved()).dayList.map((d) => d.name).join();
const day = (phone, n) => phone.page.locator('.slide').nth(n - 1);

/** Moves a finger over a card. */
async function slide(phone, card, x, y = 0) {
  await card.scrollIntoViewIfNeeded();
  const box = await card.boundingBox();
  const touch = await phone.page.context().newCDPSession(phone.page);
  const at = { x: box.x + box.width * (x > 0 ? 0.3 : 0.6), y: box.y + box.height / 2 };
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at] });
  for (let i = 1; i <= 8; i++) {
    await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: at.x + (x * i) / 8, y: at.y + (y * i) / 8 }] });
  }
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await phone.page.waitForTimeout(250);
}

test('a day slides left to duplicate or delete it, and both can be undone', async (t) => {
  const phone = await open(t);
  const button = (name) => phone.page.getByRole('button', { name, exact: true });
  assert.equal(await button('Delete').count(), 0);
  await slide(phone, day(phone, 2), -120);
  assert.equal(await button('Delete').count(), 1);
  await phone.tap('Duplicate');
  await phone.toast('Day 2 duplicated.');
  assert.equal(await names(phone), 'Day 1,Day 2,Day 2 copy,Day 3');
  await phone.tap('Undo');
  assert.equal(await names(phone), 'Day 1,Day 2,Day 3');

  await slide(phone, day(phone, 2), -120);
  await phone.tap('Delete');
  await phone.toast('Day 2 deleted.');
  assert.equal(await names(phone), 'Day 1,Day 3');
  await phone.tap('Undo');
  assert.deepEqual((await phone.exercise(6)).dayIds, [1, 2]);
  await phone.toast('Undone.');
  assert.equal(await names(phone), 'Day 1,Day 2,Day 3');
  assert.equal(await button('Undo').count(), 0);
  await phone.sees('Pick your day');
  assert.deepEqual(phone.errors, []);
});

test('a day slides left to edit it', async (t) => {
  const phone = await open(t);
  await slide(phone, day(phone, 2), -120);
  await day(phone, 2).getByRole('button', { name: 'Edit', exact: true }).click();
  await phone.sees('Edit day');
  assert.equal(await phone.page.getByRole('textbox').first().inputValue(), 'Day 2');
  await phone.tap('Back');
  await phone.sees('Pick your day');
  assert.equal(await phone.page.locator('.behind.shown').count(), 0);
});

test('an open card closes with a tap, a slide back or another card', async (t) => {
  const phone = await open(t);
  const shown = () => phone.page.locator('.behind.shown').count();
  await slide(phone, day(phone, 1), -120);
  assert.equal(await shown(), 1);
  await slide(phone, day(phone, 2), -120);
  assert.equal(await shown(), 1);
  await slide(phone, day(phone, 2), 120);
  assert.equal(await shown(), 0);
  await slide(phone, day(phone, 3), -120);
  const box = await day(phone, 3).boundingBox();
  await phone.page.touchscreen.tap(box.x + 40, box.y + box.height / 2);
  assert.equal(await shown(), 0);
  await phone.sees('Pick your day');
  // A little nudge, or a slide to the right, does nothing.
  await slide(phone, day(phone, 1), -20);
  await slide(phone, day(phone, 1), 100);
  assert.equal(await shown(), 0);
  await phone.sees('Pick your day');
  await phone.pick(1);
  await phone.sees('0 of 23 sets');
});

test('an exercise slides left to delete it, and undo brings back its ticked sets', async (t) => {
  const phone = await open(t);
  await phone.pick(1);
  await phone.tapIn(1, /^Set 1, /);
  await slide(phone, phone.card(1), -120);
  await phone.tap('Delete');
  await phone.toast('Hip thrust deleted from all your days.');
  assert.equal(await phone.exercise(1), undefined);
  await phone.tap('Undo');
  assert.deepEqual((await phone.exercise(1)).done, [true, false, false]);
  await phone.sees('1 of 23 sets');
  await slide(phone, phone.card(2), 0, -150);
  assert.ok((await phone.page.locator('main').evaluate((m) => m.scrollTop)) > 50);

  // Something else that changes ends the chance to undo.
  await slide(phone, phone.card(9), -120);
  await phone.tap('Delete');
  await phone.toast('Abductor, forward deleted.');
  await phone.tapIn(2, 'More weight');
  assert.equal(await phone.page.locator('.undo').count(), 0);
  assert.deepEqual(phone.errors, []);
});

test('deleting on a page can be undone too', async (t) => {
  const phone = await open(t);
  await phone.pick(1);
  await phone.tapIn(1, /^Hip thrust\. /);
  await phone.tap('Delete exercise');
  await phone.confirm();
  await phone.sees('0 of 20 sets');
  await phone.tap('Undo');
  assert.equal((await phone.exercise(1)).name, 'Hip thrust');
  await phone.sees('Muscles worked');
  await phone.tap('Back');
  await phone.tapIn(1, /^Set 1, /);
  await phone.log(1);
  await phone.tap('History', 'Delete workout');
  await phone.confirm();
  assert.equal((await phone.saved()).history.length, 0);
  await phone.tap('Undo');
  assert.equal((await phone.saved()).history.length, 1);
  await phone.page.clock.install();
  await phone.tap('Delete workout');
  await phone.confirm();
  await phone.page.clock.runFor(7000);
  assert.equal(await phone.page.locator('.undo').count(), 0);
  assert.deepEqual(phone.errors, []);
});

test('the extra compact layout is kept, and shows more of a workout', async (t) => {
  const phone = await open(t);
  const height = async () => {
    await phone.pick(1);
    const { height } = await phone.card(1).boundingBox();
    await phone.tap('Settings');
    return height;
  };
  const heights = [await height()];
  for (const layout of ['Compact', 'Extra compact']) {
    await phone.tap('Settings', layout, 'Today');
    heights.push(await height());
  }
  assert.ok(heights[0] > heights[1] && heights[1] > heights[2], heights.join());
  await phone.page.reload();
  assert.ok(await phone.page.evaluate(() => document.body.classList.contains('dense')));
});
