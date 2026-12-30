// Optional end-to-end tests against a local house. No assets are stored in the repository.
import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { serve } from '../tools/dev.mjs';
import { launch } from '../tools/browser.mjs';
const folder = process.argv[2],
  shots = process.argv[3];
if (!folder) throw Error('Pass the path to the private two-floor test fixture');
const home = JSON.parse(await readFile(resolve(folder, 'house.json'), 'utf8'));
const [ground, upper] = home.floors;
const zone = ground.zones[0].id;
const { server, url } = await serve(folder);
const errors = [];
async function check(noGL) {
  const browser = await launch(noGL);
  try {
    const page = await browser.newPage({
      viewport: noGL ? { width: 820, height: 600 } : { width: 1080, height: 760 },
      reducedMotion: 'reduce',
    });
    page.setDefaultTimeout(12000);
    const requests = [];
    page.on('request', (r) => requests.push(r.url()));
    page.on('pageerror', (e) => errors.push(e.stack.slice(0, 500)));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 320));
    });
    const shot = async (name) => {
      if (!shots) return;
      await mkdir(shots, { recursive: true });
      await page.waitForTimeout(360);
      await page.screenshot({ path: resolve(shots, name + '.png') });
    };
    const mode = noGL ? 'lite' : 'ultra';
    const card = page.locator('zen-baan-card');
    const ready = () => page.waitForFunction(() => !!document.querySelector('zen-baan-card').view);
    await page.goto(url + '/?quality=' + (noGL ? 'auto' : 'ultra'));
    await ready();
    assert.equal(await card.locator('ha-card').getAttribute('data-quality'), mode);
    assert.equal(await card.locator('footer button').count(), ground.zones.length);
    await shot(noGL ? 'lite' : 'ground');
    const gate = card.locator('[data-binding=gate]');
    const alert = card.locator('.latch-alert');
    assert.equal(await alert.isVisible(), false);
    await gate.click();
    assert.equal(await card.evaluate((c) => c.state.gate), 0);
    await card.locator('.gate-confirm').click();
    assert.equal(await card.evaluate((c) => c.state.gate), 1);
    await gate.click();
    await card.locator('.gate-confirm').click();
    assert.equal(await card.evaluate((c) => c.state.gate), 0);
    const first = card.locator('footer button').first();
    await first.click();
    assert.equal(await first.getAttribute('aria-pressed'), 'true');
    const hidePreviews = card.getByRole('switch', { name: 'Hide unlinked buttons' });
    const display = card.getByRole('button', { name: 'Display settings' });
    await display.click();
    assert.equal(await hidePreviews.isChecked(), false);
    await hidePreviews.check();
    await shot(mode + '-hidden');
    await page.keyboard.press('Escape');
    assert.equal(await card.locator('footer').isVisible(), false);
    assert.equal(await card.locator('button[data-preview]:visible').count(), 0);
    assert.equal(await card.evaluate((c, key) => c.state[key], zone), 1);
    assert.deepEqual(await page.evaluate(() => ha.calls), []);
    await page.reload();
    await ready();
    assert.equal(await first.isVisible(), false);
    assert.equal(await card.evaluate((c, key) => c.state[key], zone), 1);
    await display.click();
    assert.equal(await hidePreviews.isChecked(), true);
    await hidePreviews.uncheck();
    await page.keyboard.press('Escape');
    assert.equal(await first.isVisible(), true);
    assert.equal(await first.getAttribute('aria-pressed'), 'true');
    if (!noGL) {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await card.evaluate((c) => {
        c.floor.bindings.find((r) => r.id === 'gate').seconds = 0.45;
        c.floor.bindings.find((r) => r.id === 'vehicle').seconds = 2.65;
      });
    }
    await card.getByRole('button', { name: 'Preview drive' }).click();
    if (!noGL) {
      await page.waitForFunction(() => document.querySelector('zen-baan-card').state.vehicle > 0.2);
      assert.equal(await card.evaluate((c) => c.state.gate), 1);
      await page.waitForFunction(() => !document.querySelector('zen-baan-card').motion);
      await shot('outside');
      await page.emulateMedia({ reducedMotion: 'reduce' });
    }
    assert.match(await card.locator('.motion').textContent(), /Away/);
    await card.getByRole('button', { name: 'Preview drive' }).click();
    assert.match(await card.locator('.motion').textContent(), /Parked/);
    await card.locator('nav button:not([data-floor^="@"])').last().click();
    await ready();
    assert.equal(await card.locator('footer [data-zone]').count(), upper.zones.length);
    await shot(noGL ? 'lite-upper' : 'upper');
    await card.getByRole('button', { name: 'Change lighting' }).click();
    await card.getByRole('button', { name: 'Change lighting' }).click();
    await first.click();
    await card.locator('footer button').nth(4).click();
    assert.equal(await card.locator('ha-card').getAttribute('data-sky'), 'night');
    await shot(noGL ? 'lite-night' : 'night');
    await card.locator('nav button:not([data-floor^="@"])').first().click();
    await ready();
    assert.equal(await first.getAttribute('aria-pressed'), 'true');
    assert.deepEqual(await page.evaluate(() => ha.calls), []);
    // A newly mapped entity must always win over the saved illustration.
    await display.click();
    await hidePreviews.check();
    await page.keyboard.press('Escape');
    await card.evaluate((c, z) => {
      update('light.test', 'off');
      update('cover.gate', 'opening', { current_position: 35 });
      update('device_tracker.car', 'home');
      update('sun.sun', 'below_horizon');
      c.setConfig({
        ...settings,
        entities: { [z]: 'light.test', gate: 'cover.gate', vehicle: 'device_tracker.car' },
      });
    }, zone);
    await ready();
    assert.equal(await card.locator('.motion button').count(), 0);
    assert.equal(await first.isVisible(), true);
    assert.equal(await first.getAttribute('aria-pressed'), 'false');
    assert.equal(await card.locator('footer button:visible').count(), 1);
    assert.match(await card.locator('.motion').textContent(), /35%/);
    await first.click();
    assert.equal(await first.getAttribute('aria-pressed'), 'true');
    await page.evaluate(() => {
      update('light.test', 'on', { brightness: 98 });
      update('device_tracker.car', 'not_home');
    });
    assert.equal(await first.getAttribute('aria-pressed'), 'true');
    assert.match(await card.locator('.motion').textContent(), /Away/);
    await page.evaluate(() => update('light.test', 'unavailable'));
    assert.equal(await first.isDisabled(), true);
    assert.equal(await first.isVisible(), true);
    await display.click();
    await hidePreviews.uncheck();
    await page.keyboard.press('Escape');
    assert.deepEqual(await page.evaluate(() => ha.calls), [
      ['light', 'turn_on', { entity_id: 'light.test' }],
    ]);
    // A problem is independent of both the closed contact and the lock.
    const withLatch = structuredClone(home);
    const [x, y, z] = ground.camera.target;
    const closed = [x, y - (ground.elevation || 0), z];
    withLatch.floors[0].rooms.push({
      id: 'screen_test',
      bounds: [x - 1, z - 1, x + 1, z + 1],
      fixtures: { tv: closed },
      surfaces: { tv: [1, 0.5, 0] },
    });
    withLatch.floors[0].gate.latch = { closed, open: [x, closed[1] + 1, z] };
    await page.route('**/preview/house.json', (route) => route.fulfill({ json: withLatch }), {
      times: 1,
    });
    await card.evaluate((c) => {
      update('binary_sensor.entry', 'off');
      update('lock.entry', 'locked');
      update('binary_sensor.latch', 'off');
      update('media_player.screen', 'playing');
      ha.themes = { darkMode: true };
      ha.calls = [];
      c.setConfig({
        ...settings,
        entities: {
          gate: 'binary_sensor.entry',
          gate_lock: 'lock.entry',
          gate_latch_problem: 'binary_sensor.latch',
        },
        devices: { screen_test: { tv: 'media_player.screen' } },
      });
      c.addEventListener('hass-more-info', (e) => (window.details = e.detail.entityId), {
        once: true,
      });
    });
    await ready();
    const report = (state) => page.evaluate((state) => update('binary_sensor.latch', state), state);
    const marker = card.locator('.latch-marker');
    assert.equal(await marker.isVisible(), false);
    assert.equal(await alert.isVisible(), false);
    await gate.click();
    await report('on');
    assert.equal(await card.locator('.gate-confirm').isVisible(), false);
    assert.equal(await alert.innerText(), 'Gate latch not fully engaged');
    assert.equal(await gate.innerText(), 'Closed · Unlock');
    await marker.waitFor();
    const centre = await marker.evaluate((el) => {
      const a = el.getBoundingClientRect();
      const b = el.parentElement.getBoundingClientRect();
      return Math.hypot(
        a.x + a.width / 2 - b.x - b.width / 2,
        a.y + a.height / 2 - b.y - b.height / 2,
      );
    });
    assert.ok(centre < 1);
    await marker.click();
    assert.equal(await page.evaluate(() => window.details), 'binary_sensor.latch');
    assert.equal(await card.locator('.gate-confirm').isVisible(), false);
    // A missing reading must never inherit the active colour or screen glow.
    const tvPin = card.locator('.appliance-pin[data-appliance=tv]');
    const screen = () => card.evaluate((c) => c.state[':device:screen_test:tv']);
    const background = (el) => el.evaluate((b) => getComputedStyle(b).backgroundColor);
    const warningColor = await background(alert);
    assert.equal(await screen(), true);
    await card.evaluate((c) => {
      ha.connected = false;
      c.hass = ha;
    });
    assert.equal(await marker.isVisible(), false);
    assert.equal(await screen(), null);
    assert.equal(await tvPin.getAttribute('data-power'), 'unknown');
    assert.equal(
      await card.locator('footer [data-appliance=tv]').getAttribute('data-power'),
      'unknown',
    );
    await page.waitForTimeout(250);
    assert.notEqual(await background(alert), warningColor);
    assert.equal(await background(tvPin), await background(alert));
    await card.evaluate((c) => {
      ha.connected = true;
      c.hass = ha;
    });
    assert.equal(await screen(), true);
    assert.equal(await marker.isVisible(), true);
    await card.evaluate((c) => {
      ha.states['binary_sensor.latch'].state = 'unavailable';
      ha.states['media_player.screen'].state = 'unknown';
      c.hass = ha;
    });
    assert.equal(await marker.isVisible(), false);
    assert.equal(await screen(), null);
    assert.equal(await alert.innerText(), 'Gate latch sensor unavailable');
    await card.locator('.room-picker').selectOption('screen_test');
    const screenButton = card.locator('.room-dock [data-appliance=tv]');
    assert.equal(await screenButton.locator('.reading').innerText(), 'N/A');
    assert.match(await screenButton.getAttribute('aria-label'), /Unavailable/);
    if (noGL) assert.equal(await card.locator('.surface.tv:visible').count(), 0);
    await page.evaluate(() => update('media_player.screen', 'off'));
    assert.equal(await screenButton.getAttribute('data-power'), 'off');
    assert.equal(await screenButton.locator('.reading').textContent(), '');
    await page.evaluate(() => update('media_player.screen', 'playing'));
    assert.equal(await screenButton.getAttribute('data-power'), 'on');
    await card.locator('[aria-label="All rooms"]').click();
    await report('on');
    await card.evaluate((c) => {
      window.details = null;
      c.addEventListener('hass-more-info', (e) => (window.details = e.detail.entityId), {
        once: true,
      });
    });
    await alert.click();
    assert.equal(await page.evaluate(() => window.details), 'binary_sensor.latch');
    await gate.click();
    assert.match(await card.locator('#gate-detail').innerText(), /not fully engaged/);
    await card.locator('.gate-cancel').click();
    await card.locator('nav button:not([data-floor^="@"])').last().click();
    await ready();
    assert.equal(await alert.isVisible(), true);
    assert.equal(await marker.count(), 0);
    await report('unavailable');
    assert.equal(await alert.innerText(), 'Gate latch sensor unavailable');
    await report('off');
    assert.equal(await alert.isVisible(), false);
    await report('on');
    await card.evaluate((c) => c.setConfig(settings));
    await ready();
    assert.equal(await alert.isVisible(), false);
    assert.deepEqual(await page.evaluate(() => ha.calls), []);
    if (noGL) {
      assert.ok(!requests.some((p) => /scene-.*js|\.glb|bake\.png/.test(p)));
      assert.equal(await card.locator('canvas').count(), 0);
      await page.setViewportSize({ width: 375, height: 644 });
      await page.reload();
      await ready();
      await shot('compact');
      assert.ok(await card.evaluate((c) => c.ui.scrollWidth <= c.ui.clientWidth));
      // Older Lite houses may have only image pins and no room geometry.
      await page.route('**/pins/house.json', (route) =>
        route.fulfill({
          json: {
            floors: [{ id: 'ground', image: ground.image, zones: [{ id: 'lamp', pin: [50, 50] }] }],
          },
        }),
      );
      await card.evaluate((c) => c.setConfig({ house: 'pins', quality: 'lite' }));
      await ready();
      const pin = card.locator('.pin[data-zone=lamp]');
      await pin.click();
      await display.click();
      await hidePreviews.check();
      assert.equal(await pin.isVisible(), false);
      assert.equal(await first.isVisible(), false);
      assert.equal(await card.evaluate((c) => c.state.lamp), 1);
      await hidePreviews.uncheck();
      assert.equal(await pin.isVisible(), true);
      assert.equal(await pin.getAttribute('aria-pressed'), 'true');
      await page.keyboard.press('Escape');

      // A room with air controls must still show its centered lights.
      await page.route('**/bedroom/house.json', (route) =>
        route.fulfill({
          json: {
            floors: [
              {
                id: 'upper',
                image: ground.image,
                camera: { target: [0, 0, 0], span: [10, 8] },
                rooms: [
                  {
                    id: 'bed',
                    bounds: [-2, -2, 2, 2],
                    air_devices: { tower: 'FanBody', purifier: 'Filter' },
                    fixtures: { tower_fan: [-1, 1, -1], purifier: [1, 0.5, -1], tv: [1, 1, 1] },
                  },
                  {
                    id: 'utility',
                    bounds: [-2, -4, 2, -2],
                    water_pump: true,
                    fixtures: { water_pump: [1, 0.8, -3.5] },
                  },
                ],
                zones: [
                  { id: 'ceiling', room: 'bed' },
                  { id: 'strip', room: 'bed', rgb: true },
                  { id: 'worklight', room: 'utility' },
                ],
              },
            ],
          },
        }),
      );
      await card.evaluate((c) =>
        c.setConfig({ house: 'bedroom', quality: 'lite', markers: 'focus' }),
      );
      await ready();
      await card.locator('.room-picker').selectOption('bed');
      const map = card.locator('.rooms');
      const tv = map.locator('[data-fixture=tv] button');
      await tv.waitFor();
      assert.equal(
        await map.locator('.room:not([data-fixture]) [data-circuit]:visible').count(),
        2,
      );
      assert.equal(await map.locator('[data-fixture=tower_fan] [data-air]:visible').count(), 2);
      assert.equal(await map.locator('[data-fixture=purifier] button:visible').count(), 1);
      assert.equal(await card.locator('.room-dock .device:visible').count(), 6);
      await tv.click();
      assert.equal(await tv.getAttribute('data-power'), 'on');
      assert.equal(
        await card.locator('.room-dock [data-appliance=tv]').getAttribute('data-power'),
        'on',
      );
      assert.deepEqual(await page.evaluate(() => ha.calls), []);
      await card.locator('.room-picker').selectOption('utility');
      const pump = map.locator('[data-fixture=water_pump] [data-pump=utility]');
      await pump.click();
      assert.equal(await pump.getAttribute('aria-checked'), 'true');
      assert.equal(
        await map.locator('.room:not([data-fixture]) [data-circuit=worklight]:visible').count(),
        1,
      );
      assert.deepEqual(await page.evaluate(() => ha.calls), []);
      await display.click();
      await hidePreviews.check();
      assert.equal(await map.locator('.device:visible').count(), 0);
      await page.keyboard.press('Escape');
      // Hold must open the selected entity even when the model has no RGB flag.
      await card.evaluate((c) => {
        window.openedLights = [];
        c.addEventListener('hass-more-info', (e) => window.openedLights.push(e.detail.entityId));
        for (const [entity_id, mode] of [
          ['light.reading', 'color_temp'],
          ['light.strip', 'rgb'],
        ])
          ha.states[entity_id] = {
            entity_id,
            state: 'off',
            attributes: { supported_color_modes: [mode] },
          };
        c.setConfig({
          house: 'bedroom',
          quality: 'lite',
          markers: 'focus',
          entities: { ceiling: 'light.reading', strip: 'light.strip' },
          devices: { bed: { tower_fan: 'fan.tower' } },
          fan_speeds: { bed: [20, 60, 90] },
        });
        c.hass = ha;
      });
      await ready();
      await card.locator('footer [data-zone=ceiling]').click({ delay: 650 });
      await card.locator('.room-picker').selectOption('bed');
      await card.locator('.room-dock [data-circuit=strip]').press('Shift+Enter');
      await card.locator('.rooms [data-circuit=ceiling]').click({ delay: 650 });
      assert.deepEqual(await page.evaluate(() => window.openedLights), [
        'light.reading',
        'light.strip',
        'light.reading',
      ]);
      assert.deepEqual(await page.evaluate(() => ha.calls), []);
      // A late capability update adds Speed to the existing fan in room focus.
      const speed = card.locator('.room-dock [data-air=tower_speed]');
      assert.equal(await speed.count(), 0);
      const reportSpeed = (percentage) =>
        page.evaluate(
          (percentage) => update('fan.tower', 'on', { supported_features: 1, percentage }),
          percentage,
        );
      await reportSpeed(20);
      await speed.press('Shift+Enter');
      assert.equal(await page.evaluate(() => window.openedLights.at(-1)), 'fan.tower');
      await speed.click();
      assert.ok(await speed.isDisabled());
      assert.equal(await speed.locator('.reading').innerText(), '20%');
      await reportSpeed(60);
      assert.equal(await speed.locator('.reading').innerText(), '60%');
      assert.deepEqual(await page.evaluate(() => ha.calls), [
        ['fan', 'set_percentage', { entity_id: 'fan.tower', percentage: 60 }],
      ]);
      await page.evaluate(() => update('fan.tower', 'on', { supported_features: 2 }));
      assert.equal(await speed.count(), 0);
      // Change HA's theme while the dialog stays open, independently of the sky.
      await card.evaluate((c) => {
        const fixtures = { stove: [0, 1, 0], washer: [1, 0, 0], dishwasher: [2, 0, 0] };
        const room = { id: 'kitchen', name: 'Kitchen', hob_layout: 'induction_3', fixtures };
        c.appliances.bind({ floors: [{ id: 'floor', rooms: [room] }] });
        c.appliances.show();
      });
      for (const dark of [true, false]) {
        const palette = dark
          ? ['rgb(16, 18, 20)', 'rgb(32, 34, 36)', 'rgb(48, 50, 52)', 'rgb(241, 242, 243)']
          : ['rgb(250, 251, 252)', 'rgb(255, 255, 255)', 'rgb(235, 237, 239)', 'rgb(16, 17, 18)'];
        const colors = await card.evaluate(
          (c, { darkMode, palette }) => {
            c.hass = { ...ha, themes: { darkMode } };
            [
              'primary-background',
              'card-background',
              'secondary-background',
              'primary-text',
            ].forEach((name, i) => c.style.setProperty('--' + name + '-color', palette[i]));
            const style = (selector) => getComputedStyle(c.el('.appliances ' + selector));
            return ['day', 'dusk', 'night'].map((sky) => {
              c.selectSky(sky);
              return [
                getComputedStyle(c.appliances.dialog).backgroundColor,
                style('.a-head button').backgroundColor,
                style('.a-item').backgroundColor,
                style('.a-tabs').backgroundColor,
                style('.a-tabs button[aria-pressed=false]').color,
                style('.a-meta').color,
              ];
            });
          },
          { darkMode: dark, palette },
        );
        const [paper, flat, pale, ink] = palette;
        for (const actual of colors) assert.deepEqual(actual, [paper, flat, flat, pale, ink, ink]);
      }
      await card.locator('[aria-label="Close appliances"]').click();
    } else {
      await card.locator('aside button').last().click();
      await card.locator('#quality').selectOption('balanced');
      await ready();
      assert.equal(await card.locator('ha-card').getAttribute('data-quality'), 'balanced');
      await card.locator('section button').click();
      await card.locator('.camera button').first().click();
      await card.locator('.camera button').last().click();
      await card.evaluate((c) =>
        c.stage
          .querySelector('canvas')
          .getContext('webgl2')
          .getExtension('WEBGL_lose_context')
          .loseContext(),
      );
      await card.locator('.poster').waitFor();
      await ready();
      assert.equal(await card.locator('ha-card').getAttribute('data-quality'), 'lite');
    }
    if (!noGL) {
      // Exercise the plain GLB path without relying on baked attributes.
      await page.route('**/plain/house.json', (route) =>
        route.fulfill({
          json: {
            name: 'Second home',
            floors: [
              {
                id: 'studio',
                model: upper.model,
                zones: [{ id: 'desk', name: 'Desk', at: [0, 1.5, 0] }],
              },
            ],
          },
        }),
      );
      await card.evaluate((c) => c.setConfig({ house: 'plain', quality: 'balanced' }));
      await ready();
      await first.click();
      await page.waitForTimeout(300);
      assert.equal(await card.locator('strong').textContent(), 'Second home');
      assert.equal(await card.locator('nav button').count(), 0);
      assert.equal(await card.locator('canvas').count(), 1);
    }
    assert.ok(
      requests.every((r) => r.startsWith(url) || r.startsWith('blob:') || r.startsWith('data:')),
    );
    if (noGL && process.argv[4]) {
      await page.goto(pathToFileURL(resolve(process.argv[4])).href);
      await ready();
      await card.locator('nav button:not([data-floor^="@"])').last().click();
      await ready();
      await first.click();
      assert.equal(await first.getAttribute('aria-pressed'), 'true');
      assert.equal(await card.locator('canvas').count(), 0);
      console.log('Offline tablet preview OK');
    }
    console.log(
      noGL ? 'WebGL disabled, Lite only' : 'Ultra, Balanced, lost-context fallback',
      'OK',
    );
  } finally {
    await browser.close();
  }
}
try {
  await check(false);
  await check(true);
  assert.deepEqual(errors, []);
} finally {
  server.close();
  if (errors.length) console.error(errors);
}
