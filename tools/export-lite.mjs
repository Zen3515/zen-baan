// Offline export from the production renderer. Write to a new folder, leaving source GLBs alone.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { floorLights } from '../frontend/model.js';
import { serve } from './dev.mjs';
import { launch } from './browser.mjs';

const [, , source, output] = process.argv;
if (!output || resolve(source) === resolve(output))
  throw Error('Use node tools/export-lite.mjs SOURCE NEW_FOLDER');
const home = JSON.parse(await readFile(resolve(source, 'house.json'), 'utf8'));
const rgbZones = new Set(home.floors.flatMap((f) => f.zones.filter((z) => z.rgb).map((z) => z.id)));
await mkdir(output);
const { server, url } = await serve(source);
let browser;
try {
  browser = await launch();
  const page = await browser.newPage({
    viewport: { width: 1280, height: 960 },
    reducedMotion: 'reduce',
  });
  await page.addInitScript(() => {
    const create = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, opts) {
      return create.call(
        this,
        type,
        type === 'webgl2' ? { ...opts, preserveDrawingBuffer: true } : opts,
      );
    };
  });
  page.on('pageerror', (e) => {
    throw e;
  });
  page.on('console', (msg) => {
    if (msg.type() === 'error') console.error(msg.text());
  });
  for (const f of home.floors) {
    if (!f.model) continue;
    if (!/^[\w-]+$/.test(f.id)) throw Error('Invalid floor key');
    await page.goto(url + '/?quality=ultra&floor=' + encodeURIComponent(f.id));
    await page.waitForSelector('ha-card[data-quality="ultra"] canvas');
    await page.locator('zen-baan-card').evaluate((card) => {
      const stage = card.stage;
      Object.assign(stage.style, { width: '1152px', height: '768px' });
    });
    await page.waitForFunction(
      () => document.querySelector('zen-baan-card').stage.querySelector('canvas').width === 1152,
    );
    async function render(sky, key = '', away = false, open = false) {
      const name =
        f.id +
        '-' +
        sky +
        (key ? '-' + key : '') +
        (away ? '-away' : '') +
        (open ? '-open' : '') +
        '.webp';
      const encoded = await page.locator('zen-baan-card').evaluate(
        async (card, { sky, key, away, open, rgb }) => {
          const scene = card.stage.querySelector('canvas');
          const scratch = document.createElement('canvas');
          scratch.width = scene.width;
          scratch.height = scene.height;
          const ctx = scratch.getContext('2d', { willReadFrequently: true });
          const off = Object.fromEntries(
            card.home.floors.flatMap((f) => f.zones.map((z) => [z.id, 0])),
          );
          card.view.update({
            ...off,
            sky,
            gate: open ? 1 : 0,
            vehicle: away ? 1 : 0,
            ...(key ? { [key]: 1 } : {}),
          });
          await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
          ctx.drawImage(scene, 0, 0);
          if (sky === 'night' && !away && !open) {
            // Encode the positive room contribution for the CSS screen blend.
            const pixels = ctx.getImageData(0, 0, scratch.width, scratch.height);
            if (!key) window.base = pixels.data;
            else {
              const a = pixels.data,
                b = window.base;
              for (let i = 0; i < a.length; i += 4) {
                let max = 0;
                for (let j = i; j < i + 3; j++) {
                  a[j] = (255 * Math.max(0, a[j] - b[j])) / Math.max(1, 255 - b[j]);
                  max = Math.max(max, a[j]);
                }
                a[i + 3] = max > 1 ? (rgb ? Math.round((max * a[i + 3]) / 255) : a[i + 3]) : 0;
              }
              ctx.putImageData(pixels, 0, 0);
            }
          }
          return scratch.toDataURL('image/webp', 0.93).split(',')[1];
        },
        { sky, key, away, open, rgb: rgbZones.has(key) },
      );
      await writeFile(resolve(output, name), Buffer.from(encoded, 'base64'));
      return name;
    }
    for (const sky of ['day', 'dusk', 'night']) {
      f[sky === 'day' ? 'image' : sky] = await render(sky);
      if (f.gate?.clip) {
        f.gate.open ||= {};
        f.gate.open[sky] = await render(sky, '', false, true);
        if (f.vehicle) {
          f.gate.open_away ||= {};
          f.gate.open_away[sky] = await render(sky, '', true, true);
        }
      }
      if (f.vehicle) {
        f.vehicle.away ||= {};
        f.vehicle.away[sky] = await render(sky, '', true);
      }
    }
    for (const z of floorLights(f)) z.overlay = await render('night', z.id);
    console.log('Exported', f.id);
  }
  await writeFile(resolve(output, 'house.json'), JSON.stringify(home, null, 2) + '\n');
} finally {
  await browser?.close();
  server.close();
}
