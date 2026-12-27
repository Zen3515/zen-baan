import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as T from 'three';
import { gateTimeout, normalize, rulesFor } from '../frontend/animations.js';
import { createPlayer } from '../frontend/player.js';
import { travel } from '../frontend/model.js';

const base = {
  id: 'gate',
  floor: 'ground',
  clip: 'Slide',
  reverse_clip: 'Return',
  entity: 'sensor.rail',
};
const timing = { gate_open_seconds: 10, gate_close_seconds: 20 };
function fixture(options = {}) {
  const root = new T.Group();
  const gate = new T.Group();
  gate.name = 'Gate';
  root.add(gate);
  // Both source clips have strongly non-linear travel, in opposite directions.
  const clip = (name, xs) =>
    new T.AnimationClip(name, 2, [
      new T.VectorKeyframeTrack(
        'Gate.position',
        [0, 0.5, 1, 1.5, 2],
        xs.flatMap((x) => [x, 0, 0]),
      ),
    ]);
  const tracks = [clip('Slide', [0, 1, 5, 9, 10]), clip('Return', [10, 9, 5, 1, 0])];
  const player = createPlayer(root, tracks, [
    { ...normalize({ ...base, ...timing, ...options }), key: 'gate' },
  ]);
  function frame(time, reading, reduced = false) {
    const state = { gate: reading };
    const moving = player.update(state, 0.05, false, reduced, time);
    assert.ok(Math.abs(gate.position.x / 10 - state.gate) < 0.0001, 'distance matches percentage');
    return { pos: state.gate, moving };
  }
  return { frame, player, gate };
}
function near(p, target) {
  assert.ok(Math.abs(p - target) < 0.0001, String(p) + ' expected ' + target);
}
test('a percentage gate follows linear sensor segments with no lead or settling motion', () => {
  const { frame } = fixture({ speed: 4, gate_switch: 'switch.pulse' });
  frame(0, 0);
  assert.deepEqual(frame(90, 0), { pos: 0, moving: false });
  for (const [i, reading] of [0.2, 0.4, 0.6, 0.8, 1].entries()) {
    for (let j = 0; j < 8; j++) {
      const at = i * 2 + j / 4;
      const { pos } = frame(92 + at, reading);
      near(pos, at / 10);
      assert.ok(pos <= reading);
    }
  }
  assert.deepEqual(frame(102, 1), { pos: 1, moving: false });
  frame(120, 0.9);
  near(frame(121, 0.9).pos, 0.95);
  near(frame(122, 0.8).pos, 0.9);
  near(frame(123, 0.8).pos, 0.85);
  assert.deepEqual(frame(150, 0.8), { pos: 0.8, moving: false });
});
test('delayed reports stop at the last reading, with no rewind or invented endpoint', () => {
  const { frame } = fixture();
  frame(0, 0.35);
  near(frame(5, 0.55).pos, 0.35);
  near(frame(6, 0.55).pos, 0.45);
  assert.deepEqual(frame(20, 0.55), { pos: 0.55, moving: false });
  assert.deepEqual(frame(40, 0.55), { pos: 0.55, moving: false });
  near(frame(41, 0.65).pos, 0.55);
  near(frame(41.5, 0.65).pos, 0.6);
});
test('reversals start at the current pose, invalid readings hold and recovery resyncs', () => {
  const { frame } = fixture();
  frame(0, 0);
  frame(1, 0.4);
  near(frame(3, 0.1).pos, 0.2);
  near(frame(4, 0.1).pos, 0.15);
  const frozen = frame(5, null);
  near(frozen.pos, 0.15);
  assert.equal(frozen.moving, false);
  near(frame(10, null).pos, 0.15);
  assert.deepEqual(frame(11, 0.72), { pos: 0.72, moving: false });
});
test('manual speed also maps physical distance when adaptive smoothing is disabled', () => {
  const { frame } = fixture({ gate_smoothing: false });
  frame(0, 0);
  near(frame(1, 0.25).pos, 0.005);
  for (let i = 2; i < 60; i++) assert.ok(frame(i, 0.25).pos <= 0.25);
  near(frame(61, 0.25).pos, 0.25);
  near(frame(62, 0.77, true).pos, 0.77);
});
test('short final increments keep the learned speed of travel', () => {
  const { frame } = fixture({ gate_open_seconds: undefined, gate_close_seconds: undefined });
  frame(0, 0.55);
  frame(10, 0.75);
  frame(12, 0.95);
  near(frame(13, 0.95).pos, 0.85);
  near(frame(14, 1).pos, 0.95);
  near(frame(14.25, 1).pos, 0.975);
  assert.deepEqual(frame(14.6, 1), { pos: 1, moving: false });
});
test('external changes interpolate only to measured positions, learn cadence and honor reduced motion', () => {
  const { frame } = fixture({ gate_open_seconds: undefined, gate_close_seconds: undefined });
  frame(0, 0);
  frame(10, 0.2);
  frame(12, 0.4);
  near(frame(13, 0.4).pos, 0.3);
  near(frame(14, 0.6).pos, 0.4);
  near(frame(15, 0.6).pos, 0.5);
  assert.deepEqual(frame(21, 0.6), { pos: 0.6, moving: false });
  assert.deepEqual(frame(22, 0.8, true), { pos: 0.8, moving: false });
});
test('binary gate timing, explicit clip previews and two different travel times', () => {
  const { player, gate } = fixture({ entity: 'binary_sensor.gate', speed: 2 });
  const step = (gate, dt) => {
    const state = { gate };
    player.update(state, dt, false, false);
    near(state.gate, gate === 1 ? 0.25 : 0);
  };
  player.update({ gate: 0 }, 0, false, false);
  step(1, 2.5);
  near(gate.position.x, 2.5);
  step(0, 5);
  player.previewAt('Slide', 0.25, null, true);
  near(gate.position.x, 2.5);
  player.previewAt('Slide', 0.25);
  near(gate.position.x, 1);
  assert.deepEqual(travel(15, 10, 5, 20), { gate: 1, vehicle: 1 });
  assert.deepEqual(travel(25, 10, 5, 20), { gate: 0.5, vehicle: 1 });
  assert.deepEqual(travel(35, 10, 5, 20), { gate: 0, vehicle: 1 });
});
test('travel settings migrate from shorthand, validate values and preserve manual sensor timeouts', () => {
  const home = { floors: [{ id: 'ground', gate: { clip: 'Slide' } }] };
  const [rule] = rulesFor(home, {
    entities: { gate: base.entity, gate_switch: 'switch.pulse' },
    ...timing,
    gate_smoothing: false,
  });
  assert.equal(rule.gate_open_seconds, 10);
  assert.equal(rule.gate_close_seconds, 20);
  assert.equal(rule.gate_smoothing, false);
  assert.equal(rule.gate_timeout, 25);
  assert.equal(gateTimeout({ ...rule, gate_timeout: 35 }), 35);
  assert.equal(gateTimeout({}), 15);
  // Old values stay round-trippable but cannot block an unrelated position mapping.
  assert.equal(
    normalize({ ...base, gate_switch: 'switch.pulse', gate_timeout: 0 }).mode,
    'position',
  );
  for (const bad of [
    { gate_open_seconds: 0 },
    { gate_open_seconds: '20' },
    { gate_close_seconds: Infinity },
    { gate_close_seconds: 121 },
    { gate_smoothing: 1 },
    { id: 'vehicle', gate_smoothing: true },
  ])
    assert.throws(() => normalize({ ...base, ...bad }));
});
