import { control } from './ui.js';

export const deskKeys = {
  desk_up: 'Up',
  desk_down: 'Down',
  desk_sit: 'Sit',
  desk_stand: 'Stand',
};

export function deskEntity(map) {
  return (
    Object.keys(deskKeys)
      .map((key) => map?.[key])
      .find(Boolean) || map?.desk_height
  );
}

export function heightCm(state) {
  const factor = { mm: 0.1, cm: 1, m: 100, in: 2.54 }[state?.attributes?.unit_of_measurement];
  const cm = Number(state?.state) * factor;
  return Number.isFinite(cm) && cm > 0 ? cm : null;
}

export function deskStatus(card, room) {
  const map = card.cfg.devices[room.id];
  const local = !deskEntity(map);
  const key = ':device:' + room.id + ':desk';
  const lift = room.desk_lift;
  const height = local
    ? (card.local[key] ?? lift?.seated_cm ?? 68)
    : heightCm(card.ha.states[map.desk_height]);
  const reading = height == null ? '' : Math.round(height) + ' cm';
  return { local, key, height, reading, map };
}

// The height input is feedback only. Commands never set a speculative live height.
export function deskMotion(floor, root) {
  const lifts = (floor.rooms || [])
    .filter((r) => r.desk_lift)
    .map((r) => {
      const { node, seated_cm, standing_cm, units_per_meter } = r.desk_lift;
      const obj = root.getObjectByName(node);
      return {
        obj,
        rest: obj?.position.y,
        seated_cm,
        standing_cm,
        units_per_meter,
        key: ':device:' + r.id + ':desk',
      };
    });
  return (state, dt, snap) => {
    let moving = false;
    for (const { obj, rest, seated_cm, standing_cm, units_per_meter, key } of lifts) {
      if (!obj || !Number.isFinite(state[key])) continue;
      const offset = Math.min(standing_cm - seated_cm, Math.max(0, state[key] - seated_cm));
      const dest = rest + (offset * units_per_meter) / 100;
      const delta = dest - obj.position.y;
      const step = dt * 0.32 * units_per_meter;
      if (snap || Math.abs(delta) <= step) obj.position.y = dest;
      else {
        obj.position.y += Math.sign(delta) * step;
        moving = true;
      }
    }
    return moving;
  };
}

export class DeskPanel {
  constructor(card, room) {
    this.card = card;
    this.room = room;
    const dialog = (this.dialog = document.createElement('dialog'));
    dialog.className = 'desk-panel';
    dialog.setAttribute('aria-label', 'Adjust desk');
    const close = control('close', 'Close desk', () => dialog.close());
    close.autofocus = true;
    const title = document.createElement('strong');
    title.textContent = 'Desk height';
    const status = (this.status = document.createElement('output'));
    const actions = document.createElement('div');
    this.buttons = new Map();
    for (const [key, label] of Object.entries(deskKeys)) {
      const b = control(key, label, () => this.press(key), label);
      this.buttons.set(key, b);
      actions.append(b);
    }
    const message = (this.message = document.createElement('small'));
    message.setAttribute('role', 'status');
    dialog.append(close, title, status, actions, message);
    dialog.onclose = () => dialog.remove();
    card.ui.append(dialog);
    this.paint();
    dialog.showModal();
  }
  ready(id) {
    const s = this.card.ha.states[id];
    // A button's timestamp can be unknown until its very first press.
    return (
      !!s && s.entity_id === id && s.state !== 'unavailable' && this.card.ha.connected !== false
    );
  }
  paint() {
    const { local, reading, map } = deskStatus(this.card, this.room);
    this.status.textContent =
      reading || (map?.desk_height ? 'Height unavailable' : 'Height not linked');
    for (const [key, b] of this.buttons) {
      b.hidden = !local && !map[key];
      b.disabled = !!this.busy || (!local && !this.ready(map[key]));
      b.title = b.disabled && !this.busy ? 'Unavailable' : deskKeys[key];
    }
    this.message.hidden =
      !local && !this.message.textContent && Object.keys(deskKeys).some((k) => map[k]);
    if (local) this.message.textContent = 'Preview only · Link desk buttons in Devices.';
    else if (!Object.keys(deskKeys).some((k) => map[k]))
      this.message.textContent = 'Read only · Link desk buttons in Devices.';
  }
  async press(key) {
    if (!this.dialog.open || this.busy || !Object.hasOwn(deskKeys, key)) return;
    const c = this.card,
      s = deskStatus(c, this.room);
    if (s.local) {
      const { seated_cm: low = 68, standing_cm: high = 99 } = this.room.desk_lift || {};
      c.local[s.key] = {
        desk_up: Math.min(high, (s.height ?? low) + 5),
        desk_down: Math.max(low, (s.height ?? low) - 5),
        desk_sit: low,
        desk_stand: high,
      }[key];
      c.sync();
      return;
    }
    const id = s.map[key];
    if (!id || !/^(button|input_button)\.[a-z0-9_]+$/.test(id) || !this.ready(id)) return;
    this.busy = true;
    this.message.textContent = 'Sending…';
    this.paint();
    try {
      await c.ha.callService(id.split('.')[0], 'press', { entity_id: id });
      this.message.textContent = deskKeys[key] + ' command sent';
    } catch {
      this.message.textContent = 'Could not send the desk command.';
    } finally {
      this.busy = false;
      this.paint();
    }
  }
}
