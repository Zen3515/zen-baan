// Power and oscillation have different feedback, even when they share a fan entity.
export const airNames = { tower_fan: 'Tower fan', tower_swing: 'Swing', purifier: 'Purifier' };
export const hasAir = (room, kind) =>
  !!room.air_devices?.[kind === 'purifier' ? 'purifier' : 'tower'];
const slot = (room, kind) => room + '.' + kind;
const binary = (s) => (s === 'on' ? true : s === 'off' ? false : null);

export class AirDevices {
  constructor(card) {
    this.card = card;
    this.local = new Map();
    this.pending = new Map();
  }
  clear() {
    for (const token of this.pending.values()) clearTimeout(token.timer);
    this.pending.clear();
    this.local.clear();
  }
  read(room, kind) {
    const c = this.card,
      d = c.cfg.devices[room] || {};
    const swing = kind === 'tower_swing';
    const id = d[kind] || (swing ? d.tower_fan : null);
    const native = swing && !d.tower_swing && !!id;
    const state = id ? c.ha.states[id] : null;
    const known = !!state && state.entity_id === id && binary(state.state) !== null;
    const key = slot(room, kind);
    const local = !id;
    const on = local
      ? this.local.get(key) === true
      : !known
        ? null
        : native
          ? id.startsWith('fan.') && typeof state.attributes?.oscillating === 'boolean'
            ? state.attributes.oscillating
            : null
          : binary(state.state);
    const fan = swing ? this.read(room, 'tower_fan') : null;
    const busy = this.pending.has(key);
    const blocked = swing && (fan.busy || fan.on !== true || (!d.tower_fan && d.tower_swing));
    const missing = native && known && on === null;
    const label = busy
      ? 'Waiting'
      : missing
        ? 'Link'
        : on === null
          ? 'N/A'
          : blocked
            ? 'Idle'
            : on
              ? 'On'
              : 'Off';
    const disabled = !!(busy || blocked || on === null);
    return { id, key, native, local, on, disabled, busy, label, missing, blocked };
  }
  refresh() {
    for (const [key, t] of this.pending) {
      const { on, id } = this.read(t.room, t.kind);
      if (id !== t.id || on === t.target || on === null) {
        clearTimeout(t.timer);
        this.pending.delete(key);
      }
    }
  }
  setVisuals(next) {
    for (const f of this.card.home.floors)
      for (const r of f.rooms)
        if (r.air_devices) {
          const active = this.read(r.id, 'tower_fan').on === true;
          const put = (kind, val) => {
            next[':device:' + r.id + ':' + kind] = val;
          };
          put('tower_fan', active);
          const swing = this.read(r.id, 'tower_swing');
          put('tower_swing', active && !swing.blocked && swing.on === true);
          put('purifier', this.read(r.id, 'purifier').on === true);
        }
  }
  async toggle(room, kind) {
    const c = this.card;
    if (
      !Object.hasOwn(airNames, kind) ||
      !c.floor?.rooms.some((r) => r.id === room && hasAir(r, kind))
    )
      return;
    const { id, key, native, on, disabled, local } = this.read(room, kind);
    if (disabled) return;
    const target = !on;
    if (local) {
      this.local.set(key, target);
      c.sync();
      c.notice(airNames[kind] + ' preview only. Link it in Devices.', 1800);
      return;
    }
    if (!/^(fan|switch)\.[a-z0-9_]+$/.test(id)) return;
    const t = { id, room, kind, target };
    const fail = (notice) => {
      if (this.pending.get(key) !== t) return;
      clearTimeout(t.timer);
      this.pending.delete(key);
      c.sync();
      c.notice(airNames[kind] + notice);
    };
    this.pending.set(key, t);
    t.timer = setTimeout(() => fail(' did not report a change.'), 7000);
    c.sync();
    try {
      if (native)
        await c.ha.callService('fan', 'oscillate', { entity_id: id, oscillating: target });
      else
        await c.ha.callService(id.split('.')[0], target ? 'turn_on' : 'turn_off', {
          entity_id: id,
        });
    } catch {
      fail(' could not be changed.');
    }
  }
  paint(n) {
    const { roomId, air } = n.item;
    const s = this.read(roomId, air);
    const label = airNames[air];
    const status = s.missing
      ? 'Link the swing switch in Devices'
      : s.blocked
        ? 'Turn on the tower fan first'
        : s.label === 'N/A'
          ? 'Unavailable'
          : s.label;
    const title = label + ' · ' + status + (s.local ? ' · Preview only' : '');
    for (const b of [n.btn, n.docked?.btn, n.footer]) {
      if (!b) continue;
      b.dataset.air = air;
      if (s.local) b.dataset.preview = 'true';
      b.disabled = s.disabled;
      b.setAttribute('aria-label', title);
      b.setAttribute('aria-busy', String(s.busy));
      b.title = title;
      if (s.on === null) {
        b.removeAttribute('role');
        b.removeAttribute('aria-checked');
      } else {
        b.setAttribute('role', 'switch');
        b.setAttribute('aria-checked', String(s.on && !s.blocked));
      }
      if (b === n.footer) b.lastChild.textContent = label + ' · ' + s.label;
      else b.querySelector('.reading').textContent = s.label;
    }
  }
}
