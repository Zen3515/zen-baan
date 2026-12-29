import { pumpDomain } from './model.js';

// One entity per room. A local preview never has a Home Assistant target.
export class WaterPumps {
  constructor(card) {
    this.card = card;
    this.pending = new Map();
    this.preview = new Map();
  }
  clear() {
    for (const { timer } of this.pending.values()) clearTimeout(timer);
    this.pending.clear();
    this.preview.clear();
  }
  refresh() {
    for (const [id, token] of this.pending) {
      const state = this.card.ha.states[id]?.state;
      if (state === token.target || !['on', 'off'].includes(state)) {
        clearTimeout(token.timer);
        this.pending.delete(id);
      }
    }
  }
  async toggle(room) {
    const c = this.card;
    if (!c.floor?.rooms.some((r) => r.id === room && r.water_pump === true)) return;
    const id = c.cfg.devices[room]?.water_pump;
    if (!id) {
      this.preview.set(room, !this.preview.get(room));
      c.sync();
      c.notice('Pump preview only. Link a switch or toggle helper in Devices.', 2000);
      return;
    }
    const domain = pumpDomain(id);
    const state = c.ha.states[id];
    if (
      !domain ||
      state?.entity_id !== id ||
      !['on', 'off'].includes(state.state) ||
      this.pending.has(id)
    )
      return;
    const target = state.state === 'on' ? 'off' : 'on';
    const label = (c.floor.short_name || c.floor.name) + ' pump';
    const token = { target };
    const fail = (message) => {
      if (this.pending.get(id) !== token) return;
      clearTimeout(token.timer);
      this.pending.delete(id);
      c.sync();
      c.notice(label + message);
    };
    this.pending.set(id, token);
    token.timer = setTimeout(() => fail(' did not report a change.'), 7000);
    c.sync();
    try {
      // Never retry or send a group command. Show only confirmed HA state.
      await c.ha.callService(domain, 'turn_' + target, { entity_id: id });
    } catch {
      fail(' could not be switched.');
    }
  }
  paint(node) {
    const { pump: room, entity: id, location } = node.item;
    const state = id ? this.card.ha.states[id] : null;
    const value = id
      ? state?.entity_id === id
        ? state.state
        : null
      : this.preview.get(room)
        ? 'on'
        : 'off';
    const busy = this.pending.has(id);
    const known = value === 'on' || value === 'off';
    const status = busy ? 'Waiting' : !known ? 'Unavailable' : value === 'on' ? 'On' : 'Off';
    const title = location + ' · Water pump · ' + status + (id ? '' : ' · Preview only');
    for (const b of [node.btn, node.docked?.btn, node.footer]) {
      if (!b) continue;
      b.dataset.pump = room;
      if (!id) b.dataset.preview = 'true';
      b.disabled = busy || !known;
      b.setAttribute('aria-busy', String(busy));
      b.setAttribute('aria-label', title);
      b.title = title;
      if (known) {
        b.setAttribute('role', 'switch');
        b.setAttribute('aria-checked', String(value === 'on'));
      } else {
        b.removeAttribute('role');
        b.removeAttribute('aria-checked');
      }
      if (b === node.footer) b.lastChild.textContent = 'Water pump · ' + status;
      else b.querySelector('.reading').textContent = known ? status : 'N/A';
    }
  }
}
