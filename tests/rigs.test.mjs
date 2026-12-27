import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { vehicleRigs } from '../frontend/vehicles.js';
import { createPlayer } from '../frontend/player.js';
import { vertexShader } from '../frontend/shading.js';

test('untagged scenes and legacy vehicles do not acquire fleet uniforms', () => {
  const scene = new T.Group();
  const bound = vehicleRigs(scene);
  assert.equal(bound.parts.size, 0);
  assert.deepEqual(bound.defines, {});
  bound.prepareFade(vertexShader);
  bound.update();
  assert.equal(scene.children.length, 0);
});

test('animated Away weight drives opacity, depth mask, shadow and visibility', () => {
  const root = new T.Group();
  const holder = new T.Group();
  holder.userData = { vehicle: true, wheelbase: 1.6, footprint: [0.5, 1.24] };
  const part = new T.Mesh(new T.BoxGeometry(), new T.MeshBasicMaterial());
  part.morphTargetDictionary = { Away: 0 };
  part.morphTargetInfluences = [0];
  holder.add(part);
  root.add(holder);
  const rigs = vehicleRigs(root);
  rigs.prepareFade(vertexShader);
  for (const p of [0, 0.4, 0.95, 1, 0.5, 0]) {
    part.morphTargetInfluences[0] = p;
    rigs.update();
    assert.equal(rigs.parts.get(part).alpha.value, 1 - p);
    assert.equal(rigs.uniforms.rigShapes.value[0].w, 1 - p);
    assert.equal(holder.visible, p < 1);
    assert.equal(part.children[0].visible, p > 0 && p < 1);
  }
});

const dir = process.env.ZEN_BAAN_FLEET;
test('independent vehicle clip pairs and shared-gate sequences', { skip: !dir }, async () => {
  const fleet = JSON.parse(await readFile(join(dir, 'house.json'), 'utf8')).floors[0].vehicles;
  assert.ok(fleet.length >= 5);
  const raw = await readFile(join(dir, 'ground.glb'));
  const { scene, animations } = await new GLTFLoader().parseAsync(
    raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length),
    '',
  );
  const rigs = vehicleRigs(scene);
  assert.equal(rigs.defines.RIG_COUNT, fleet.length);
  for (const v of fleet) assert.equal(scene.getObjectByName(v.node)?.userData.vehicle, true);
  assert.equal(scene.getObjectByName('Approach'), undefined);
  assert.equal(rigs.lamps.size, 2 * fleet.length);
  assert.equal(rigs.defines.VEHICLE_LIGHTS, 1);
  rigs.prepareFade(vertexShader);
  const tags = [...new Set(rigs.parts.values())];
  assert.equal(animations.length, 4 + 4 * fleet.length);
  const rules = tags.map(({ node }, i) => ({
    key: '@' + i,
    clip: node.name + '_Drive_Out',
    reverse_clip: node.name + (node.name === 'SUV' ? '_Reverse_In' : '_Drive_In'),
    mode: 'presence',
    speed: 1,
  }));
  rules.push({
    id: 'gate',
    sync: true,
    entity: 'sensor.gate_position',
    key: 'gate',
    clip: 'Gate_Open',
    reverse_clip: 'Gate_Close',
    mode: 'position',
    speed: 1,
  });
  const player = createPlayer(scene, animations, rules);
  const state = { gate: 1 };
  function sync() {
    player.update(state, 0.03, true, false);
    rigs.update();
  }
  sync();
  assert.ok(scene.getObjectByName('Gate').position.x < -2.5);
  const panel = scene.getObjectByName('Gate');
  const open = panel.position.x;
  state.gate = 0;
  sync();
  const closed = panel.position.x;
  // Verify the real gate panel's displacement in both directions, including
  // the acceleration and deceleration baked into each source animation.
  for (const sign of [1, -1]) {
    for (let i = 0; i <= 100; i++) {
      const fraction = (sign > 0 ? i : 100 - i) / 100;
      state.gate = fraction;
      sync();
      assert.ok(Math.abs((panel.position.x - closed) / (open - closed) - fraction) < 0.0001);
    }
  }
  state.gate = 1;
  sync();
  for (const tag of tags) {
    assert.equal(tag.beams.x, 0);
    assert.deepEqual(tag.lights.map((l) => l.kind).sort(), [2, 3]);
    assert.ok(tag.lights.every((l) => !l.mesh.visible && l.glow.opacity === 0));
  }
  for (let i = 0; i < tags.length; i++) {
    const { node, alpha } = tags[i];
    let count = 0;
    for (let frame = 1; frame <= 200; frame++) {
      state['@' + i] = frame / 200;
      sync();
      if (frame >= 10) {
        assert.ok(Math.abs(tags[i].beams.x - alpha.value) < 0.0001);
        for (const lamp of tags[i].lights) {
          assert.ok(Math.abs(lamp.alpha.value - alpha.value) < 0.0001);
          assert.equal(lamp.glow.opacity > 0, alpha.value > 0);
          assert.equal(lamp.mesh.visible, alpha.value > 0.0001);
        }
        for (const idle of tags.filter((t) => t.node !== node)) assert.equal(idle.beams.x, 0);
      }
      if (alpha.value > 0 && alpha.value < 1) {
        assert.ok(node.position.z > 8.07);
        count++;
      }
    }
    assert.ok(count > 6);
    assert.equal(node.visible, false);
    assert.equal(tags.filter((r) => r.node.visible).length, fleet.length - 1 - i);
  }
  for (let i = tags.length - 1; i >= 0; i--) {
    state['@' + i] = 0;
    sync();
    assert.equal(tags[i].node.visible, true);
    assert.equal(tags[i].beams.x, 0);
  }
  player.dispose();
  const preview = createPlayer(scene, animations, []);
  for (const [clip, end] of [
    ['All_Departures', 0],
    ['All_Returns', fleet.length],
  ]) {
    preview.previewAt(clip, 1);
    rigs.update();
    assert.equal(tags.filter((r) => r.node.visible).length, end);
    assert.equal(scene.getObjectByName('Gate').position.x, 0);
  }
  preview.dispose();
});
