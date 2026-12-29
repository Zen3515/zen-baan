import { clamp, value } from './model.js';

export const triggers = {
  position: 'Follow position',
  binary: 'On / off',
  presence: 'Away / home',
  match: 'Match a state',
  loop: 'Loop while on',
};
export const speeds = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4];
export const gateSettings = ['gate_open_seconds', 'gate_close_seconds', 'gate_smoothing'];
export const gateSeconds = (rule, closing) =>
  (closing ? rule.gate_close_seconds : null) ?? rule.gate_open_seconds;
export const gateTimeout = (rule) =>
  rule.gate_timeout ??
  Math.max(15, Math.ceil(Math.max(rule.gate_open_seconds || 0, rule.gate_close_seconds || 0)) + 5);
export const positionGate = (rule) =>
  rule.id === 'gate' &&
  rule.mode === 'position' &&
  rule.sync &&
  /^(sensor|cover)\./.test(rule.entity || '');
export const gateActuator = (rule) => rule.gate_lock || rule.gate_switch;
// The latch reports a fault independently of the contact and the actuator.
export function latchState(ha, id) {
  if (!id) return null;
  const state = ha.states[id]?.state;
  return ha.connected !== false && (state === 'on' || state === 'off') ? state : 'unavailable';
}
export const latchWarnings = {
  on: 'Gate latch not fully engaged',
  unavailable: 'Gate latch sensor unavailable',
};
export const motionKey = (id) => (['gate', 'vehicle'].includes(id) ? id : '@' + id);
export const controlAllowed = (entity) =>
  /^(cover|light|switch|fan|input_boolean)\.[a-z0-9_]+$/.test(entity || '');

export function normalize(rule) {
  const r = {
    mode: rule.id === 'gate' ? 'position' : rule.id === 'vehicle' ? 'presence' : 'binary',
    speed: 1,
    sync: true,
    control: false,
    ...rule,
  };
  if (
    typeof r.id !== 'string' ||
    !/^[\w-]{1,64}$/.test(r.id) ||
    !r.floor ||
    typeof r.clip !== 'string' ||
    !r.clip.trim()
  )
    throw Error('Choose a floor and animation clip.');
  if (r.entity && (typeof r.entity !== 'string' || !/^[a-z_]+\.[a-z0-9_]+$/.test(r.entity)))
    throw Error('Invalid animation entity.');
  if (!Object.prototype.hasOwnProperty.call(triggers, r.mode) || !speeds.includes(r.speed))
    throw Error('Choose a valid trigger and speed.');
  if (r.mode === 'match' && !r.on_state?.trim())
    throw Error('Specify the state that starts the animation.');
  if (r.reverse_clip && (r.clip === r.reverse_clip || r.mode === 'loop'))
    throw Error('Choose a different return clip or use reverse playback.');
  if (
    typeof r.sync !== 'boolean' ||
    typeof r.control !== 'boolean' ||
    (r.control && (!r.sync || !controlAllowed(r.entity)))
  )
    throw Error('Control requires a synchronized, controllable entity.');
  if (r.invert_position != null && (r.id !== 'gate' || typeof r.invert_position !== 'boolean'))
    throw Error('Use a checkbox for gate position inversion.');
  if (r.id === 'gate' && r.entity?.startsWith('sensor.') && r.mode === 'binary')
    r.mode = 'position';
  if (gateSettings.some((key) => r[key] != null)) {
    if (r.id !== 'gate' || !['binary', 'position'].includes(r.mode))
      throw Error('Gate timing requires a Gate mapping with Follow position or On / off.');
    for (const seconds of [r.gate_open_seconds, r.gate_close_seconds])
      if (seconds != null && (!Number.isFinite(seconds) || seconds < 0.5 || seconds > 120))
        throw Error('Use a full gate travel time of 0.5 to 120 seconds.');
    if (r.gate_smoothing != null && typeof r.gate_smoothing !== 'boolean')
      throw Error('Use a checkbox for gate smoothing.');
  }
  if (
    r.on_means_closed != null &&
    (r.id !== 'gate' ||
      !r.entity?.startsWith('binary_sensor.') ||
      !['binary', 'position'].includes(r.mode) ||
      typeof r.on_means_closed !== 'boolean')
  )
    throw Error('Use On means closed only for a binary gate sensor.');
  if (r.gate_latch_problem != null) {
    if (
      r.id !== 'gate' ||
      !r.sync ||
      !r.entity ||
      !['binary', 'position'].includes(r.mode) ||
      typeof r.gate_latch_problem !== 'string' ||
      !/^binary_sensor\.[a-z0-9_]+$/.test(r.gate_latch_problem) ||
      r.gate_latch_problem === r.entity
    )
      throw Error('Choose a separate binary latch problem sensor for a synchronized gate.');
  }
  if (r.gate_lock != null) {
    if (r.gate_switch != null) throw Error('Choose either a gate switch or an unlock-only lock.');
    if (
      r.id !== 'gate' ||
      !r.sync ||
      r.control ||
      !r.entity?.startsWith('binary_sensor.') ||
      typeof r.gate_lock !== 'string' ||
      !/^lock\.[a-z0-9_]+$/.test(r.gate_lock) ||
      !['binary', 'position'].includes(r.mode)
    )
      throw Error('Unlock only requires a synchronized binary gate sensor and one lock.');
  }
  if (r.gate_switch != null) {
    if (
      r.id !== 'gate' ||
      !r.sync ||
      r.control ||
      !/^(binary_sensor|sensor)\.[a-z0-9_]+$/.test(r.entity || '') ||
      !/^switch\.[a-z0-9_]+$/.test(r.gate_switch) ||
      !['binary', 'position'].includes(r.mode)
    )
      throw Error(
        'Choose a binary or percentage gate sensor and a separate switch with synchronization on.',
      );
  }
  if (gateActuator(r)) {
    if (
      !positionGate(r) &&
      (!Number.isFinite(gateTimeout(r)) || gateTimeout(r) < 3 || gateTimeout(r) > 180)
    )
      throw Error('Choose a gate sensor timeout of 3 to 180 seconds.');
  }
  return r;
}

// Card settings are authoritative once edited. Older houses retain the two built-in bindings.
export function rulesFor(home, cfg) {
  if (cfg.animations !== undefined) {
    if (!Array.isArray(cfg.animations)) throw Error('Animations must be a list.');
    if (cfg.entities?.gate_latch_problem)
      throw Error('Put gate_latch_problem on the gate mapping in animations.');
    if (
      cfg.entities?.gate_lock ||
      (cfg.entities?.gate_switch && cfg.animations.some((r) => r?.gate_lock))
    )
      throw Error(
        'With custom animations, keep the door sensor and unlock-only lock together on the gate mapping.',
      );
    const ids = new Set();
    return cfg.animations.map((raw) => {
      const rule = normalize(raw);
      if (!home.floors.some((f) => f.id === rule.floor))
        throw Error('Unknown animation floor ' + rule.floor);
      if (ids.has(rule.id)) throw Error('Animation IDs must be unique.');
      ids.add(rule.id);
      return rule;
    });
  }
  return home.floors.flatMap((f) =>
    ['gate', 'vehicle']
      .filter((id) => f[id]?.clip)
      .map((id) =>
        normalize({
          id,
          floor: f.id,
          name: id === 'vehicle' ? 'Vehicle' : 'Gate',
          clip: f[id].clip,
          ...(id === 'gate'
            ? Object.fromEntries(gateSettings.filter((k) => cfg[k] != null).map((k) => [k, cfg[k]]))
            : {}),
          ...(id === 'gate' && cfg.invert_position != null
            ? { invert_position: cfg.invert_position }
            : {}),
          ...(id === 'gate' && cfg.on_means_closed != null
            ? { on_means_closed: cfg.on_means_closed }
            : {}),
          ...(id === 'gate' && cfg.entities?.gate_latch_problem
            ? { gate_latch_problem: cfg.entities.gate_latch_problem }
            : {}),
          ...(id === 'gate' && gateActuator(cfg.entities || {})
            ? {
                ...(cfg.entities.gate_switch ? { gate_switch: cfg.entities.gate_switch } : {}),
                ...(cfg.entities.gate_lock ? { gate_lock: cfg.entities.gate_lock } : {}),
                gate_timeout: gateTimeout(cfg),
                mode: 'binary',
              }
            : {}),
          ...(cfg.entities?.[id] ? { entity: cfg.entities[id] } : {}),
        }),
      ),
  );
}

export function connect(home, cfg) {
  const rules = rulesFor(home, cfg);
  for (const f of home.floors) {
    f.bindings = rules
      .filter((r) => r.floor === f.id)
      .map((r) => ({
        ...r,
        key: motionKey(r.id),
        seconds: cfg.animations === undefined ? f[r.id]?.seconds : undefined,
      }));
    for (const role of ['gate', 'vehicle']) {
      const binding = f.bindings.find((r) => r.id === role);
      if (binding) f[role] = { ...f[role], clip: binding.clip };
    }
  }
  return rules;
}

export function motionValue(r, entity) {
  if (!entity || ['unknown', 'unavailable', ''].includes(entity.state)) return null;
  const state = entity.state;
  if (r.id === 'gate' && ['binary', 'position'].includes(r.mode)) {
    if (r.entity?.startsWith('binary_sensor.')) {
      if (state !== 'on' && state !== 'off') return null;
      return Number(state === (r.on_means_closed ? 'off' : 'on'));
    }
    if (r.entity?.startsWith('sensor.')) {
      const match = /^\s*(\d+(?:\.\d+)?)\s*%?\s*$/.exec(state);
      if (!match || Number(match[1]) > 100) return null;
      const percent = Number(match[1]);
      return (r.invert_position ? 100 - percent : percent) / 100;
    }
  }
  if (r.mode === 'presence') return value('vehicle', entity);
  if (r.mode === 'match') return Number(state === r.on_state);
  if (r.mode === 'position') {
    const p = entity.attributes?.current_position ?? entity.attributes?.percentage;
    if (Number.isFinite(p)) return clamp(p / 100);
    if (Number.isFinite(Number(state))) return clamp(Number(state) / 100);
    // A cover that reports direction alone has not supplied a new position.
    if (positionGate(r) && (state === 'opening' || state === 'closing')) return null;
  }
  if (['on', 'open', 'opening', 'playing', 'active', 'unlocked'].includes(state)) return 1;
  if (
    ['off', 'closed', 'closing', 'paused', 'idle', 'inactive', 'locked', 'standby'].includes(state)
  )
    return 0;
  return null;
}

export function collisions(clips, candidate, others) {
  const nodesFor = (rule) =>
    clips
      .filter((c) => c.name === rule.clip || c.name === rule.reverse_clip)
      .flatMap((c) => c.nodes.map((n) => n.index));
  const nodes = new Set(nodesFor(candidate));
  return others.filter(
    (other) =>
      other.floor === candidate.floor &&
      other.id !== candidate.id &&
      nodesFor(other).some((index) => nodes.has(index)),
  );
}

export function paired(clips, rule) {
  const fwd = clips.find((c) => c.name === rule.clip);
  if (!fwd) throw Error('Select a clip from this floor.');
  if (!rule.reverse_clip) return;
  const back = clips.find((c) => c.name === rule.reverse_clip);
  if (
    !back ||
    fwd.nodes.length !== back.nodes.length ||
    !fwd.nodes.every((n) => back.nodes.some((m) => m.index === n.index))
  )
    throw Error('The return clip must animate the same objects. Choose reverse playback instead.');
}

export function describeMotion(r, v) {
  if (v == null) return 'Unknown';
  if (r.id === 'vehicle') return v === 0 ? 'Parked' : v === 1 ? 'Away' : 'Moving';
  if (r.id === 'gate' || r.mode === 'position')
    return v === 0 ? 'Closed' : v === 1 ? 'Open' : Math.round(v * 10000) / 100 + '%';
  if (r.mode === 'presence') return v ? 'Away' : 'Home';
  return v ? 'On' : 'Off';
}
