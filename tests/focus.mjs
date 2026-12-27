// Exercise the actual room controls in a local --rooms preview. No HA connection.
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { launch } from '../tools/browser.mjs';
import { roomAt } from '../frontend/rooms.js';

const [, , input, quality = 'lite'] = process.argv;
const browser = await launch(quality === 'lite');
try {
  const page = await browser.newPage({
    viewport: { width: 375, height: 745 },
    reducedMotion: 'reduce',
    hasTouch: true,
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message.slice(0, 160)));
  await page.goto(pathToFileURL(input) + '?quality=' + quality);
  const card = page.locator('zen-baan-card');
  const el = (s) => card.locator(s);
  const ready = () => el('[data-quality=' + quality + ']').waitFor();
  await ready();
  await el('#markers').evaluate((s) => {
    s.value = 'focus';
    s.dispatchEvent(new Event('change'));
  });
  const picker = el('.room-picker');
  const map = el('.rooms .device:visible');
  const strip = el('.room-dock .device:visible');
  let checked = 0;
  for (const floor of await el('nav button:not([data-floor^="@"])').all()) {
    await floor.click();
    await ready();
    await page.waitForFunction(() => !document.querySelector('zen-baan-card').el('.still'));
    assert.equal(await map.count(), 0);
    const rooms = await card.evaluate((c) => c.floor.rooms);
    for (const room of rooms) {
      await picker.selectOption(room.id);
      // Camera and panel resize may settle on different frames.
      await page.waitForFunction(() => {
        const c = document.querySelector('zen-baan-card'),
          r = c.rooms.current;
        const [x, z, X, Z] = r.bounds;
        const [u, v] = c.view.project([(x + X) / 2, c.floor.elevation + 0.19, (z + Z) / 2]);
        return (
          Math.abs(u - c.stage.clientWidth / 2) < 2 && Math.abs(v - c.stage.clientHeight / 2) < 2
        );
      });
      const label = quality + ' ' + room.id;
      assert.ok(await map.count(), label + ' missing controls');
      assert.equal(await map.count(), await strip.count(), label + ' dock count');
      const { targets, axes } = await card.evaluate((c) => {
        const stage = c.stage.getBoundingClientRect();
        const p = c.view.project,
          h = c.floor.elevation + 0.15;
        return {
          axes: [p([0, h, 0]), p([1, h, 0]), p([0, h, 1])],
          targets: [...c.el('.rooms').querySelectorAll('.device')]
            .filter((b) => b.getClientRects().length)
            .map((b) => {
              const r = b.getBoundingClientRect(),
                x = r.x + r.width / 2,
                y = r.y + r.height / 2;
              return {
                name: b.title,
                x: x - stage.x,
                y: y - stage.y,
                room: b.closest('.room').dataset.room,
                hit:
                  r.width >= 48 &&
                  r.height >= 48 &&
                  c.shadowRoot.elementFromPoint(x, y)?.closest('button') === b,
              };
            }),
        };
      });
      for (const t of targets) {
        assert.equal(t.room, room.id, label);
        assert.ok(t.hit, label + ' obscured ' + t.name);
        assert.equal(
          roomAt(([x, , z]) => axes[x + 2 * z], rooms, 0, t.x, t.y)?.id,
          room.id,
          label + ' misplaced ' + t.name,
        );
      }
      checked++;
    }
    await el('[aria-label="All rooms"]').click();
    assert.equal(await map.count(), 0);
    assert.equal(await strip.count(), 0);
  }
  assert.deepEqual(errors, []);
  console.log(
    quality,
    checked,
    'rooms with on-map targets in their own room and matching dock controls',
  );
} finally {
  await browser.close();
}
