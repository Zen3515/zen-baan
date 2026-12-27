// Exercise device interactions without connecting to a real house.
import { launch } from '../tools/browser.mjs';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
const [, , input, dir, quality = 'lite'] = process.argv;
const browser = await launch(quality === 'lite');
try {
  const page = await browser.newPage({ viewport: { width: 1360, height: 865 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message.slice(0, 200)));
  page.setDefaultTimeout(9000);
  const snap = async (name) => {
    await page.waitForTimeout(440);
    if (dir) await page.screenshot({ path: dir + '/' + quality + '-' + name + '.png' });
  };
  await page.goto(pathToFileURL(input) + '?quality=' + quality);
  const card = page.locator('zen-baan-card');
  const el = (s) => card.locator(s);
  await el('[data-quality=' + quality + ']').waitFor();
  await card.evaluate((c) => {
    window.details = [];
    window.calls = [];
    c.addEventListener('hass-more-info', (e) => window.details.push(e.detail.entityId));
    const next = c.ha.callService;
    c.ha.callService = (...args) => {
      window.calls.push(args);
      return next(...args);
    };
  });
  const update = (id, state) =>
    card.evaluate(
      (c, [id, state]) => {
        c.ha.states[id] = { ...c.ha.states[id], state };
        c.hass = c.ha;
      },
      [id, state],
    );
  await snap('overview');
  const press = async (btn) => {
    await btn.click({ delay: 630 });
  };
  const tv = el('.appliance-pin[data-appliance=tv]');
  await press(tv);
  assert.deepEqual(await page.evaluate(() => window.details), ['media_player.living_demo']);
  assert.equal(await el('.room-picker').inputValue(), '');
  await update('binary_sensor.tv_demo', 'off');
  assert.equal(await tv.getAttribute('data-power'), 'off');
  await update('binary_sensor.stove_demo', 'unavailable');
  assert.equal(
    await el('.appliance-pin[data-appliance=stove]').getAttribute('data-power'),
    'unknown',
  );
  await update('binary_sensor.stove_demo', 'on');
  await el('.fleet>button').click();
  assert.equal(await el('[data-wheel]').count(), 14);
  assert.equal(await el('[data-car=Scooter]').count(), 0);
  assert.equal(await el('[data-car=Motorbike] strong').textContent(), 'Touring bike');
  assert.equal(await el('[data-wheel=front]').textContent(), 'Front2.4 bar');
  assert.equal(await el('[data-wheel=rear]').textContent(), 'Rear2.6 bar');
  const fl = el('[data-car=SUV] [data-wheel=fl]');
  assert.match(await fl.textContent(), /32.1 psi/);
  await page.waitForFunction(() => document.querySelector('zen-baan-card').el('.notice').hidden);
  await snap('tyres');
  await update('sensor.car_0_fl', 'unavailable');
  assert.equal(await fl.textContent(), 'FL—');
  await update('sensor.car_0_fl', '0');
  assert.equal(await fl.textContent(), 'FL0 psi');
  await fl.click();
  assert.equal(await page.evaluate(() => window.details.at(-1)), 'sensor.car_0_fl');
  await page.keyboard.press('Escape');
  assert.equal(await el('.pressures').isVisible(), false);
  assert.deepEqual(await page.evaluate(() => window.calls), []);
  await update('sensor.car_0_fl', '32.1');
  const summary = el('[data-summary=living]');
  await update('binary_sensor.tv_demo', 'on');
  await summary.click();
  assert.equal(await card.evaluate((c) => c.state.living_spots), 1);
  assert.equal(await card.evaluate((c) => c.state.living), 0);
  assert.equal(await el('.room-picker').inputValue(), '');
  await el('[data-zone=living]').click();
  await summary.click();
  assert.deepEqual(
    await card.evaluate((c) => [c.state.living, c.state.living_spots, c.state.living_strip]),
    [0, 0, 0],
  );
  await card.evaluate((c) => {
    const s = c.el('#markers');
    s.value = 'focus';
    s.dispatchEvent(new Event('change'));
  });
  assert.equal(await summary.isVisible(), false);
  const [x, y] = await card.evaluate((c) => c.view.project([-0.9, 0.15, 2.15]));
  await el('.stage').click({ position: { x, y } });
  await page.waitForFunction(() => document.querySelector('zen-baan-card').el('.notice').hidden);
  await snap('room-only');
  assert.equal(await el('.room-picker').inputValue(), 'living');
  assert.equal(await card.evaluate((c) => c.state.living_spots), 0);
  await el('.room-switch').click();
  assert.equal(await card.evaluate((c) => c.state.living_spots), 1);
  await el('.room-switch').click();
  assert.equal(await card.evaluate((c) => c.state.living_spots), 0);
  await press(el('.rooms .device[data-appliance=tv]'));
  assert.deepEqual(await page.evaluate(() => window.details), [
    'media_player.living_demo',
    'sensor.car_0_fl',
    'media_player.living_demo',
  ]);
  await el('.room-picker').selectOption('kitchen');
  await page.waitForFunction(() => document.querySelector('zen-baan-card').el('.notice').hidden);
  await snap('kitchen');
  assert.match(await el('.room-dock .device[data-appliance=stove]').textContent(), /On/);
  await el('.rooms .device[data-appliance=stove]').click();
  assert.equal(await page.evaluate(() => window.details.at(-1)), 'binary_sensor.stove_demo');
  assert.deepEqual(await page.evaluate(() => window.calls.map((c) => c[1])), [
    'turn_on',
    'turn_off',
  ]);
  await el('[aria-label="All rooms"]').click();
  await page.setViewportSize({ width: 375, height: 735 });
  await el('.fleet>button').click();
  await page.waitForFunction(() => document.querySelector('zen-baan-card').el('.notice').hidden);
  await snap('tyres-phone');
  assert.ok(
    await el('.pressures').evaluate(
      (p) => p.scrollWidth <= p.clientWidth && p.getBoundingClientRect().bottom < innerHeight,
    ),
  );
  await el('[data-car=Motorbike] [data-wheel=rear]').scrollIntoViewIfNeeded();
  await snap('tyres-bike-phone');
  await card.evaluate((c) =>
    c.setConfig({ ...c.cfg, tyres: {}, vehicle_names: { SUV: 'Family car' } }),
  );
  await el('[data-quality=' + quality + ']').waitFor();
  assert.equal(await el('.fleet>button').count(), 0);
  assert.equal(await el('[data-binding=vehicle]').textContent(), 'Family car · Parked');
  assert.deepEqual(errors, []);
  console.log(quality, 'Tyres, appliance state and holds, room-only picking and room bulb passed');
} finally {
  await browser.close();
}
