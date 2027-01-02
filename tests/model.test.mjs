import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  config,
  manifest,
  quality,
  value,
  sky,
  lightAction,
  travel,
  getAsset,
  viewsFor,
  openingView,
} from '../frontend/model.js';

test('room alias overrides accept multiple languages and explicit removal of house defaults', () => {
  const room = { id: 'desk', name: 'Study', bounds: [0, 0, 3, 4], aliases: ['ห้องทำงาน'] };
  const model = () => manifest({ floors: [{ id: 'up', image: 'up.webp', rooms: [room] }] });
  assert.deepEqual(model().floors[0].rooms[0].aliases, ['ห้องทำงาน']);
  const setup = (names) => config({ house: 'home', room_aliases: { desk: names } });
  assert.deepEqual(setup(['Study room', 'ออฟฟิศ']).room_aliases.desk, ['Study room', 'ออฟฟิศ']);
  assert.deepEqual(setup([]).room_aliases.desk, []);
  for (const invalid of ['abc', 123, [true], ['  '], ['x'.repeat(65)], Array(13).fill('alias')]) {
    assert.throws(() => setup(invalid), /aliases/);
    room.aliases = invalid;
    assert.throws(model, /aliases/);
  }
});

test('Assist defaults to voice and respects independent per-card switches', () => {
  const home = { house: 'villa' };
  assert.equal(config(home).show_assist, true);
  assert.equal(config(home).assist_voice, true);
  assert.equal(config(home).assist_fallback, true);
  assert.equal(config({ ...home, assist_fallback: false }).assist_fallback, false);
  assert.throws(() => config({ ...home, assist_fallback: 'false' }), /assist_fallback/);
  assert.equal(config({ ...home, show_assist: false }).show_assist, false);
  const chat = config({ ...home, assist_voice: false });
  assert.equal(chat.show_assist, true);
  assert.equal(chat.assist_voice, false);
  assert.throws(() => config({ ...home, show_assist: 'false' }), /show_assist/);
  assert.throws(() => config({ ...home, assist_voice: 1 }), /assist_voice/);
});

test('opening views use the signed-in account ID, then the shared default and first floor', () => {
  const floors = [{ id: 'downstairs' }, { id: 'upstairs' }];
  const home = { floors };
  const views = [{ id: '@house' }, ...floors, { id: '@roof' }];
  const raw = {
    house: 'villa',
    default_floor: '@house',
    user_floors: { alex: 'upstairs', owner: '@roof', guest: 'downstairs', old: 'removed' },
  };
  const cfg = config(raw);
  for (const [user, expected] of [
    ['alex', 'upstairs'],
    ['guest', 'downstairs'],
    ['owner', '@roof'],
    ['old', '@house'],
    ['unassigned', '@house'],
    [undefined, '@house'],
  ])
    assert.equal(openingView(home, views, cfg, user), expected);
  assert.equal(openingView(home, views, config({ house: 'villa' }), 'alex'), 'downstairs');
  assert.equal(
    openingView(home, floors, { ...cfg, default_floor: 'upstairs' }, 'owner'),
    'upstairs',
  );
  assert.throws(() => openingView(home, floors, cfg, 'other'), /Unknown opening view/);
  for (const mapping of [
    null,
    [],
    'upstairs',
    { alex: 1 },
    { alex: '@invalid' },
    { constructor: 'upstairs' },
  ])
    assert.throws(() => config({ house: 'villa', user_floors: mapping }));
});

test('latch anchors require both finite positions and remain optional for older houses', () => {
  const read = (latch) =>
    manifest({ floors: [{ id: 'ground', model: 'site.glb', gate: { node: 'Gate', latch } }] });
  const closed = [1, 0, 0];
  const open = [1, 2, 0];
  assert.equal(read().floors[0].gate.latch, undefined);
  assert.deepEqual(read({ closed, open }).floors[0].gate.latch, { closed, open });
  for (const latch of [
    { open },
    { closed },
    { closed, open: [1, 2] },
    { closed: [1, NaN, 0], open },
  ])
    assert.throws(() => read(latch), /latch points/);
});

test('exterior views retain two real floors and point the gate along its map bearing', () => {
  const floors = [
    { id: 'ground', model: 'site.glb', zones: [{ id: 'lamp' }] },
    { id: 'upper', model: 'level.glb' },
  ];
  const camera = { target: [0, 2, 1], span: [12, 18] };
  const exterior = {
    model: 'skin.glb',
    front_bearing: 338,
    camera,
    roof: camera,
    windows: { Glass: ['lamp'] },
    controls: ['lamp'],
    solar: { node: 'PV', count: 18, watt_peak: 630 },
  };
  const home = manifest({ floors, exterior });
  const views = viewsFor(home);
  assert.equal(home.floors.length, 2);
  assert.deepEqual(
    views.map((v) => v.id),
    ['@house', 'ground', 'upper', '@roof'],
  );
  assert.equal(views[0].base, home.floors[0]);
  assert.deepEqual(
    views[0].zones.map((z) => z.id),
    ['lamp'],
  );
  assert.deepEqual(views[3].zones, []);
  assert.equal(views[3].base, views[0].base);
  assert.equal(views[3].camera.azimuth, 158);
  assert.equal(views[0].camera, camera);
  const plain = manifest({ floors });
  assert.equal(viewsFor(plain), plain.floors);
  const rejects = (patch) =>
    assert.throws(() => manifest({ floors, exterior: { ...exterior, ...patch } }));
  rejects({ front_bearing: 360 });
  rejects({ model: '../bad.glb' });
  rejects({ image: 'https://example.invalid/photo.png' });
  rejects({ windows: { Glass: ['missing'] } });
  rejects({ overlays: { missing: 'unused.webp' } });
  rejects({ roof: { ...camera, focus: [1, 2] } });
  rejects({ solar: { node: 'PV', count: -1 } });
  rejects({ solar: { node: 'PV', count: 18, watt_peak: -1 } });
  rejects({ controls: ['missing'] });
  rejects({ controls: ['lamp', 'lamp'] });
});

test('entity mappings are independent of house geometry', () => {
  const a = config({ house: 'villa', entities: { lounge: 'light.main' } });
  const b = config({ house: 'cabin', entities: { lounge: 'switch.deck' } });
  assert.notDeepEqual(a.entities, b.entities);
  assert.equal(a.quality, 'auto');
  for (const input of [
    { house: '../private' },
    { accent: 'blue' },
    { quality: 'high' },
    { blur: 30 },
    { entities: { lounge: 'cover.gate' } },
  ])
    assert.throws(() => config({ house: 'demo', ...input }));
});
test('asset requests stay within an HA API house folder', async () => {
  const routes = [];
  const hass = {
    callApiRaw: async (method, path) => {
      routes.push([method, path]);
      return { ok: true };
    },
  };
  await getAsset(hass, 'a', 'floor-1.glb');
  for (const name of [
    '../floor.glb',
    'script.js',
    'http://example.org/a.glb',
    'x%2fy.png',
    'other.json',
  ])
    await assert.rejects(getAsset(hass, 'a', name));
  assert.deepEqual(routes, [['GET', 'zen_baan/a/floor-1.glb']]);
});
test('multiple floors can have different renderers, one vehicle, and unique IDs', () => {
  const a = {
    id: 'a',
    model: 'site.glb',
    zones: [{ id: 'porch', at: [0, 1, 0] }],
    vehicle: { clip: 'Drive' },
  };
  const b = { id: 'b', image: 'floor-2.webp' };
  assert.equal(manifest({ floors: [a, b] }).floors[1].elevation, 3);
  for (const bad of [
    { vehicle: {} },
    { zones: a.zones },
    { zones: [{ id: 'gate' }] },
    { id: 'a' },
    { image: 'x.svg' },
    { gate: { seconds: -1 } },
  ])
    assert.throws(() => manifest({ floors: [a, { ...b, ...bad }] }));
});
test('auto GPU tiers, manual overrides and lack of WebGL', () => {
  const strong = { memory: 8, cores: 12, webgl: true };
  assert.equal(quality('auto', strong), 'ultra');
  assert.equal(quality('auto', { ...strong, mobile: true }), 'balanced');
  assert.equal(quality('auto', { ...strong, memory: 2 }), 'lite');
  assert.equal(quality('auto', { ...strong, saveData: true }), 'lite');
  assert.equal(quality('balanced', strong), 'balanced');
  assert.equal(quality('ultra', { webgl: false }), 'lite');
});
test('sun mode never overwrites light levels', () => {
  assert.equal(sky('auto', { attributes: { elevation: -16 } }), 'night');
  assert.equal(sky('auto', { attributes: { elevation: 4 } }), 'dusk');
  assert.equal(sky('auto', undefined), 'day');
  assert.equal(sky('day', { state: 'below_horizon' }), 'day');
  assert.equal(value('room', { state: 'on', attributes: { brightness: 180 } }), 180 / 255);
  assert.equal(value('room', { state: 'unavailable' }), null);
  assert.equal(value('gate', { state: 'opening', attributes: { current_position: 34 } }), 0.34);
  assert.equal(value('gate', { state: 'opening' }), null);
  assert.equal(value('vehicle', { entity_id: 'device_tracker.one', state: 'office' }), 1);
  assert.equal(value('vehicle', { state: 'home' }), 0);
  assert.equal(value('vehicle', { state: 'unknown' }), null);
});
test('only enabled light-like entities can produce an action', () => {
  for (const entity_id of ['light.kitchen', 'input_boolean.kitchen', 'switch.kitchen']) {
    assert.deepEqual(lightAction({ entity_id, state: 'off' }), [
      entity_id.split('.')[0],
      'turn_on',
      { entity_id },
    ]);
    assert.equal(lightAction({ entity_id, state: 'on' })[1], 'turn_off');
    assert.equal(lightAction({ entity_id, state: 'unavailable' }), null);
  }
  assert.equal(lightAction({ entity_id: 'cover.door', state: 'on' }), null);
  assert.equal(lightAction(undefined), null);
});
test('preview gate stays open for the entire vehicle movement', () => {
  assert.deepEqual(travel(0, 2, 6), { gate: 0, vehicle: 0 });
  assert.deepEqual(travel(10, 2, 6), { gate: 0, vehicle: 1 });
  for (let t = 0; t <= 10; t += 0.025) {
    const { gate, vehicle } = travel(t, 2, 6);
    if (vehicle > 0 && vehicle < 1) assert.equal(gate, 1);
  }
});

test('a missing house names the folder to create in the HA configuration directory', async () => {
  const hass = { callApiRaw: async () => ({ ok: false, status: 404 }) };
  await assert.rejects(
    getAsset(hass, 'cabin', 'house.json'),
    /\/config\/zen_baan\/cabin\/.*house\.json/,
  );
  await assert.rejects(getAsset(hass, 'cabin', 'ground.glb'), /ground\.glb.*404/);
});

test('house-specific indicator positions and detail cutaways stay in the model', () => {
  const room = {
    id: 'laundry',
    bounds: [0, 0, 3, 4],
    fixtures: { washer: [1, 0.8, 2] },
    fixture_hide: { washer: ['Upper shelf'] },
    air_devices: {
      tower: 'Tower',
      purifier: 'Purifier',
      indicators: { tower: [[0, 1, 0, 0.012]] },
    },
  };
  const model = () => manifest({ floors: [{ id: 'first', model: 'floor.glb', rooms: [room] }] });
  assert.deepEqual(model().floors[0].rooms[0].fixture_hide.washer, ['Upper shelf']);
  room.fixture_hide.washer = [''];
  assert.throws(model, /cutaway/);
  delete room.fixture_hide;
  room.air_devices.indicators.tower[0][3] = -1;
  assert.throws(model, /indicators/);
});
