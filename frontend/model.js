// Pure card configuration and state conversion. House data never selects an HA service.
import { deskKeys } from './desk.js';
import { validSpeeds } from './fan-speed.js';
import { sensorFields } from './vehicle-data.js';
export const assistDefaults = { show_assist: true, assist_voice: true, assist_fallback: true };
export const modes = ['auto', 'ultra', 'balanced', 'lite'];
export const skies = ['auto', 'day', 'dusk', 'night'];
export const clamp = (n, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
const id = /^(?!__proto__$|constructor$|prototype$)[a-zA-Z0-9_-]{1,64}$/;
const validAsset = /^[a-zA-Z0-9_-]{1,100}\.(glb|webp|png|jpe?g)$/;
const safeEntity = /^[a-z_]+\.[a-z0-9_]+$/;
export const pumpDomains = ['switch', 'input_boolean'];
const point = (v) => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);
function check(ok, message) {
  if (!ok) throw new Error(message);
}

export const maxAliases = 12;
export const aliasLength = 64;
function checkAliases(names) {
  check(
    Array.isArray(names) &&
      names.length <= maxAliases &&
      names.every(
        (name) => typeof name === 'string' && name.trim() && [...name].length <= aliasLength,
      ),
    'Use up to 12 room aliases of 1 to 64 characters each.',
  );
}

export function config(raw) {
  const cfg = {
    ...assistDefaults,
    quality: 'auto',
    lighting: 'auto',
    height: 'auto',
    controls: [],
    light_modes: {},
    user_floors: {},
    room_lights: {},
    room_aliases: {},
    fan_speeds: {},
    devices: {},
    cameras: {},
    tyres: {},
    vehicle_sensors: {},
    vehicle_names: {},
    sun_transition: 60,
    markers: 'show',
    blur: 10,
    accent: '#276356',
    entities: {},
    ...raw,
  };
  check(id.test(cfg.house || '') && typeof cfg.house === 'string', 'Enter a house folder name.');
  check(
    cfg.user_floors && typeof cfg.user_floors === 'object' && !Array.isArray(cfg.user_floors),
    'Use a user_floors mapping of Home Assistant user IDs to opening views.',
  );
  for (const [user, view] of Object.entries(cfg.user_floors))
    check(
      id.test(user) &&
        typeof view === 'string' &&
        (id.test(view) || view === '@house' || view === '@roof'),
      'Choose a valid user ID and opening view.',
    );
  check(
    modes.includes(cfg.quality) && skies.includes(cfg.lighting),
    'Unknown quality or lighting mode.',
  );
  check(/^#[0-9a-f]{6}$/i.test(cfg.accent), 'Use a six-digit hex accent color.');
  check(
    ['auto', 'fullscreen'].includes(cfg.height) ||
      (Number.isFinite(cfg.height) && cfg.height >= 320 && cfg.height <= 1600),
    'Use auto, fullscreen or 320–1600 px.',
  );
  check(Number.isFinite(cfg.blur) && cfg.blur >= 0 && cfg.blur <= 24, 'Blur must be 0–24 px.');
  check(
    cfg.entities && typeof cfg.entities === 'object' && !Array.isArray(cfg.entities),
    'Use an entity mapping.',
  );
  for (const [key, value] of Object.entries(cfg.entities)) {
    check(
      id.test(key) && typeof value === 'string' && safeEntity.test(value),
      'Invalid entity for ' + key,
    );
    if (key === 'gate_lock') check(value.startsWith('lock.'), 'Choose a lock for gate_lock.');
    else if (key === 'gate_latch_problem')
      check(value.startsWith('binary_sensor.'), 'Choose a binary sensor for gate_latch_problem.');
    else if (!['gate', 'vehicle', 'sun'].includes(key))
      check(
        /^(light|switch|input_boolean)\./.test(value),
        'Use a light, switch or input_boolean for ' + key,
      );
  }
  for (const key of Object.keys(assistDefaults))
    check(typeof cfg[key] === 'boolean', 'Use true or false for ' + key + '.');
  check(['show', 'focus'].includes(cfg.markers), 'Use show or focus for markers.');
  check(Array.isArray(cfg.controls), 'Expected a list of room controls.');
  for (const c of cfg.controls) {
    check(typeof c?.entity === 'string' && safeEntity.test(c.entity), 'Select a room entity.');
    check(
      Array.isArray(c.rooms) &&
        c.rooms.length &&
        c.rooms.every((k) => typeof k === 'string' && id.test(k)),
      'Choose at least one room.',
    );
    check(
      !c.action || actionsFor(c.entity).includes(c.action),
      'Unsupported action for ' + c.entity,
    );
    check(c.name == null || typeof c.name === 'string', 'Use a text name for each control.');
  }
  check(
    cfg.light_modes && typeof cfg.light_modes === 'object' && !Array.isArray(cfg.light_modes),
    'Use a light_modes mapping.',
  );
  for (const [key, entity] of Object.entries(cfg.light_modes))
    check(
      id.test(key) &&
        typeof entity === 'string' &&
        /^(switch|input_boolean|binary_sensor)\.[a-z0-9_]+$/.test(entity),
      'Invalid RGB mode entity.',
    );
  check(
    Number.isInteger(cfg.sun_transition) && cfg.sun_transition >= 0 && cfg.sun_transition <= 180,
    'Set the solar transition between 0 and 180 minutes.',
  );
  for (const key of ['sunrise_entity', 'sunset_entity'])
    if (cfg[key] != null)
      check(/^sensor\.[a-z0-9_]+$/.test(cfg[key]), 'Select a timestamp sensor.');
  check(
    cfg.cameras && typeof cfg.cameras === 'object' && !Array.isArray(cfg.cameras),
    'Expected camera lists by room.',
  );
  for (const [room, ids] of Object.entries(cfg.cameras)) {
    check(
      id.test(room) &&
        Array.isArray(ids) &&
        ids.every((entity) => typeof entity === 'string' && /^camera\.[a-z0-9_]+$/.test(entity)),
      'Select camera entities for each room.',
    );
  }
  for (const prop of [
    'room_lights',
    'room_aliases',
    'fan_speeds',
    'tyres',
    'vehicle_sensors',
    'devices',
    'vehicle_names',
  ]) {
    const mapping = cfg[prop];
    check(
      mapping && typeof mapping === 'object' && !Array.isArray(mapping),
      'Expected a mapping for ' + prop,
    );
    if (prop === 'room_aliases')
      check(Object.keys(mapping).length <= 256, 'Use aliases for up to 256 rooms.');
    for (const [key, fields] of Object.entries(mapping)) {
      check(id.test(key), 'Invalid mapping key.');
      if (prop === 'room_aliases') {
        checkAliases(fields);
        continue;
      }
      if (prop === 'fan_speeds') {
        check(
          validSpeeds(fields),
          'Choose at least two distinct whole fan speeds from 1 to 100 for ' + key + '.',
        );
        continue;
      }
      if (prop === 'vehicle_names') {
        check(
          typeof fields === 'string' && fields.trim().length > 0 && fields.length <= 64,
          'Use a vehicle name of 1 to 64 characters.',
        );
        continue;
      }
      if (prop === 'room_lights') {
        check(
          [fields]
            .flat()
            .every((v) => typeof v === 'string' && (id.test(v) || /^light\.[a-z0-9_]+$/.test(v))),
          'Select lights in the room.',
        );
        continue;
      }
      check(
        fields && typeof fields === 'object' && !Array.isArray(fields),
        'Expected a device mapping.',
      );
      for (const [name, entity] of Object.entries(fields)) {
        const domains =
          prop === 'vehicle_sensors'
            ? Object.hasOwn(sensorFields, name)
              ? ['sensor']
              : []
            : prop === 'tyres'
              ? Object.prototype.hasOwnProperty.call(wheels, name) ||
                Object.prototype.hasOwnProperty.call(bikeWheels, name)
                ? ['sensor']
                : []
              : ['tower_fan', 'purifier'].includes(name)
                ? ['fan', 'switch']
                : name === 'tower_swing'
                  ? ['switch']
                  : name === 'water_pump'
                    ? pumpDomains
                    : Object.hasOwn(deskKeys, name)
                      ? ['button', 'input_button']
                      : name === 'desk_height'
                        ? ['sensor']
                        : ['media_player', 'soundbar'].includes(name)
                          ? ['media_player']
                          : /^(washer|dishwasher)_(cycle|remaining)$/.test(name)
                            ? ['sensor']
                            : ['tv', 'stove', 'washer', 'dishwasher'].includes(name)
                              ? [
                                  'sensor',
                                  'binary_sensor',
                                  'switch',
                                  'input_boolean',
                                  ...(name === 'tv' ? ['media_player'] : []),
                                ]
                              : [];
        check(
          typeof entity === 'string' &&
            safeEntity.test(entity) &&
            domains.includes(entity.split('.')[0]),
          'Invalid entity for ' + key + ' · ' + name,
        );
      }
    }
  }
  for (const [room, fields] of Object.entries(cfg.devices)) {
    check(
      !airConflict(cfg, room, fields),
      'Select distinct entities for the tower fan, swing and purifier.',
    );
    const deskButtons = Object.keys(deskKeys)
      .map((k) => fields[k])
      .filter(Boolean);
    check(
      new Set(deskButtons).size === deskButtons.length,
      'Choose a distinct button for each desk action.',
    );
    if (fields.water_pump)
      check(
        !pumpConflict(cfg, room, fields.water_pump),
        'Choose a separate water pump switch or toggle helper for ' + room + '.',
      );
  }
  return cfg;
}

export function airConflict(cfg, room, fields) {
  const all = { ...cfg.devices, [room]: fields };
  for (const name of ['tower_fan', 'tower_swing', 'purifier']) {
    const id = fields[name];
    if (!id) continue;
    if (
      Object.entries(all).some(([r, map]) =>
        Object.entries(map).some(([k, value]) => value === id && (room !== r || k !== name)),
      ) ||
      Object.values(cfg.entities || {}).includes(id) ||
      Object.values(cfg.light_modes || {}).includes(id)
    )
      return true;
  }
  return false;
}

export function pumpDomain(id) {
  if (typeof id !== 'string' || !safeEntity.test(id)) return;
  const domain = id.split('.')[0];
  if (pumpDomains.includes(domain)) return domain;
}

// Keep pumps independent of light groups, other rooms and machines.
export function pumpConflict(cfg, room, id) {
  if (!id) return false;
  if (!pumpDomain(id)) return true;
  return (
    Object.entries(cfg.devices || {}).some(([key, fields]) =>
      Object.entries(fields || {}).some(
        ([name, value]) => value === id && (key !== room || name !== 'water_pump'),
      ),
    ) ||
    Object.values(cfg.entities || {}).includes(id) ||
    Object.values(cfg.light_modes || {}).includes(id) ||
    (cfg.controls || []).some((c) => c.entity === id) ||
    (cfg.animations || []).some((a) => a.entity === id || a.gate_switch === id)
  );
}

// Older house files without stove coordinates still support manual assignments.
export function stoveLocations(home) {
  const rooms = home.floors.flatMap((f) => f.rooms);
  const withStove = rooms.filter((room) => room.fixtures?.stove);
  return new Set((withStove.length ? withStove : rooms).map((room) => room.id));
}

export const wheels = { fl: 'Front left', fr: 'Front right', rl: 'Rear left', rr: 'Rear right' };
// Square occupied by the vehicle, with space for wheel callouts.
export const vehicleSize = (w, h) => Math.max(1, Math.min(w * (w < 620 ? 0.93 : 0.78), h * 0.94));
// Reserve space at both ends for three lines of motorcycle readings.
export const bikeSize = (w, h) => Math.min(vehicleSize(w, h), Math.max(84, (h - 205) / 0.635));
export const bikeWheels = { front: 'Front', rear: 'Rear' };
export function wheelsFor(v) {
  return v?.wheels === 2 || (v?.wheels == null && /motorbike|motorcycle|scooter/i.test(v?.node))
    ? bikeWheels
    : wheels;
}
export function fleetFor(floor) {
  const fleet = [...(floor.vehicles || [])];
  if (floor.vehicle?.node && !fleet.some((v) => v.node === floor.vehicle.node))
    fleet.unshift(floor.vehicle);
  return fleet.filter((v) => v?.node && id.test(v.node));
}
export function vehicleLabel(floor, rule, cfg) {
  const v = fleetFor(floor).find(
    (v) =>
      v.clip === rule.clip ||
      v.reverse_clip === rule.clip ||
      rule.clip === v.node + '_Departure' ||
      rule.clip === v.node + '_Return',
  );
  const node = v?.node || (rule.id === 'vehicle' && floor.vehicle?.node);
  return node ? cfg.vehicle_names?.[node]?.trim() : undefined;
}

// One mapping per circuit, even when a staircase is visible on two floors.
export function floorLights(floor) {
  return floor.light_links?.length ? [...floor.zones, ...floor.light_links] : floor.zones;
}

export function manifest(data) {
  check(Array.isArray(data?.floors) && data.floors.length, 'The house needs at least one floor.');
  const roomIds = new Set();
  const ids = new Set(),
    zones = new Set([
      'gate',
      'gate_switch',
      'gate_lock',
      'gate_latch_problem',
      'vehicle',
      'sun',
      'sky',
    ]);
  let vehicles = 0;
  const floors = data.floors.map((raw, i) => {
    const f = { elevation: i * 3, scale: 1, zones: [], rooms: [], ...raw };
    check(
      typeof f.id === 'string' && id.test(f.id || '') && !ids.has(f.id),
      'Each floor needs a unique id.',
    );
    ids.add(f.id);
    check(f.model || f.image, 'Supply a GLB or image for ' + f.id);
    check(
      Number.isFinite(f.elevation) && Number.isFinite(f.scale) && f.scale > 0,
      'Invalid floor transform.',
    );
    check(Array.isArray(f.zones), 'Expected a list of zones.');
    check(Array.isArray(f.rooms), 'Expected a room list.');
    for (const r of f.rooms) {
      check(
        typeof r.id === 'string' && id.test(r.id) && !roomIds.has(r.id),
        'Each room needs a unique ID.',
      );
      roomIds.add(r.id);
      if (r.aliases !== undefined) checkAliases(r.aliases);
      if (r.focus != null)
        check(
          point(r.focus.target) &&
            Number.isFinite(r.focus.span) &&
            r.focus.span > 0 &&
            point(r.focus.direction) &&
            r.focus.direction[1] > 0,
          'Invalid focus camera for ' + r.id,
        );
      if (r.fixture_hide != null)
        check(
          typeof r.fixture_hide === 'object' &&
            !Array.isArray(r.fixture_hide) &&
            Object.entries(r.fixture_hide).every(
              ([kind, names]) =>
                ['stove', 'washer', 'dishwasher'].includes(kind) &&
                point(r.fixtures?.[kind]) &&
                Array.isArray(names) &&
                names.every((n) => typeof n === 'string' && n.trim().length),
            ),
          'Invalid fixture cutaway for ' + r.id,
        );
      const lift = r.desk_lift;
      if (lift != null)
        check(
          point(r.fixtures?.desk) &&
            typeof lift.node === 'string' &&
            lift.node.trim() &&
            [lift.seated_cm, lift.standing_cm, lift.units_per_meter].every(
              (v) => Number.isFinite(v) && v > 0,
            ) &&
            lift.standing_cm > lift.seated_cm,
          'Invalid desk lift for ' + r.id,
        );
      const indicators = r.air_devices?.indicators;
      if (indicators != null)
        check(
          typeof indicators === 'object' &&
            !Array.isArray(indicators) &&
            Object.entries(indicators).every(
              ([part, lamps]) =>
                ['tower', 'purifier'].includes(part) &&
                !!r.air_devices[part] &&
                Array.isArray(lamps) &&
                lamps.every(
                  (l) => Array.isArray(l) && l.length === 4 && l.every(Number.isFinite) && l[3] > 0,
                ),
            ),
          'Invalid device indicators for ' + r.id,
        );
      const b = r.bounds;
      check(
        Array.isArray(b) &&
          b.length === 4 &&
          b.every(Number.isFinite) &&
          b[0] < b[2] &&
          b[1] < b[3] &&
          (r.air_devices == null ||
            (['tower', 'purifier'].some((k) => r.air_devices[k]) &&
              ['tower', 'purifier'].every(
                (k) =>
                  r.air_devices[k] === undefined ||
                  (typeof r.air_devices[k] === 'string' && r.air_devices[k].trim()),
              ))) &&
          (r.water_pump == null || typeof r.water_pump === 'boolean') &&
          (!r.anchor || point(r.anchor)) &&
          (!r.fixtures || Object.values(r.fixtures).every(point)) &&
          (!r.surfaces ||
            Object.entries(r.surfaces).every(
              ([k, v]) =>
                ['tv', 'stove'].includes(k) &&
                point(r.fixtures?.[k]) &&
                point(v) &&
                v[0] > 0 &&
                v[1] > 0,
            )),
        'Invalid room bounds or anchor for ' + r.id,
      );
    }
    if (f.camera)
      check(
        point(f.camera.target) &&
          f.camera.span?.length === 2 &&
          f.camera.span.every((n) => Number.isFinite(n) && n > 0),
        'Invalid camera for ' + f.id,
      );
    if (f.gate?.latch != null)
      check(
        point(f.gate.latch.closed) && point(f.gate.latch.open),
        'Expected closed and open latch points for ' + f.id,
      );
    if (f.vehicle) vehicles++;
    for (const item of [f.gate, f.vehicle])
      if (item?.seconds !== undefined)
        check(
          Number.isFinite(item.seconds) && item.seconds > 0 && item.seconds <= 180,
          'Invalid clip duration.',
        );
    if (f.model)
      check(typeof f.model === 'string' && f.model.endsWith('.glb'), 'Expected a .glb model.');
    if (f.bake)
      check(
        f.bake.map && f.bake.uv?.length === 4 && f.bake.uv.every(Number.isFinite),
        'Invalid lighting map.',
      );
    if (f.image)
      check(typeof f.image === 'string' && !f.image.endsWith('.glb'), 'Expected a floor image.');
    const assets = [
      f.model,
      f.image,
      f.night,
      f.dusk,
      f.bake?.map,
      f.gate?.overlay,
      f.vehicle?.overlay,
      ...Object.values(f.vehicle?.away || {}),
      ...Object.values(f.gate?.open || {}),
      ...Object.values(f.gate?.open_away || {}),
    ];
    for (const room of f.rooms) {
      if (room.appliance_images == null) continue;
      check(
        typeof room.appliance_images === 'object' && !Array.isArray(room.appliance_images),
        'Expected appliance pictures by device.',
      );
      for (const [key, file] of Object.entries(room.appliance_images)) {
        check(
          ['stove', 'dishwasher', 'washer'].includes(key) &&
            typeof file === 'string' &&
            file.endsWith('.webp') &&
            validAsset.test(file),
          'Invalid appliance picture.',
        );
      }
    }
    for (const vehicle of fleetFor(f)) {
      const info = vehicle.inspection;
      if (!info) continue;
      check(
        !info.bounds ||
          (Array.isArray(info.bounds) &&
            info.bounds.length === 6 &&
            info.bounds.every(Number.isFinite)),
        'Invalid parked vehicle bounds.',
      );
      const validPoint = (xy) =>
        Array.isArray(xy) &&
        xy.length === 2 &&
        xy.every((v) => Number.isFinite(v) && v >= 0 && v <= 1);
      check(
        typeof info.image === 'string' &&
          info.image.endsWith('.webp') &&
          (!('engine' in info) || validPoint(info.engine)) &&
          Object.keys(wheelsFor(vehicle)).every((k) => validPoint(info.wheels?.[k])),
        'Invalid tyre image or wheel points.',
      );
      assets.push(info.image);
    }
    for (const z of f.zones) {
      check(
        typeof z.id === 'string' && id.test(z.id || '') && !zones.has(z.id),
        'Use unique zone IDs. Reserved IDs are gate, gate_switch, gate_lock, gate_latch_problem, vehicle, sky and sun.',
      );
      zones.add(z.id);
      if (z.flight != null)
        check(
          typeof z.flight.node === 'string' &&
            z.flight.node.trim() &&
            Array.isArray(z.flight.spots) &&
            z.flight.spots.length &&
            z.flight.spots.every(
              (s) =>
                Array.isArray(s) &&
                s.length === 5 &&
                s.every(Number.isFinite) &&
                s[3] > 0 &&
                s[4] >= 0,
            ),
          'Invalid stair lighting for ' + z.id,
        );
      check(!z.room || f.rooms.some((r) => r.id === z.room), 'Unknown room for ' + z.id);
      check(!z.at || point(z.at), 'Expected [x,y,z] at ' + z.id);
      check(
        !z.pin ||
          (z.pin.length === 2 && z.pin.every((v) => Number.isFinite(v) && v >= 0 && v <= 100)),
        'Invalid image pin.',
      );
      assets.push(z.overlay);
    }
    for (const path of assets)
      if (path) check(validAsset.test(path), 'Use simple asset filenames inside the house folder.');
    return f;
  });
  // The upper model contains another copy of the same steps. Translate the
  // light samples into its local coordinates without copying entity mappings.
  for (const [i, f] of floors.entries()) {
    const nodes = new Set();
    for (const { flight } of f.zones) {
      if (!flight) continue;
      check(!nodes.has(flight.node), 'Assign each stair node to one light.');
      nodes.add(flight.node);
    }
    if (f.light_links == null) continue;
    const below = floors[i - 1];
    check(Array.isArray(f.light_links), 'Expected a list of stair light links.');
    const seen = new Set();
    f.light_links = f.light_links.map((link) => {
      const source = below?.zones.find((z) => z.id === link?.id);
      check(
        source?.flight && !seen.has(link.id),
        'Use a distinct stair circuit from the floor below.',
      );
      seen.add(link.id);
      const { id, name, color, rgb, flight } = source;
      const { room, node, overlay } = link;
      check(
        typeof node === 'string' && node.trim() && !nodes.has(node),
        'Use a distinct arrival node for ' + id,
      );
      nodes.add(node);
      check(!room || f.rooms.some((r) => r.id === room), 'Unknown room for ' + id);
      check(!overlay || validAsset.test(overlay), 'Invalid stair overlay for ' + id);
      const offset = below.elevation - f.elevation;
      const spots = flight.spots.map(([x, y, z, r, g]) => [x, y + offset, z, r, g]);
      return { id, name, color, rgb, room, node, overlay, flight: { node, spots } };
    });
  }
  check(vehicles <= 1, 'One vehicle per house is supported.');
  const ext = data.exterior;
  if (ext) {
    if (ext.map)
      check(validAsset.test(ext.map) && !ext.map.endsWith('.glb'), 'Invalid exterior light map.');
    if (ext.roof?.focus)
      check(
        point(ext.roof.focus) && Number.isFinite(ext.roof.width) && ext.roof.width > 0,
        'Invalid roof focus.',
      );
    check(
      ext.model != null
        ? typeof ext.model === 'string' &&
            validAsset.test(ext.model) &&
            ext.model.endsWith('.glb') &&
            floors[0].model
        : ext.image && ext.roof?.image,
      'Supply an exterior model and ground model, or both exterior images.',
    );
    check(
      Number.isFinite(ext.front_bearing) && ext.front_bearing >= 0 && ext.front_bearing < 360,
      'Set the front bearing in degrees clockwise from north.',
    );
    check(
      Array.isArray(ext.hide || []) && (ext.hide || []).every((key) => typeof key === 'string'),
      'Invalid exterior object names.',
    );
    const circuits = new Set(floors.flatMap((f) => f.zones.map((zone) => zone.id)));
    if (ext.controls != null)
      check(
        Array.isArray(ext.controls) &&
          ext.controls.every((key) => circuits.has(key)) &&
          new Set(ext.controls).size === ext.controls.length,
        'Use distinct light circuit IDs for the house controls.',
      );
    for (const [name, keys] of Object.entries(ext.windows || {}))
      check(
        id.test(name) && Array.isArray(keys) && keys.every((key) => circuits.has(key)),
        'Invalid window light mapping.',
      );
    if (ext.solar)
      check(
        id.test(ext.solar.node || '') &&
          Number.isInteger(ext.solar.count) &&
          ext.solar.count > 0 &&
          (ext.solar.watt_peak == null ||
            (Number.isFinite(ext.solar.watt_peak) && ext.solar.watt_peak > 0)),
        'Invalid solar array.',
      );
    for (const camera of [ext.camera, ext.roof])
      check(
        point(camera?.target) &&
          Array.isArray(camera.span) &&
          camera.span.length === 2 &&
          camera.span.every((n) => Number.isFinite(n) && n > 0),
        'Invalid exterior camera.',
      );
    for (const name of exteriorImages(ext))
      check(validAsset.test(name) && !name.endsWith('.glb'), 'Invalid exterior image.');
    for (const view of [ext, ext.roof]) {
      for (const key of Object.keys(view.overlays || {}))
        check(circuits.has(key), 'Unknown exterior overlay.');
      if (view.panels)
        check(
          ['day', 'dusk', 'night'].every((sky) => view.panels[sky]),
          'Supply all three solar preview images.',
        );
    }
  }
  return { ...data, floors };
}

export function exteriorImages(ext) {
  return [ext, ext.roof]
    .flatMap((view) => [
      view.image,
      view.dusk,
      view.night,
      ...Object.values(view.variants || {}),
      ...Object.values(view.panels || {}),
      ...Object.values(view.overlays || {}),
    ])
    .filter(Boolean);
}

// Virtual views share the original model, animations and entity state. They
// never become a storey or a background for the upstairs cutaway.
export function viewsFor(home) {
  const base = home.floors[0],
    ext = home.exterior;
  if (!ext) return home.floors;
  const lights = home.floors.flatMap((f) => f.zones);
  const controls = (ext.controls || []).map((key) => {
    const { id, name } = lights.find((zone) => zone.id === key);
    // Exterior images have their own overlays. Never draw a cutaway overlay here.
    return { id, name };
  });
  const view = (roof) => {
    const data = roof ? ext.roof : ext;
    return {
      id: roof ? '@roof' : '@house',
      name: roof ? 'Roof' : 'House',
      exterior: ext,
      roofView: roof,
      // Only the outdoor vehicle is visible through the exterior shell.
      vehicles: roof ? [] : fleetFor(base).filter((v) => v.node === base.vehicle?.node),
      base,
      model: ext.model,
      camera: roof
        ? {
            target: data.target,
            span: data.span,
            elevation: 89.999,
            azimuth: (ext.front_bearing + 180) % 360,
          }
        : ext.camera,
      image: data.image,
      dusk: data.dusk,
      night: data.night,
      panels: data.panels,
      variants: data.variants,
      overlays: data.overlays,
      rooms: [],
      zones: roof ? [] : controls,
      bindings: roof ? [] : base.bindings || [],
    };
  };
  return [view(false), ...home.floors, view(true)];
}

// Resolve only at startup. A removed personal view falls back to the shared
// choice. The first physical floor is still the default for exterior models.
export function openingView(home, views, cfg, userId) {
  const personal = userId && cfg.user_floors?.[userId];
  if (personal && views.some((view) => view.id === personal)) return personal;
  const shared = cfg.default_floor ?? home.floors[0].id;
  check(
    views.some((view) => view.id === shared),
    'Unknown opening view.',
  );
  return shared;
}

export async function getAsset(hass, house, name, signal) {
  if (!id.test(house) || !(name === 'house.json' || validAsset.test(name)))
    throw new Error('Invalid asset name.');
  const res = await hass.callApiRaw(
    'GET',
    'zen_baan/' + house + '/' + name,
    undefined,
    undefined,
    signal,
  );
  if (res.status === 404 && name === 'house.json')
    throw new Error(
      'Create /config/zen_baan/' +
        house +
        '/ and put house.json and the floor files there. Then retry.',
    );
  if (!res.ok) throw new Error('Cannot read ' + house + '/' + name + ' (HTTP ' + res.status + ').');
  return res;
}

export function quality(requested, device) {
  if (requested === 'lite' || !device.webgl) return 'lite';
  if (requested !== 'auto') return requested;
  if (device.saveData || device.memory <= 2 || device.cores <= 2) return 'lite';
  return device.mobile || device.memory < 8 || device.cores < 8 ? 'balanced' : 'ultra';
}

export function sky(mode, sun) {
  if (mode !== 'auto') return mode;
  const elevation = sun?.attributes?.elevation;
  if (sun?.state === 'above_horizon') return 'day';
  if (sun?.state === 'below_horizon' && Number.isFinite(elevation))
    return elevation >= -6 ? 'dusk' : 'night';
  if (Number.isFinite(elevation)) return elevation > 6 ? 'day' : elevation >= -6 ? 'dusk' : 'night';
  return sun?.state === 'below_horizon' ? 'night' : 'day';
}

export function value(kind, entity) {
  if (!entity || ['unavailable', 'unknown', ''].includes(entity.state)) return null;
  const { state, attributes = {} } = entity;
  if (kind === 'gate') {
    const pos = attributes.current_position;
    if (Number.isFinite(pos)) return clamp(pos / 100);
    if (['open', 'on'].includes(state)) return 1;
    if (['closed', 'off'].includes(state)) return 0;
    return null;
  }
  if (kind === 'vehicle') {
    if (['home', 'on'].includes(state)) return 0;
    if (
      ['not_home', 'away', 'off'].includes(state) ||
      /^(person|device_tracker)\./.test(entity.entity_id || '')
    )
      return 1;
    return null;
  }
  if (state === 'off') return 0;
  if (state !== 'on') return null;
  return Number.isFinite(attributes.brightness) ? clamp(attributes.brightness / 255, 0.01) : 1;
}

export function travel(seconds, gateDuration, driveDuration, closeDuration = gateDuration) {
  const gate = Math.min(
    clamp(seconds / gateDuration),
    clamp((gateDuration + driveDuration + closeDuration - seconds) / closeDuration),
  );
  return { gate, vehicle: clamp((seconds - gateDuration) / driveDuration) };
}

export function lightAction(entity) {
  if (!entity || !['on', 'off'].includes(entity.state)) return null;
  const [domain] = entity.entity_id.split('.');
  if (!safeEntity.test(entity.entity_id) || !['light', 'switch', 'input_boolean'].includes(domain))
    return null;
  return [domain, entity.state === 'on' ? 'turn_off' : 'turn_on', { entity_id: entity.entity_id }];
}

// Only the dashboard configuration can bind services. The model provides geometry.
export function actionsFor(entity) {
  const domain = entity.split('.')[0];
  const action = {
    climate: 'climate',
    light: 'toggle',
    switch: 'toggle',
    input_boolean: 'toggle',
    fan: 'toggle',
    button: 'press',
    input_button: 'press',
    scene: 'activate',
  }[domain];
  return [...(typeof action === 'string' ? [action] : []), 'more-info', 'none'];
}

// HA supplies location-aware timestamps. Keep the countdown astronomical,
// even when the renderer starts warming the room ahead of the event.
export function solarSource(cfg, states) {
  const sun = states?.[cfg.entities?.sun || 'sun.sun'];
  if (!cfg.sunrise_entity && !cfg.sunset_entity) return sun;
  const valid = sun && !['unknown', 'unavailable'].includes(sun.state);
  const attributes = valid ? { ...sun.attributes } : {};
  for (const [key, id] of [
    ['next_rising', cfg.sunrise_entity],
    ['next_setting', cfg.sunset_entity],
  ]) {
    const stamp = states?.[id]?.state;
    if (id && Date.parse(stamp) > Date.now()) attributes[key] = stamp;
  }
  return { state: valid ? sun.state : undefined, attributes };
}

// Signed blend with night at -1, warm twilight at 0 and daylight at +1.
// A scalar keeps non-visual HA updates from invalidating the render cache.
export function solarLighting(mode, sun, minutes = 60, now = Date.now()) {
  const fallback = { sky: sky(mode, sun) };
  if (mode !== 'auto' || !minutes || !sun || ['unknown', 'unavailable'].includes(sun.state))
    return fallback;
  const a = sun.attributes || {};
  const rise = Date.parse(a.next_rising),
    set = Date.parse(a.next_setting);
  const span = minutes * 60000;
  const rising = rise > now && (!(set > now) || rise < set);
  const next = rising ? rise : set;
  let blend;
  // A client clock can cross the event a moment before HA rolls the timestamp.
  if (rise <= now && now - rise < 60000 && sun.state !== 'above_horizon') blend = 1;
  else if (set <= now && now - set < 60000 && sun.state !== 'below_horizon') blend = 0;
  else if (next > now && next - now <= span) {
    const t = (next - now) / span;
    blend = rising ? 1 - 2 * t : t;
  } else if (
    sun.state === 'below_horizon' &&
    Number.isFinite(a.elevation) &&
    (rise > now || set > now)
  ) {
    blend = clamp(a.elevation / 6, -1, 0);
  } else if (!sun.state && rise > now && set > now) {
    blend = rising ? -1 : 1;
  } else return fallback;
  // Advance at most once per 1% of the blend. Lite chooses its nearest poster.
  blend = Math.round(blend * 100) / 100;
  return { sky: blend <= -0.5 ? 'night' : blend >= 0.5 ? 'day' : 'dusk', ':solar': blend };
}

export function nextSolarEvent(sun, now = Date.now()) {
  if (!sun || ['unavailable', 'unknown'].includes(sun.state)) return null;
  const events = Object.entries({
    dawn: 'Dawn',
    rising: 'Sunrise',
    setting: 'Sunset',
    dusk: 'Dusk',
  })
    .map(([key, label]) => ({ label, time: Date.parse(sun.attributes?.['next_' + key]) }))
    .filter((e) => e.time > now)
    .sort((a, b) => a.time - b.time);
  if (!events.length) return null;
  const { time, label } = events[0];
  const left = Math.ceil((time - now) / 1000);
  const clock = [Math.floor(left / 3600), Math.floor(left / 60) % 60, left % 60]
    .map((t) => String(t).padStart(2, '0'))
    .join(':');
  // HA supplies the next event of each kind. Yesterday's counterpart
  // approximates the beginning of this phase only for the progress bar.
  const start = events[events.length - 1].time - 86400000;
  return { label, clock, progress: start < now ? clamp((now - start) / (time - start)) : 0 };
}
