import * as T from 'three';
import { floorLights } from './model.js';
import { vehicleRigs } from './vehicles.js';
import { vertexShader, fragmentShader } from './shading.js';

// Ordinary GLBs retain their own textures and physically based materials.
export function standard(scene, floor) {
  const fill = new T.HemisphereLight(0xfff8ec, 0xd9cabe);
  const sun = new T.DirectionalLight(0xffedcd);
  sun.position.set(-4, 8, -3);
  scene.add(fill, sun);
  const points = floorLights(floor)
    .filter((z) => z.at)
    .map((z) => {
      const lamp = new T.PointLight(z.color || 0xffbd7b, 0, z.radius || 4);
      lamp.position.fromArray(z.at);
      lamp.position.y += floor.elevation;
      scene.add(lamp);
      return [lamp, z];
    });
  return (sky, state) => {
    fill.intensity = 1.7 * sky.x + 0.84 * sky.y + 0.33 * sky.z;
    fill.color.setRGB(1 - 0.62 * sky.z, 0.95 - 0.37 * sky.z, 0.88 + 0.12 * sky.z);
    sun.intensity = 2.1 * sky.x + 1.1 * sky.y + 0.14 * sky.z;
    for (const [lamp, zone] of points) {
      lamp.intensity = (state[zone.id] || 0) * (zone.intensity || 6);
      if (zone.rgb) lamp.color.set(state[':rgb:' + zone.id] ?? zone.color ?? '#ffffff');
    }
  };
}

// Compile only finite numeric constants, never user-supplied GLSL.
function num(n) {
  if (!Number.isFinite(n) || Math.abs(n) > 1e6) throw new Error('Invalid baked light coordinate.');
  return n.toFixed(5);
}
function samples(lights) {
  return lights.map(
    ([x, y, z, r, gain = 1]) =>
      `${num(gain)}*spot(vec3(${num(x)},${num(y)},${num(z)})-pos,n,${num(r)})`,
  );
}
function lighting(zones) {
  return zones
    .map((zone, i) => {
      const lights =
        zone.spots || (zone.at ? [[...zone.at, zone.radius || 2.5, zone.intensity ?? 1]] : []);
      // Keep room lighting out of the shaft, particularly the ceiling
      // light of any room beneath the stairs. Only the owning circuit
      // lights the treads and rails. Its ordinary spots still light the hall.
      const add = (condition, sum) =>
        `if(power[${i}]>0.0 && ${condition}) { float lum=power[${i}]*(${sum}); lamps+=lum; fixtureLight+=tint[${i}]*lum; }`;
      const flight = zone.flight
        ? add(`flightId==${num(i + 1)}`, samples(zone.flight.spots).join('+'))
        : '';
      if (!lights.length && !zone.strip) return flight;
      const terms = samples(lights);
      if (zone.strip) {
        const [x, z, x1, z1, gain] = zone.strip;
        terms.push(
          `${num(gain)}*(.13+.47*exp(-3.4*abs(rect(pos.xz-vec2(${num((x + x1) / 2)},${num((z + z1) / 2)}),vec2(${num((x1 - x) / 2)},${num((z1 - z) / 2)})))))*(.72+.28*max(0.,n.y))`,
        );
      }
      // Fade floor lighting below the floating frame to avoid lighting the mattress through it.
      const fade = zone.floor_fade;
      const sum =
        Number.isFinite(fade) && fade > 0.015
          ? `(${terms.join('+')})*(1.0-smoothstep(0.015,${num(fade)},pos.y))`
          : terms.join('+');

      const inside = (zone.bounds || [])
        .map(
          ([x, z, x1, z1]) =>
            `(pos.x>=${num(x)} && pos.z>=${num(z)} && pos.x<${num(x1)} && pos.z<${num(z1)})`,
        )
        .join('||');
      return flight + add(inside ? 'flightId==0.0 && (' + inside + ')' : 'flightId==0.0', sum);
    })
    .join('\n');
}

// Optional studio profile for the baked vertex sunlight + floor irradiance format.
export function studio(root, floor, sky, atlas) {
  const { bake, vehicle } = floor;
  const zones = floorLights(floor);
  const flights = new Map();
  zones.forEach((zone, i) => {
    if (zone.flight) root.getObjectByName(zone.flight.node)?.traverse((o) => flights.set(o, i + 1));
  });
  const car = vehicle?.node && root.getObjectByName(vehicle.node);
  const power = new Float32Array(Math.max(1, zones.length));
  const tint = zones.length
    ? zones.map((z) =>
        z.color ? new T.Color(z.color).multiplyScalar(1.25) : new T.Color(1.34, 0.742, 0.32),
      )
    : [new T.Color()];
  const rigs = vehicleRigs(root);
  const position = new T.Vector4();
  const moving = { value: 0 };
  const uniforms = {
    ...rigs.uniforms,
    floorY: { value: floor.elevation },
    sky: { value: sky },
    power: { value: power },
    tint: { value: tint },
    atlas: { value: atlas },
    atlasUV: { value: new T.Vector4(...bake.uv) },
    atlasEdge: { value: bake.edge ?? 1e5 },
    vehicle: { value: position },
    movement: moving,
  };
  const defines = { ...rigs.defines, ZONE_COUNT: power.length };
  if (car) defines.VEHICLE = 1;
  if (bake.warm_wood) defines.WARM_WOOD = 1;
  const fragment = fragmentShader.replace('/* LIGHTS */', lighting(zones));
  const materials = new Map();
  const emissions = zones.map(() => ({ value: new T.Color(0) }));
  root.traverse((o) => {
    if (!o.isMesh) return;
    const original = o.material;
    let parent = o,
      kind = 0;
    while (parent) {
      if (parent.name === vehicle?.head) {
        kind = 2;
        break;
      }
      if (parent.name === vehicle?.tail) {
        kind = 3;
        break;
      }
      if (parent === car || parent.name === floor.gate?.node) {
        kind = 1;
        break;
      }
      if (parent.name === vehicle?.road) {
        kind = 4;
        break;
      }
      parent = parent.parent;
    }
    const rig = rigs.parts.get(o);
    const emitter = rigs.lamps.get(o);
    if (emitter) kind = emitter.kind;
    else if (rig && (!kind || rigs.defines.VEHICLE_LIGHTS)) kind = 1;
    const flightId = flights.get(o) || 0;
    const name = rig ? original.name.replace(/_auto$/, '') : original.name,
      key = original.uuid + ':' + kind + ':' + (rig?.index ?? '') + ':' + flightId;
    if (!materials.has(key)) {
      const [grain, gloss] = bake.finish?.[name] || [0, original.transparent ? 0.34 : 0];
      materials.set(
        key,
        new T.ShaderMaterial({
          name,
          vertexShader,
          fragmentShader: fragment,
          defines,
          side: T.DoubleSide,
          transparent: original.transparent,
          depthWrite: !!rig || !original.transparent,
          uniforms: {
            ...uniforms,
            paint: { value: original.color.clone() },
            litGlass: emissions[zones.findIndex((z) => z.emitter && z.emitter === name)] ?? {
              value: new T.Color(0),
            },
            grain: { value: grain },
            gloss: { value: gloss },
            kind: { value: kind },
            flightId: { value: flightId },
            opacity: emitter?.alpha ?? rig?.alpha ?? { value: original.opacity },
          },
        }),
      );
    }
    original.dispose();
    o.material = materials.get(key);
    o.material.defaultAttributeValues = { color: [1, 1, 1, 1], _sun: [1] };
    o.material.forceSinglePass = true;
  });
  rigs.prepareFade(vertexShader);
  return (_, state) => {
    rigs.update(sky);
    zones.forEach((z, i) => {
      power[i] = state[z.id] || 0;
      if (z.rgb) tint[i].set(state[':rgb:' + z.id] ?? z.color ?? '#ffffff').multiplyScalar(1.35);
      if (z.emitter) {
        const glow = emissions[i].value;
        if (z.rgb) glow.copy(tint[i]).multiplyScalar(1.6);
        else glow.setRGB(1.65, 1.02, 0.44);
        glow.multiplyScalar(power[i]);
      }
    });
    if (car) {
      position.set(
        car.position.x,
        car.position.z,
        Math.sin(car.rotation.y),
        Math.cos(car.rotation.y),
      );
      moving.value = state.vehicle > 0 && state.vehicle < 1 && car.visible ? 1 : 0;
    }
  };
}

export function contactShadow(scene, [x, y, z, w, d]) {
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { extent: { value: new T.Vector2(w, d) } },
    vertexShader:
      'varying vec2 point;void main(){point=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 point;uniform vec2 extent;
    void main(){float d=length(max(abs(point)-extent*.5,0.));
      gl_FragColor=vec4(.024,.015,.008,.12*exp(-d*6.)+.13*exp(-d*22.));
      #include <colorspace_fragment>
    }`,
  });
  const plane = new T.Mesh(new T.PlaneGeometry(w + 2, d + 2), mat);
  plane.rotation.x = -Math.PI / 2;
  plane.position.set(x, y, z);
  scene.add(plane);
}
