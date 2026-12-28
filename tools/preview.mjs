// Create an offline, simulation-only Lite preview with no house models or HA credentials.
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { build } from 'esbuild';
import { floorLights, manifest, exteriorImages } from '../frontend/model.js';

const [, , dir, output] = process.argv;
if (!output?.endsWith('.html')) throw Error('Pass a house folder and a new .html output file.');
const home = manifest(JSON.parse(await readFile(resolve(dir, 'house.json'), 'utf8')));
const files = {};
if (home.exterior) {
  delete home.exterior.model;
  delete home.exterior.map;
  for (const name of exteriorImages(home.exterior))
    files[name] = (await readFile(resolve(dir, name))).toString('base64');
}
for (const floor of home.floors) {
  if (!floor.image) throw Error('Export Lite views first.');
  delete floor.model;
  delete floor.bake;
  for (const name of [
    floor.image,
    ...floor.rooms.flatMap((r) => Object.values(r.appliance_images || {})),
    ...(floor.vehicles || []).map((v) => v.inspection?.image),
    floor.night,
    floor.dusk,
    ...floorLights(floor).map((z) => z.overlay),
    floor.gate?.overlay,
    floor.vehicle?.overlay,
    ...Object.values(floor.vehicle?.away || {}),
    ...Object.values(floor.gate?.open || {}),
    ...Object.values(floor.gate?.open_away || {}),
  ]) {
    if (!name || files[name]) continue;
    files[name] = (await readFile(resolve(dir, name))).toString('base64');
  }
}
// The installed card has sibling JS chunks. A single offline HTML file needs
// all of its dependencies inline, including the shared card helpers.
const { outputFiles } = await build({
  entryPoints: ['frontend/card.js'],
  bundle: true,
  format: 'esm',
  target: 'es2020',
  write: false,
  minify: true,
  banner: { js: '/* Three.js\n' + (await readFile('node_modules/three/LICENSE', 'utf8')) + '*/' },
});
const js = outputFiles[0].text;
const data = JSON.stringify({ home, files }).replaceAll('<', '\\u003c');
const html = `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Zen Baan · Lite preview</title>
<style>html,body{margin:0;background:#e6e9e6}body{display:grid;min-height:100vh;place-items:center}zen-baan-card{width:min(100%,1100px);box-shadow:0 14px 45px #27363215;border-radius:20px}</style>
<zen-baan-card></zen-baan-card>
<script type="module">
${js.replaceAll('</script', '<\\/script')}
</script>
<script type="module">
const {home,files}=${data};
const card=document.querySelector('zen-baan-card');
card.setConfig({house:'offline',quality:'lite'});
function resize(){card.ui.style.height=Math.max(360,Math.min(860,innerHeight-24))+'px'}
resize();window.addEventListener('resize',resize);
card.hass={states:{},async callApiRaw(method,path){
  const name=path.split('/').pop();
  if(name==='house.json')return new Response(JSON.stringify(home));
  const bytes=Uint8Array.from(atob(files[name]),c=>c.charCodeAt(0));
  const type=name.endsWith('.webp')?'image/webp':name.endsWith('.png')?'image/png':'image/jpeg';
  return new Response(bytes,{headers:{'Content-Type':type}});
}};
</script></html>`;
await writeFile(output, html, { flag: 'wx' });
console.log('Wrote private Lite preview', output);
