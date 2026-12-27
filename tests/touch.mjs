// Use real touchscreen events. A browser can hit-test the generated click
// again after pointerup has moved the plan under the finger.
import { launch } from '../tools/browser.mjs';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
const [, , input, quality = 'lite'] = process.argv;
const browser = await launch(quality === 'lite');
try {
  const page = await browser.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 820, height: 900 },
  });
  page.setDefaultTimeout(12000);
  await page.goto(pathToFileURL(input) + '?quality=' + quality);
  const card = page.locator('zen-baan-card'),
    el = (s) => card.locator(s);
  await el('[data-quality=' + quality + ']').waitFor();
  const picker = el('.room-picker');
  await card.evaluate((c) => {
    // Put a mapped light under the release point in Entry and leave the
    // living-room cove unlinked to cover both command paths.
    const entity = 'light.entry_spots';
    c.ha.states[entity] = { entity_id: entity, state: 'off', attributes: {} };
    c.setConfig({ ...c.cfg, entities: { ...c.cfg.entities, entry_spots: entity } });
    window.calls = [];
    const service = c.ha.callService;
    c.ha.callService = (...args) => {
      window.calls.push(args[2].entity_id);
      return service(...args);
    };
  });
  await el('[data-quality=' + quality + ']').waitFor();
  const snapshot = () =>
    card.evaluate((c) => ({
      lights: c.floor.zones.map((z) => c.state[z.id]),
      calls: window.calls,
      climate: c.rooms.ac,
    }));
  // On software WebGL the camera may take more than one frame after the
  // animation duration to arrive. Measure the next tap only once centered.
  const centered = () =>
    page.waitForFunction(() => {
      const c = document.querySelector('zen-baan-card');
      const [x, z, X, Z] = c.rooms.current.bounds;
      const [u, v] = c.view.project([(x + X) / 2, c.floor.elevation + 0.19, (z + Z) / 2]);
      return (
        Math.abs(u - c.stage.clientWidth / 2) < 0.1 && Math.abs(v - c.stage.clientHeight / 2) < 0.1
      );
    });
  const tapRoom = async (id) => {
    const [x, y] = await card.evaluate((c, id) => {
      const [x, z, X, Z] = c.floor.rooms.find((r) => r.id === id).bounds;
      const [u, v] = c.view.project([(x + X) / 2, c.floor.elevation + 0.19, (z + Z) / 2]);
      const box = c.stage.getBoundingClientRect();
      return [u + box.left, v + box.top];
    }, id);
    const before = await snapshot();
    await page.touchscreen.tap(x, y);
    assert.equal(await picker.inputValue(), id);
    await centered();
    assert.deepEqual(
      await snapshot(),
      before,
      'navigation to ' + id + ' must not operate a device',
    );
  };
  await picker.selectOption('living');
  await centered();
  for (const id of ['entry', 'living', 'entry', 'living']) await tapRoom(id);
  // A new press on the actual button should work immediately. Check a simulated
  // binding, a local preview and a keyboard action without a pointerdown.
  const lamp = el('.rooms [data-circuit=living]');
  const preview = el('.rooms [data-circuit=living_strip]');
  await lamp.tap();
  assert.deepEqual((await snapshot()).calls, ['light.living']);
  await preview.tap();
  assert.equal(await preview.getAttribute('aria-pressed'), 'true');
  await preview.press('Enter');
  assert.equal(await preview.getAttribute('aria-pressed'), 'false');
  assert.deepEqual((await snapshot()).calls, ['light.living']);
  console.log(quality, 'touch navigation, intentional taps and keyboard controls passed');
} finally {
  await browser.close();
}
