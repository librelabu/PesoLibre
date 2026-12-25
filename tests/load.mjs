// Bundles a TypeScript module so that Node's test runner can import it.
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';

export async function load(...files) {
  const contents = files.map((f) => `export * from './src/data/${f}';`).join('\n');
  const result = await build({
    stdin: { contents, resolveDir: fileURLToPath(new URL('..', import.meta.url)) },
    bundle: true,
    format: 'esm',
    write: false,
  });
  return import('data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].text).toString('base64'));
}
