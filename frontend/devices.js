import { fleetFor, wheelsFor, bikeWheels } from './model.js';
import { carSensors, bikeSensors, vehicleReading } from './vehicle-data.js';
import { bikeReadings } from './bike-readings.js';
import { control } from './ui.js';

export function vehicleName(v, cfg) {
  return (
    cfg?.vehicle_names?.[v.node]?.trim() ||
    v.name ||
    v.node.replace(/([a-z])([A-Z])/g, '$1 $2').replaceAll('_', ' ')
  );
}
export function powerState(s) {
  const state = String(s?.state ?? '')
    .trim()
    .toLowerCase();
  if (state === 'idle') return !!s.entity_id?.startsWith('media_player.');
  if (
    [
      'on',
      'active',
      'running',
      'playing',
      'paused',
      'buffering',
      'heat',
      'heating',
      'cooking',
      'true',
    ].includes(state)
  )
    return true;
  if (['off', 'standby', 'inactive', 'false'].includes(state)) return false;
  if (state && Number.isFinite(Number(state)) && Number(state) >= 0) return Number(state) > 0;
  return null;
}
export function pressure(s, precision = 1) {
  if (!String(s?.state ?? '').trim() || !Number.isFinite(Number(s.state))) return '—';
  const factor = 10 ** precision;
  const rounded = Math.round((Number(s.state) + Number.EPSILON) * factor) / factor;
  return [String(rounded), s.attributes?.unit_of_measurement].filter(Boolean).join(' ');
}

export function moreInfo(card, id) {
  card.dispatchEvent(
    new CustomEvent('hass-more-info', { bubbles: true, composed: true, detail: { entityId: id } }),
  );
}

// Capabilities may be absent while a light is off. HA chooses which controls to offer.
export function lightDetails(button, card, id) {
  if (!id?.startsWith('light.')) return;
  button.setAttribute('aria-keyshortcuts', 'Shift+Enter');
  hold(button, () => moreInfo(card, id));
}

// A hold should never leak a click into the ordinary tap action or a new view.
export function hold(btn, callback) {
  const tap = btn.onclick;
  let start,
    timer,
    suppress = false;
  function cancel() {
    clearTimeout(timer);
    start = null;
  }
  btn.onpointerdown = (e) => {
    cancel();
    if (!e.isPrimary || e.button !== 0) return;
    suppress = false;
    start = [e.clientX, e.clientY];
    timer = setTimeout(() => {
      if (btn.isConnected && !btn.disabled && btn.getClientRects().length) {
        suppress = true;
        callback();
      }
      cancel();
    }, 500);
  };
  btn.onpointermove = (e) => {
    if (start && Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 8) {
      suppress = true;
      cancel();
    }
  };
  btn.onpointercancel = btn.onpointerleave = btn.onpointerup = cancel;
  btn.oncontextmenu = (e) => e.preventDefault();
  btn.onclick = (e) => {
    if (!suppress || e.detail === 0) tap?.(e);
    suppress = false;
  };
  btn.onkeydown = (e) => {
    if (e.key === 'Enter' && e.shiftKey) {
      e.preventDefault();
      if (!e.repeat) callback();
    }
  };
}

function sensorsFor(v) {
  return wheelsFor(v) === bikeWheels ? bikeSensors : carSensors;
}
export class Fleet {
  constructor(card) {
    const root = (this.root = card.el('.fleet'));
    this.card = card;
    this.rows = [];
    const vehicles = fleetFor(card.floor).filter(
      (v) =>
        Object.keys(wheelsFor(v)).some((key) => card.cfg.tyres[v.node]?.[key]) ||
        Object.keys(sensorsFor(v)).some((key) => card.cfg.vehicle_sensors[v.node]?.[key]),
    );
    this.vehicles = vehicles;
    this.mapped = new Set(vehicles.map((v) => v.node));
    if (!vehicles.length) return;
    const allTyres = vehicles.every((v) =>
      Object.keys(wheelsFor(v)).some((key) => card.cfg.tyres[v.node]?.[key]),
    );
    const title = allTyres ? 'Tyre pressure' : 'Vehicles';
    this.listTitle = allTyres ? 'All tyre pressures' : 'All vehicles';
    this.button = control(
      'tyre',
      title,
      () => (this.open ? this.close() : this.show()),
      allTyres ? 'Tyres' : 'Vehicles',
    );
    this.button.setAttribute('aria-expanded', 'false');
    const panel = (this.panel = document.createElement('div'));
    panel.className = 'pressures';
    panel.hidden = true;
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', title);
    panel.innerHTML = '<div class="ac-title"><b>Tyre pressure</b></div>';
    panel.querySelector('b').textContent = title;
    if (vehicles.length > 1) {
      const count = document.createElement('small');
      count.textContent = vehicles.length + ' vehicles';
      panel.firstChild.append(count);
    }
    this.dismiss = control('close', allTyres ? 'Close tyre pressure' : 'Close vehicles', () =>
      this.close(),
    );
    panel.firstChild.append(this.dismiss);
    for (const v of vehicles) {
      const name = vehicleName(v, card.cfg);
      const slots = wheelsFor(v);
      const block = document.createElement('div');
      block.className = 'vehicle-block';
      block.dataset.car = v.node;
      block.innerHTML = `<strong></strong><div class="axles">
      <svg aria-hidden="true" viewBox="0 0 54 96"><path d="M7 80V18Q7 4 18 4h18q11 0 11 14v62q0 11-10 11H17Q7 91 7 80Z" fill="currentColor" fill-opacity=".09"/>
      <path d="M11 26q16-6 32 0l-4 12H15zM14 64h26l3 9q-16 6-32 0zM11 38v24m32-24v24"/>
      <path d="m22 14 5-4 5 4"/></svg></div>`;
      if (slots === bikeWheels) {
        block.classList.add('bike');
        block.querySelector('svg').innerHTML = `<rect x="23" y="3" width="8" height="19" rx="4"/>
          <rect x="22" y="72" width="10" height="21" rx="4"/>
          <path d="M27 17v7M8 25l12-4h14l12 4M16 26l-6 4m28-4 6 4M14 56h26M16 70h22"/>
          <path d="M17 35q0-11 10-11t10 11l-3 16 2 18q0 8-9 8t-9-8l2-18Z" fill="currentColor" fill-opacity=".14"/>
          <path d="M19 47q8 5 16 0M20 62h14M7 24l6-2m34 2-6-2"/>`;
      }
      const inspect = control('chevron', 'Inspect ' + name, () => this.inspect(v.node, true));
      inspect.className = 'inspect';
      block.firstChild.textContent = name;
      inspect.prepend(block.firstChild);
      block.prepend(inspect);
      block.querySelector('svg[viewBox="0 0 54 96"]').onclick = inspect.onclick;
      for (const [wheel, label] of Object.entries(slots)) {
        const id = card.cfg.tyres[v.node]?.[wheel];
        if (!id) continue;
        const btn = control('', name + ' · ' + label, () => moreInfo(card, id));
        btn.dataset.wheel = wheel;
        btn.innerHTML = '<small></small><b></b>';
        btn.firstChild.textContent = slots === bikeWheels ? label : wheel.toUpperCase();
        block.lastChild.append(btn);
        this.rows.push({ btn, id, node: v.node, wheel, label: name + ' · ' + label });
      }
      panel.append(block);
    }
    root.append(this.button, panel);
    this.sync();
  }
  sync() {
    if (this.selected) {
      let count = 0;
      for (const { key, id, button } of this.metrics) {
        const text = vehicleReading(key, this.card.ha.states[id]);
        button.hidden = !text;
        if (!text) continue;
        count++;
        if (button.lastChild.textContent !== text) button.lastChild.textContent = text;
      }
      this.readings.hidden = !count || !!this.bike;
      this.bike?.sync();
      this.readings.style.setProperty('--count', count);
    }
    for (const { btn, id, label, tag, wheel } of this.rows) {
      const reading = pressure(
        this.card.ha.states[id],
        wheel === 'front' || wheel === 'rear' ? 2 : 1,
      );
      btn.lastChild.textContent = reading;
      btn.title = label + ' · ' + (reading === '—' ? 'Unavailable' : reading);
      btn.setAttribute('aria-label', btn.title);
      if (tag) {
        tag.lastChild.textContent = reading;
        tag.title = btn.title;
        tag.setAttribute('aria-label', btn.title);
      }
    }
  }
  show() {
    this.card.rooms.climate(null);
    this.open = true;
    this.panel.hidden = false;
    this.button.setAttribute('aria-expanded', 'true');
    this.dismiss.focus({ preventScroll: true });
  }
  close() {
    if (!this.open) return;
    this.open = false;
    this.panel.hidden = true;
    this.button.setAttribute('aria-expanded', 'false');
    if (this.panel.contains(this.card.shadowRoot.activeElement))
      this.button.focus({ preventScroll: true });
  }
  pick(e) {
    if (this.selected || !this.button) return false;
    const name = this.card.view?.pickVehicle?.(e, this.mapped);
    if (!name) return false;
    this.inspect(name, false);
    return true;
  }
  inspect(node, fromList = this.fromList) {
    const vehicle = this.vehicles.find((v) => v.node === node);
    if (!vehicle) return;
    const c = this.card;
    this.fromList = fromList;
    this.close();
    c.rooms.climate(null);
    this.selected = vehicle;
    c.ui.classList.add('inspecting');
    if (!this.viewer) {
      const viewer = (this.viewer = document.createElement('div'));
      viewer.className = 'inspection';
      viewer.innerHTML = `<div class="inspection-top"><div class="vehicle-select"><div aria-live="polite"><small>Tyre pressure</small><b></b></div></div></div><div class="wheel-points"><svg aria-hidden="true"></svg></div><small class="orbit-hint"></small>`;
      const head = viewer.firstChild,
        select = head.firstChild;
      const back = control('back', 'Back to house', () => this.exit(false));
      back.className = 'go-house';
      head.prepend(back);
      head.append(control('tyre', this.listTitle, () => this.exit(true)));
      this.readings = document.createElement('div');
      this.readings.className = 'vehicle-readings';
      viewer.insertBefore(this.readings, viewer.lastChild);
      this.footprint = new ResizeObserver(() => this.fitReadings());
      this.footprint.observe(this.readings);
      if (this.vehicles.length > 1) {
        const step = (delta) =>
          this.inspect(
            this.vehicles[
              (this.vehicles.indexOf(this.selected) + delta + this.vehicles.length) %
                this.vehicles.length
            ].node,
          );
        select.prepend(control('chevron', 'Previous vehicle', () => step(-1)));
        select.append(control('chevron', 'Next vehicle', () => step(1)));
      }
      c.el('main').append(viewer);
      back.focus({ preventScroll: true });
    }
    this.viewer.querySelector('.vehicle-select b').textContent = vehicleName(vehicle, c.cfg);
    this.viewer.dataset.vehicle = node;
    this.readings.replaceChildren();
    this.metrics = [];
    for (const [key, label] of Object.entries(sensorsFor(vehicle))) {
      const id = c.cfg.vehicle_sensors[node]?.[key];
      if (!id) continue;
      const button = control('', label, () => moreInfo(c, id));
      button.dataset.metric = key;
      button.innerHTML = '<small></small><b></b>';
      button.firstChild.textContent = label;
      button.removeAttribute('aria-label');
      this.readings.append(button);
      this.metrics.push({ key, id, button });
    }
    this.viewer.querySelector('.vehicle-select small').textContent = this.metrics.length
      ? 'Vehicle details'
      : 'Tyre pressure';
    const layer = this.viewer.querySelector('.wheel-points');
    const wires = layer.querySelector('svg');
    wires.replaceChildren();
    layer.replaceChildren(wires);
    const tags = {};
    for (const row of this.rows) {
      row.tag = null;
      if (row.node !== node) continue;
      const tag = (row.tag = control('', row.label, () => moreInfo(c, row.id)));
      const wire = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      wire.innerHTML = '<path/><circle r="4.2"/>';
      wires.append(wire);
      tag.dataset.tyre = row.wheel;
      tag.innerHTML = '<small></small><b></b>';
      tag.firstChild.textContent = wheelsFor(vehicle)[row.wheel];
      layer.append(tag);
      tags[row.wheel] = { tag, wire };
    }
    this.bike =
      wheelsFor(vehicle) === bikeWheels ? bikeReadings(layer, wires, this.metrics, tags) : null;
    c.ui.classList.toggle('bike-view', !!this.bike);
    this.sync();
    this.fitReadings();
    this.resize?.disconnect();
    const fallback = () => {
      if (this.selected !== vehicle || !layer.isConnected) return;
      const block = [...this.panel.querySelectorAll('.vehicle-block')].find(
        (b) => b.dataset.car === node,
      );
      const diagram = block.querySelector('.axles svg').cloneNode(true);
      diagram.classList.add('wheel-plan');
      layer.prepend(diagram);
      const layout = () => {
        const w = layer.clientWidth,
          h = layer.clientHeight,
          side = Math.min(w * 0.46, h * 0.79);
        const points = {};
        for (const k of Object.keys(wheelsFor(vehicle))) {
          const x = k.length > 2 ? 0 : k.endsWith('l') ? -0.218 : 0.218;
          points[k] = [w / 2 + side * x, h / 2 + (k.startsWith('f') ? -0.32 : 0.32) * side];
        }
        diagram.style.height = side + 'px';
        diagram.style.width = (side * 54) / 96 + 'px';
        if (this.bike) this.bike.place(points, w, h);
        else placeWheels(points, w, h, tags);
      };
      this.resize = new ResizeObserver(layout);
      this.resize.observe(layer);
      layout();
    };
    const mode = c.view.inspect?.(
      node,
      this.bike?.place || ((points, w, h) => placeWheels(points, w, h, tags)),
      fallback,
    );
    this.viewer.lastChild.textContent =
      mode === true ? 'Drag to rotate  ·  Tap a reading for details' : 'Tap a reading for details';
    if (!mode) fallback();
  }
  fitReadings() {
    if (!this.selected) return;
    const height = this.readings.offsetHeight;
    this.card.ui.style.setProperty('--metrics-height', height ? height + 10 + 'px' : '0px');
  }
  exit(list = this.fromList) {
    if (!this.selected) return;
    this.selected = null;
    this.footprint?.disconnect();
    this.card.ui.style.removeProperty('--metrics-height');
    this.metrics = [];
    this.readings = null;
    this.resize?.disconnect();
    this.viewer?.remove();
    this.viewer = null;
    for (const row of this.rows) row.tag = null;
    this.bike = null;
    this.card.ui.classList.remove('inspecting', 'bike-view');
    this.card.view?.inspect?.(null);
    if (list) this.show();
    else this.button.focus({ preventScroll: true });
  }
  dispose() {
    if (this.selected) this.exit(false);
    this.root.replaceChildren();
  }
}

// Split the upper and lower wheels by projection, then keep each pair in
// screen order. This avoids crossed leads as the vehicle turns.
function placeWheels(points, w, h, tags) {
  const narrow = w < 580,
    short = h < 300;
  const dx = Math.min(w * (narrow ? 0.32 : 0.35), h * 0.62 + 66, w / 2 - (narrow ? 56 : 72));
  const dy = Math.min(h / 2 - (short ? 27 : 43), Math.max(h * 0.31, Math.min(w * 0.32, h * 0.36)));
  const sorted = Object.entries(points).sort((a, b) => a[1][1] - b[1][1]);
  const half = sorted.length / 2;
  for (const row of [0, 1]) {
    const pair = sorted.slice(row * half, (row + 1) * half).sort((a, b) => a[1][0] - b[1][0]);
    for (const [i, [key, [x, y, far]]] of pair.entries()) {
      if (!tags[key]) continue;
      const { tag, wire } = tags[key];
      wire.classList.toggle('opposite', !!far);
      const right = half === 1 ? x >= w / 2 : i === 1;
      const u = w / 2 + (right ? dx : -dx),
        v = h / 2 + (row ? dy : -dy);
      tag.style.left = u + 'px';
      tag.style.top = v + 'px';
      wire.firstChild.setAttribute('d', 'M' + u + ' ' + v + ' L' + x + ' ' + y);
      wire.lastChild.setAttribute('cx', x);
      wire.lastChild.setAttribute('cy', y);
    }
  }
}
