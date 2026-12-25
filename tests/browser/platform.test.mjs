// What is different between a browser and the Android app: offline, going back and the rest timer.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { dist, open, sample } from './start.mjs';

test('it opens without a connection after the first visit', async (t) => {
  const phone = await open(t);
  await phone.page.evaluate(() => navigator.serviceWorker.ready);
  await phone.pick(1);
  await phone.tapIn(1, 'More weight');
  await phone.page.context().setOffline(true);
  await phone.page.reload();
  await phone.pick(1);
  await phone.card(1).getByText('67.5 kg', { exact: true }).waitFor();
  await phone.page.evaluate(() => document.fonts.ready);
  assert.ok(await phone.page.evaluate(() => document.fonts.check('16px Nunito')));
  assert.deepEqual(phone.errors, []);
});

test("the browser's back button goes one screen back", async (t) => {
  const phone = await open(t);
  await phone.pick(1);
  await phone.tapIn(1, /^Hip thrust\. /);
  await phone.sees('Muscles worked');
  await phone.page.goBack();
  await phone.sees('0 of 23 sets');
  await phone.tap('Log Day 1');
  await phone.page.goBack();
  await phone.sees('Pick your day');
});

test('the rest timer counts down, moves, survives a reload and ends', async (t) => {
  const phone = await open(t, {
    init: () => {
      window.vibrated = [];
      navigator.vibrate = (pattern) => window.vibrated.push(pattern);
    },
  });
  await phone.page.clock.install();
  await phone.page.reload();
  await phone.pick(1);
  await phone.tap('15 seconds more', 'Start rest timer');
  await phone.page.clock.runFor(5000);
  await phone.sees('1:40');
  await phone.tap('15 seconds less');
  await phone.page.reload();
  await phone.pick(1);
  await phone.button('Stop rest timer').waitFor();
  await phone.page.clock.runFor(90_000);
  await phone.button('Start rest timer').waitFor();
  await phone.sees('1:45');
  assert.ok(await phone.page.evaluate(() => window.vibrated.some((v) => Array.isArray(v))));
});

/** Stands in for Bridge.java. */
function fakeAndroid(saved) {
  const files = saved ? { workout: saved } : {};
  const rest = { seconds: 120, alert: 1, endsAt: 0, length: 1 };
  const calls = [];
  window.fake = { files, rest, calls };
  window.PesoLibreAndroid = {
    load: (name) => files[name] ?? null,
    save: (name, text) => ((files[name] = text), true),
    remove: (name) => delete files[name],
    feel: (strong) => calls.push(strong ? 'pick up' : 'tap'),
    isDark: () => true,
    textSize: () => 1.3,
    showTheme: (bg, paper, dark) => calls.push(['theme', bg, paper, dark]),
    showIcon: (color) => calls.push(['icon', color]),
    exportFile: (name, text) => (window.fake.backup = text),
    importFile: () => calls.push('import'),
    rest: () => JSON.stringify(rest),
    setRestSeconds: (n) => (rest.seconds = n),
    setRestAlert: (n) => (rest.alert = n),
    startRest: (ms) => Object.assign(rest, { endsAt: Date.now() + ms, length: ms }),
    stopRest: () => (rest.endsAt = 0),
    resetRest: () => Object.assign(rest, { seconds: 90, alert: 3, endsAt: 0 }),
  };
}

test('it runs from files inside the Android app, through its bridge', async (t) => {
  const phone = await open(t, { address: pathToFileURL(dist + 'index.html').href, file: null, init: `(${fakeAndroid})(${JSON.stringify(sample)})` });
  const fake = (get) => phone.page.evaluate(get);
  assert.deepEqual(await fake(() => window.fake.calls[0].map((x) => typeof x)), ['string', 'string', 'string', 'boolean']);
  assert.equal(await fake(() => getComputedStyle(document.documentElement).fontSize), '20.8px');
  await fake(() => document.fonts.ready);
  assert.ok(await fake(() => [...document.fonts].some((f) => f.status === 'loaded')));

  assert.equal(await fake(() => window.pesolibre.back()), false);
  await phone.pick(1);
  await phone.sees('2:00');
  await phone.tap('Start rest timer');
  assert.equal(await fake(() => window.fake.rest.length), 120_000);
  await phone.tap('Stop rest timer');
  await phone.tapIn(1, /^Set 1, /);
  await phone.tap('Log Day 1');
  assert.equal(await fake(() => window.pesolibre.back()), true);
  await phone.page.locator('dialog').waitFor({ state: 'detached' });
  await phone.log(1);
  assert.equal(await fake(() => JSON.parse(window.fake.files.workout).history.length), 1);

  await phone.tap('Settings', 'Save backup');
  await fake(() => window.pesolibre.exported(true));
  await phone.toast('Backup saved.');
  await phone.tap('Save backup');
  await fake(() => window.pesolibre.exported(false));
  await phone.toast("The backup wasn't saved. Try another folder.");
  await phone.tap('Import backup');
  await fake(() => window.pesolibre.imported(window.fake.backup));
  await phone.confirm();
  await phone.toast('Imported 1 workout.');
  assert.ok(await fake(() => 'before-import' in window.fake.files));
  assert.ok(await fake(() => window.fake.calls.includes('tap')));
  assert.deepEqual(phone.errors, []);
});
