import { getAsset } from './model.js';
import { control, icon } from './ui.js';
import { moreInfo, powerState } from './devices.js';

// A disconnected dashboard still has the last entity values in memory.
// Show linked appliances as unavailable until the connection returns.
export const applianceStates = (ha) => (ha.connected === false ? {} : ha.states);

const kinds = ['stove', 'dishwasher', 'washer'];
export const deviceTitle = (kind, r) =>
  ({
    washer: 'Washing machine',
    dishwasher: 'Dishwasher',
    stove: r.hob_layout === 'induction_3' ? 'Induction hob' : 'Stove',
    tv: 'TV',
  })[kind];
const available = (s) =>
  s?.state != null &&
  !['unknown', 'unavailable', 'none', ''].includes(String(s.state).trim().toLowerCase());
const plain = (s) =>
  String(s || '')
    .trim()
    .replace(/[_-]+/g, ' ')
    .replace(/^./, (c) => c.toUpperCase())
    .slice(0, 56);
export function timeLeft(s) {
  if (!available(s)) return '';
  const raw = String(s.state).trim(),
    unit = (s.attributes?.unit_of_measurement || 'min').toLowerCase();
  const clock = /^(\d{1,3}):([0-5]\d)(?::([0-5]\d))?$/.exec(raw);
  const n = clock
    ? Number(clock[1]) * 60 + Number(clock[2]) + Number(clock[3] || 0) / 60
    : Number(raw) * ({ s: 1 / 60, sec: 1 / 60, min: 1, minutes: 1, h: 60, hr: 60 }[unit] ?? NaN);
  if (!Number.isFinite(n) || n <= 0 || n > 10080) return '';
  const mins = Math.ceil(n),
    h = Math.floor(mins / 60),
    m = mins % 60;
  return (h ? h + ' h ' : '') + (m ? m + ' min ' : '') + 'left';
}
export function applianceState(states, fields = {}, kind) {
  const id = fields[kind],
    s = states[id],
    phase = states[fields[kind + '_cycle']],
    remaining = states[fields[kind + '_remaining']];
  const power = powerState(s);
  const status = !id
    ? 'Unlinked'
    : !available(s)
      ? 'Unavailable'
      : power === null
        ? plain(s.state)
        : power
          ? 'On'
          : 'Off';
  const stage =
    kind !== 'stove' && power !== false && available(s) && available(phase)
      ? plain(phase.state)
      : '';
  const done =
    /^(idle|standby|off|finished|complete|completed|done|end|error|fault|cancelled)$/i.test(stage);
  const left =
    kind !== 'stove' && power !== false && available(s) && !done ? timeLeft(remaining) : '';
  const unit = s?.attributes?.unit_of_measurement;
  const reading =
    power && ['W', 'kW'].includes(unit) && Number.isFinite(Number(s.state))
      ? Number(Number(s.state).toFixed(unit === 'W' ? 0 : 2)) + ' ' + unit
      : '';
  return {
    id,
    power,
    status,
    stage,
    left,
    reading,
    summary: [stage || status, left || reading].filter(Boolean).join(' · '),
  };
}

const drawings = {
  stove:
    '<rect x="6" y="6" width="52" height="52" rx="6" fill="#283331"/><g fill="none" stroke="#bdcecb" stroke-width="1.7"><circle cx="20" cy="19" r="7"/><circle cx="20" cy="40" r="9"/><circle cx="43" cy="30" r="12"/></g><path d="M15 53h9m4 0h9m4 0h8" stroke="#abb8b6"/><rect class="a-glow" x="6" y="6" width="52" height="52" rx="6" stroke="#ff874b" stroke-width="3" fill="none"/>',
  dishwasher:
    '<rect x="10" y="4" width="44" height="56" rx="4" fill="#9da9a8"/><rect x="11" y="5" width="42" height="50" rx="3" fill="#fffefa"/><path d="M11 17h42M15 56h34" stroke="#bac6c3"/><rect x="21" y="20" width="22" height="4" rx="2" fill="#7c8987"/><rect x="37" y="9" width="12" height="5" rx="1" fill="#263434"/><path d="M39 11.5h8" stroke="#5de1dc" stroke-width="2" class="a-glow"/><circle cx="17" cy="11" r="2" fill="#627372"/><circle cx="24" cy="11" r="2" fill="#9da9a8"/>',
  washer:
    '<rect x="10" y="4" width="44" height="56" rx="4" fill="#505c65"/><path d="M11 17h42M14 55h36" stroke="#98a7af"/><rect x="14" y="8" width="10" height="5" rx="1" fill="#9da9a8"/><circle cx="31" cy="11" r="4" fill="#efefea"/><rect x="38" y="8" width="12" height="6" rx="1" fill="#29353c"/><path d="M40 11h8" stroke="#65f2ea" stroke-width="2" class="a-glow"/><circle cx="32" cy="36" r="15" stroke="#aebbbc" stroke-width="3" fill="#26353e"/><path class="a-glow" d="M20 37q6-4 12 0t12 0a12 12 0 0 1-24 0" fill="#62babc"/><path d="M25 35q0-5 5-7" fill="none" stroke="#bdcfda" stroke-width="2" stroke-linecap="round"/>',
};
function el(tag, cls, text) {
  const o = document.createElement(tag);
  o.className = cls;
  if (text) o.textContent = text;
  return o;
}
export class AppliancePanel {
  constructor(card) {
    this.card = card;
    this.rows = [];
    this.waiting = new Map();
    this.button = control('appliances', 'Appliances', () => this.show(), 'Appliances');
    this.button.className = 'appliance-menu';
    this.button.hidden = true;
    this.button.setAttribute('aria-haspopup', 'dialog');
    this.count = el('b', 'appliance-count');
    this.button.append(this.count);
    card.el('aside').insertBefore(this.button, card.sun);
    const d = (this.dialog = el('dialog', 'appliances'));
    d.setAttribute('aria-labelledby', 'appliance-heading');
    d.innerHTML =
      '<div class="a-head"><div><h2 id="appliance-heading">Appliances</h2><p></p></div></div><div class="a-list"></div><div class="a-request" hidden><h3></h3><p></p><div></div></div><p class="a-message" role="status"></p>';
    card.ui.append(d);
    this.header = d.querySelector('.a-head');
    this.header.append(control('close', 'Close appliances', () => d.close()));
    this.list = d.querySelector('.a-list');
    this.tabs = el('div', 'a-tabs');
    this.tabs.setAttribute('role', 'group');
    this.tabs.setAttribute('aria-label', 'Choose appliance');
    this.list.before(this.tabs);
    this.summary = this.header.querySelector('p');
    this.message = d.querySelector('.a-message');
    this.request = d.querySelector('.a-request');
    this.cancel = control('', 'Cancel', () => this.reset(true), 'Cancel');
    this.confirm = control('', 'Confirm', () => this.send(), 'Confirm');
    this.request.querySelector('div').append(this.cancel, this.confirm);
    d.onclick = (e) => {
      if (e.target === d) d.close();
    };
    d.oncancel = (e) => {
      if (this.target) {
        e.preventDefault();
        this.reset(true);
      }
    };
    d.onclose = () => this.reset(false);
  }
  clear() {
    this.dialog.close();
    this.reset(false);
    for (const row of this.rows) {
      row.request?.abort();
      if (row.url) URL.revokeObjectURL(row.url);
    }
    this.rows = [];
    this.selected = null;
    this.tabs.replaceChildren();
    this.list.replaceChildren();
    for (const p of this.waiting.values()) clearTimeout(p.timer);
    this.waiting.clear();
    this.button.hidden = true;
    this.card.ui.classList.remove('has-appliances');
  }
  bind(home) {
    this.clear();
    for (const k of kinds)
      for (const floor of home.floors)
        for (const room of floor.rooms) {
          if (!room.fixtures?.[k] || (k === 'stove' && room.hob_layout !== 'induction_3')) continue;
          const fields = this.card.cfg.devices[room.id] || {},
            label = deviceTitle(k, room);
          const row = { k, floor, room, fields, label, id: fields[k] };
          this.rows.push(row);
          const tab = (row.tab = control(
            '',
            label + ' · ' + room.name,
            () => this.select(row),
            { stove: 'Hob', dishwasher: 'Dishwasher', washer: 'Washer' }[k],
          ));
          tab.dataset.selectMachine = k;
          this.tabs.append(tab);
          const item = (row.item = el('article', 'a-item'));
          item.dataset.machine = k;
          const top = el('div', 'a-top'),
            art = el('div', 'a-art'),
            copy = el('div', 'a-copy');
          art.innerHTML = '<svg viewBox="0 0 64 64" aria-hidden="true">' + drawings[k] + '</svg>';
          row.status = el('b', 'a-status');
          row.text = el('div', 'a-meta');
          copy.append(
            el('div', 'a-room', (floor.short_name || floor.name) + ' · ' + room.name),
            row.text,
          );
          row.art = art;
          row.art.setAttribute('aria-hidden', 'true');
          top.append(copy, row.status);
          const actions = el('div', 'a-actions');
          const locate = control(
            'locate',
            'View ' + label + ' in 3D',
            () => this.locate(row),
            'Locate',
          );
          row.details = control(
            '',
            'Details for ' + label,
            () => {
              this.dialog.close();
              moreInfo(this.card, row.id);
            },
            'Details',
          );
          row.power = control('power', 'Power', () => this.change(row), 'Power');
          row.power.className = 'a-power';
          actions.append(locate, row.details, row.power);
          item.append(art, top, actions);
          this.list.append(item);
        }
    if (this.rows.length > 1)
      for (const row of this.rows) {
        if (this.rows.some((other) => other !== row && other.k === row.k))
          row.tab.textContent =
            row.label + ' · ' + (row.floor.short_name || row.floor.name) + ' ' + row.room.name;
      }
    this.tabs.hidden = this.rows.length < 2;
    this.button.hidden = !this.rows.length;
    this.card.ui.classList.toggle('has-appliances', !!this.rows.length);
    this.sync();
  }
  at(floor, view, x, y, focused) {
    let nearest,
      distance = Infinity;
    for (const row of this.rows) {
      if (
        row.floor.id !== floor.id ||
        (focused && focused.id !== row.room.id) ||
        (!row.id && this.card.hideUnlinked)
      )
        continue;
      const [a, b, c] = row.room.fixtures[row.k];
      const [u, v] = view.project([a, b + floor.elevation, c]);
      const [p, q] = view.project([a + 0.38, b + floor.elevation, c]);
      const d = Math.hypot(u - x, v - y);
      if (d < distance && d < Math.max(12, Math.min(68, Math.hypot(p - u, q - v)))) {
        nearest = row;
        distance = d;
      }
    }
    return nearest;
  }
  find(k, id, roomId) {
    return this.rows.find((r) => r.k === k && r.id === id && (!roomId || r.room.id === roomId));
  }
  has(k, id, roomId) {
    return !!this.find(k, id, roomId);
  }
  show(k, id, roomId) {
    const row =
      this.find(k, id, roomId) ||
      this.rows.find((r) => r.room.id === this.card.rooms?.current?.id) ||
      this.rows.find((r) => r.floor.id === this.card.index) ||
      this.rows[0];
    if (!row) return;
    this.card.showSettings(false);
    this.reset(false);
    this.select(row);
    if (!this.dialog.open) this.dialog.showModal();
    this.dialog.scrollTop = 0;
  }
  select(row) {
    if (this.target) return;
    this.selected = row;
    this.header.querySelector('h2').textContent = row.label;
    this.message.textContent = '';
    for (const r of this.rows) {
      r.item.hidden = r !== row;
      r.tab.setAttribute('aria-pressed', r === row);
    }
    this.sync();
    this.picture(row);
  }
  async picture(row) {
    const name = row.room.appliance_images?.[row.k];
    if (!name || row.request || row.url) return;
    const request = (row.request = new AbortController());
    try {
      const response = await getAsset(this.card.ha, this.card.cfg.house, name, request.signal);
      const blob = await response.blob();
      if (request.signal.aborted) return;
      row.url = URL.createObjectURL(blob);
      const photo = new Image();
      photo.alt = '';
      photo.src = row.url;
      await photo.decode();
      if (!request.signal.aborted) row.art.replaceChildren(photo);
    } catch {
      // Keep the built-in illustration for an older or incomplete house.
      if (row.url) URL.revokeObjectURL(row.url);
      row.url = null;
    } finally {
      row.request = null;
    }
  }
  async locate(row) {
    const c = this.card;
    this.dialog.close();
    if (c.index !== row.floor.id) await c.loadFloor(row.floor.id);
    if (c.index !== row.floor.id || !c.rooms) return;
    c.rooms.focus(row.room, row.k);
  }
  reset(restore) {
    const r = this.target?.row;
    this.target = null;
    this.tabs.hidden = this.rows.length < 2;
    this.list.hidden = false;
    this.request.hidden = true;
    if (restore) r?.power.focus();
  }
  updateRow(row) {
    const { fields, k, id, label } = row,
      c = this.card;
    const { power, reading, status, stage, left } = applianceState(
      applianceStates(c.ha),
      fields,
      k,
    );
    const wait = this.waiting.get(id);
    if (wait && power === wait.desired) {
      clearTimeout(wait.timer);
      this.waiting.delete(id);
    }
    const busy = this.waiting.has(id);
    row.item.dataset.state = power === true ? 'on' : power === false ? 'off' : 'unknown';
    row.tab.dataset.state = row.item.dataset.state;
    row.status.textContent = busy ? 'Waiting…' : status;
    row.text.textContent = !id
      ? 'Link in Devices'
      : status === 'Unavailable'
        ? 'Check connection'
        : [stage, left, reading].filter(Boolean).join(' · ') ||
          (k === 'stove' ? 'Whole hob power' : 'Power status');
    const canCommand = k !== 'stove' && /^(switch|input_boolean)\./.test(id || '');
    row.power.hidden = !c.appliancePreview && !canCommand;
    row.details.hidden = !id || !!c.appliancePreview;
    row.power.disabled = busy || power == null;
    const verb = power == null ? 'Power' : power ? 'Turn off' : 'Turn on';
    row.power.lastElementChild.textContent = verb;
    row.power.setAttribute('aria-label', verb + ' ' + label);
    row.power.setAttribute('aria-busy', busy);
    return power === true;
  }
  sync() {
    if (!this.rows.length) return;
    let n = 0;
    for (const r of this.rows) if (this.updateRow(r)) n++;
    this.count.textContent = n;
    this.count.hidden = !n;
    this.button.title = 'Appliances · ' + n + ' on';

    this.summary.textContent =
      (this.card.appliancePreview ? 'Preview · ' : '') + n + ' of ' + this.rows.length + ' on';
    if (this.target && !this.valid(this.target)) {
      this.reset(false);
      this.message.textContent = 'Status changed. Check the appliance and try again.';
    }
  }
  change(row) {
    const c = this.card,
      state = applianceStates(c.ha)[row.id];
    if (!this.dialog.open || !this.rows.includes(row) || this.waiting.has(row.id)) return;
    const power = powerState(state);
    if (power == null) return;
    if (c.appliancePreview) {
      c.appliancePreview(row.k, !power);
      return;
    }
    this.target = { row, original: state.state, id: row.id };
    if (!this.valid(this.target)) {
      this.reset(false);
      return;
    }
    const verb = power ? 'Turn off' : 'Turn on';
    this.request.querySelector('h3').textContent = verb + ' the ' + row.label.toLowerCase() + '?';
    this.request.querySelector('p').textContent =
      (state.attributes?.friendly_name || row.id) +
      ' · ' +
      row.floor.short_name +
      ' · ' +
      row.room.name +
      '. ' +
      (power
        ? 'This may interrupt an active cycle.'
        : 'This changes power only. No program is selected.');
    this.confirm.textContent = verb;
    this.confirm.setAttribute('aria-label', verb);
    this.tabs.hidden = true;
    this.list.hidden = true;
    this.request.hidden = false;
    this.message.textContent = '';
    this.cancel.focus();
  }
  valid({ row, id, original }) {
    const c = this.card;
    return (
      this.rows.includes(row) &&
      row.k !== 'stove' &&
      /^(switch|input_boolean)\.[a-z0-9_]+$/.test(id) &&
      (original === 'on' || original === 'off') &&
      c.cfg.devices[row.room.id]?.[row.k] === id &&
      applianceStates(c.ha)[id]?.state === original
    );
  }
  async send() {
    const t = this.target,
      c = this.card;
    if (!t || !this.dialog.open) return;
    this.reset(false);
    if (!this.valid(t) || !c.isConnected || document.hidden || this.waiting.has(t.id)) {
      this.message.textContent = 'Status changed. Check the appliance and try again.';
      return;
    }
    const desired = t.original === 'off';
    const finish = (message) => {
      if (this.waiting.get(t.id) !== entry) return;
      clearTimeout(entry.timer);
      this.waiting.delete(t.id);
      this.message.textContent = message;
      this.sync();
    };
    const entry = {
      desired,
      timer: setTimeout(() => finish('No updated power state received. Check the machine.'), 15000),
    };
    this.waiting.set(t.id, entry);
    this.sync();
    try {
      await c.ha.callService(t.id.split('.')[0], desired ? 'turn_on' : 'turn_off', {
        entity_id: t.id,
      });
    } catch {
      finish('Power command failed. Check the connection and try again.');
    }
  }
}
