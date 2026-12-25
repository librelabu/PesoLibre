// Draws the icons in web/ from scripts/icon.svg. Needs Playwright: run it again only when the icon changes.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const icon = readFileSync(new URL('icon.svg', import.meta.url), 'utf8');
const web = fileURLToPath(new URL('../web/', import.meta.url));
const browser = await chromium.launch();
const page = await browser.newPage();

/** The picture is 108 units wide, of which Android and maskable icons only promise to show the middle. */
async function draw(name, size, { visible, radius }) {
  const full = (size * 108) / visible;
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>*{margin:0}div{width:${size}px;height:${size}px;overflow:hidden;border-radius:${radius * 100}%}
    svg{display:block;width:${full}px;height:${full}px;margin:${(size - full) / 2}px}</style><div>${icon}</div>`);
  await page.screenshot({ path: web + name, omitBackground: true });
}

await draw('icon-192.png', 192, { visible: 76, radius: 0.22 });
await draw('icon-512.png', 512, { visible: 76, radius: 0.22 });
await draw('icon-maskable.png', 512, { visible: 90, radius: 0 });
await draw('apple-touch-icon.png', 180, { visible: 76, radius: 0 });
await browser.close();
