// Build a private offline playground using the same card, editor and GLB metadata reader.
import { readFile, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import { build } from 'esbuild';
import { floorLights, manifest, exteriorImages } from '../frontend/model.js';

const [, , dir, output] = process.argv;
if (!output?.endsWith('.html')) throw Error('Pass a private house and a new .html filename.');
const home = manifest(JSON.parse(await readFile(resolve(dir, 'house.json'), 'utf8')));
const files = new Map();
if (home.exterior) {
  const ext = home.exterior;
  for (const name of [ext.model, ext.map, ...exteriorImages(ext)].filter(Boolean)) {
    const bytes = await readFile(resolve(dir, name));
    files.set(name, (name === ext.model ? gzipSync(bytes) : bytes).toString('base64'));
  }
}
for (const f of home.floors) {
  for (const name of [
    f.model,
    ...f.rooms.flatMap((r) => Object.values(r.appliance_images || {})),
    ...(f.vehicles || []).map((v) => v.inspection?.image),
    f.image,
    f.bake?.map,
    f.dusk,
    f.night,
    ...floorLights(f).map((z) => z.overlay),
    f.gate?.overlay,
    f.vehicle?.overlay,
    ...Object.values(f.vehicle?.away || {}),
    ...Object.values(f.gate?.open || {}),
    ...Object.values(f.gate?.open_away || {}),
  ]) {
    if (!name || files.has(name)) continue;
    const path = resolve(dir, name);
    const data = await readFile(path);
    files.set(name, (name.endsWith('.glb') ? gzipSync(data) : data).toString('base64'));
    if (name.endsWith('.glb'))
      files.set(
        name + '/clips',
        JSON.parse(
          execFileSync('python3', ['custom_components/zen_baan/clips.py', path], {
            encoding: 'utf8',
          }),
        ),
      );
  }
}
const bundle = await build({
  entryPoints: ['frontend/card.js'],
  bundle: true,
  format: 'iife',
  target: 'es2020',
  minify: true,
  write: false,
  legalComments: 'none',
});
const license = await readFile('node_modules/three/LICENSE', 'utf8');
const data = JSON.stringify({ 'house.json': home, ...Object.fromEntries(files) }).replaceAll(
  '<',
  '\\u003c',
);
const template = await readFile(
  process.argv[4] === '--rooms' ? 'tools/room-preview.html' : 'tools/editor-preview.html',
  'utf8',
);
const html = template
  .replace('/* ASSETS */', () => data)
  .replace(
    '/* BUNDLE */',
    () =>
      '/* Three.js\n' +
      license +
      '*/\n' +
      bundle.outputFiles[0].text.replaceAll('</script', '<\\/script'),
  );
await writeFile(output, html, { flag: 'wx', mode: 0o600 });
console.log('Wrote private offline demo', output);
