// Uses only the disposable HA instance created in test_integration.py.
import { launch } from '../tools/browser.mjs';
import assert from 'node:assert/strict';

let data = '';
for await (const chunk of process.stdin) data += chunk;
const { origin, token, folder } = JSON.parse(data);
assert.match(origin, /^http:\/\/127\.0\.0\.1:\d+$/);
const browser = await launch(true);
try {
  const page = await browser.newPage({
    colorScheme: 'dark',
    viewport: { width: 980, height: 700 },
  });
  await page.route('**/*', (route) => {
    const url = route.request().url();
    return url.startsWith(origin + '/') || url.startsWith('blob:') || url.startsWith('data:')
      ? route.continue()
      : route.abort();
  });
  const errors = [];
  page.on('websocket', (socket) => {
    const calls = new Map();
    socket.on('framesent', ({ payload }) => {
      const event = JSON.parse(payload);
      if (event.id) calls.set(event.id, event.type);
    });
    socket.on('framereceived', ({ payload }) => {
      const data = JSON.parse(payload);
      for (const msg of Array.isArray(data) ? data : [data])
        if (msg.success === false) {
          const kind = calls.get(msg.id);
          console.log('HA response', kind, msg.error?.code);
          if (kind === 'call_service' || kind === 'get_services') errors.push(kind);
        }
    });
  });
  page.on('pageerror', (e) => {
    if (e.stack?.includes('zen_baan')) errors.push(e.message);
  });
  await page.addInitScript(() =>
    window.addEventListener('unhandledrejection', (e) => {
      console.warn(
        'HA rejection',
        e.reason?.code,
        e.reason?.message,
        e.reason?.stack?.slice(0, 230),
      );
    }),
  );
  page.on('console', (m) => {
    if (m.text().startsWith('HA rejection')) errors.push(m.text().slice(0, 325));
  });
  await page.addInitScript(
    ({ origin, token }) => {
      if (location.origin !== origin) return;
      localStorage.setItem(
        'hassTokens',
        JSON.stringify({
          access_token: token,
          token_type: 'Bearer',
          expires_in: 1800,
          expires: Date.now() + 1800000,
          hassUrl: origin,
          clientId: origin + '/',
        }),
      );
    },
    { origin, token },
  );
  const files = [];
  page.on('request', (r) => files.push(r.url()));
  await page.goto(origin);
  page.setDefaultTimeout(12000);
  await page.waitForFunction(
    () =>
      document.querySelector('home-assistant')?.hass?.states?.['input_boolean.room'] &&
      customElements.get('zen-baan-card') !== undefined,
  );
  // This ephemeral config uses a different unused loopback port on every run.
  const confirm = page.getByRole('button', { name: 'Confirm', exact: true });
  if (
    await confirm.waitFor({ timeout: 3000 }).then(
      () => true,
      () => false,
    )
  ) {
    await confirm.click();
    await confirm.waitFor({ state: 'hidden' });
  }
  await page.goto(origin + '/test-zen/0');
  const panel = page.locator('hui-panel-view zen-baan-card');
  await panel.locator('.poster').waitFor();
  const floorIds = await panel.evaluate((c) => c.home.floors.map((f) => f.id));
  if (floorIds.length > 1) {
    const ask = async (text, floor) => {
      await panel.getByRole('button', { name: 'Assist', exact: true }).click();
      const input = panel.getByLabel('Ask Assist');
      await input.fill(text);
      await input.press('Enter');
      await panel.locator('.assist-dialog').waitFor({ state: 'hidden' });
      await panel.locator('nav button[aria-pressed=true][data-floor="' + floor + '"]').waitFor();
      await panel.locator('.poster').waitFor();
    };
    await ask('Show me the second floor', floorIds[1]);
    await ask('Show me the ground floor', floorIds[0]);
  }
  for (const [width, height] of [
    [1280, 818],
    [385, 745],
    [980, 700],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(450);
    const box = await panel.locator('ha-card').boundingBox();
    console.log(
      'Lovelace panel',
      width,
      height,
      box,
      await panel.evaluate((c) => [
        c.ha.themes.darkMode,
        c.hasAttribute('data-dark'),
        getComputedStyle(c.ui).backgroundColor,
      ]),
    );
    if (await panel.evaluate((c) => c.ha.themes.darkMode))
      assert.equal(await panel.getAttribute('data-dark'), '');
    if (process.env.ZEN_BAAN_SCREEN)
      await page.screenshot({ path: process.env.ZEN_BAAN_SCREEN + '.' + width + '.png' });
    assert.ok(Math.abs(box.y + box.height - height) < 2 && Math.abs(box.x + box.width - width) < 2);
    if (await panel.locator('.room-picker option[value=living]').count()) {
      await panel.locator('.room-picker').selectOption('living');
      await page.waitForTimeout(500);
      if (process.env.ZEN_BAAN_SCREEN)
        await page.screenshot({ path: process.env.ZEN_BAAN_SCREEN + '.focus-' + width + '.png' });
      const expected = await panel.evaluate((c) =>
        c.floor.zones.filter((z) => z.room === 'living').map((z) => z.id),
      );
      for (const parent of ['.rooms', '.room-dock']) {
        const buttons = panel.locator(parent + ' [data-circuit]:visible');
        assert.deepEqual(
          await buttons.evaluateAll((bs) => bs.map((b) => b.dataset.circuit)),
          expected,
        );
        for (const btn of await buttons.all()) {
          assert.ok(
            await btn.evaluate((b) => {
              const p = b.getBoundingClientRect();
              return (
                p.width >= 48 &&
                b
                  .getRootNode()
                  .elementFromPoint(p.x + p.width / 2, p.y + p.height / 2)
                  ?.closest('button') === b
              );
            }),
            parent + ' light should be tappable at ' + width,
          );
        }
      }
      await panel.locator('[aria-label="All rooms"]').click();
    }
  }
  if (await panel.locator('.show-feeds').count()) {
    assert.equal(await page.evaluate(() => typeof window.loadCardHelpers), 'function');
    await panel.locator('.show-feeds').click();
    const cameras = panel.locator('.feeds');
    await cameras.locator('hui-picture-entity-card').waitFor({ state: 'attached' });
    assert.equal(await cameras.locator('.feed-caption b').textContent(), 'Test camera A');
    await cameras.locator('hui-picture-entity-card hui-image').waitFor({ state: 'attached' });
    await cameras.locator('ha-camera-stream').waitFor({ state: 'attached' });
    const player = cameras.locator('ha-camera-stream');
    await player.evaluate(async (el) => {
      for (let i = 0; i < 80; i++) {
        const image =
          el.shadowRoot.querySelector('img') ||
          el.shadowRoot.querySelector('ha-mjpeg-player')?.shadowRoot?.querySelector('img');
        if (image?.naturalWidth > 0) return;
        await new Promise((resolve) => setTimeout(resolve, 75));
      }
      throw new Error('No simulated camera frame decoded');
    });
    await cameras.locator('.feed-mode').click();
    await cameras.locator('hui-image img').waitFor({ state: 'attached' });
    await cameras.locator('hui-image img').evaluate((img) => img.decode());
    if (process.env.ZEN_BAAN_SCREEN)
      await page.screenshot({ path: process.env.ZEN_BAAN_SCREEN + '.player.png' });
    await cameras.getByLabel('Next camera').click();
    await cameras.locator('hui-picture-entity-card').waitFor({ state: 'attached' });
    assert.equal(await cameras.locator('.feed-caption b').textContent(), 'Test camera B');
    await cameras.getByLabel('Close cameras').click();
    assert.equal(await cameras.locator('hui-picture-entity-card').count(), 0);
  }
  await page.goto(origin);
  await page.waitForFunction(
    () =>
      document.querySelector('home-assistant')?.hass?.states?.['input_boolean.room'] &&
      customElements.get('zen-baan-card'),
  );
  await page.evaluate((folder) => {
    const host = document.querySelector('home-assistant');
    const el = document.createElement('zen-baan-card');
    el.setConfig({
      type: 'custom:zen-baan-card',
      house: folder,
      quality: 'lite',
      entities: { living: 'input_boolean.room' },
    });
    window.zenTest = el;
    el.hass = host.hass;
    Object.assign(el.style, { position: 'fixed', inset: '10px', zIndex: '1000' });
    const fixture = document.createElement('dialog');
    fixture.id = 'zen-baan-fixture';
    fixture.style.cssText = 'border:0;background:transparent;width:99vw;height:95vh;';
    fixture.append(el);
    host.shadowRoot.append(fixture);
    fixture.showModal();
    // Same state propagation as a dashboard view, without saving a user dashboard.
    let last = host.hass;
    setInterval(() => {
      if (last !== host.hass) {
        last = host.hass;
        el.hass = last;
      }
    }, 50);
  }, folder);
  await page.locator('zen-baan-card .poster').waitFor();
  const toggle = page.locator('zen-baan-card [data-zone=living]');
  assert.equal(await toggle.getAttribute('aria-pressed'), 'false');
  await toggle.click();
  await page.waitForFunction(() => window.zenTest.state.living === 1);
  await page.evaluate(async (folder) => {
    const c = window.zenTest;
    const editor = await c.constructor.getConfigElement();
    editor.hass = c.ha;
    editor.setConfig({
      type: 'custom:zen-baan-card',
      house: folder,
      quality: 'lite',
      entities: { living: 'input_boolean.room' },
    });
    editor.style.cssText =
      'position:fixed;top:0;right:0;z-index:2000;width:440px;height:100vh;overflow:auto;background:var(--card-background-color,#fff);padding:14px;box-sizing:border-box';
    editor.addEventListener('config-changed', (e) => {
      window.savedConfig = e.detail.config;
      c.setConfig(e.detail.config);
    });
    window.zenTest.parentElement.append(editor);
  }, folder);
  await page.waitForFunction(() =>
    document
      .querySelector('home-assistant')
      .shadowRoot.querySelector('zen-baan-editor')
      ?.home?.floors.some((f) => f.zones.some((z) => z.id === 'living')),
  );
  const editor = page.locator('zen-baan-editor');
  // Exercise the Assist controls through the actual Home Assistant form.
  const switches = editor.locator('ha-selector-boolean ha-switch');
  const assist = page.locator('#zen-baan-fixture zen-baan-card .assist-launch');
  await switches.nth(2).click();
  await page.waitForFunction(
    () => window.zenTest.view && window.savedConfig.assist_fallback === false,
  );
  await switches.nth(1).click();
  await page.waitForFunction(
    () => window.zenTest.view && window.savedConfig.assist_voice === false,
  );
  assert.equal(await assist.getAttribute('title'), 'Open Assist chat');
  await switches.first().click();
  await page.waitForFunction(() => window.zenTest.view && window.savedConfig.show_assist === false);
  assert.equal(await switches.count(), 1);
  assert.equal(await assist.isVisible(), false);
  await switches.first().click();
  await page.waitForFunction(() => window.zenTest.view && window.zenTest.cfg.show_assist);
  assert.equal(await page.evaluate(() => window.savedConfig.assist_voice), false);
  await switches.nth(1).click();
  await page.waitForFunction(() => window.zenTest.view && window.zenTest.cfg.assist_voice);
  assert.equal(await assist.isVisible(), true);
  assert.equal(await page.evaluate(() => window.zenTest.cfg.assist_fallback), false);
  assert.match(await assist.getAttribute('title'), /navigate/);
  await switches.nth(2).click();
  await page.waitForFunction(() => window.zenTest.view && window.zenTest.cfg.assist_fallback);
  assert.match(await assist.getAttribute('title'), /ask Assist/);
  assert.equal(await page.evaluate(() => window.savedConfig.entities.living), 'input_boolean.room');
  // Use the real HA account list in the temporary installation. Store only IDs.
  const opening = editor.locator('#opening');
  const accountId = await editor.evaluate((e) => e.form.hass.user.id);
  await opening.locator('summary').click();
  const other = opening.getByLabel('Other resident');
  await other.waitFor();
  const otherId = await other.getAttribute('data-user');
  const mine = opening.locator(`select[data-user="${accountId}"]`);
  const [ground, upper] = await editor.evaluate((e) => e.home.floors.map((f) => f.id));
  await opening.locator('#default-floor').selectOption(ground);
  await other.selectOption(ground);
  await mine.selectOption(upper);
  await page.waitForFunction((id) => window.zenTest.index === id && !!window.zenTest.view, upper);
  assert.deepEqual(await page.evaluate(() => savedConfig.user_floors), {
    [accountId]: upper,
    [otherId]: ground,
  });
  if (process.env.ZEN_BAAN_SCREEN)
    await editor.screenshot({ path: process.env.ZEN_BAAN_SCREEN + '.opening.png' });
  await mine.selectOption('');
  await page.waitForFunction((id) => window.zenTest.index === id && !!window.zenTest.view, ground);
  assert.deepEqual(await page.evaluate(() => savedConfig.user_floors), { [otherId]: ground });
  await other.selectOption('');
  await opening.locator('#default-floor').selectOption('');
  assert.equal(
    await page.evaluate(() => 'user_floors' in savedConfig || 'default_floor' in savedConfig),
    false,
  );
  await opening.locator('summary').click();
  const roomTab = editor.getByRole('button', { name: 'Rooms', exact: true });
  if (await roomTab.isEnabled()) {
    await editor.locator('#room-shortcut').click();
    const directory = editor.locator('#directory');
    assert.equal(await directory.locator('ha-form').count(), 0);
    const search = directory.getByRole('searchbox');
    await search.fill('input_boolean.room');
    const linked = directory.locator('.room-row:visible');
    assert.equal(await linked.count(), 1);
    await linked.locator('summary').click();
    const bindings = linked.locator('ha-form');
    await bindings.locator('ha-entity-picker').first().waitFor();
    assert.equal(await bindings.evaluate((f) => f.data.living), 'input_boolean.room');
    if (await linked.getAttribute('data-room')) {
      const aliases = linked.getByLabel('Assist aliases');
      await aliases.fill('ห้องนั่งเล่น');
      await aliases.press('Enter');
      await search.fill('นั่งเล่น');
      const room = await linked.getAttribute('data-room');
      assert.deepEqual(await page.evaluate((r) => savedConfig.room_aliases[r], room), [
        'ห้องนั่งเล่น',
      ]);
      assert.equal(await page.evaluate(() => savedConfig.entities.living), 'input_boolean.room');
      await linked.getByRole('button', { name: 'Remove ห้องนั่งเล่น' }).click();
      assert.equal(await page.evaluate(() => 'room_aliases' in savedConfig), false);
    }
    await search.fill('');
    if (await directory.getByRole('button', { name: 'Extra buttons' }).isVisible()) {
      await directory.getByRole('button', { name: 'Extra buttons' }).click();
      const picker = editor.locator('#rooms ha-form');
      await picker.locator('ha-entity-picker').click();
      await picker.getByRole('textbox').fill('input_boolean.room');
      await picker.getByRole('option', { name: /input_boolean\.room/ }).click();
      await editor.locator('#rooms input[type=checkbox]').first().check();
      await editor.locator('#rooms input[type=checkbox]').nth(1).check();
      await editor.locator('#rooms select').selectOption('more-info');
      await editor.locator('#rooms .add-device').click();
      assert.equal(await page.evaluate(() => savedConfig.controls[0].rooms.length), 2);
      assert.equal(await page.evaluate(() => savedConfig.controls[0].action), 'more-info');
    }
  }
  const fleetSize = await editor.evaluate((e) => e.home.floors[0].vehicles?.length || 0);
  if (fleetSize >= 5) {
    await editor.getByRole('button', { name: 'Devices', exact: true }).click();
    await editor.locator('#device-room').selectOption('living');
    const stoveField = editor
      .locator('#appliances label')
      .filter({ hasText: 'Electric stove · power status' });
    await stoveField.waitFor({ state: 'hidden' });
    assert.equal(await editor.locator('#stove-help').isVisible(), false);
    assert.deepEqual(
      await editor.locator('#appliances').evaluate((f) => f.schema.map((v) => v.name)),
      ['tv', 'media_player'],
    );
    await editor.locator('#room-light [value=living_spots]').check();
    await editor.locator('#room-light [value=living_strip]').check();
    assert.deepEqual(await page.evaluate(() => savedConfig.room_lights.living), [
      'living_spots',
      'living_strip',
    ]);
    if (process.env.ZEN_BAAN_SCREEN) {
      await editor.evaluate((e) => (e.scrollTop = 0));
      await editor.screenshot({ path: process.env.ZEN_BAAN_SCREEN + '.lights.png' });
    }
    await editor.locator('#room-light [value=living_strip]').uncheck();
    await editor.locator('#room-light [value=living_spots]').uncheck();
    assert.equal(await page.evaluate(() => savedConfig.room_lights?.living), undefined);
    await editor.locator('#room-light [value=living_spots]').check();
    const choose = async (selector, id, index = 0) => {
      const form = editor.locator(selector);
      const pickers = form.locator('ha-entity-picker');
      if (id === 'camera.zen_b') {
        await form.getByText('Add entity', { exact: true }).click();
        await pickers.nth(1).waitFor();
        if (!(await form.getByRole('textbox').count())) await pickers.nth(1).click();
      } else await pickers.nth(index).click();
      await form.getByRole('textbox').first().fill(id);
      await form
        .getByRole('option', {
          name: id.startsWith('camera.')
            ? new RegExp('Test camera ' + id.at(-1), 'i')
            : new RegExp(id + '|' + id.split('.')[1].replaceAll('_', ' '), 'i'),
        })
        .first()
        .click();
    };

    await choose('#camera-list', 'camera.zen_a');
    await choose('#camera-list', 'camera.zen_b');
    await page.waitForFunction(() => window.savedConfig.cameras.living.length === 2, undefined, {
      timeout: 4000,
    });
    assert.deepEqual(await page.evaluate(() => savedConfig.cameras.living), [
      'camera.zen_a',
      'camera.zen_b',
    ]);
    if (process.env.ZEN_BAAN_SCREEN) {
      await editor.evaluate((e) => (e.scrollTop = 0));
      await editor.screenshot({ path: process.env.ZEN_BAAN_SCREEN + '.cameras.png' });
    }
    const workRoom = await editor.evaluate(
      (e) =>
        e.home.floors
          .flatMap((f) => f.rooms)
          .find(
            (r) =>
              r.air_devices?.purifier &&
              !r.air_devices.tower &&
              r.fixtures?.desk &&
              r.fixtures?.soundbar,
          )?.id,
    );
    if (workRoom) {
      await editor.locator('#device-room').selectOption(workRoom);
      const schema = await editor
        .locator('#appliances')
        .evaluate((f) => f.schema.map((v) => v.name));
      assert.ok(!schema.includes('tower_fan') && !schema.includes('tower_swing'));
      for (const [key, id] of [
        ['purifier', 'fan.demo_filter'],
        ['soundbar', 'media_player.demo_audio'],
        ['desk_stand', 'button.demo_stand'],
        ['desk_height', 'sensor.demo_height'],
      ]) {
        assert.ok(schema.includes(key));
        await choose('#appliances', id, schema.indexOf(key));
        await page.waitForFunction(
          ([room, key, id]) => window.savedConfig.devices?.[room]?.[key] === id,
          [workRoom, key, id],
        );
      }
      assert.equal(
        await page.evaluate((room) => savedConfig.devices[room].purifier, workRoom),
        'fan.demo_filter',
      );
      if (process.env.ZEN_BAAN_SCREEN)
        await editor.screenshot({ path: process.env.ZEN_BAAN_SCREEN + '.work.png' });
    }
    await editor.locator('#device-room').selectOption('kitchen');
    await stoveField.waitFor({ state: 'visible' });
    await choose('#appliances', 'binary_sensor.demo_stove');
    await page.waitForFunction(() => window.savedConfig.devices?.kitchen?.stove);
    await editor.locator('#device-room').selectOption('living');
    await stoveField.waitFor({ state: 'hidden' });
    await editor.locator('#device-room').selectOption('kitchen');
    assert.equal(
      await editor.locator('#appliances').evaluate((f) => f.data.stove),
      'binary_sensor.demo_stove',
    );
    await editor.locator('#device-car').selectOption('SUV');
    await choose('#tyres', 'sensor.demo_tyre');
    await page.waitForFunction(() => window.zenTest.view && window.savedConfig.tyres?.SUV?.fl);
    await editor.locator('#device-car').selectOption('Motorbike');
    await editor.locator('#vehicle-name').fill('Touring');
    await editor.locator('#vehicle-name').press('Enter');
    await editor.locator('#tyres ha-entity-picker').nth(1).waitFor();
    assert.equal(await editor.locator('#tyres ha-entity-picker').count(), 2);
    await choose('#tyres', 'sensor.demo_tyre');
    await page.waitForFunction(
      () => window.zenTest.view && window.savedConfig.tyres?.Motorbike?.front,
    );
    assert.equal(await page.evaluate(() => savedConfig.vehicle_names.Motorbike), 'Touring');
    assert.equal(
      await page.evaluate(() => window.zenTest.el('[data-car=Motorbike] strong').textContent),
      'Touring',
    );
    assert.equal(
      await page.evaluate(() => window.zenTest.el('[data-car=Motorbike] [data-wheel=rear]')),
      null,
    );
    await editor.locator('#device-car').selectOption('SUV');
    await editor.locator('#tyres ha-entity-picker').nth(3).waitFor();
    assert.equal(
      await page.evaluate(() => savedConfig.devices.kitchen.stove),
      'binary_sensor.demo_stove',
    );
    assert.equal(await page.evaluate(() => savedConfig.room_lights.living), 'living_spots');
    await page.waitForFunction(() => window.zenTest.view && window.zenTest.el('.show-feeds'));
    await page.evaluate(() => window.zenTest.el('.show-feeds').click());
    await page.locator('zen-baan-card .feeds .feed-snapshot').waitFor({ state: 'attached' });
    await page.locator('zen-baan-card .feeds').getByLabel('Close cameras').click();
    assert.equal(await page.evaluate(() => savedConfig.controls[0].action), 'more-info');
    if (process.env.ZEN_BAAN_SCREEN) {
      await editor.evaluate((e) => (e.scrollTop = 0));
      await editor.screenshot({ path: process.env.ZEN_BAAN_SCREEN + '.devices.png' });
    }
  }
  await editor.getByRole('button', { name: 'Animations', exact: true }).click();
  await editor.locator('#clip').waitFor();
  const expectedCount = fleetSize >= 5 ? 4 + 4 * fleetSize : 6;
  assert.equal(await editor.locator('#clip option').count(), expectedCount);
  assert.equal(await editor.locator('#play').isDisabled(), true);
  await editor.locator('#reverse').selectOption('Gate_Close');
  await editor.locator('#speed').selectOption('1.5');
  await editor.locator('input#label').fill('Driveway gate');
  const picker = editor.locator('#entity ha-form');
  await picker.locator('ha-entity-picker').click();
  await picker.getByRole('textbox').fill('input_boolean.room');
  await picker.getByRole('option', { name: /input_boolean\.room/ }).click();
  await editor.locator('#control').check();
  if (process.env.ZEN_BAAN_SCREEN) await editor.screenshot({ path: process.env.ZEN_BAAN_SCREEN });
  await editor.locator('#save').click();
  await page.waitForFunction(() => window.zenTest.state.gate === 1 && window.zenTest.view);
  assert.equal(
    await page.evaluate(() => savedConfig.animations.find((r) => r.id === 'gate').reverse_clip),
    'Gate_Close',
  );
  assert.equal(
    await page.evaluate(() => savedConfig.animations.find((r) => r.id === 'gate').speed),
    1.5,
  );
  assert.equal(await page.evaluate(() => savedConfig.entities.living), 'input_boolean.room');
  await page.evaluate(() => {
    window.zenTest.addEventListener('hass-more-info', (e) => {
      window.detailEntity = e.detail.entityId;
      e.stopPropagation();
    });
  });
  await page.locator('zen-baan-card [data-binding=gate]').evaluate((el) => el.click());
  assert.equal(await page.evaluate(() => window.detailEntity), 'input_boolean.room');
  assert.equal(
    await page.evaluate(() => window.zenTest.ha.states['input_boolean.room'].state),
    'on',
  );
  // Use entities and a delayed relay in the disposable instance only.
  await editor.evaluate((e) => e.animations.setEntity('binary_sensor.demo_gate'));
  await editor.locator('#mode').selectOption('binary');
  const relay = editor.locator('#gate-relay');
  await relay.locator('ha-entity-picker').click();
  await relay.getByRole('textbox').fill('switch.demo_relay');
  await relay.getByRole('option', { name: /demo relay|switch\.demo_relay/i }).click();
  await editor.locator('#gate-timeout').fill('18');
  assert.equal(await editor.locator('#gate-smooth').isVisible(), false);
  await editor.locator('#gate-open').fill('0.1');
  assert.equal(await editor.locator('#save').isDisabled(), true);
  await editor.locator('#gate-open').fill('10.5');
  await editor.locator('#gate-close').fill('12');
  assert.equal(await editor.locator('#speed').isDisabled(), true);
  if (process.env.ZEN_BAAN_SCREEN)
    await editor.screenshot({ path: process.env.ZEN_BAAN_SCREEN + '.gate.png' });
  await editor.locator('#save').click();
  await page.waitForFunction(() => window.zenTest.state.gate === 0 && window.zenTest.view);
  assert.equal(
    await page.evaluate(() => savedConfig.animations.find((r) => r.id === 'gate').gate_timeout),
    18,
  );
  await editor.locator('#mapping').selectOption('vehicle');
  assert.equal(await editor.locator('#gate-travel').isVisible(), false);
  assert.equal(await editor.locator('#speed').isDisabled(), false);
  await editor.evaluate((e) => e.animations.setEntity('binary_sensor.demo_car'));
  await editor.locator('#save').click();
  await page.waitForFunction(() => window.zenTest.state.vehicle === 0 && window.zenTest.view);
  assert.equal(
    await page.evaluate(() => savedConfig.animations.find((r) => r.id === 'vehicle').entity),
    'binary_sensor.demo_car',
  );
  const gate = page.locator('zen-baan-card [data-binding=gate]');
  await gate.evaluate((el) => el.click());
  const confirmGate = page.locator('zen-baan-card .gate-confirm');
  await confirmGate.waitFor();
  assert.equal(await confirmGate.textContent(), 'Open gate');
  assert.equal(await page.evaluate(() => window.zenTest.state.gate), 0);
  await page.locator('zen-baan-card .gate-cancel').click();
  await gate.evaluate((el) => el.click());
  const result = await gate.evaluate((el) => {
    const ok = window.zenTest.el('.gate-confirm');
    ok.click();
    ok.click();
    el.click();
    return [
      el.disabled,
      el.textContent,
      window.zenTest.state.gate,
      window.zenTest.ha.states['binary_sensor.demo_gate'].state,
    ];
  });
  assert.deepEqual(result, [true, 'Opening…', 1, 'off']);
  await page.waitForFunction(
    () =>
      !window.zenTest.commands.gate &&
      window.zenTest.ha.states['binary_sensor.demo_gate'].state === 'on',
  );
  assert.equal(await gate.textContent(), 'Open');
  await editor.locator('#mapping').selectOption('gate');
  await editor.evaluate((e) => e.animations.setEntity('sensor.demo_position'));
  assert.equal(await editor.locator('#gate-timeout').isVisible(), false);
  assert.equal(await editor.locator('#timeout-help').isVisible(), false);
  assert.equal(await editor.locator('#gate-open').inputValue(), '10.5');
  assert.equal(await editor.locator('#gate-close').inputValue(), '12');
  assert.equal(await editor.locator('#gate-smooth').isChecked(), true);
  await editor.locator('#gate-smooth').uncheck();
  await editor.locator('#gate-invert').check();
  if (process.env.ZEN_BAAN_SCREEN)
    await editor.screenshot({ path: process.env.ZEN_BAAN_SCREEN + '.position.png' });
  await editor.locator('#save').click();
  await page.waitForFunction(() => window.zenTest.view && window.zenTest.state.gate === 0.32);
  assert.equal(await gate.textContent(), '32%');
  const savedGate = await page.evaluate(() => savedConfig.animations.find((r) => r.id === 'gate'));
  assert.equal(savedGate.gate_open_seconds, 10.5);
  assert.equal(savedGate.gate_close_seconds, 12);
  assert.equal(savedGate.gate_smoothing, false);
  assert.equal(savedGate.gate_timeout, 18);
  await gate.evaluate((el) => el.click());
  assert.equal(await confirmGate.textContent(), 'Toggle gate');
  await page.keyboard.press('Escape');
  assert.equal(await confirmGate.isVisible(), false);
  await gate.evaluate((el) => el.click());
  const measured = await gate.evaluate((el) => {
    window.zenTest.el('.gate-confirm').click();
    return [el.disabled, el.textContent, window.zenTest.state.gate];
  });
  assert.deepEqual(measured, [true, '32%', 0.32]);
  await page.waitForFunction(
    () => !window.zenTest.commands.gate && window.zenTest.state.gate === 0.43,
  );
  assert.equal(await gate.textContent(), '43%');
  assert.equal(await gate.isDisabled(), false);
  assert.equal(
    await page.evaluate(() => savedConfig.animations.find((r) => r.id === 'gate').invert_position),
    true,
  );
  if (fleetSize >= 5)
    assert.equal(await page.evaluate(() => savedConfig.tyres.SUV.fl), 'sensor.demo_tyre');
  // Switch to a separate contact and an unlock-only action in the disposable HA.
  await relay.evaluate((el) =>
    el.dispatchEvent(new CustomEvent('value-changed', { detail: { value: {} } })),
  );
  await editor.evaluate((e) => e.animations.setEntity('binary_sensor.demo_closed'));
  await editor.locator('#gate-contact-invert').check();
  const unlock = editor.locator('#gate-unlock');
  await unlock.locator('ha-entity-picker').click();
  await unlock.getByRole('textbox').fill('lock.demo_door');
  await unlock.getByRole('option', { name: /demo door|lock\.demo_door/i }).click();
  await relay.waitFor({ state: 'hidden' });
  const latch = editor.locator('#gate-latch');
  await latch.locator('ha-entity-picker').click();
  await latch.getByRole('textbox').fill('binary_sensor.demo_latch');
  await latch.getByRole('option', { name: /demo latch|binary_sensor\.demo_latch/i }).click();
  await editor.locator('#latch-help').filter({ hasText: 'Gate latch not fully engaged' }).waitFor();
  await editor.locator('#save').click();
  await page.waitForFunction(() => window.zenTest.view && window.zenTest.state.gate === 0);
  const door = await page.evaluate(() => savedConfig.animations.find((r) => r.id === 'gate'));
  assert.equal(door.gate_switch, undefined);
  assert.equal(door.gate_lock, 'lock.demo_door');
  assert.equal(door.gate_latch_problem, 'binary_sensor.demo_latch');
  const latchAlert = page.locator('zen-baan-card .latch-alert');
  assert.equal(await latchAlert.innerText(), 'Gate latch not fully engaged');
  assert.equal(door.on_means_closed, true);
  assert.equal(door.invert_position, undefined);
  assert.equal(await gate.textContent(), 'Closed · Unlock');
  await gate.evaluate((el) => el.click());
  assert.equal(await confirmGate.textContent(), 'Unlock door');
  await page.locator('zen-baan-card .gate-cancel').click();
  await gate.evaluate((el) => el.click());
  const waiting = await gate.evaluate((el) => {
    window.zenTest.el('.gate-confirm').click();
    el.click();
    return [el.disabled, window.zenTest.state.gate, el.textContent];
  });
  assert.deepEqual(waiting, [true, 0, 'Closed · Waiting…']);
  await page.waitForFunction(() => window.zenTest.state.gate === 1);
  assert.equal(await latchAlert.isVisible(), false);
  assert.equal(await gate.textContent(), 'Open');
  assert.equal(await gate.isDisabled(), true);
  await gate.evaluate((el) => el.click());
  assert.equal(await confirmGate.isVisible(), false);
  // A non-admin can see their own choice with no request to list other users.
  await editor.getByRole('button', { name: 'Home', exact: true }).click();
  await editor.evaluate((e) => {
    const current = e.form.hass;
    window.accountRequests = 0;
    e.hass = {
      ...current,
      user: { ...current.user, is_admin: false },
      callWS: async () => {
        window.accountRequests++;
        return [];
      },
    };
  });
  await opening.locator('summary').click();
  await mine.waitFor();
  assert.equal(await opening.locator('select[data-user]').count(), 1);
  assert.equal(await page.evaluate(() => window.accountRequests), 0);
  assert.ok(!files.some((url) => /\.glb$|scene-.*js/.test(url)));
  assert.deepEqual(errors, []);
  console.log('Live Home Assistant frontend, entity action, state feedback and editor OK');
} catch (err) {
  if (process.env.ZEN_BAAN_SCREEN)
    await browser.contexts()[0].pages()[0].screenshot({ path: process.env.ZEN_BAAN_SCREEN });
  console.error(
    'Dashboard fixture:',
    (await browser.contexts()[0].pages()[0].locator('body').innerText()).slice(0, 190),
  );
  throw err;
} finally {
  await browser.close();
}
