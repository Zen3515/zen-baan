// Uses the local, simulated house preview only.
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { launch } from '../tools/browser.mjs';
const [, , input, dir, only] = process.argv;
for (const quality of only ? [only] : ['lite', 'balanced']) {
  const browser = await launch(quality === 'lite');
  try {
    const page = await browser.newPage({
      viewport: { width: 1320, height: 845 },
      reducedMotion: 'reduce',
    });
    page.setDefaultTimeout(14000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message.slice(0, 180)));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 180));
    });
    const card = page.locator('zen-baan-card');
    const el = (s) => card.locator(s);
    const shot = async (label) => {
      await page.waitForTimeout(480);
      if (dir) await page.screenshot({ path: dir + '/' + quality + '-' + label + '.png' });
    };
    const patch = (entity, state) =>
      card.evaluate(
        (c, { entity, state }) => {
          c.ha.states[entity] = { ...c.ha.states[entity], state };
          c.hass = c.ha;
        },
        { entity, state },
      );
    const hit = async (point) => {
      const [x, y] = await card.evaluate((c, p) => c.view.project(p), point);
      await el('.stage').click({ position: { x, y } });
    };
    await page.goto(pathToFileURL(input) + '?quality=' + quality);
    await el('[data-quality=' + quality + ']').waitFor();
    await card.evaluate((c) => {
      window.calls = [];
      window.details = [];
      c.ha.callService = (...a) => window.calls.push(a);
      c.addEventListener('hass-more-info', (e) => window.details.push(e.detail.entityId));
    });
    const gate = el('[data-binding=gate]');
    await gate.click();
    await shot('gate-question');
    assert.equal(await el('.gate-confirm').textContent(), 'Open gate');
    assert.deepEqual(await page.evaluate(() => window.calls), []);
    await page.keyboard.press('Escape');
    await gate.click();
    await patch('binary_sensor.gate_demo', 'on');
    assert.equal(await el('.gate-prompt').isVisible(), false);
    await gate.click();
    assert.equal(await el('.gate-confirm').textContent(), 'Close gate');
    await el('.gate-cancel').click();
    assert.deepEqual(await page.evaluate(() => window.calls), []);
    await patch('binary_sensor.gate_demo', 'off');
    await patch('sensor.car_0_fl', '32.4782984');
    await page.waitForFunction(() => document.querySelector('zen-baan-card').el('.notice').hidden);
    await hit([2.45, 0.34, 5.5]);
    const inspector = el('.inspection');
    await inspector.waitFor();
    assert.equal(await inspector.getAttribute('data-vehicle'), 'SUV');
    await shot('suv');
    assert.equal(await el('[data-tyre]').count(), 4);
    assert.equal(await el('[data-tyre=fl] b').textContent(), '32.5 psi');
    await patch('sensor.car_0_fl', '33.0201919');
    assert.equal(await el('[data-tyre=fl] b').textContent(), '33 psi');
    if (quality !== 'lite') {
      const wire = el('.wheel-points path').first();
      const prev = await wire.getAttribute('d');
      const box = await el('.stage').boundingBox();
      const x = box.x + box.width / 2,
        y = box.y + box.height / 2;
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + 135, y + 35, { steps: 6 });
      await page.mouse.up();
      await shot('rotated');
      assert.notEqual(await wire.getAttribute('d'), prev);
    } else {
      assert.equal(await el('canvas').count(), 0);
      assert.ok(await el('.vehicle-photo').evaluate((p) => p.naturalWidth > 0));
    }
    await el('[aria-label="Previous vehicle"]').click();
    await shot('motorbike');
    assert.equal(await inspector.getAttribute('data-vehicle'), 'Motorbike');
    assert.equal(await el('[data-tyre]').count(), 2);
    await el('[aria-label="Back to house"]').click();
    await page.waitForTimeout(360);
    await el('.fleet>button').click();
    await el('[data-car=SilverSedan] .inspect').click();
    assert.equal(await inspector.getAttribute('data-vehicle'), 'SilverSedan');
    await page.setViewportSize({ width: 380, height: 750 });
    await shot('vehicle-phone');
    await el('[data-tyre=fr]').click();
    assert.equal(await page.evaluate(() => window.details[0]), 'sensor.car_1_fr');
    await page.keyboard.press('Escape');
    assert.equal(await el('.pressures').isVisible(), true);
    await page.keyboard.press('Escape');
    await page.setViewportSize({ width: 1320, height: 845 });
    await page.waitForTimeout(420);
    await page.waitForFunction(() => document.querySelector('zen-baan-card').el('.notice').hidden);
    await el('.room-picker').selectOption('living');
    await shot('dock');
    const focused = el('.rooms [data-room=living] .device:visible');
    assert.ok((await focused.count()) > 1);
    assert.equal(await el('.rooms .device:visible').count(), await focused.count());
    assert.equal(await el('.room-dock .device:visible').count(), await focused.count());
    const before = await card.evaluate((c) => [
      c.state.entry_spots,
      c.state.entry_center,
      c.state.living,
      c.state.living_spots,
      c.state.living_strip,
    ]);
    await hit([1.2, 0.15, 1.62]);
    assert.deepEqual(
      await card.evaluate((c) => [
        c.state.entry_spots,
        c.state.entry_center,
        c.state.living,
        c.state.living_spots,
        c.state.living_strip,
      ]),
      before,
    );
    await shot('next-room');
    assert.equal(await el('.room-picker').inputValue(), 'entry');
    assert.equal(await focused.count(), 0);
    assert.ok(await el('.rooms [data-room=entry] .device:visible').count());
    assert.deepEqual(await page.evaluate(() => window.calls), []);
    await el('[aria-label="All rooms"]').click();
    await page.waitForTimeout(400);
    await card.evaluate((c) => {
      c.cfg.room_lights.living = ['living_strip', 'living_spots'];
      c.sync();
    });
    await el('[data-summary=living]').click();
    const lights = () =>
      card.evaluate((c) => [c.state.living, c.state.living_strip, c.state.living_spots]);
    assert.deepEqual(await lights(), [0, 1, 1]);
    await el('[data-summary=living]').click();
    assert.deepEqual(await lights(), [0, 0, 0]);
    // A lit room always wins, even if only an unchecked light is on.
    await patch('light.living', 'on');
    await el('[data-summary=living]').click();
    assert.deepEqual(await page.evaluate(() => window.calls.splice(0)), [
      ['light', 'turn_off', { entity_id: 'light.living' }],
    ]);
    await patch('light.living', 'off');
    assert.deepEqual(await lights(), [0, 0, 0]);
    await card.evaluate((c) => {
      c.cfg.room_lights = {};
      c.sync();
    });
    await el('[data-summary=living]').click();
    assert.equal(await el('.room-picker').inputValue(), 'living');
    assert.deepEqual(await lights(), [0, 0, 0]);
    assert.deepEqual(await page.evaluate(() => window.calls), []);
    assert.deepEqual(errors, []);
    console.log(
      quality,
      'tap and switch vehicle, precision, gate confirmation, safe room switching and opt-in light groups passed',
    );
  } finally {
    await browser.close();
  }
}
