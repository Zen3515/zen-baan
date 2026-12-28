import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as T from 'three';
import {
  rulesFor,
  normalize,
  connect,
  collisions,
  paired,
  motionValue,
  controlAllowed,
} from '../frontend/animations.js';
import { createPlayer } from '../frontend/player.js';

const gate = {
  floor: 'main',
  id: 'gate',
  clip: 'Open',
  reverse_clip: 'Close',
  entity: 'cover.test',
};
const clips = [
  { name: 'Open', nodes: [{ index: 2 }] },
  { name: 'Close', nodes: [{ index: 2 }] },
  { name: 'Drive', nodes: [{ index: 4 }] },
  { name: 'Both', nodes: [{ index: 2 }, { index: 4 }] },
];
test('legacy settings migrate and explicit empty list removes bindings', () => {
  const home = {
    floors: [{ id: 'main', gate: { clip: 'Open', seconds: 4 }, vehicle: { clip: 'Drive' } }],
  };
  const cfg = { entities: { gate: 'cover.entrance', vehicle: 'person.test' } };
  const [g, v] = connect(home, cfg);
  assert.equal(g.entity, 'cover.entrance');
  assert.equal(g.mode, 'position');
  assert.equal(v.mode, 'presence');
  assert.equal(home.floors[0].bindings[0].seconds, 4);
  assert.deepEqual(rulesFor(home, { ...cfg, animations: [] }), []);
  assert.throws(() => rulesFor(home, { animations: [gate, gate] }));
  assert.throws(() => rulesFor(home, { animations: [{ ...gate, floor: 'missing' }] }));
});
test('control is opt-in, cannot be enabled for sensors or without sync', () => {
  assert.equal(normalize(gate).control, false);
  assert.ok(controlAllowed('input_boolean.test'));
  assert.throws(() => normalize({ ...gate, control: true, sync: false }));
  assert.throws(() => normalize({ ...gate, control: true, entity: 'binary_sensor.door' }));
  assert.throws(() => normalize({ ...gate, mode: 'match' }));
  assert.throws(() => normalize({ ...gate, speed: 0 }));
});
test('position, exact state, loop and presence trigger handling', () => {
  assert.equal(
    motionValue(normalize(gate), { state: 'closing', attributes: { current_position: 63 } }),
    0.63,
  );
  assert.equal(motionValue({ mode: 'position' }, { state: '27.5' }), 0.275);
  for (const state of ['opening', 'closing'])
    assert.equal(motionValue(normalize(gate), { state }), null);
  assert.equal(motionValue({ mode: 'match', on_state: 'cleaning' }, { state: 'cleaning' }), 1);
  assert.equal(motionValue({ mode: 'match', on_state: 'cleaning' }, { state: 'docked' }), 0);
  assert.equal(motionValue({ mode: 'loop' }, { state: 'on' }), 1);
  assert.equal(motionValue({ mode: 'presence' }, { state: 'home' }), 0);
  assert.equal(motionValue({ mode: 'presence' }, { state: 'not_home' }), 1);
  assert.equal(motionValue({ mode: 'binary' }, { state: 'unknown' }), null);
});
test('gate and vehicle can run independently, combined clips conflict', () => {
  const vehicle = { id: 'vehicle', floor: 'main', clip: 'Drive' };
  paired(clips, gate);
  assert.throws(() => paired(clips, { ...gate, reverse_clip: 'Drive' }));
  assert.deepEqual(collisions(clips, gate, [vehicle]), []);
  assert.deepEqual(collisions(clips, { floor: 'main', id: 'x', clip: 'Both' }, [gate, vehicle]), [
    gate,
    vehicle,
  ]);
  assert.deepEqual(
    collisions(clips, { floor: 'second', id: 'x', clip: 'Both' }, [gate, vehicle]),
    [],
  );
});
function playerFixture(overrides = {}) {
  const root = new T.Group();
  const leaf = new T.Group();
  leaf.name = 'Leaf';
  root.add(leaf);
  const clip = (name, xs) =>
    new T.AnimationClip(name, 2, [new T.NumberKeyframeTrack('Leaf.position[x]', [0, 1, 2], xs)]);
  const tracks = [clip('Open', [0, 5, 10]), clip('Close', [10, 8, 0])];
  const r = { ...normalize(gate), key: 'gate', ...overrides };
  return { leaf, player: createPlayer(root, tracks, [r]), root, tracks, r };
}
test('Three.js samples a distinct return track, speed, re-open and final pose', () => {
  const { player, leaf } = playerFixture({ speed: 2 });
  const set = (gate, dt) => player.update({ gate }, dt, false, false);
  set(0, 0);
  assert.equal(set(1, 0.5), true);
  assert.equal(leaf.position.x, 5);
  set(1, 0.5);
  assert.equal(leaf.position.x, 10);
  set(0, 0.5);
  assert.equal(leaf.position.x, 8);
  set(0, 0.5);
  assert.equal(leaf.position.x, 0);
  set(1, 1);
  assert.equal(leaf.position.x, 10);
  set(null, 1);
  assert.equal(leaf.position.x, 10);
  player.dispose();
});
test('reverse fallback, scrub at endpoints, loop while on and detect conflicting tracks', () => {
  const { player, leaf, root, tracks, r } = playerFixture({ reverse_clip: undefined });
  player.update({ gate: 1 }, 1, false, false);
  player.update({ gate: 0 }, 1, false, false);
  assert.equal(leaf.position.x, 5);
  player.dispose();
  const preview = createPlayer(root, tracks, []);
  preview.previewAt('Open', 1);
  assert.equal(leaf.position.x, 10);
  preview.previewAt('Close', 0.5);
  assert.equal(leaf.position.x, 8);
  preview.previewAt('Open', 0.3);
  assert.equal(leaf.position.x, 3);
  preview.dispose();
  const loop = createPlayer(root, tracks, [{ ...r, mode: 'loop' }]);
  assert.equal(loop.update({ gate: 1 }, 0.5, false, false), true);
  assert.equal(leaf.position.x, 2.5);
  assert.equal(loop.update({ gate: 0 }, 0.5, false, false), false);
  assert.equal(leaf.position.x, 0);
  loop.dispose();
  assert.throws(() => createPlayer(root, tracks, [r, { ...r, key: 'vehicle' }]), /Overlapping/);
});

test('ambient clip repeats without an entity, yields to controls and rests when hidden', () => {
  const { root, leaf, player: unused, tracks, r } = playerFixture();
  unused.dispose();
  const player = createPlayer(root, tracks, [], ['Open', 'Open', 'NotThere']);
  const state = {};
  assert.equal(player.update(state, 0.5, false, false), true);
  assert.equal(leaf.position.x, 2.5);
  assert.equal(player.update(state, 1, false, true), false);
  assert.equal(player.update(state, 1, false, false, undefined, false), false);
  assert.equal(leaf.position.x, 2.5);
  assert.equal(player.update(state, 1.75, false, false), true);
  assert.equal(leaf.position.x, 1.25);
  assert.deepEqual(state, {});
  player.dispose();
  const manual = createPlayer(root, tracks, [r], ['Open', 'Close']);
  assert.equal(manual.update({ gate: 1 }, 0.5, false, false), false);
  assert.equal(leaf.position.x, 10);
  manual.dispose();
});

test('a local entrance and independent sliding doors have no shared command', () => {
  const home = { floors: [{ id: 'main' }] };
  const doors = [
    { id: 'gate', floor: 'main', clip: 'Access', mode: 'position', sync: false },
    { id: 'glass', floor: 'main', clip: 'Slide', sync: false },
    { id: 'meeting', floor: 'main', clip: 'Hinge', entity: 'binary_sensor.meeting' },
  ];
  const rules = connect(home, { animations: doors });
  assert.deepEqual(
    home.floors[0].bindings.map((r) => r.key),
    ['gate', '@glass', '@meeting'],
  );
  assert.deepEqual(
    rules.map((r) => r.sync),
    [false, false, true],
  );
  assert.ok(rules.every((r) => !r.gate_switch && !r.gate_lock && !r.control));
  assert.equal(motionValue(rules[2], { state: 'on' }), 1);
  assert.equal(motionValue(rules[2], { state: 'off' }), 0);
  assert.equal(controlAllowed('lock.front'), false);
  assert.throws(() => normalize({ ...doors[2], gate_lock: 'lock.front' }));
});
