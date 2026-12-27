import test from 'node:test';
import assert from 'node:assert/strict';
import {
  config,
  stoveLocations,
  solarSource,
  solarLighting,
  fleetFor,
  wheelsFor,
  vehicleLabel,
  nextSolarEvent,
} from '../frontend/model.js';
import { powerState, pressure } from '../frontend/devices.js';
import { motionValue, normalize, rulesFor } from '../frontend/animations.js';
import { Commands, lampColor } from '../frontend/commands.js';

test('morning and evening use local event timestamps and blend independently of the actual countdown', () => {
  const rising = '2026-12-20T06:30:00+07:00';
  const setting = '2026-12-20T18:05:00+07:00';
  const t = Date.parse(rising);
  const s = {
    state: 'below_horizon',
    attributes: {
      elevation: -12,
      next_rising: rising,
      next_setting: setting,
      next_dawn: '2026-12-20T06:05:00+07:00',
    },
  };
  const at = (min) => solarLighting('auto', s, 60, t + min * 60000);
  assert.equal(at(-61).sky, 'night');
  assert.equal(at(-45)[':solar'], -0.5);
  assert.equal(at(-30).sky, 'dusk');
  assert.equal(at(-15)[':solar'], 0.5);
  assert.equal(at(0).sky, 'day');
  assert.equal(solarLighting('auto', s, 0, t - 30 * 60000).sky, 'night');
  assert.equal(nextSolarEvent(s, t - 30 * 60000).label, 'Dawn');
  assert.equal(nextSolarEvent(s, t - 20 * 60000).label, 'Sunrise');
  s.state = 'above_horizon';
  s.attributes.next_rising = '2026-12-21T06:30:00+07:00';
  const dusk = Date.parse(setting);
  assert.equal(solarLighting('auto', s, 60, dusk - 900000)[':solar'], 0.25);
  assert.equal(solarLighting('auto', s, 60, dusk).sky, 'dusk');
  assert.deepEqual(solarLighting('night', s, 60, dusk - 900000), { sky: 'night' });
  assert.deepEqual(solarLighting('auto', undefined), { sky: 'day' });
  s.state = 'below_horizon';
  s.attributes.elevation = -3;
  assert.equal(solarLighting('auto', s, 60, dusk + 600000)[':solar'], -0.5);
});
test('timestamp overrides fall back to the Sun integration without mutating HA', () => {
  const cfg = config({ house: 'home', sunrise_entity: 'sensor.rise', sunset_entity: 'sensor.set' });
  const stamp = new Date(Date.now() + 600000).toISOString();
  const sun = { attributes: { next_setting: 'original' } };
  const state = solarSource(cfg, {
    'sun.sun': sun,
    'sensor.rise': { state: stamp },
    'sensor.set': { state: 'unavailable' },
  });
  assert.equal(state.attributes.next_rising, stamp);
  assert.equal(state.attributes.next_setting, 'original');
  assert.equal(sun.attributes.next_rising, undefined);
  assert.throws(() => config({ house: 'x', sun_transition: -1 }));
});
test('read 0.3.1 configs without changing user data, including modes with no effect telemetry', () => {
  const old = {
    house: 'gib',
    entities: { main_flower: 'light.lamp', gate: 'binary_sensor.gate', gate_switch: 'switch.gate' },
    light_modes: { main_flower: 'switch.loop' },
    gate_timeout: 24,
    controls: [{ entity: 'climate.zone', rooms: ['living'] }],
  };
  const copy = structuredClone(old);
  const cfg = config(old);
  const [rule] = rulesFor({ floors: [{ id: 'g', gate: { clip: 'Open' } }] }, cfg);
  assert.equal(rule.gate_timeout, 24);
  assert.equal(motionValue(rule, { state: 'on' }), 1);
  assert.deepEqual(cfg.tyres, {});
  assert.equal(cfg.light_modes.main_flower, 'switch.loop');
  assert.equal(lampColor({}, { attributes: { effect_list: ['Spin'] } }, true), -1);
  assert.equal(
    lampColor({}, { attributes: { effect: 'Solid', rgb_color: [5, 48, 160] } }, true),
    0x0530a0,
  );
  assert.equal(
    lampColor({}, { attributes: { effect: 'Fire', rgb_color: [255, 0, 0] } }, false),
    -1,
  );
  assert.equal(
    lampColor({}, { attributes: { hs_color: [120, 100], effect: 'off', effect_list: ['Rain'] } }),
    0x00ff00,
  );
  assert.deepEqual(old, copy);
});
test('normal and inverted gate percentages stay at the measured position after a pulse', async () => {
  const rule = normalize({
    id: 'gate',
    floor: 'g',
    clip: 'Gate_Open',
    mode: 'binary',
    entity: 'sensor.position',
    gate_switch: 'switch.pulse',
    invert_position: true,
  });
  assert.equal(rule.mode, 'position');
  for (const [state, expected] of [
    ['37.5%', 0.625],
    ['50', 0.5],
    ['0', 1],
    ['100', 0],
    [' ', null],
    ['-3', null],
    ['101', null],
    ['unknown', null],
    ['1a', null],
    ['on', null],
  ])
    assert.equal(motionValue(rule, { state }), expected);
  assert.equal(motionValue({ ...rule, invert_position: false }, { state: '12.5' }), 0.125);
  const calls = [];
  const states = { 'sensor.position': { state: '100' }, 'switch.pulse': { state: 'off' } };
  let actual;
  const c = new Commands({
    ha: { states, callService: async (...args) => calls.push(args) },
    sync() {
      actual = c.gatePosition(motionValue(rule, states[rule.entity]));
    },
  });
  await c.commandGate(rule);
  assert.equal(actual, 0);
  assert.equal(c.gatePosition(0), 0);
  assert.equal(c.gatePosition(0.25), 0.25);
  assert.equal(c.gatePosition(0.8), 0.8);
  assert.equal(calls.length, 1);
  assert.equal(c.gatePosition(1), 1);
  assert.equal(c.gate, null);
  states[rule.entity].state = '25';
  await c.commandGate(rule);
  assert.equal(actual, 0.75);
  assert.equal(calls.length, 2);
  c.clear();
});
test('stove configuration follows fixture positions across floors, with legacy fallback', () => {
  const living = { id: 'living', fixtures: { tv: [1, 1, 1] } };
  const kitchen = { id: 'kitchen' };
  const upstairs = { id: 'loft' };
  const home = { floors: [{ rooms: [living, kitchen] }, { rooms: [upstairs] }] };
  assert.deepEqual([...stoveLocations(home)], ['living', 'kitchen', 'loft']);
  kitchen.fixtures = { stove: [0, 0, 0] };
  assert.deepEqual([...stoveLocations(home)], ['kitchen']);
  upstairs.fixtures = { stove: [1, 1, 1] };
  assert.deepEqual([...stoveLocations(home)], ['kitchen', 'loft']);
});
test('wheel sensor and power mapping scope and units', () => {
  const cfg = {
    house: 'home',
    devices: {
      kitchen: { stove: 'binary_sensor.stove' },
      living: { tv: 'sensor.power', media_player: 'media_player.tv' },
    },
    tyres: { SUV: { fl: 'sensor.left', rr: 'sensor.rear' } },
    room_lights: { living: 'living_spots' },
  };
  assert.deepEqual(config(cfg).devices, cfg.devices);
  const cameras = { living: ['camera.one', 'camera.two'], garden: ['camera.two'] };
  assert.deepEqual(config({ ...cfg, cameras }).cameras, cameras);
  assert.deepEqual(config(cfg).cameras, {});
  for (const invalid of [
    { living: 'camera.one' },
    { living: ['switch.one'] },
    { living: ['https://example.org/feed'] },
    { living: [null] },
    [],
  ]) {
    assert.throws(() => config({ ...cfg, cameras: invalid }));
  }
  assert.deepEqual(config(cfg).room_lights, cfg.room_lights);
  const group = { living: ['living_spots', 'living_strip', 'light.corner'] };
  assert.deepEqual(config({ ...cfg, room_lights: group }).room_lights, group);
  assert.throws(() => config({ ...cfg, room_lights: { living: ['switch.gate'] } }));
  assert.throws(() => config({ ...cfg, tyres: { SUV: { unknown: 'sensor.tyre' } } }));
  assert.throws(() => config({ ...cfg, tyres: { SUV: { fl: 'switch.tyre' } } }));
  assert.throws(() => config({ ...cfg, devices: { kitchen: { stove: 'lock.front' } } }));
  assert.equal(pressure({ state: '0', attributes: { unit_of_measurement: 'bar' } }), '0 bar');
  assert.equal(pressure({ state: '241', attributes: { unit_of_measurement: 'kPa' } }), '241 kPa');
  assert.equal(pressure({ state: 'unavailable' }), '—');
  assert.equal(pressure(null), '—');
  assert.equal(
    pressure({ state: '31.488728423', attributes: { unit_of_measurement: 'psi' } }),
    '31.5 psi',
  );
  assert.equal(
    pressure({ state: '2.40000001', attributes: { unit_of_measurement: 'bar' } }),
    '2.4 bar',
  );
  assert.equal(
    pressure({ state: '220.00000', attributes: { unit_of_measurement: 'kPa' } }),
    '220 kPa',
  );
  const vehicles = [
    { node: 'SUV' },
    { node: 'Bike', wheels: 2 },
    { node: 'Scooter', clip: 'Scooter_Drive_Out' },
  ];
  assert.deepEqual(
    fleetFor({ vehicles }).map((v) => Object.keys(wheelsFor(v))),
    [
      ['fl', 'fr', 'rl', 'rr'],
      ['front', 'rear'],
      ['front', 'rear'],
    ],
  );
  const custom = config({
    ...cfg,
    tyres: { Scooter: { front: 'sensor.front', rear: 'sensor.rear' } },
    vehicle_names: { Scooter: 'City ride' },
  });
  assert.equal(
    vehicleLabel({ vehicles }, { id: 'bike', clip: 'Scooter_Drive_Out' }, custom),
    'City ride',
  );
  assert.throws(() => config({ ...cfg, vehicle_names: { Scooter: 42 } }));
  for (const state of ['on', 'playing', 'paused', '16.5', 'heating'])
    assert.equal(powerState({ state }), true);
  for (const state of ['standby', 'off', '0']) assert.equal(powerState({ state }), false);
  for (const state of ['unknown', 'unavailable', '']) assert.equal(powerState({ state }), null);
});
