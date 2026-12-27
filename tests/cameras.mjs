// Tests the offline simulated room preview. Never contacts a real camera.
import { launch } from '../tools/browser.mjs';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
const [, , input, out, only] = process.argv;
for (const mode of only ? [only] : ['lite', 'balanced']) {
  const browser = await launch(mode === 'lite');
  const page = await browser.newPage({
    viewport: { width: 1320, height: 850 },
    reducedMotion: 'reduce',
    hasTouch: true,
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message.slice(0, 180)));
  page.on('request', (r) => {
    if (r.url().startsWith('http')) errors.push('unexpected network');
  });
  const card = page.locator('zen-baan-card');
  const el = (s) => card.locator(s);
  const shot = async (name) => {
    await page.waitForTimeout(580);
    if (out) await page.screenshot({ path: out + '/' + mode + '-' + name + '.png' });
  };
  const patch = (id, state, attributes = {}) =>
    card.evaluate(
      (c, { id, state, attributes }) => {
        const src = c.ha.states[id];
        c.ha.states[id] = { ...src, state, attributes: { ...src.attributes, ...attributes } };
        c.hass = c.ha;
      },
      { id, state, attributes },
    );
  page.setDefaultTimeout(11000);
  try {
    await page.goto(pathToFileURL(input) + '?quality=' + mode);
    await el('[data-quality=' + mode + ']').waitFor();
    await card.evaluate((c) => {
      window.actions = [];
      window.details = [];
      c.addEventListener('hass-more-info', (e) => window.details.push(e.detail.entityId));
      c.ha.callService = (...args) => window.actions.push(args);
    });
    const status = el('[data-stove=kitchen]'),
      picker = el('.room-picker'),
      cameras = el('.show-feeds');
    const dialog = el('.feeds'),
      feed = el('[data-demo-feed]'),
      area = el('.feeds select');
    assert.equal(await status.textContent(), 'Kitchen · Stove on');
    assert.equal(await feed.count(), 0);
    await shot('overview');
    const id = 'binary_sensor.stove_demo';
    await patch(id, 'off');
    assert.equal(await status.isVisible(), false);
    await patch(id, 'on');
    assert.equal(await status.isVisible(), true);
    assert.equal(await status.textContent(), 'Kitchen · Stove on');
    await status.click();
    await shot('stove');
    assert.equal(await picker.inputValue(), 'kitchen');
    assert.equal(await el('.heat').isVisible(), true);
    if (mode === 'lite') assert.equal(await el('.surface.stove').isVisible(), true);
    await patch(id, 'off');
    assert.equal(await el('.heat').isVisible(), false);
    assert.equal(await status.isVisible(), false);
    await shot('stove-off');
    await patch(id, 'unavailable');
    assert.equal(await status.textContent(), 'Stove unknown');
    assert.equal(await status.isVisible(), true);
    await patch(id, '1280.0001', { unit_of_measurement: 'W' });
    assert.equal(await status.textContent(), 'Stove on · 1280 W');
    await cameras.click();
    await feed.waitFor();
    assert.equal(await area.inputValue(), 'kitchen');
    assert.equal(await feed.getAttribute('data-demo-feed'), 'camera.kitchen_0');
    await shot('cameras');
    await el('[aria-label="Next camera"]').click();
    assert.equal(await feed.getAttribute('data-demo-feed'), 'camera.kitchen_1');
    assert.equal(await feed.count(), 1);
    await el('.feed-mode').click();
    assert.equal(await feed.getAttribute('data-view'), 'auto');
    await page.keyboard.press('ArrowLeft');
    assert.equal(await feed.getAttribute('data-demo-feed'), 'camera.kitchen_0');
    await patch('camera.kitchen_0', 'unavailable');
    assert.equal(await feed.count(), 0);
    assert.match(await el('.monitor').textContent(), /unavailable/);
    await patch('camera.kitchen_0', 'idle');
    await feed.waitFor();
    await area.selectOption('carport');
    await el('.feed-list button').last().click();
    assert.equal(await feed.getAttribute('data-demo-feed'), 'camera.carport_1');
    await el('.monitor').evaluate((m) => {
      m.ontouchstart({ touches: [{ clientX: 300, clientY: 130 }] });
      m.ontouchend({ touches: [], changedTouches: [{ clientX: 100, clientY: 130 }] });
    });
    assert.equal(await feed.getAttribute('data-demo-feed'), 'camera.carport_0');
    await page.setViewportSize({ width: 375, height: 760 });
    await shot('cameras-phone');
    assert.ok(
      await dialog.evaluate(
        (d) => d.scrollWidth <= d.clientWidth && d.getBoundingClientRect().right <= innerWidth,
      ),
    );
    await page.keyboard.press('Escape');
    assert.equal(await feed.count(), 0);
    assert.equal(await picker.inputValue(), 'kitchen');
    await patch(id, 'on');
    await shot('stove-phone');
    await picker.selectOption('living');
    for (const state of ['on', 'off', 'unavailable', 'on']) {
      await patch(id, state);
      assert.equal(await status.isVisible(), false);
      assert.equal(await el('.heat').isVisible(), false);
      assert.equal(await el('[data-appliance=stove]:visible').count(), 0);
      assert.equal(await el('[data-room=living] [data-appliance=stove]').count(), 0);
    }
    await shot('lights-phone');
    assert.equal(await el('.rooms [data-circuit=living]').getAttribute('data-preview'), null);
    const preview = el('.rooms [data-circuit=living_strip]');
    assert.equal(await preview.getAttribute('data-preview'), 'true');
    assert.ok(await preview.evaluate((b) => getComputedStyle(b, '::after').content.includes('!')));
    await preview.click();
    assert.equal(await preview.getAttribute('aria-pressed'), 'true');
    assert.match(await el('.notice').textContent(), /Preview only/);
    const docked = el('.room-dock [data-circuit=living_strip]');
    assert.equal(await docked.getAttribute('aria-pressed'), 'true');
    await docked.click();
    assert.equal(await preview.getAttribute('aria-pressed'), 'false');
    await picker.selectOption('entry');
    assert.equal(await status.isVisible(), false);
    assert.equal(await cameras.isVisible(), false);
    await el('[aria-label="All rooms"]').click();
    assert.equal(await el('[data-summary=living]').getAttribute('data-preview'), 'true');
    assert.equal(await el('footer [data-zone=living_strip]').getAttribute('data-preview'), 'true');
    await page.setViewportSize({ width: 1320, height: 850 });
    await page.waitForFunction(() => document.querySelector('zen-baan-card').el('.notice').hidden);
    await shot('overview-mixed');
    await cameras.click();
    await area.selectOption('living');
    await shot('cameras-living');
    await el('[aria-label="Camera details"]').click();
    assert.deepEqual(await page.evaluate(() => window.details), ['camera.living_0']);
    assert.equal(await feed.count(), 0);
    await card.evaluate(() => {
      window.loadCardHelpers = () =>
        new Promise((resolve) => {
          window.late = resolve;
        });
    });
    await cameras.click();
    await el('[aria-label="Close cameras"]').click();
    await card.evaluate(() =>
      window.late({
        createCardElement() {
          window.stale = true;
        },
      }),
    );
    assert.equal(await page.evaluate(() => !!window.stale), false);
    await el('nav button:not([data-floor^="@"])').last().click();
    await el('[data-quality=' + mode + ']').waitFor();
    assert.equal(await el('[data-stove]').count(), 0);
    await el('nav button:not([data-floor^="@"])').first().click();
    await el('[data-quality=' + mode + ']').waitFor();
    assert.equal(await status.isVisible(), true);
    await status.click();
    await page.waitForFunction(
      () => document.querySelector('zen-baan-card').rooms?.current?.id === 'kitchen',
    );
    assert.deepEqual(await page.evaluate(() => window.actions), []);
    assert.deepEqual(errors, []);
    console.log(
      mode,
      'stove states, unlinked lights, multiple rooms and cameras, cleanup and mobile OK',
    );
  } catch (e) {
    console.log('page errors', errors);
    await shot('failed');
    throw e;
  } finally {
    await browser.close();
  }
}
