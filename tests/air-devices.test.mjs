import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AirDevices } from '../frontend/air-devices.js';
import { speedCycle } from '../frontend/fan-speed.js';
import { airMotion } from '../frontend/air-motion.js';
import { config } from '../frontend/model.js';
import { lampColor } from '../frontend/commands.js';

const air = { tower_fan: 'fan.tower', purifier: 'fan.cleaner' };
const room = { id: 'studio', air_devices: { tower: 'body', purifier: 'filter' } };
function mock(devices = air) {
  const calls = [],
    notes = [];
  const c = {
    floor: { rooms: [room] },
    ha: { states: {}, callService: async (...args) => calls.push(args) },
    notice: (m) => notes.push(m),
    cfg: config({ house: 'test', devices: { studio: devices } }),
    sync() {
      this.air.refresh();
      this.air.setVisuals(this.state);
    },
    state: {},
  };
  c.home = { floors: [c.floor] };
  const a = (c.air = new AirDevices(c));
  function update(id, state, attributes = {}) {
    c.ha.states[id] = { entity_id: id, state, attributes };
    c.sync();
  }
  update('fan.tower', 'off', { oscillating: false });
  update('fan.cleaner', 'off');
  return { c, a, calls, notes, update, set: (key) => a.toggle('studio', key) };
}
test('RGB strip matches Gib flowerpot with reported mode and fallback switch', () => {
  for (const [attrs, mode, expected] of [
    [{ rgb_color: [200, 40, 120] }, false, 0xc82878],
    [{ hs_color: [240, 100] }, false, 255],
    [{ effect: 'Rainbow' }, false, -1],
    [{}, true, -1],
    [{ effect: 'Solid', rgb_color: [254, 0, 0] }, true, 0xfe0000],
  ]) {
    assert.equal(lampColor({ rgb: true }, { attributes: attrs }, mode), expected);
  }
});
test('tower power, oscillation and purifier are addressed separately', async () => {
  const { a, set, update, calls, c } = mock();
  try {
    await set('tower_swing');
    await set('tower_fan');
    await set('tower_fan');
    await set('tower_swing');
    assert.deepEqual(calls, [['fan', 'turn_on', { entity_id: 'fan.tower' }]]);
    update('fan.tower', 'on', { oscillating: false });
    await set('tower_swing');
    await set('tower_swing');
    await set('purifier');
    assert.deepEqual(calls.slice(1), [
      ['fan', 'oscillate', { entity_id: 'fan.tower', oscillating: true }],
      ['fan', 'turn_on', { entity_id: 'fan.cleaner' }],
    ]);
    assert.equal(c.state[':device:studio:tower_swing'], false);
    update('fan.tower', 'on', { oscillating: true });
    update('fan.cleaner', 'on');
    assert.equal(a.pending.size, 0);
    assert.equal(c.state[':device:studio:tower_swing'], true);
    await set('tower_swing');
    assert.deepEqual(calls[3], [
      'fan',
      'oscillate',
      { entity_id: 'fan.tower', oscillating: false },
    ]);
    update('fan.tower', 'off', { oscillating: true });
    assert.equal(c.state[':device:studio:tower_swing'], false);
    assert.equal(c.state[':device:studio:purifier'], true);
  } finally {
    a.clear();
  }
});
test('separate swing switch has priority and needs power', async () => {
  const { a, set, update, calls } = mock({
    tower_fan: 'switch.power',
    tower_swing: 'switch.swing',
    purifier: 'switch.pure',
  });
  try {
    update('switch.power', 'off');
    update('switch.swing', 'off');
    update('switch.pure', 'on');
    await set('tower_swing');
    assert.deepEqual(calls, []);
    update('switch.power', 'on');
    await set('tower_swing');
    await set('purifier');
    assert.deepEqual(calls, [
      ['switch', 'turn_on', { entity_id: 'switch.swing' }],
      ['switch', 'turn_off', { entity_id: 'switch.pure' }],
    ]);
  } finally {
    a.clear();
  }
});
test('unknown fan swing, unavailable and rejected commands give no false on state', async () => {
  const { a, c, notes, set, calls, update } = mock();
  update('fan.tower', 'on');
  update('fan.cleaner', 'unavailable');
  await set('tower_swing');
  await set('purifier');
  await a.toggle('bath5', 'purifier');
  assert.deepEqual(calls, []);
  c.ha.callService = async () => {
    throw Error('mock');
  };
  await set('tower_fan');
  assert.equal(notes.length, 1);
  assert.equal(a.pending.size, 0);
  assert.equal(a.read('studio', 'tower_fan').on, true);
});
test('local switches stay local and mixed assignments do not power a swing-only device', async () => {
  const { c, set, calls } = mock({});
  for (const field of ['tower_fan', 'tower_swing', 'purifier']) await set(field);
  assert.deepEqual(calls, []);
  assert.equal(c.state[':device:studio:tower_swing'], true);
  const q = mock({ tower_swing: 'switch.swing' });
  q.update('switch.swing', 'off');
  await q.set('tower_fan');
  await q.set('tower_swing');
  assert.deepEqual(q.calls, []);
});
test('air control assignments reject duplicates and invalid domains', () => {
  for (const studio of [
    { ...air, purifier: 'fan.tower' },
    { ...air, tower_swing: 'fan.tower' },
    { tower_fan: 'switch.one', tower_swing: 'switch.one' },
    { purifier: 'light.desk' },
  ]) {
    assert.throws(() => config({ house: 'test', devices: { studio } }));
  }
});
test('speed taps follow saved order, wait for feedback and wrap without switching power', async () => {
  const { a, set, calls, c, update } = mock();
  c.cfg.fan_speeds.studio = [30, 90, 55];
  const read = () => a.read('studio', 'tower_speed');
  const report = (percentage, oscillating = false) =>
    update('fan.tower', 'on', { percentage, oscillating, supported_features: 3 });
  try {
    report(30);
    await set('tower_speed');
    report(30, true);
    assert.equal(read().busy, true);
    assert.equal(read().label, '30%');
    await set('tower_speed');
    report(90);
    await set('tower_speed');
    report(55);
    await set('tower_speed');
    report(30);
    assert.equal(a.pending.size, 0);
    report(47);
    await set('tower_speed');
    assert.deepEqual(
      calls,
      [90, 55, 30, 55].map((percentage) => [
        'fan',
        'set_percentage',
        { entity_id: 'fan.tower', percentage },
      ]),
    );
    update('fan.tower', 'off', { percentage: 0, supported_features: 1 });
    assert.equal(a.pending.size, 0);
    await set('tower_speed');
    assert.equal(calls.length, 4);
  } finally {
    a.clear();
  }
});
test('speed cycle matches real levels, including rounded percentages', () => {
  const step = { percentage_step: 100 / 3 };
  assert.deepEqual(speedCycle(step).speeds, [33, 66, 100]);
  assert.equal(speedCycle({ ...step, percentage: 67 }).next, 100);
  assert.deepEqual(speedCycle(step, [20, 30, 95]).speeds, [33, 100]);
  assert.equal(speedCycle({ percentage: 100 }).next, 25);
  assert.equal(speedCycle({ percentage: null }, [40, 70, 100]).next, 40);
});
test('speed configuration requires separate whole percentages and excludes off', () => {
  for (const cycle of [[0, 25], [10, 101], [70, 70], [25], [50, 60.1], '50,75', [30, '80']])
    assert.throws(() => config({ house: 'test', fan_speeds: { studio: cycle } }));
  assert.deepEqual(
    config({ house: 'test', fan_speeds: { studio: [20, 75, 55] } }).fan_speeds.studio,
    [20, 75, 55],
  );
});
test('speed cannot control a switch, an unsupported, stale or unavailable fan, or an unlinked preview', async () => {
  for (const devices of [air, { tower_fan: 'switch.desk' }, {}]) {
    const { a, set, update, calls, c } = mock(devices);
    const id = devices.tower_fan;
    for (const state of ['unavailable', 'unknown', 'off']) {
      update(id, state, { percentage: 60, supported_features: 1 });
      await set('tower_speed');
    }
    update(id, 'on', { percentage: 60, supported_features: 2 });
    await set('tower_speed');
    update(id, 'on', { percentage: 60, supported_features: 1 });
    if (id === 'fan.tower') c.ha.states[id].entity_id = 'fan.different';
    await set('tower_speed');
    await a.toggle('other', 'tower_speed');
    assert.deepEqual(calls, []);
    a.clear();
  }
});
test('a speed command failure keeps the confirmed reading and releases the control', async () => {
  const { a, c, notes, set, update } = mock();
  update('fan.tower', 'on', { percentage: 35, supported_features: 1 });
  c.ha.callService = async () => {
    throw Error('mock');
  };
  await set('tower_speed');
  assert.equal(a.pending.size, 0);
  assert.equal(a.read('studio', 'tower_speed').label, '35%');
  assert.equal(notes.length, 1);
});
test('swing moves the body only while powered, enabled and visible', () => {
  const body = { rotation: { y: 0.47 } },
    fixed = { rotation: { y: 0 } };
  const tick = airMotion(
    { rooms: [room] },
    { getObjectByName: (k) => (k === 'body' ? body : fixed) },
  );
  const state = { ':device:studio:tower_fan': true, ':device:studio:tower_swing': true };
  for (let n = 0; n < 40; n++) assert.equal(tick(state, 0.05, true), true);
  assert.ok(Math.abs(body.rotation.y - 0.47 - (39 * Math.PI) / 180) < 1e-6);
  const at = body.rotation.y;
  assert.equal(tick(state, 0.1, false), false);
  for (const key of Object.keys(state))
    assert.equal(tick({ ...state, [key]: false }, 0.1, true), false);
  assert.equal(body.rotation.y, at);
  assert.equal(fixed.rotation.y, 0);
});
