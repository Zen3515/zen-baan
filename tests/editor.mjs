// Exercise the private, simulated editor export in a browser, entirely offline.
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { launch } from '../tools/browser.mjs';
const browser = await launch();
const page = await browser.newPage({ viewport: { width: 1430, height: 1060 } });
const errors = [];
page.setDefaultTimeout(12000);
page.on('pageerror', (e) => {
  console.error(e.message.slice(0, 250));
  errors.push(e.message.slice(0, 250));
});
page.on('request', (r) => {
  if (r.url().startsWith('http')) errors.push('unexpected network request');
});
const ed = page.locator('zen-baan-editor');
const el = (id) => ed.locator('#' + id);
const scrub = async (v) => {
  await el('position').evaluate((e, v) => {
    e.value = v;
    e.dispatchEvent(new Event('input'));
  }, v);
  await page.waitForTimeout(330);
};
try {
  await page.goto(pathToFileURL(process.argv[2]).href);
  await el('clip').waitFor();
  const count = await el('clip option').count();
  const size = await ed.evaluate((e) => e.home.floors[0].vehicles?.length || 0);
  const fleet = size >= 5;
  assert.equal(count, fleet ? 4 + 4 * size : 6);
  assert.equal(await el('mapping').inputValue(), 'gate');
  await el('load').click();
  await page.waitForFunction(() => !!editor.animations.view && !!card.view);
  const canvas = el('canvas').locator('canvas');
  await scrub(0);
  const a = await canvas.screenshot();
  await scrub(550);
  assert.equal(await el('time').textContent(), '55%');
  assert.ok(!a.equals(await canvas.screenshot()));
  if (process.argv[3]) await page.screenshot({ path: process.argv[3], fullPage: true });
  const { width, height } = await canvas.boundingBox();
  await canvas.click({ position: { x: width / 2 - 0.08 * height, y: height * 0.735 } });
  console.log('Picked', await el('hint').textContent());
  assert.equal(await el('mapping').inputValue(), 'vehicle');
  await el('reverse').selectOption('SUV_Reverse_In');
  assert.equal(await el('direction').inputValue(), 'return');
  await el('play').click();
  await page.waitForFunction(() => Number(editor.animations.el('position').value) > 10);
  await el('play').click();
  assert.equal(await el('play').getAttribute('aria-label'), 'Play preview');
  await el('speed').selectOption('1.5');
  await el('save').click();
  await page.waitForFunction(
    () =>
      card.view &&
      card.cfg.animations?.find((r) => r.id === 'vehicle')?.reverse_clip === 'SUV_Reverse_In',
  );
  await page.locator('#away').check();
  await page.waitForFunction(() => card.state.vehicle === 1);
  if (fleet) {
    for (const [name, active] of [
      ['DarkSedan_Departure', 780],
      ['Motorbike_Departure', 800],
      ['Scooter_Departure', 785],
      ['All_Departures', 970],
    ]) {
      await el('clip').selectOption(name);
      await scrub(active);
      const mid = await canvas.screenshot();
      await scrub(0);
      assert.ok(!mid.equals(await canvas.screenshot()));
    }
  }
  await el('add').click();
  await el('clip').selectOption('Departure');
  await el('reverse').selectOption('Return');
  assert.equal(await el('save').isDisabled(), true);
  assert.match(await el('warning').textContent(), /Vehicle/);
  assert.match(await el('warning').textContent(), /Gate/);
  await el('entity select').selectOption('input_boolean.demo');
  await el('mode').selectOption('match');
  await el('state').fill('on');
  await el('replace').check();
  await el('save').click();
  await page.waitForFunction(() => card.view && card.cfg.animations.length === 1);
  await page.locator('#on').check();
  await page.waitForFunction(() => card.state['@motion1'] === 1);
  assert.deepEqual(await page.evaluate(() => ha.calls), []);
  await el('floor').selectOption('upper');
  await el('summary')
    .getByText(/No animation clips/)
    .waitFor();
  assert.equal(await ed.locator('canvas').count(), 0);
  await el('floor').selectOption('ground');
  await el('clip').waitFor();
  assert.equal(await el('clip').inputValue(), 'Departure');
  await el('delete').click();
  await el('delete').click();
  assert.deepEqual(await page.evaluate(() => card.cfg.animations), []);
  await page.setViewportSize({ width: 360, height: 720 });
  assert.ok(await ed.evaluate((e) => e.scrollWidth <= e.clientWidth));
  assert.deepEqual(errors, []);
  console.log(
    'Offline editor, timeline, object picking, return playback, mapping and conflict resolution OK',
  );
} catch (err) {
  await page.screenshot({ path: '/tmp/zen-editor-failure.png', fullPage: true });
  throw err;
} finally {
  await browser.close();
}
