// Builds the web app into dist/. With --serve it also serves it and builds again on every change.
import { build, context } from 'esbuild';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = join(root, 'dist');
const options = {
  entryPoints: [join(root, 'src/main.ts')],
  outfile: join(dist, 'app.js'),
  bundle: true,
  // One plain script, because the Android app opens its pages from files, where modules aren't allowed.
  format: 'iife',
  target: ['es2020', 'safari15.4', 'chrome80'],
  minify: true,
  legalComments: 'none',
};

const list = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? list(path) : [path];
  });

/** Lists every file for the service worker, with a version that changes whenever one of them does. */
function finishServiceWorker() {
  const path = join(dist, 'sw.js');
  const files = list(dist).filter((f) => f !== path && !f.endsWith('.txt')).sort();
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
