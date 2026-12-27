// Exercise both paths with a generated private --rooms preview.
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { launch } from '../tools/browser.mjs';
const [, , input, dir] = process.argv;
const browser = await launch();
try {
  for (const mode of ['balanced', 'lite']) {
    const page = await browser.newPage({ viewport: { width: 1360, height: 865 } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message.slice(0, 180)));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 200));
    });
    page.setDefaultTimeout(8000);
    const snap = async (name) => {
      await page.waitForTimeout(630);
      if (dir) await page.screenshot({ path: dir + '/' + mode + '-' + name + '.png' });
    };
    await page.goto(pathToFileURL(input) + '?quality=' + mode);
    const card = page.locator('zen-baan-card');
    const el = (s) => card.locator(s);
    const ready = () => el('ha-card[data-quality=' + mode + ']').waitFor();
    await ready();
    await snap('ground');
    const rooms = await card.evaluate((c) => c.floor.rooms);
    assert.equal(await card.getAttribute('data-dark'), '');
    const time = await el('.solar span').textContent();
    const summary = el('.summary[data-summary=entry]');
    assert.equal(await summary.getAttribute('aria-pressed'), 'true');
    await summary.click();
    assert.equal(await summary.getAttribute('aria-pressed'), 'false');
    assert.equal(await el('.room-picker').inputValue(), '');
    await summary.click();
    await page.waitForTimeout(480);
    assert.equal(await el('.room-picker').inputValue(), 'entry');
    const spots = el('.rooms [data-circuit=entry_spots]');
    await spots.click();
    assert.equal(await spots.getAttribute('aria-pressed'), 'true');
    await page.waitForFunction(
      () =>
        getComputedStyle(document.querySelector('zen-baan-card').el('[data-circuit=entry_spots]'))
          .backgroundColor === 'rgb(255, 231, 177)',
    );
    const hidePreviews = async (hidden) => {
      await card.getByRole('button', { name: 'Display settings' }).click();
      await card.getByRole('switch', { name: 'Hide unlinked buttons' }).setChecked(hidden);
      await page.keyboard.press('Escape');
    };
    await hidePreviews(true);
    assert.equal(await el('.room-picker').inputValue(), 'entry');
    assert.equal(await spots.isVisible(), false);
    assert.equal(await el('.room-dock [data-preview]:visible').count(), 0);
    assert.equal(await el('.rooms [data-circuit=entry_center]').isVisible(), true);
    assert.equal(await el('.room-dock [data-circuit=entry_center]').isVisible(), true);
    assert.equal(await el('.room-switch').isVisible(), false);
    assert.equal(await card.evaluate((c) => c.state.entry_spots), 1);
    await el('[aria-label="All rooms"]').click();
    await page.waitForTimeout(480);
    assert.equal(await summary.getAttribute('aria-pressed'), 'false');
    assert.equal(await summary.getAttribute('data-preview'), null);
    assert.equal(await el('[data-zone=entry_spots]').isVisible(), false);
    await el('[data-zone=entry_center]').click();
    await summary.click();
    assert.equal(await card.evaluate((c) => c.state.entry_center), 0);
    assert.equal(await card.evaluate((c) => c.state.entry_spots), 1);
    await el('nav button:not([data-floor^="@"])').last().click();
    await ready();
    assert.equal(await el('button[data-preview]:visible').count(), 0);
    await el('nav button:not([data-floor^="@"])').first().click();
    await ready();
    assert.equal(await card.evaluate((c) => c.state.entry_spots), 1);
    await hidePreviews(false);
    assert.equal(await el('[data-zone=entry_spots]').getAttribute('aria-pressed'), 'true');
    assert.equal(await summary.getAttribute('data-preview'), 'true');
    assert.equal(await summary.getAttribute('aria-pressed'), 'true');
    await el('[data-zone=entry_center]').click();
    await summary.click();
    assert.equal(await el('[data-zone=entry_center]').getAttribute('aria-pressed'), 'false');
    assert.equal(await el('[data-zone=entry_spots]').getAttribute('aria-pressed'), 'false');
    assert.equal(await card.evaluate((c) => c.ha.states['climate.demo_0'].state), 'cool');
    assert.equal(await el('[data-zone=porch]').getAttribute('aria-pressed'), 'true');
    const gate = el('[data-binding=gate]');
    await gate.click();
    assert.equal(await el('#gate-question').textContent(), 'Open the gate?');
    assert.equal(await card.evaluate((c) => c.state.gate), 0);
    await snap('gate-confirm');
    await page.keyboard.press('Escape');
    assert.equal(await el('.gate-prompt').isVisible(), false);
    await gate.click();
    await el('.gate-confirm').click();
    assert.equal(await gate.isDisabled(), true);
    assert.equal(await card.evaluate((c) => c.state.gate), 1);
    assert.equal(await card.evaluate((c) => c.ha.states[c.cfg.entities.gate].state), 'off');
    await page.waitForFunction(() => !document.querySelector('zen-baan-card').commands.gate);
    assert.equal(await gate.textContent(), 'Open');
    await snap('gate-open');
    await el('[data-binding=vehicle]').click();
    assert.equal(await card.evaluate((c) => c.state.vehicle), 1);
    await el('[data-binding=vehicle]').click();
    assert.equal(await card.evaluate((c) => c.state.vehicle), 0);
    await gate.click();
    assert.equal(await el('#gate-question').textContent(), 'Close the gate?');
    await el('.gate-confirm').click();
    await page.waitForFunction(() => !document.querySelector('zen-baan-card').commands.gate);
    assert.equal(await gate.textContent(), 'Closed');
    assert.equal(await el('.room-picker').inputValue(), '');
    const room = rooms.find((r) => r.id === 'living') || rooms[0];
    const coords = await card.evaluate((c, r) => {
      const [x, z, X, Z] = r.bounds;
      return c.view.project([x + (X - x) * 0.26, 0.15, z + (Z - z) * 0.24]);
    }, room);
    await el('.stage').click({ position: { x: coords[0], y: coords[1] } });
    await snap('focus');
    assert.equal(await el('.room-picker').inputValue(), room.id);
    assert.ok((await el('.device:visible').first().boundingBox()).width >= 48);
    await page.waitForFunction(
      (prev) => document.querySelector('zen-baan-card').el('.solar span').textContent !== prev,
      time,
    );
    const ac = el('.rooms .room [data-entity^="climate."]:visible');
    await ac.click();
    await el('button[aria-label="Raise target"]').click();
    assert.match(await el('.target').textContent(), /24.5/);
    await el('.ac-modes button').first().click();
    assert.equal(await el('.ac-modes button').first().getAttribute('aria-pressed'), 'true');
    await snap('hvac');
    await el('[aria-label="Close climate"]').click();
    await el('.room-picker').selectOption(rooms[0].id);
    await page.waitForTimeout(480);
    await ac.click();
    assert.match(await el('.target').textContent(), /24.5/);
    await el('[aria-label="All rooms"]').click();
    await page.waitForTimeout(500);
    await card.evaluate((c) => (window.firstCanvas = c.stage.querySelector('canvas')));
    await el('nav button:not([data-floor^="@"])').last().click();
    await ready();
    await snap('upper');
    await el('.room-picker').selectOption('main');
    await snap('flower');
    const pot = el('.rooms [data-circuit=main_flower]');
    const effect = async (name) =>
      card.evaluate((c, effect) => {
        const id = c.cfg.entities.main_flower,
          s = c.ha.states[id];
        c.ha.states[id] = {
          ...s,
          attributes: { ...s.attributes, effect, rgb_color: [16, 128, 255] },
        };
        c.hass = c.ha;
      }, name);
    assert.equal(await el('[data-loop],[data-mode]').count(), 0);
    assert.equal(await card.evaluate((c) => c.state[':rgb:main_flower']), -1);
    assert.ok(await pot.evaluate((b) => b.classList.contains('rainbow')));
    await effect('Solid');
    assert.equal(await card.evaluate((c) => c.state[':rgb:main_flower']), 0x1080ff);
    assert.equal(await pot.evaluate((b) => b.style.getPropertyValue('--lamp')), '#1080ff');
    await pot.click();
    assert.equal(await pot.getAttribute('aria-pressed'), 'false');
    await pot.click();
    await effect('Fireworks');
    assert.equal(await pot.getAttribute('aria-pressed'), 'true');
    assert.ok(await pot.evaluate((b) => b.classList.contains('rainbow')));
    await el('.rooms [data-circuit=main_strip]').click();
    await snap('cove');
    await el('[aria-label="All rooms"]').click();
    await page.waitForTimeout(500);
    await el('[data-summary=main]').click();
    assert.equal(
      await card.evaluate((c) => c.state.main_flower + c.state.main + c.state.main_strip),
      0,
    );
    await el('nav button:not([data-floor^="@"])').first().click();
    await ready();
    await snap('return');
    assert.ok(await card.evaluate((c) => window.firstCanvas === c.stage.querySelector('canvas')));
    await card.evaluate((c) => {
      const nav = c.el('nav').querySelectorAll('button:not([data-floor^="@"])');
      nav[nav.length - 1].click();
      nav[0].click();
      nav[nav.length - 1].click();
      nav[0].click();
    });
    await ready();
    await page.waitForFunction(() => !document.querySelector('zen-baan-card').el('.still'));
    assert.equal(await el('.still').count(), 0);
    await page.setViewportSize({ width: 390, height: 782 });
    await snap('phone');
    await el('.room-picker').selectOption(room.id);
    await snap('phone-room');
    await ac.click();
    await snap('phone-ac');
    await el('[aria-label="Close climate"]').click();
    await el('[aria-label="All rooms"]').click();
    await el('aside button').first().click();
    await snap('day-dark');
    assert.equal(await el('.solar').isVisible(), false);
    assert.equal(await el('ha-card').getAttribute('data-sky'), 'day');
    assert.deepEqual(errors, []);
    console.log(mode, 'room pick, light, AC, solar, rapid navigation and mobile passed');
    await page.close();
  }
} finally {
  await browser.close();
}
