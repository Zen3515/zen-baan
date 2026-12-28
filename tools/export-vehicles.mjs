// Generate square, transparent, parked vehicle portraits for Lite tablets.
// This only reads a local house and always writes to a new folder.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { serve } from './dev.mjs';
import { launch } from './browser.mjs';
import { manifest, vehicleSize } from '../frontend/model.js';

const [, , source, output] = process.argv;
if (!source || !output) throw Error('Use export-vehicles.mjs SOURCE NEW_FOLDER');
const home = manifest(JSON.parse(await readFile(resolve(source, 'house.json'), 'utf8')));
await mkdir(output);
const { server, url } = await serve(source);
let browser;
try {
  browser = await launch();
  const page = await browser.newPage({
    viewport: { width: 1100, height: 1080 },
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
  page.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text().slice(0, 700));
  });
  for (const f of home.floors) {
    if (!f.model || !f.vehicles?.length) continue;
    await page.goto(url + '/?quality=ultra&floor=' + encodeURIComponent(f.id));
    const card = page.locator('zen-baan-card');
    await card.locator('[data-quality=ultra] canvas').waitFor();
    await card.evaluate((c) => Object.assign(c.stage.style, { width: '1000px', height: '1000px' }));
    await page.waitForFunction(
      () => document.querySelector('zen-baan-card').stage.querySelector('canvas').width === 1000,
    );
    const side = vehicleSize(1000, 1000);
    for (const v of f.vehicles) {
      if (!/^[A-Za-z0-9_-]{1,64}$/.test(v.node)) throw Error('Unsupported vehicle name');
      const result = await card.evaluate(
        async (c, { node, side }) => {
          const bounds = c.view.parkedBounds(node);
          let engine;
          const relative = (p) => p.slice(0, 2).map((t) => +((t - 500) / side + 0.5).toFixed(5));
          const points = await new Promise((resolve) => {
            const capture = (wheels, _w, _h, parts) => {
              if (parts?.power) engine = relative(parts.power);
              resolve(wheels);
            };
            if (!c.view.inspect(node, capture)) resolve(null);
          });
          if (!points) return;
          const img = document.createElement('canvas');
          img.width = img.height = side;
          const ctx = img.getContext('2d');
          ctx.drawImage(c.stage.querySelector('canvas'), (side - 1000) / 2, (side - 1000) / 2);
          const wheels = Object.fromEntries(
            Object.entries(points).map(([key, p]) => [key, relative(p)]),
          );
          return {
            bounds: bounds.map((t) => +t.toFixed(5)),
            wheels,
            engine,
            encoded: img.toDataURL('image/webp', 0.95).split(',')[1],
          };
        },
        { node: v.node, side },
      );
      if (!result) continue;
      const { bounds, wheels, engine, encoded } = result;
      const image = 'tyres-' + v.node + '.webp';
      await writeFile(resolve(output, image), Buffer.from(encoded, 'base64'));
      v.inspection = { image, wheels, bounds };
      if (engine) v.inspection.engine = engine;
      console.log(v.node, bounds, wheels);
    }
  }
  manifest(home);
  await writeFile(resolve(output, 'house.json'), JSON.stringify(home, null, 2) + '\n');
} finally {
  await browser?.close();
  server.close();
}
