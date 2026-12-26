// Builds the web app into dist/. With --serve it also serves it and builds again on every change.
import { build, context } from 'esbuild';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = join(root, 'dist');
const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const options = {
  define: { APP_VERSION: JSON.stringify(version) },
  entryPoints: [join(root, 'src/main.ts')],
  outfile: join(dist, 'app.js'),
  bundle: true,
  // One plain script, because the Android app opens its pages from files, where modules aren't allowed.
  format: 'iife',
  target: ['es2020', 'safari15.4', 'chrome80'],
  minify: true,
  loader: { '.svg': 'text' },
  legalComments: 'none',
};

const list = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? list(path) : [path];
  });

/** The icons in other colors are only needed when the app is installed, which takes a connection anyway. */
const optional = (path) => /icons[\\/]|manifest-\w+\.webmanifest$/.test(relative(dist, path));

/** A manifest for each color of the icon. */
function writeManifests() {
  const usual = JSON.parse(readFileSync(join(root, 'web/manifest.webmanifest'), 'utf8'));
  const colors = JSON.parse(readFileSync(join(root, 'src/ui/icons.json'), 'utf8'));
  for (const { id, back } of colors.filter((c) => c.id !== 'green')) {
    const icons = usual.icons.map((icon) => ({ ...icon, src: icon.src.replace('icon-', `icons/${id}-`) }));
    writeFileSync(join(dist, `manifest-${id}.webmanifest`), JSON.stringify({ ...usual, background_color: back, icons }));
  }
}

/** Lists every file for the service worker, with a version that changes whenever one of them does. */
function finishServiceWorker() {
  const path = join(dist, 'sw.js');
  const files = list(dist).filter((f) => f !== path && !f.endsWith('.txt') && !optional(f)).sort();
  const hash = createHash('sha256');
  for (const f of files) hash.update(relative(dist, f)).update(readFileSync(f));
  const names = files.map((f) => './' + relative(dist, f).split(sep).join('/')).map((f) => (f === './index.html' ? './' : f));
  const text = readFileSync(path, 'utf8')
    .replace('__VERSION__', `pesolibre-${hash.digest('hex').slice(0, 12)}`)
    .replace("'__FILES__'", JSON.stringify(names));
  writeFileSync(path, text);
}

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist);
cpSync(join(root, 'web'), dist, { recursive: true });
writeManifests();

if (process.argv.includes('--serve')) {
  rmSync(join(dist, 'sw.js'));
  const running = await context({ ...options, minify: false, sourcemap: 'inline' });
  await running.watch();
  const { port } = await running.serve({ servedir: dist, port: 8000 });
  console.log(`http://localhost:${port}`);
} else {
  await build(options);
  finishServiceWorker();
}
