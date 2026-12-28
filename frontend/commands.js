import { value, lightAction } from './model.js';
import { gateTimeout, motionValue, positionGate } from './animations.js';

// A gate has one actuator and separate readback. Never retry an ambiguous command.
export class Commands {
  constructor(card) {
    this.card = card;
    this.lights = new Map();
  }
  clear() {
    clearTimeout(this.gate?.timer);
    this.gate = null;
    for (const token of this.lights.values()) clearTimeout(token.timer);
    this.lights.clear();
  }
  gateReady(r) {
    const states = this.card.ha.states;
    if (this.gate) return false;
    if (r.gate_lock != null) {
      return (
        this.card.ha.connected !== false &&
        !r.gate_switch &&
        states[r.gate_lock]?.state === 'locked' &&
        motionValue(r, states[r.entity]) === 0
      );
    }
    return (
      !!r.gate_switch &&
      motionValue(r, states[r.entity]) != null &&
      ['on', 'off'].includes(states[r.gate_switch]?.state)
    );
  }
  gatePosition(actual) {
    if (!this.gate || this.gate.sensorOnly) return actual;
    if (this.gate.target === actual) {
      clearTimeout(this.gate.timer);
      this.gate = null;
    }
    // Unlocking the latch does not establish that the door moved.
    return this.gate?.unlock ? actual : (this.gate?.target ?? actual);
  }
  async commandGate(rule) {
    if (!this.gateReady(rule)) return;
    const c = this.card;
    const start = motionValue(rule, c.ha.states[rule.entity]);
    // A percentage relay may stop or reverse a moving gate. Lock only while
    // sending the pulse. Its response says nothing about the gate position.
    const token = rule.gate_lock
      ? { unlock: true, target: 1 }
      : positionGate(rule)
        ? { sensorOnly: true }
        : { target: 1 - start };
    const fail = (message) => {
      if (this.gate !== token) return;
      clearTimeout(token.timer);
      this.gate = null;
      c.sync();
      c.notice(message);
    };
    this.gate = token;
    if (!token.sensorOnly)
      token.timer = setTimeout(
        () =>
          fail(
            token.unlock
              ? 'Opening unconfirmed. Check the door sensor.'
              : 'Gate position unconfirmed. Check the gate sensor.',
          ),
        gateTimeout(rule) * 1000,
      );
    c.sync();
    try {
      if (token.unlock) {
        await c.ha.callService('lock', 'unlock', { entity_id: rule.gate_lock });
        return;
      }
      await c.ha.callService('switch', 'toggle', { entity_id: rule.gate_switch });
      if (token.sensorOnly && this.gate === token) {
        this.gate = null;
        c.sync();
      }
    } catch {
      fail(
        token.unlock ? 'Unlock failed. Check the lock.' : 'Gate command failed. Check the switch.',
      );
    }
  }
  level(id, waitForColor = false) {
    const actual = value('light', this.card.ha.states[id]);
    const token = this.lights.get(id);
    if (token && (actual == null || Number(actual > 0) === token.target)) {
      clearTimeout(token.timer);
      this.lights.delete(id);
    }
    // A pending turn-on has no confirmed RGB value. Keep ordinary bulbs
    // responsive and keep the existing timeout and duplicate tap guard.
    if (waitForColor && token?.target === 1) return actual;
    return this.lights.get(id)?.target ?? actual;
  }
  async changeLight(id, target) {
    if (this.lights.has(id)) return;
    const c = this.card;
    const action = lightAction(c.ha.states[id]);
    if (!action || action[2].entity_id !== id) return;
    const desired = action[1] === 'turn_on' ? 1 : 0;
    // Issuing an explicit target keeps a late HA update from reversing the requested action.
    if (target != null && desired !== target) return;
    const token = { target: desired };
    const fail = (message) => {
      if (this.lights.get(id) !== token) return;
      clearTimeout(token.timer);
      this.lights.delete(id);
      c.sync();
      c.notice(message + ' ' + id);
    };
    this.lights.set(id, token);
    token.timer = setTimeout(() => fail('Waiting for state timed out for'), 6000);
    c.sync();
    try {
      await c.ha.callService(...action);
    } catch {
      fail('Unable to change');
    }
  }
}

// Return packed sRGB, -1 for a loop, or null while waiting for color. A dedicated
// legacy mode entity is only a fallback for lights without effect data.
export function lampColor(zone, state, loop) {
  const a = state?.attributes || {};
  const effect = String(a.effect ?? '')
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, '');
  const steady = [
    '',
    'off',
    'none',
    'static',
    'staticcolor',
    'staticcolour',
    'fixed',
    'solid',
    'solidcolor',
    'solidcolour',
    'default',
    'normal',
    'noeffect',
    'disabled',
    'steady',
    '0',
  ];
  if ('effect' in a ? !steady.includes(effect) : loop) return -1;
  if (
    Array.isArray(a.rgb_color) &&
    a.rgb_color.length === 3 &&
    a.rgb_color.every((v) => Number.isFinite(v) && v >= 0 && v <= 255)
  )
    return a.rgb_color.reduce((n, v) => n * 256 + Math.round(v), 0);
  if (Array.isArray(a.hs_color) && a.hs_color.length === 2 && a.hs_color.every(Number.isFinite)) {
    const [h, s] = a.hs_color;
    if (h >= 0 && h <= 360 && s >= 0 && s <= 100)
      return [5, 3, 1].reduce((packed, shift) => {
        const k = (shift + h / 60) % 6;
        const channel = 1 - (s / 100) * Math.max(0, Math.min(k, 4 - k, 1));
        return packed * 256 + Math.round(255 * channel);
      }, 0);
  }
  // The model tint is for preview. A light can report on before the RGB
  // or effect attributes arrive. A plain relay or white mode has no hue.
  if (state?.entity_id?.startsWith('light.')) {
    const white = ['white', 'color_temp', 'brightness', 'onoff'];
    const modes = a.supported_color_modes;
    if (
      white.includes(a.color_mode) ||
      (Array.isArray(modes) && modes.length && modes.every((m) => white.includes(m)))
    )
      return 0xffffff;
    return null;
  }
  return /^#[a-f0-9]{6}$/i.test(zone.color) ? parseInt(zone.color.slice(1), 16) : 0xff77c0;
}
