import { build } from 'esbuild';
import { readFile, writeFile, readdir, unlink } from 'node:fs/promises';

const outdir = 'custom_components/zen_baan/www';
const bundle = await build({
  entryPoints: { 'zen-baan': 'frontend/card.js' },
  bundle: true,
  splitting: true,
  format: 'esm',
  target: ['es2020'],
  outdir,
  write: false,
  minify: true,
  chunkNames: '[name]-[hash]',
  legalComments: 'none',
});
const license = await readFile('node_modules/three/LICENSE', 'utf8');
const files = new Set();
for (const { path, text } of bundle.outputFiles) {
  files.add(path.split('/').pop());
  await writeFile(path, (text.length > 100000 ? '/* Three.js\n' + license + '*/\n' : '') + text);
}
for (const file of await readdir(outdir)) {
  if (/^[\w-]+-[A-Z0-9]{8}\.js$/.test(file) && !files.has(file)) await unlink(outdir + '/' + file);
}
console.log('Built', ...files);
