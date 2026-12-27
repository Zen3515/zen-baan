// Run against a private two-floor model with an exterior and solar preview.
import assert from 'node:assert/strict';
import { serve } from '../tools/dev.mjs';
import { launch } from '../tools/browser.mjs';
const [, , folder, out] = process.argv;
const { server, url } = await serve(folder);
try {
  for (const mode of ['lite', 'balanced']) {
    const browser = await launch(mode === 'lite');
    try {
      const page = await browser.newPage({ viewport: { width: 390, height: 820 } });
      const errors = [],
        requests = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('request', (r) => requests.push(r.url()));
      page.setDefaultTimeout(15000);
      await page.goto(url + '/?quality=' + mode);
      const card = page.locator('zen-baan-card');
      const ready = async () => {
        await card.locator('ha-card[data-quality=' + mode + ']').waitFor();
        await page.waitForFunction(() => !document.querySelector('zen-baan-card').el('.still'));
      };
      const snap = async (name) => {
        await page.waitForTimeout(490);
        if (out) await card.screenshot({ path: out + '/' + mode + '-' + name + '.png' });
      };
      const go = async (id) => {
        await card.locator('nav [data-floor="' + id + '"]').click();
        await ready();
        assert.equal(await card.evaluate((c) => c.index), id);
      };
      await ready();
      const [first, second] = await card.evaluate((c) => c.home.floors.map((f) => f.id));
      assert.equal(await card.evaluate((c) => c.index), first);
      assert.equal(await card.locator('nav button').count(), 4);
      assert.ok(!requests.some((u) => u.endsWith('exterior.glb')));
      const light = card.locator('footer button').first();
      await light.click();
      await go(second);
      await go('@house');
      assert.equal(await card.locator('footer').isVisible(), false);
      const panels = card.getByRole('button', { name: 'Preview solar panels' });
      assert.equal(await panels.getAttribute('aria-pressed'), 'false');
      const exterior = await card.evaluate((c) => c.home.exterior);
      const key = exterior.controls?.[0];
      if (key) {
        const button = card.locator('.exterior-tools [data-zone="' + key + '"]');
        assert.equal(await button.getAttribute('aria-pressed'), 'false');
        await button.click();
        assert.equal(await button.getAttribute('aria-pressed'), 'true');
        assert.equal(await card.evaluate((c, k) => c.state[k], key), 1);
      }
      await panels.click();
      await snap('mobile-house');
      await go('@roof');
      assert.equal(await panels.getAttribute('aria-pressed'), 'true');
      if (exterior.solar.watt_peak)
        assert.ok(
          (await panels.textContent()).includes(
            +((exterior.solar.watt_peak * exterior.solar.count) / 1000).toFixed(3) + ' kWp',
          ),
        );
      const angle = await card.evaluate((c) => {
        const [x, y] = c.view.project([0, 0, 0]);
        const [u, v] = c.view.project([0, 0, 1]);
        return [
          ((Math.atan2(u - x, y - v) * 180) / Math.PI + 360) % 360,
          c.home.exterior.front_bearing,
        ];
      });
      assert.ok(Math.abs(angle[0] - angle[1]) < 0.02, JSON.stringify(angle));
      await snap('mobile-roof');
      if (mode === 'lite') {
        for (const width of [320, 346, 360, 390]) {
          await page.setViewportSize({ width, height: 820 });
          await page.waitForFunction(() => {
            const ui = document.querySelector('zen-baan-card').ui;
            return ui.classList.contains('tiny') === ui.clientWidth < 346;
          });
          assert.ok(
            await card.evaluate((c) => {
              const rect = (s) => c.el(s).getBoundingClientRect();
              return rect('.bearing').right < rect('.exterior-tools').left;
            }),
            'Keep the bearing clear of the solar controls at ' + width + ' px',
          );
        }
      }
      await card.getByRole('button', { name: 'Focus roof' }).click();
      await snap('detail');
      await card.getByRole('button', { name: 'Full plot' }).click();
      await panels.click();
      await go(first);
      assert.equal(await light.getAttribute('aria-pressed'), 'true');
      if (key)
        assert.equal(
          await card.locator('footer [data-zone="' + key + '"]').getAttribute('aria-pressed'),
          'true',
        );
      await page.setViewportSize({ width: 1280, height: 852 });
      await go('@house');
      await snap('house');
      await panels.click();
      await snap('solar');
      await go('@roof');
      await snap('north');
      await card.evaluate((c) => {
        for (const tab of c.el('nav').children) tab.click();
      });
      await ready();
      await go(first);
      assert.equal(await light.getAttribute('aria-pressed'), 'true');
      // A change of account selects its opening view. A regular HA update on
      // the same account must leave a manually selected floor in place.
      await card.evaluate((c, second) => {
        c.hass = { ...ha, user: { id: 'resident', name: 'Shared display name' } };
        c.setConfig({
          ...settings,
          default_floor: '@house',
          user_floors: { resident: second, tablet: '@roof' },
        });
      }, second);
      await ready();
      assert.equal(await card.evaluate((c) => c.index), second);
      await go(first);
      await card.evaluate((c) => {
        c.hass = { ...ha, user: { id: 'resident', name: 'Changed name' } };
      });
      assert.equal(await card.evaluate((c) => c.index), first);
      for (const [id, expected] of [
        ['tablet', '@roof'],
        ['visitor', '@house'],
      ]) {
        await card.evaluate((c, id) => {
          c.hass = { ...ha, user: { id, name: 'Shared display name' } };
        }, id);
        await ready();
        assert.equal(await card.evaluate((c) => c.index), expected);
      }
      assert.deepEqual(await page.evaluate(() => ha.calls), []);
      if (mode === 'lite')
        assert.ok(!requests.some((u) => u.endsWith('.glb') || u.includes('/scene-')));
      assert.deepEqual(errors, []);
      console.log(mode, 'OK, gate bearing', angle[0], 'degrees, no HA service calls');
    } finally {
      await browser.close();
    }
  }
} finally {
  server.close();
}
