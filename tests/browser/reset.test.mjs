import assert from 'node:assert/strict';
import { test } from 'node:test';
import { open, sample } from './start.mjs';

const names = (phone) => phone.page.evaluate(() => Object.keys(localStorage).sort());

async function reset(phone) {
  await phone.tap('Settings', 'Reset PesoLibre');
  await phone.confirm();
  await phone.sees('Welcome');
}

test('a reset asks first, and can be undone', async (t) => {
  const phone = await open(t);
  await phone.pick(1);
  await phone.tapIn(1, /^Set 1, /);
  await phone.log(1);
  await phone.tap('Settings', 'Princess theme');
  const before = await phone.saved();
  await phone.tap('Reset PesoLibre', 'Cancel');
  assert.deepEqual(await phone.saved(), before);
  await reset(phone);
  assert.equal(await phone.saved(), null);
  await phone.tap('Undo the reset');
  await phone.toast('Everything is back.');
  assert.deepEqual(await phone.saved(), before);
  assert.deepEqual(phone.errors, []);
});

test('after a new start nothing is left of the old data', async (t) => {
  // Only the first visit has data, or loading the page would bring it back.
  const phone = await open(t, { file: null });
  await phone.page.evaluate((text) => {
    localStorage.setItem('pesolibre-workout', text);
    localStorage.setItem('pesolibre-before-import', text);
    localStorage.setItem('pesolibre-rest', JSON.stringify({ seconds: 240, alert: 0 }));
  }, sample);
  await phone.page.reload();
  await reset(phone);
  await phone.page.reload();
  await phone.button('Undo the reset').waitFor();
  await phone.tap(/^Use a ready-made plan/);
  await phone.sees('Ready when you are.');
  assert.deepEqual(await names(phone), ['pesolibre-rest', 'pesolibre-workout']);
  await phone.pick(1);
  await phone.sees('1:30');
  await phone.tap('Settings');
  assert.equal(await phone.button('Undo last import').count(), 0);
});
