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

  await phone.tap('History', 'Delete workout');
  await phone.confirm();
  const without = await phone.saved();
  await phone.tap('Settings');
  await importText(phone, backup);
  await phone.sees(/The backup has 1 workout, the latest from/);
  await phone.confirm();
  await phone.toast('Imported 1 workout.');
  const { remindAt, ...rest } = await phone.saved();
  assert.ok(remindAt > Date.now());
  assert.deepEqual(rest, before);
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

test('the icon has other colors, each with its own files', async (t) => {
  const phone = await open(t);
  const links = () => phone.page.locator('link[rel=manifest], link[rel=apple-touch-icon], link[rel=icon]').evaluateAll((all) => all.map((l) => l.href));
  const usual = await links();
  assert.equal('icon' in (await phone.saved()), false);
  await phone.tap('Settings');
  const colors = await phone.page.locator('.app-icon').evaluateAll((all) => all.map((b) => b.getAttribute('aria-label')));
  assert.equal(colors.length, 8);
  for (const color of colors.slice(1)) {
    await phone.tap(color);
    const [manifest, ...icons] = await links();
    const fetched = await phone.page.evaluate(async (address) => (await fetch(address)).json(), manifest);
    const all = [...icons, ...fetched.icons.map((icon) => new URL(icon.src, manifest).href)];
    for (const address of all) {
      assert.match(address, new RegExp(`/icons/${color.split(' ')[0].toLowerCase()}-`));
      assert.equal(await phone.page.evaluate(async (a) => (await fetch(a)).status, address), 200, address);
    }
  }
  await phone.page.reload();
  assert.match((await links())[0], /manifest-cream/);
  await phone.tap('Settings', 'Green icon');
  assert.deepEqual(await links(), usual);
  assert.equal('icon' in (await phone.saved()), false);
  assert.deepEqual(phone.errors, []);
});
