import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as T from 'three';
import { floorLights, manifest } from '../frontend/model.js';
import { studio } from '../frontend/materials.js';

function house() {
  return {
    floors: [
      {
        id: 'first',
        model: 'first.glb',
        elevation: 1.25,
        zones: [
          {
            id: 'steps',
            name: 'Stairs',
            color: '#fff4e9',
            flight: { node: 'Flight', spots: [[1, 3, -2, 2, 1.5]] },
          },
        ],
      },
      {
        id: 'next',
        model: 'next.glb',
        elevation: 4,
        rooms: [{ id: 'hall', bounds: [0, -3, 3, 0] }],
        zones: [{ id: 'ceiling', room: 'hall', at: [1, 2, -2] }],
        light_links: [{ id: 'steps', node: 'Arrival', room: 'hall', overlay: 'arrival.webp' }],
      },
    ],
  };
}

test('both ends of a flight share one mapping and world-space illumination', () => {
  const data = house();
  const home = manifest(data);
  const [base, top] = home.floors;
  assert.deepEqual(
    home.floors.flatMap((f) => f.zones.map((z) => z.id)),
    ['steps', 'ceiling'],
  );
  const arrival = floorLights(top)[1];
  assert.equal(arrival.id, 'steps');
  assert.equal(arrival.name, base.zones[0].name);
  assert.equal(arrival.color, base.zones[0].color);
  assert.equal(arrival.room, 'hall');
  assert.equal(arrival.overlay, 'arrival.webp');
  assert.deepEqual(arrival.flight, { node: 'Arrival', spots: [[1, 0.25, -2, 2, 1.5]] });
  assert.deepEqual(manifest(home).floors, home.floors);
  assert.deepEqual(data, house());
});

test('malformed links cannot create new circuits, alias nodes or reference external assets', () => {
  for (const bad of [
    { id: 'missing' },
    { id: 'ceiling' },
    { node: '' },
    { room: 'missing' },
    { overlay: '../private.webp' },
  ]) {
    const data = house();
    Object.assign(data.floors[1].light_links[0], bad);
    assert.throws(() => manifest(data));
  }
  const data = house();
  const [base, top] = data.floors;
  top.light_links.push({ ...top.light_links[0] });
  assert.throws(() => manifest(data), /distinct stair circuit/);
  top.light_links.pop();
  base.zones.push({ ...base.zones[0], id: 'other' });
  assert.throws(() => manifest(data), /one light/);
  base.zones.pop();
  base.zones[0].flight.spots[0][3] = 0;
  assert.throws(() => manifest(data), /Invalid stair lighting/);
});

test('shared materials on a landing and on the stairs keep independent light receivers', () => {
  const floor = manifest(house()).floors[1];
  floor.bake = { uv: [0, 0, 1, 1] };
  const root = new T.Group(),
    arrival = new T.Group();
  arrival.name = 'Arrival';
  const tread = new T.Mesh(new T.BoxGeometry(), new T.MeshBasicMaterial());
  const landing = tread.clone();
  root.add(landing, arrival);
  arrival.add(tread);
  const update = studio(root, floor, new T.Vector3(0, 0, 1), null);
  assert.notEqual(tread.material, landing.material);
  assert.equal(tread.material.uniforms.flightId.value, 2);
  assert.equal(landing.material.uniforms.flightId.value, 0);
  update(null, { steps: 0.5, ceiling: 0 });
  assert.deepEqual([...tread.material.uniforms.power.value], [0, 0.5]);
  update(null, { steps: 0, ceiling: 1 });
  assert.deepEqual([...tread.material.uniforms.power.value], [1, 0]);
});
