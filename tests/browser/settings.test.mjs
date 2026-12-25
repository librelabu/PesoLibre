import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { open } from './start.mjs';

async function importText(phone, text) {
  const picker = phone.page.waitForEvent('filechooser');
  await phone.tap('Import backup');
  await (await picker).setFiles({ name: 'backup.json', mimeType: 'application/json', buffer: Buffer.from(text) });
}

test('pounds convert every weight, and back is exact', async (t) => {
  const phone = await open(t);
  await phone.tap('Settings', 'Pounds', 'Today');
  await phone.pick(1);
  await phone.card(1).getByText(/^143\.[35] lb$/).waitFor();
  assert.equal((await phone.exercise(1)).weight, 65);
  await phone.tap('Settings', 'Kilograms', 'Today');
  await phone.pick(1);
  await phone.card(1).getByText('65 kg', { exact: true }).waitFor();
});

test('the layout and the theme are remembered', async (t) => {
  const phone = await open(t);
  await phone.tap('Settings', 'Compact', 'AMOLED theme');
  const color = () => phone.page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const before = await color();
  await phone.page.reload();
  assert.equal(await color(), before);
  assert.ok(await phone.page.evaluate(() => document.body.classList.contains('compact')));
});

test('a backup brings everything back, and an import can be undone', async (t) => {
  const phone = await open(t);
  await phone.pick(1);
  await phone.tapIn(1, 'More weight', /^Set 1, /);
  await phone.log(1);
  const before = await phone.saved();
  await phone.tap('Settings');
  const download = phone.page.waitForEvent('download');
  await phone.tap('Save backup');
  const file = await download;
  assert.match(file.suggestedFilename(), /^pesolibre-backup-\d{4}-\d\d-\d\d\.json$/);
  const backup = readFileSync(await file.path(), 'utf8');

  await phone.tap('History', 'Delete');
  await phone.confirm();
  const without = await phone.saved();
  await phone.tap('Settings');
  await importText(phone, backup);
  await phone.sees(/The backup has 1 workout, the latest from/);
  await phone.confirm();
  await phone.toast('Imported 1 workout.');
  assert.deepEqual(await phone.saved(), before);
  await phone.tap('Undo last import');
  await phone.confirm();
  await phone.toast('Import undone.');
  assert.deepEqual(await phone.saved(), without);
  assert.equal(await phone.button('Undo last import').count(), 0);
});

test('files that are not a backup change nothing', async (t) => {
  const phone = await open(t);
  await phone.tap('Settings', 'Compact');
  const before = JSON.stringify(await phone.saved());
  const bad = ['', 'hello', '{}', '[]', before.slice(0, before.length / 2), before.replace('"day":0', '"day":9'), before.replace('"id":2,', '"id":1,')];
  for (const text of bad) {
    assert.notEqual(text, before);
    await importText(phone, text);
    await phone.toast("That file isn't a PesoLibre backup. Nothing changed.");
  }
  assert.equal(JSON.stringify(await phone.saved()), before);
});

test('damaged data is kept aside', async (t) => {
  const phone = await open(t, { file: '{oops' });
  await phone.sees('Welcome');
  const kept = await phone.page.evaluate(() =>
    Object.keys(localStorage).filter((k) => k.startsWith('pesolibre-damaged-')).map((k) => localStorage.getItem(k)),
  );
  assert.deepEqual(kept, ['{oops']);
});
