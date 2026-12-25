// Draws the icons in web/ from scripts/icon.svg and src/ui/icons.json, and makes Android's from its green one. Needs Playwright: run it again only when the icon changes.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const picture = readFileSync(new URL('icon.svg', import.meta.url), 'utf8');
const colors = JSON.parse(readFileSync(new URL('../src/ui/icons.json', import.meta.url), 'utf8'));
const res = fileURLToPath(new URL('../android/app/src/main/res/', import.meta.url));
const web = fileURLToPath(new URL('../web/', import.meta.url));
const browser = await chromium.launch();
const page = await browser.newPage();

/** How thick the ring is, as a part of the icon. */
const RING = 0.03;
/** Along the edge of a square with round corners, and along the circle that Android cuts out of a maskable icon. */
const SQUARE = { inset: 0, radius: 0.22 };
const CIRCLE = { inset: 0.0635, radius: 0.5 };

/** The picture is 108 units wide, of which Android and maskable icons only promise to show the middle. */
async function draw(color, name, size, { visible, radius, ring }) {
  const icon = picture.replace(/\{(\w+)\}/g, (_, part) => color[part]);
  const full = (size * 108) / visible;
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>*{margin:0}div{width:${size}px;height:${size}px;overflow:hidden;border-radius:${radius * 100}%}
    svg{display:block;width:${full}px;height:${full}px;margin:${(size - full) / 2}px}</style><div>${icon}</div>
    <style>body{overflow:hidden}div{position:relative}i{position:absolute;box-sizing:border-box;inset:${ring.inset * size}px;
    border:${RING * size}px solid ${color.ring};border-radius:${ring.radius * 100}%;box-shadow:0 0 0 ${size}px ${color.ring}}</style>`);
  await page.evaluate(() => document.querySelector('div').append(document.createElement('i')));
  await page.screenshot({ path: web + name, omitBackground: true });
}

/** Android's icon in another color, from the files of the green one. */
function android(color) {
  const [green] = colors;
  for (const name of ['icon_back', 'icon_front']) {
    let xml = readFileSync(`${res}drawable/${name}.xml`, 'utf8');
    xml = xml.replace(/#\w{6}/g, (old) => {
      const part = Object.keys(green).find((p) => green[p] === old.toLowerCase());
      return color[part].toUpperCase();
    });
    writeFileSync(`${res}drawable/${name}_${color.id}.xml`, xml);
  }
  const icon = readFileSync(`${res}mipmap-anydpi-v26/ic_launcher.xml`, 'utf8');
  writeFileSync(
    `${res}mipmap-anydpi-v26/ic_launcher_${color.id}.xml`,
    icon.replace('icon_back', `icon_back_${color.id}`).replace('icon_front', `icon_front_${color.id}`),
  );
}

for (const color of colors) {
  const usual = color.id === 'green';
  const start = usual ? 'icon-' : `icons/${color.id}-`;
  await draw(color, `${start}192.png`, 192, { visible: 76, radius: 0.22, ring: SQUARE });
  await draw(color, `${start}512.png`, 512, { visible: 76, radius: 0.22, ring: SQUARE });
  await draw(color, `${start}maskable.png`, 512, { visible: 90, radius: 0, ring: CIRCLE });
  await draw(color, usual ? 'apple-touch-icon.png' : `${start}apple.png`, 180, { visible: 76, radius: 0, ring: SQUARE });
  if (!usual) android(color);
}
await browser.close();
