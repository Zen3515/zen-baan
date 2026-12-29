import { test } from 'node:test';
import assert from 'node:assert/strict';
import { config } from '../frontend/model.js';
import { WaterPumps } from '../frontend/water-pump.js';

const rooms = ['kitchen', 'bath4', 'bath5'];
const make = () => Object.fromEntries(rooms.map((r) => [r, { water_pump: 'switch.' + r }]));
function harness(devices = make()) {
  const calls = [],
    notes = [];
  const states = Object.fromEntries(
    Object.values(devices).map(({ water_pump: id }) => [id, { entity_id: id, state: 'off' }]),
  );
  const c = {
    floor: { short_name: '4F', rooms: rooms.map((id) => ({ id, water_pump: true })) },
    ha: { states, callService: async (...args) => calls.push(args) },
    cfg: config({ house: 'test', devices }),
    notice: (s) => notes.push(s),
    sync() {
      this.pumps.refresh();
    },
  };
  const p = (c.pumps = new WaterPumps(c));
  return { c, p, states, calls, notes, devices };
}
test('pump assignments reject duplicates, malformed IDs and unsupported domains', () => {
  assert.doesNotThrow(() => config({ house: 'test', devices: make() }));
  for (const id of [
    'switch.kitchen',
    'switch.bath5',
    'sensor.flow',
    'light.foo',
    'switch.bath4, switch.bath5',
    'input_boolean.bath4, input_boolean.bath5',
    'input_button.pump',
    'binary_sensor.pump',
  ]) {
    const devices = make();
    devices.bath4.water_pump = id;
    assert.throws(() => config({ house: 'test', devices }));
  }
});
test('a pump helper must be dedicated to one room', () => {
  const id = 'input_boolean.pump';
  const devices = make();
  devices.kitchen.water_pump = id;
  for (const patch of [
    { entities: { kitchen_lamp: id } },
    { light_modes: { kitchen_strip: id } },
    { controls: [{ entity: id, rooms: ['bath4'] }] },
    { animations: [{ entity: id }] },
  ]) {
    assert.throws(() => config({ house: 'test', devices, ...patch }), /separate water pump/);
  }
  devices.bath4.water_pump = id;
  assert.throws(() => config({ house: 'test', devices }), /separate water pump/);
});
test('mixed pump bindings use the selected domain and wait for individual feedback', async () => {
  const devices = make();
  const id = 'input_boolean.bath4';
  devices.bath4.water_pump = id;
  devices.bath5.water_pump = 'input_boolean.bath5';
  const { p, calls, states } = harness(devices);
  try {
    states['input_boolean.bath5'].state = 'unavailable';
    for (const room of ['kitchen', 'bath4', 'bath4', 'bath5']) await p.toggle(room);
    assert.deepEqual(calls, [
      ['switch', 'turn_on', { entity_id: 'switch.kitchen' }],
      ['input_boolean', 'turn_on', { entity_id: id }],
    ]);
    assert.equal(states[id].state, 'off');
    states[id].state = 'on';
    p.refresh();
    assert.deepEqual([...p.pending.keys()], ['switch.kitchen']);
    await p.toggle('bath4');
    assert.deepEqual(calls[2], ['input_boolean', 'turn_off', { entity_id: id }]);
  } finally {
    p.clear();
  }
});
test('pump cannot share a light, appliance or gate switch', () => {
  const devices = make();
  for (const p of [
    { entities: { shower_four: 'switch.bath4' } },
    { animations: [{ gate_switch: 'switch.kitchen' }] },
    { controls: [{ entity: 'switch.bath5', rooms: ['bath4'] }] },
  ]) {
    assert.throws(() => config({ house: 'test', devices, ...p }), /separate water pump/);
  }
  devices.utility = { washer: 'switch.bath4' };
  assert.throws(() => config({ house: 'test', devices }), /separate water pump/);
});
test('each pump waits for its own feedback and never repeats a pending command', async () => {
  const { p, calls, states } = harness();
  try {
    for (const room of rooms) {
      await p.toggle(room);
      await p.toggle(room);
    }
    assert.deepEqual(
      calls,
      rooms.map((r) => ['switch', 'turn_on', { entity_id: 'switch.' + r }]),
    );
    states['switch.bath4'].state = 'on';
    p.refresh();
    assert.deepEqual([...p.pending.keys()], ['switch.kitchen', 'switch.bath5']);
    await p.toggle('bath4');
    assert.deepEqual(calls[3], ['switch', 'turn_off', { entity_id: 'switch.bath4' }]);
  } finally {
    p.clear();
  }
});
test('unavailable, missing, invalid and non-pump rooms cannot send commands', async () => {
  const { p, calls, states } = harness();
  states['switch.bath4'].state = 'unknown';
  states['switch.bath5'].state = 'unavailable';
  delete states['switch.kitchen'];
  for (const room of [...rooms, 'rear']) await p.toggle(room);
  states['switch.bath4'] = { entity_id: 'switch.kitchen', state: 'on' };
  await p.toggle('bath4');
  assert.deepEqual(calls, []);
});
test('preview is isolated and command rejection keeps the last actual value', async () => {
  const { p, c, notes, devices, calls, states } = harness();
  delete devices.bath4;
  await p.toggle('bath4');
  assert.deepEqual([...p.preview], [['bath4', true]]);
  assert.deepEqual(calls, []);
  c.ha.callService = async () => {
    throw Error('mock rejection');
  };
  await p.toggle('kitchen');
  assert.equal(p.pending.size, 0);
  assert.equal(states['switch.kitchen'].state, 'off');
  assert.match(notes.at(-1), /could not be switched/);
  p.clear();
});
