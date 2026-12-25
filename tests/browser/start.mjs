// Opens the built app in a browser and taps through it. Run `npm run build` first.
import { after, before } from 'node:test';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { load } from '../load.mjs';
import { sampleData } from '../sample.mjs';

export const dist = fileURLToPath(new URL('../../dist/', import.meta.url));
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', woff2: 'font/woff2', webmanifest: 'application/manifest+json' };

const app = await load('format', 'routine');
/** What someone who uses the app has saved. */
export const sample = app.write(sampleData(app));

let browser;
let server;
let url;

before(async () => {
  server = createServer((request, response) => {
    const path = request.url === '/' ? 'index.html' : request.url.slice(1);
    try {
      const body = readFileSync(dist + path);
      response.writeHead(200, { 'content-type': TYPES[path.split('.').pop()] ?? 'text/plain' }).end(body);
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise((resolve) => server.listen(0, resolve));
  url = `http://localhost:${server.address().port}/`;
  browser = await chromium.launch();
});

after(async () => {
  await browser.close();
  server.close();
});

/** The app on a phone's screen. `file` is what was saved before, or null for a new user, and `init` runs before the app does. */
export async function open(t, { file = sample, init, address = url, ...options } = {}) {
  const context = await browser.newContext({ viewport: { width: 360, height: 780 }, hasTouch: true, locale: 'en-GB', ...options });
  t.after(() => context.close());
  context.setDefaultTimeout(4000);
  if (file !== null) {
    await context.addInitScript((text) => {
      if (localStorage.getItem('pesolibre-workout') === null) localStorage.setItem('pesolibre-workout', text);
    }, file);
  }
  if (init) await context.addInitScript(init);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto(address);
  return new Phone(page, errors);
}

export class Phone {
  constructor(page, errors) {
    this.page = page;
    this.errors = errors;
  }

  /** A button by its name, or by how its name starts. */
  button(name, within = this.page) {
    return within.getByRole('button', typeof name === 'string' ? { name, exact: true } : { name }).first();
  }

  async tap(...names) {
    for (const name of names) await this.button(name).click();
  }

  pick(day) {
    return this.tap(new RegExp(`^Day ${day}\\. `));
  }

  card(id) {
    return this.page.locator(`[data-exercise="${id}"]`);
  }

  async tapIn(id, ...names) {
    for (const name of names) await this.button(name, this.card(id)).click();
  }

  /** The answer to a question. */
  confirm() {
    return this.page.locator('dialog [type=submit]').click();
  }

  async log(day) {
    await this.tap(`Log Day ${day}`);
    await this.confirm();
  }

  sees(text) {
    return this.page.getByText(text, { exact: typeof text === 'string' }).first().waitFor();
  }

  async toast(text) {
    await this.page.locator('#toast.shown', { hasText: text }).waitFor();
    await this.page.evaluate(() => (document.getElementById('toast').textContent = ''));
  }

  saved(name = 'workout') {
    return this.page.evaluate((n) => JSON.parse(localStorage.getItem(`pesolibre-${n}`)), name);
  }

  async exercise(id) {
    return (await this.saved()).exercises.find((e) => e.id === id);
  }
}
