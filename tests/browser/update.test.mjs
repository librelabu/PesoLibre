// The web app updating itself to a new version.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { dist, open } from './start.mjs';

/** Serves the app, with a version that can be raised. */
async function serve(t) {
  const site = { version: 1, down: false };
  const types = { js: 'text/javascript', css: 'text/css', html: 'text/html' };
  const server = createServer((request, response) => {
    const path = request.url === '/' ? 'index.html' : request.url.slice(1);
    if (site.down) return response.destroy();
    try {
      let body = readFileSync(dist + path);
      if (path === 'sw.js') body = String(body).replace(/pesolibre-\w{12}/, `pesolibre-test-${site.version}`);
      if (path === 'index.html') body = String(body).replace('<html', `<html data-version="${site.version}"`);
      response.writeHead(200, { 'content-type': types[path.split('.').pop()] ?? 'application/octet-stream' }).end(body);
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise((resolve) => server.listen(0, resolve));
  t.after(() => server.close());
  site.address = `http://localhost:${server.address().port}/`;
  return site;
}

test('a new version is offered, and one tap installs it with the data in place', async (t) => {
  const site = await serve(t);
  const phone = await open(t, { address: site.address });
  const version = () => phone.page.evaluate(() => document.documentElement.dataset.version);
  await phone.page.evaluate(() => navigator.serviceWorker.ready);
  assert.equal(await phone.button('Update').count(), 0);
  await phone.page.reload();
  await phone.pick(1);
  await phone.tapIn(1, 'More weight');
  await phone.tap('Settings', 'Check for updates');
  await phone.toast('You have the latest version.');

  site.version = 2;
  await phone.page.reload();
  await phone.button('Update').waitFor();
  assert.equal(await version(), '1');
  await phone.tap('Update');
  await phone.page.waitForFunction(() => document.documentElement.dataset.version === '2');
  await phone.sees('Pick your day');
  assert.equal(await phone.button('Update').count(), 0);
  assert.equal((await phone.exercise(1)).weight, 67.5);

  site.version = 3;
  await phone.tap('Settings', 'Check for updates', 'Update');
  await phone.page.waitForFunction(() => document.documentElement.dataset.version === '3');
  site.down = true;
  await phone.tap('Settings', 'Check for updates');
  await phone.toast("Couldn't look for updates. Check your connection.");
});
