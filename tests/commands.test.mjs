import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Commands, lampColor } from '../frontend/commands.js';
import { connect, normalize, motionValue } from '../frontend/animations.js';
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
