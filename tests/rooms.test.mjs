import { test } from 'node:test';
import assert from 'node:assert/strict';
import { actionsFor, config, manifest, nextSolarEvent, sky } from '../frontend/model.js';
import { fixtureBox, roomAt, roomWidth } from '../frontend/rooms.js';

const rooms = [
  { id: 'bed', bounds: [-3, -1, 2, 4] },
  { id: 'study', bounds: [2, -1, 5, 4] },
];
test('auto panel sizing preserves explicit heights', () => {
  const cfg = (height) => config({ house: 'example', height });
  assert.equal(config({ house: 'example' }).height, 'auto');
  for (const h of [320, 560, 1600, 'auto', 'fullscreen']) assert.equal(cfg(h).height, h);
  for (const h of [0, '700', null, 1601]) assert.throws(() => cfg(h));
});
test('a climate entity can span rooms, actions are domain-specific', () => {
  const c = { entity: 'climate.ac', rooms: ['bed', 'study'], action: 'climate' };
  const build = (control) => config({ house: 'demo', controls: [control] });
  assert.deepEqual(build(c).controls[0].rooms, c.rooms);
  assert.throws(() => build({ ...c, action: 'toggle' }));
  assert.throws(() => build({ ...c, rooms: [] }));
  assert.throws(() => build({ ...c, entity: 'sensor.temperature' }));
  assert.deepEqual(actionsFor('cover.garage'), ['more-info', 'none']);
  assert.equal(actionsFor('button.brew')[0], 'press');
});
test('validate room coordinates, references and identifiers across floors', () => {
  const f = { id: 'ground', model: 'floor.glb', rooms, zones: [{ id: 'lamp', room: 'bed' }] };
  assert.equal(manifest({ floors: [f] }).floors[0].rooms.length, 2);
  assert.throws(() => manifest({ floors: [f, { id: 'upper', image: '2.webp', rooms }] }));
  assert.throws(() =>
    manifest({ floors: [{ ...f, rooms: [{ id: 'bed', bounds: [0, 0, 0, 0] }] }] }),
  );
  assert.throws(() => manifest({ floors: [{ ...f, zones: [{ id: 'lamp', room: 'missing' }] }] }));
});
test('room hit testing inverts the elevated plane at rotated camera angles', () => {
  const project = ([x, y, z]) => [450 + 40 * (z - x), 200 + 23 * (x + z) - 30 * y];
  for (const [x, z, id] of [
    [1, 2, 'bed'],
    [2, 3, 'study'],
    [6, 4, undefined],
  ])
    assert.equal(roomAt(project, rooms, 3, ...project([x, 3.15, z]))?.id, id);
});
test('focused controls fit the projected room after zoom and rotation', () => {
  const room = { bounds: [0, 1, 3, 5] };
  for (const [x, z, expected] of [
    [40, 0, 120],
    [0, -35, 140],
    [30, 40, 250],
    [-60, -80, 500],
  ]) {
    const project = ([u, , v]) => [400 + x * u + z * v, 0];
    assert.equal(roomWidth(project, room).pixels, expected);
  }
});
test('sun event selection uses timestamps with offsets and excludes expired events', () => {
  const sun = {
    state: 'above_horizon',
    attributes: {
      elevation: 2,
      next_setting: '2026-12-20T18:00:00+07:00',
      next_dusk: '2026-12-20T11:25:00Z',
      next_dawn: '2026-12-21T05:50:20+07:00',
      next_rising: '2026-12-21T06:11:00+07:00',
    },
  };
  const event = nextSolarEvent(sun, Date.parse('2026-12-20T10:57:31Z'));
  assert.equal(sky('auto', sun), 'day');
  assert.equal(event.label, 'Sunset');
  assert.equal(event.clock, '00:02:29');
  assert.ok(event.progress > 0.98 && event.progress < 1);
  assert.equal(nextSolarEvent(sun, Date.parse('2026-12-20T11:00:00Z')).label, 'Dusk');
  assert.equal(nextSolarEvent({ state: 'unavailable' }), null);
  assert.equal(nextSolarEvent({ state: 'above_horizon' }), null);
});

test('focused appliance controls follow fixtures while reserving space for labels', () => {
  const empty = [];
  assert.deepEqual(fixtureBox(200, 150, 72, 640, 480, empty), [200, 161, 72, 80]);
  assert.equal(fixtureBox(-5, 100, 72, 640, 480, empty), undefined);
  assert.equal(fixtureBox(200, 485, 72, 640, 480, empty), undefined);
  assert.equal(fixtureBox(100, 100, 72, 200, 200, [[100, 100, 200, 200]]), undefined);
  // Power and swing share an anchor. The other two devices are close to the lights.
  for (const w of [318, 338, 373, 390]) {
    const boxes = [[w / 2, 262, w < 380 ? 136 : 160, 80]];
    for (const [x, y, n] of [
      [0.41, 146, 2],
      [0.32, 207, 1],
      [0.2, 248, 1],
    ]) {
      const box = fixtureBox(w * x, y, (w < 380 ? 66 : 72) * n, w, 468, boxes);
      assert.ok(box, 'missing appliance at ' + w);
      const [a, b, s, t] = box;
      assert.ok(a >= s / 2 && a + s / 2 <= w && b >= t / 2 && b + t / 2 <= 468);
      assert.ok(
        boxes.every(
          ([u, v, i, j]) =>
            Math.abs(u - a) >= (i + s) / 2 + 4 || Math.abs(v - b) >= (j + t) / 2 + 4,
        ),
      );
      boxes.push(box);
    }
  }
});
