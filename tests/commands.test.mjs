import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Commands, lampColor } from '../frontend/commands.js';
import {
  connect,
  normalize,
  motionValue,
  latchState,
  gateActuator,
} from '../frontend/animations.js';
import { config } from '../frontend/model.js';
const rule = {
  id: 'gate',
  floor: 'ground',
  clip: 'Gate_Open',
  mode: 'binary',
  entity: 'binary_sensor.open',
  gate_switch: 'switch.pulse',
  sync: true,
};
const sensor = (entity_id, state) => ({ entity_id, state, attributes: {} });
function fixture(mapping = rule) {
  const calls = [],
    states = {
      [mapping.entity]: sensor(mapping.entity, mapping.entity.startsWith('sensor.') ? '0' : 'off'),
      'switch.pulse': sensor(rule.gate_switch, 'off'),
      'light.spots': sensor('light.spots', 'off'),
    };
  const card = {
    ha: {
      states,
      callService: async (...args) => {
        calls.push(args);
      },
    },
    notice(message) {
      this.message = message;
    },
    sync() {
      this.gate = commands.gatePosition(motionValue(mapping, states[mapping.entity]));
      this.light = commands.level('light.spots');
    },
  };
  const commands = new Commands(card);
  card.sync();
  return { commands, states, calls, card };
}
test('gate shorthand, state source and vehicle presence', () => {
  const cfg = config({
    house: 'house',
    entities: { gate: rule.entity, gate_switch: rule.gate_switch, vehicle: 'binary_sensor.parked' },
  });
  const [gate, vehicle] = connect(
    { floors: [{ id: 'ground', gate: { clip: 'Gate_Open' }, vehicle: { clip: 'Drive' } }] },
    cfg,
  );
  assert.equal(gate.gate_switch, rule.gate_switch);
  assert.equal(gate.gate_timeout, 15);
  for (const [v, want] of [
    ['on', 0],
    ['off', 1],
    ['unknown', null],
    ['unavailable', null],
  ])
    assert.equal(motionValue(vehicle, sensor('binary_sensor.parked', v)), want);
  for (const patch of [
    { id: 'vehicle' },
    { entity: 'cover.gate' },
    { gate_switch: 'binary_sensor.x' },
    { gate_switch: 'switch.one,switch.two' },
    { gate_timeout: 2 },
    { gate_timeout: 500 },
    { sync: false },
    { mode: 'loop' },
  ])
    assert.throws(() => normalize({ ...rule, ...patch }));
});
test('one gate command survives delayed readback, confirms, then reverses', async () => {
  const { commands, card, states, calls } = fixture();
  await commands.commandGate(rule);
  assert.equal(card.gate, 1);
  assert.equal(commands.gateReady(rule), false);
  states[rule.gate_switch].state = 'on';
  card.sync();
  assert.equal(card.gate, 1);
  await commands.commandGate(rule);
  assert.deepEqual(calls, [['switch', 'toggle', { entity_id: 'switch.pulse' }]]);
  states[rule.entity].state = 'on';
  card.sync();
  assert.equal(commands.gate, null);
  await commands.commandGate(rule);
  assert.equal(card.gate, 0);
  states[rule.entity].state = 'off';
  card.sync();
  assert.equal(commands.gate, null);
  assert.equal(calls.length, 2);
});
test('timeout reconciles without re-pulsing, unavailable states disable action', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { commands, states, card, calls } = fixture();
  await commands.commandGate(rule);
  t.mock.timers.tick(14999);
  assert.equal(card.gate, 1);
  t.mock.timers.tick(1);
  assert.equal(card.gate, 0);
  assert.match(card.message, /unconfirmed/);
  states[rule.entity].state = 'on';
  card.sync();
  assert.equal(card.gate, 1);
  states[rule.entity].state = 'unknown';
  await commands.commandGate(rule);
  states[rule.entity].state = 'off';
  states[rule.gate_switch].state = 'unavailable';
  await commands.commandGate(rule);
  assert.equal(calls.length, 1);
});
test('failed commands return to real state and detached card drops timers', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { commands, card } = fixture();
  card.ha.callService = async () => {
    throw Error('fail');
  };
  await commands.commandGate(rule);
  assert.equal(card.gate, 0);
  assert.equal(commands.gate, null);
  await commands.changeLight('light.spots');
  assert.equal(card.light, 0);
  card.ha.callService = async () => {};
  await commands.commandGate(rule);
  commands.clear();
  card.message = null;
  t.mock.timers.tick(40000);
  assert.equal(card.message, null);
});
test('light indicators respond immediately, room all-off never turns anything on', async () => {
  const { commands, states, card, calls } = fixture();
  await commands.changeLight('light.spots', 0);
  assert.equal(calls.length, 0);
  await commands.changeLight('light.spots');
  assert.equal(card.light, 1);
  states['light.spots'].state = 'on';
  card.sync();
  await commands.changeLight('light.spots', 0);
  assert.equal(card.light, 0);
  states['light.spots'].state = 'off';
  card.sync();
  assert.equal(commands.lights.size, 0);
  assert.deepEqual(
    calls.map((c) => c[1]),
    ['turn_on', 'turn_off'],
  );
});
test('RGB lamp follows physical mode, reported effects and static color', () => {
  const s = { attributes: { rgb_color: [0, 170, 255], effect: 'colorloop' } };
  assert.equal(lampColor({}, s), -1);
  assert.equal(lampColor({}, s, false), -1);
  assert.equal(lampColor({}, s, true), -1);
  assert.equal(lampColor({ color: '#ffbb44' }), 0xffbb44);
});

test('position mode never predicts, waits for an endpoint or times out after the relay call', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const position = normalize({ ...rule, entity: 'sensor.position', gate_timeout: 15 });
  for (const initial of [0, 32, 77, 100]) {
    const { commands, card, states, calls } = fixture(position);
    const sensor = states[position.entity];
    sensor.state = String(initial);
    const response = Promise.withResolvers();
    card.ha.callService = (...args) => {
      calls.push(args);
      return response.promise;
    };
    const pending = commands.commandGate(position);
    await commands.commandGate(position);
    assert.equal(calls.length, 1);
    assert.equal(commands.gateReady(position), false);
    assert.equal(card.gate, initial / 100);
    t.mock.timers.tick(16000);
    assert.equal(card.message, undefined);
    assert.equal(card.gate, initial / 100);
    sensor.state = '48.5';
    card.sync();
    assert.equal(card.gate, 0.485);
    response.resolve();
    await pending;
    assert.equal(commands.gate, null);
    assert.equal(commands.gateReady(position), true);
    t.mock.timers.tick(120000);
    assert.equal(card.gate, 0.485);
    assert.equal(card.message, undefined);
    assert.equal(calls.length, 1);
  }
});
test('a failed percentage relay still reports the failure and preserves the sensor reading', async () => {
  const position = normalize({ ...rule, entity: 'sensor.position' });
  const { commands, card, states } = fixture(position);
  states[position.entity].state = '67';
  card.ha.callService = async () => {
    throw Error('relay failed');
  };
  await commands.commandGate(position);
  assert.equal(commands.gate, null);
  assert.equal(card.gate, 0.67);
  assert.match(card.message, /command failed/);
  states[position.entity].state = 'unavailable';
  card.sync();
  assert.equal(card.gate, null);
  assert.equal(commands.gateReady(position), false);
});

test('RGB power waits for confirmation and a reported hue instead of the preview tint', async () => {
  const { commands, states, calls } = fixture();
  const id = 'light.spots';
  const zone = { rgb: true, color: '#ac75ff' };
  const state = states[id];
  await commands.changeLight(id, 1);
  assert.equal(commands.level(id, true), 0);
  assert.equal(lampColor(zone, state), null);
  assert.ok(commands.lights.has(id));
  await commands.changeLight(id, 1);
  assert.equal(calls.length, 1);
  state.state = 'on';
  assert.equal(commands.level(id, true), 1);
  assert.equal(commands.lights.size, 0);
  assert.equal(lampColor(zone, state), null);
  state.attributes.rgb_color = [10, 220, 0];
  assert.equal(lampColor(zone, state), 0x0adc00);
  state.attributes = { effect: 'Rainbow' };
  assert.equal(lampColor(zone, state), -1);
  state.attributes = { color_mode: 'white' };
  assert.equal(lampColor(zone, state), 0xffffff);
  assert.equal(lampColor(zone), 0xac75ff);
});

test('tunable white uses Kelvin or mired feedback and never the RGB loop', () => {
  const zone = { rgb: true, color_temp: true, color: '#e4f1ff' };
  const white = (attributes) => lampColor(zone, { entity_id: 'light.reading', attributes }, true);
  assert.equal(white({}), null);
  assert.equal(white({ color_mode: 'color_temp', color_temp_kelvin: 0, color_temp: null }), null);
  assert.equal(white({ color_temp_kelvin: 4000 }), white({ color_temp: 250 }));
  const warm = white({ color_temp_kelvin: 2700, effect: 'Adaptive', rgb_color: [60, 0, 240] });
  const cold = white({ color_temp_kelvin: 6500 });
  assert.ok((warm & 255) < (cold & 255));
  assert.equal(white({ rgb_color: [255, 200, 110] }), 0xffc86e);
  assert.equal(lampColor(zone), 0xe4f1ff);
  const dual = {
    attributes: { color_mode: 'color_temp', color_temp_kelvin: 2700, rgb_color: [0, 0, 255] },
  };
  assert.equal(lampColor({ rgb: true }, dual), warm);
  dual.attributes.color_mode = 'rgb';
  assert.equal(lampColor({ rgb: true }, dual), 255);
});

const door = normalize({
  id: 'gate',
  floor: 'ground',
  clip: 'Entry',
  entity: 'binary_sensor.door',
  gate_lock: 'lock.front',
});

test('unlock accepts just one lock alongside a synchronized, read-only contact', () => {
  const home = { floors: [{ id: 'ground', gate: { clip: door.clip } }] };
  const entities = { gate: door.entity, gate_lock: door.gate_lock };
  const [gate] = connect(home, config({ house: 'house', entities, on_means_closed: true }));
  assert.equal(gate.gate_lock, door.gate_lock);
  assert.equal(gate.gate_switch, undefined);
  assert.equal(motionValue(gate, { state: 'on' }), 0);
  assert.equal(motionValue(gate, { state: 'off' }), 1);
  assert.throws(() =>
    config({ house: 'house', entities: { ...entities, gate_lock: 'switch.bad' } }),
  );
  assert.throws(() => connect(home, { entities: { ...entities, gate_switch: 'switch.pulse' } }));
  assert.throws(() => connect(home, { entities, animations: [rule] }));
  assert.throws(() =>
    connect(home, { entities: { gate_switch: 'switch.pulse' }, animations: [door] }),
  );
  for (const bad of [
    { id: 'motion1' },
    { sync: false },
    { control: true },
    { mode: 'match', on_state: 'closed' },
    { entity: undefined },
    { entity: 'sensor.door' },
    { entity: 'cover.front' },
    { entity: 'lock.front' },
    { gate_lock: 'switch.lock' },
    { gate_lock: ['lock.front'] },
    { gate_lock: 'lock.front,lock.back' },
    { gate_switch: 'switch.pulse' },
    { gate_timeout: 1 },
    { on_means_closed: 'false' },
  ])
    assert.throws(() => normalize({ ...door, ...bad }));
});

test('latch problem is a separate read-only gate input for both mapping formats', () => {
  const home = { floors: [{ id: 'ground', gate: { clip: door.clip } }] };
  const id = 'binary_sensor.latch';
  const entities = { gate: door.entity, gate_lock: door.gate_lock, gate_latch_problem: id };
  const [gate] = connect(home, config({ house: 'house', entities, on_means_closed: true }));
  assert.equal(gate.gate_latch_problem, id);
  assert.equal(gateActuator(gate), door.gate_lock);
  assert.equal(gateActuator(normalize({ ...gate, gate_lock: undefined })), undefined);
  assert.throws(() =>
    config({ house: 'house', entities: { ...entities, gate_latch_problem: 'switch.test' } }),
  );
  assert.throws(() => connect(home, { entities: { gate_latch_problem: id }, animations: [gate] }));
  for (const value of [door.entity, 'lock.front', 'sensor.problem', [id], 'binary_sensor.a,b', ''])
    assert.throws(() => normalize({ ...door, gate_latch_problem: value }));
  for (const patch of [{ id: 'other' }, { sync: false }, { entity: undefined }, { mode: 'loop' }])
    assert.throws(() =>
      normalize({ ...rule, gate_switch: undefined, gate_latch_problem: id, ...patch }),
    );
  const [mapping] = connect(home, { animations: [gate] });
  const { card, states, calls } = fixture(mapping);
  states[door.entity].state = 'on';
  assert.equal(latchState(card.ha, id), 'unavailable');
  assert.equal(latchState(card.ha, undefined), null);
  for (const state of ['on', 'unknown', 'unavailable', 'off']) {
    states[id] = sensor(id, state);
    card.sync();
    assert.equal(latchState(card.ha, id), state === 'unknown' ? 'unavailable' : state);
    assert.equal(card.gate, 0);
  }
  assert.equal(latchState({ ...card.ha, connected: false }, id), 'unavailable');
  assert.deepEqual(calls, []);
});

test('confirmed unlock waits for the contact, then manual closing sends nothing', async () => {
  for (const inverted of [false, true]) {
    const mapping = normalize({ ...door, on_means_closed: inverted });
    const { commands, states, card, calls } = fixture(mapping);
    const sensorState = states[door.entity];
    sensorState.state = inverted ? 'on' : 'off';
    const lock = (states[door.gate_lock] = sensor(door.gate_lock, 'locked'));
    card.sync();
    assert.equal(card.gate, 0);
    await commands.commandGate(mapping);
    await commands.commandGate(mapping);
    assert.equal(card.gate, 0);
    assert.equal(commands.gateReady(mapping), false);
    lock.state = 'unlocked';
    card.sync();
    assert.equal(card.gate, 0);
    sensorState.state = 'unavailable';
    card.sync();
    assert.equal(card.gate, null);
    sensorState.state = inverted ? 'off' : 'on';
    card.sync();
    assert.equal(card.gate, 1);
    assert.equal(commands.gate, null);
    lock.state = 'locked';
    await commands.commandGate(mapping);
    assert.equal(commands.gateReady(mapping), false);
    sensorState.state = inverted ? 'on' : 'off';
    card.sync();
    assert.equal(card.gate, 0);
    assert.equal(commands.gateReady(mapping), true);
    assert.deepEqual(calls, [['lock', 'unlock', { entity_id: 'lock.front' }]]);
  }
});
test('missing, stale, open or ambiguous feedback cannot unlock a door', async () => {
  const { commands, states, calls, card } = fixture(door);
  await commands.commandGate(door);
  for (const state of [
    'unlocked',
    'locking',
    'unlocking',
    'jammed',
    'open',
    'unknown',
    'unavailable',
  ]) {
    states[door.gate_lock] = sensor(door.gate_lock, state);
    await commands.commandGate(door);
  }
  states[door.gate_lock] = sensor(door.gate_lock, 'locked');
  card.ha.connected = false;
  await commands.commandGate(door);
  card.ha.connected = true;
  for (const state of ['on', 'open', 'unknown', 'unavailable', 'closed', '']) {
    states[door.entity].state = state;
    await commands.commandGate(door);
  }
  delete states[door.entity];
  await commands.commandGate(door);
  assert.deepEqual(calls, []);
});
test('a failed or unconfirmed unlock never retries, locks or simulates motion', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { commands, states, card, calls } = fixture(door);
  states[door.gate_lock] = sensor(door.gate_lock, 'locked');
  await commands.commandGate(door);
  t.mock.timers.tick(15000);
  assert.match(card.message, /unconfirmed/);
  assert.equal(card.gate, 0);
  assert.equal(commands.gate, null);
  assert.equal(calls.length, 1);
  card.ha.callService = async (...args) => {
    calls.push(args);
    throw Error('denied');
  };
  await commands.commandGate(door);
  assert.match(card.message, /Unlock failed/);
  assert.equal(commands.gate, null);
  assert.equal(card.gate, 0);
  states[door.entity].state = 'on';
  card.sync();
  assert.equal(card.gate, 1);
  t.mock.timers.tick(60000);
  assert.deepEqual(calls, Array(2).fill(['lock', 'unlock', { entity_id: door.gate_lock }]));
});
