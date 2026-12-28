import { test } from 'node:test';
import assert from 'node:assert/strict';
import { config, manifest } from '../frontend/model.js';
import { AirDevices, hasAir } from '../frontend/air-devices.js';
import { airMotion } from '../frontend/air-motion.js';
import { deskMotion, deskStatus, heightCm, DeskPanel } from '../frontend/desk.js';

const room = {
  id: 'study',
  bounds: [0, 0, 3, 3],
  fixtures: { purifier: [1, 0.6, 1], soundbar: [2, 1, 0.1], desk: [2, 0.7, 2] },
  air_devices: { purifier: 'Filter', indicators: { purifier: [[0, 0, 0, 0.02]] } },
  desk_lift: { node: 'Table', seated_cm: 70, standing_cm: 110, units_per_meter: 0.5 },
};
const floor = { id: 'up', model: 'up.glb', rooms: [room] };
const build = (props = {}) => manifest({ floors: [{ ...floor, rooms: [{ ...room, ...props }] }] });
const setup = (study = {}) => config({ house: 'unit', devices: { study } });
test('a standalone purifier has no fan, oscillation, or phantom command', async () => {
  build();
  assert.equal(hasAir(room, 'purifier'), true);
  assert.equal(hasAir(room, 'tower_fan'), false);
  assert.equal(hasAir(room, 'tower_swing'), false);
  assert.equal(
    airMotion(floor, {
      getObjectByName() {
        assert.fail();
      },
    })({}, 0.1, true),
    false,
  );
  const calls = [];
  const card = {
    floor,
    home: { floors: [floor] },
    cfg: setup({ purifier: 'fan.pure', tower_fan: 'fan.other' }),
    ha: {
      states: {
        'fan.pure': { entity_id: 'fan.pure', state: 'off' },
        'fan.other': { entity_id: 'fan.other', state: 'off' },
      },
      callService: async (...args) => calls.push(args),
    },
    sync() {},
  };
  const air = new AirDevices(card);
  await air.toggle('study', 'tower_fan');
  await air.toggle('study', 'purifier');
  air.clear();
  assert.deepEqual(calls, [['fan', 'turn_on', { entity_id: 'fan.pure' }]]);
  assert.throws(() => build({ air_devices: {} }));
  assert.throws(() =>
    build({ air_devices: { tower: 'Body', indicators: room.air_devices.indicators } }),
  );
  assert.throws(() => build({ air_devices: { tower: '', purifier: 'Filter' } }));
});
test('independent soundbar, desk and TV fields only accept supported domains', () => {
  setup({
    tv: 'binary_sensor.tv',
    media_player: 'media_player.tv',
    soundbar: 'media_player.audio',
    desk_height: 'sensor.high',
    desk_up: 'button.up',
    desk_sit: 'input_button.sit',
  });
  for (const bad of [
    { soundbar: 'switch.audio' },
    { desk_up: 'switch.motor' },
    { desk_height: 'number.target' },
    { desk_up: 'button.a', desk_down: 'button.a' },
  ])
    assert.throws(() => setup(bad));
  for (const values of [
    { seated_cm: 110 },
    { standing_cm: 0 },
    { units_per_meter: -1 },
    { node: '' },
  ])
    assert.throws(() => build({ desk_lift: { ...room.desk_lift, ...values } }));
});
test('height feedback uses explicit units, isolates local previews and never guesses a live value', () => {
  for (const [state, unit, cm] of [
    ['705', 'mm', 70.5],
    ['.87', 'm', 87],
    ['87', 'cm', 87],
    ['30', 'in', 76.2],
    ['unknown', 'mm', null],
    ['44', '%', null],
    ['0', 'mm', null],
  ])
    assert.equal(heightCm({ state, attributes: { unit_of_measurement: unit } }), cm);
  const card = { local: {}, cfg: setup(), ha: { states: {} } };
  const { key, height } = deskStatus(card, room);
  assert.equal(height, 70);
  card.local[key] = 85;
  assert.equal(deskStatus(card, room).height, 85);
  card.cfg = setup({ desk_stand: 'button.stand' });
  assert.equal(deskStatus(card, room).height, null);
});
test('the lift moves only the named node, respects scale, bounds and reduced motion', () => {
  const table = { position: { y: 0.25 } };
  const lift = deskMotion(floor, {
    getObjectByName(name) {
      assert.equal(name, 'Table');
      return table;
    },
  });
  const to = (cm, direct = false) => lift({ ':device:study:desk': cm }, 0.1, direct);
  assert.equal(to(120), true);
  assert.ok(table.position.y > 0.25 && table.position.y < 0.45);
  assert.equal(to(120, true), false);
  assert.equal(table.position.y, 0.45);
  to(null, true);
  assert.equal(table.position.y, 0.45);
  to(45, true);
  assert.equal(table.position.y, 0.25);
});
test('desk sends a single button press, rejects stale input and stays local without assignments', async () => {
  const calls = [];
  let finish;
  const panel = Object.assign(Object.create(DeskPanel.prototype), {
    dialog: { open: true },
    room,
    paint() {},
    message: {},
    card: {
      local: {},
      cfg: setup(),
      sync() {},
      ha: {
        states: {},
        callService: (...args) =>
          new Promise((r) => {
            finish = r;
            calls.push(args);
          }),
      },
    },
  });
  const c = panel.card;
  await panel.press('desk_stand');
  assert.equal(deskStatus(c, room).height, 110);
  c.cfg = setup({ desk_sit: 'button.lower' });
  await panel.press('desk_sit');
  c.ha.states['button.lower'] = { entity_id: 'button.lower', state: 'unavailable' };
  await panel.press('desk_sit');
  c.ha.states['button.lower'].state = 'unknown';
  c.ha.connected = false;
  await panel.press('desk_sit');
  c.ha.connected = true;
  await panel.press('desk_stand');
  assert.deepEqual(calls, []);
  const p = panel.press('desk_sit');
  await panel.press('desk_sit');
  assert.deepEqual(calls, [['button', 'press', { entity_id: 'button.lower' }]]);
  finish();
  await p;
  assert.equal(deskStatus(c, room).height, null);
  panel.dialog.open = false;
  await panel.press('desk_sit');
  assert.equal(calls.length, 1);
});
