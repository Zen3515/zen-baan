// Produce the fixed exterior views with the exact web renderer. Use a new output directory.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { serve } from './dev.mjs';
import { launch } from './browser.mjs';
import { manifest } from '../frontend/model.js';

const [, , source, output] = process.argv;
if (!source || !output) throw Error('Pass a house folder and a new output folder.');
const home = JSON.parse(await readFile(resolve(source, 'house.json'), 'utf8'));
const ext = manifest(home).exterior;
if (!ext?.model) throw Error('Add an exterior model before exporting.');
await mkdir(output);
const { server, url } = await serve(source);
let browser;
try {
  browser = await launch();
  const page = await browser.newPage({
    viewport: { width: 1520, height: 1650 },
    reducedMotion: 'reduce',
  });
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, options) {
      return get.call(
        this,
        type,
        type === 'webgl2' ? { ...options, preserveDrawingBuffer: true } : options,
      );
    };
  });
  const card = page.locator('zen-baan-card');
  page.on('pageerror', (err) => console.error(err.message));
  for (const roof of [false, true]) {
    const data = roof ? ext.roof : ext;
    const view = roof ? 'roof' : 'house';
    const width = roof ? 1216 : 1440;
    const span = roof ? data.span : data.camera.span;
    const height = Math.round((width * span[1]) / span[0]);
    await page.goto(url + '/?quality=ultra&floor=@' + view);
    await card.locator('ha-card[data-quality=ultra] canvas').waitFor();
    await card.evaluate(
      (c, [w, h]) => Object.assign(c.stage.style, { width: w + 'px', height: h + 'px' }),
      [width, height],
    );
    // A resize clears WebGL's drawing buffer. The old canvas can already be
    // wider than the requested frame. Let ResizeObserver run and the scene
    // draw at the new size before sampling the first daylight image.
    await page.waitForFunction(
      ([w, h]) => {
        const canvas = document.querySelector('zen-baan-card').stage.querySelector('canvas');
        return (
          canvas.width >= w &&
          canvas.height >= h &&
          Math.abs(canvas.width / canvas.height - w / h) < 0.003
        );
      },
      [width, height],
    );
    await card.evaluate(
      (c) =>
        new Promise((resolve) => {
          c.view.reset();
          requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
        }),
    );
    const draw = async (sky, panels = false, away = false, open = false, light = '') => {
      const variant = sky + (away ? '-away' : '') + (open ? '-open' : '');
      const name =
        view + '-' + variant + (panels ? '-solar' : '') + (light ? '-' + light : '') + '.webp';
      const bytes = await card.evaluate(
        async (c, { sky, panels, away, open, light }) => {
          const canvas = c.stage.querySelector('canvas');
          const pad = document.createElement('canvas');
          pad.width = c.stage.clientWidth;
          pad.height = c.stage.clientHeight;
          const ctx = pad.getContext('2d', { willReadFrequently: true });
          ctx.imageSmoothingQuality = 'high';
          const state = Object.fromEntries(
            c.home.floors.flatMap((f) => f.zones.map((z) => [z.id, 0])),
          );
          if (light) state[light] = 1;
          c.view.update(
            { ...state, sky, ':panels': panels, gate: Number(open), vehicle: Number(away) },
            true,
          );
          await new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          );
          ctx.drawImage(canvas, 0, 0, pad.width, pad.height);
          if (!light && !panels && !away && !open) {
            const pixels = ctx.getImageData(0, 0, pad.width, pad.height).data;
            if (!pixels.some((value, i) => i % 4 === 3 && value))
              throw Error('Empty exterior frame at ' + sky);
          }
          if (sky === 'night' && !panels && !away && !open) {
            const image = ctx.getImageData(0, 0, pad.width, pad.height),
              a = image.data;
            if (!light) window.base = a;
            else {
              let changed = 0;
              for (let i = 0; i < a.length; i += 4) {
                let gain = 0;
                for (let j = i; j < i + 3; j++) {
                  a[j] =
                    (255 * Math.max(0, a[j] - window.base[j])) / Math.max(1, 255 - window.base[j]);
                  gain = Math.max(gain, a[j]);
                }
                if (gain < 4) a[i + 3] = 0;
                else changed++;
              }
              if (changed < 8) return null;
              ctx.putImageData(image, 0, 0);
            }
          }
          return pad.toDataURL('image/webp', 0.93).split(',')[1];
        },
        { sky, panels, away, open, light },
      );
      if (!bytes) return;
      await writeFile(resolve(output, name), Buffer.from(bytes, 'base64'));
      if (light) data.overlays[light] = name;
      else if (panels) data.panels[variant] = name;
      else if (away || open) data.variants[variant] = name;
      else data[sky === 'day' ? 'image' : sky] = name;
    };
    data.variants = {};
    data.overlays = {};
    if (ext.solar) data.panels = {};
    const base = home.floors[0];
    for (const sky of ['day', 'dusk', 'night']) {
      for (const away of base.vehicle ? [false, true] : [false])
        for (const open of base.gate ? [false, true] : [false]) {
          await draw(sky, false, away, open);
          if (ext.solar) await draw(sky, true, away, open);
        }
      console.log(view, sky);
    }
    for (const key of new Set([
      ...base.zones.map((z) => z.id),
      ...Object.values(ext.windows || {}).flat(),
    ]))
      await draw('night', false, false, false, key);
    console.log(view, Object.keys(data.overlays).length, 'light overlays');
  }
  await writeFile(resolve(output, 'house.json'), JSON.stringify(home, null, 2) + '\n');
} finally {
  await browser?.close();
  server.close();
}
