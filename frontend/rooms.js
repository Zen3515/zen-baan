import { deskEntity, deskStatus, DeskPanel } from './desk.js';
import { airNames, hasAir } from './air-devices.js';
import { floorLights, actionsFor, clamp, stoveLocations } from './model.js';
import { Fleet, hold, lightDetails, moreInfo, powerState } from './devices.js';
import { control, icon } from './ui.js';
import { applianceState, applianceStates, deviceTitle } from './appliances.js';
import { CameraViewer } from './cameras.js';

function element(tag, cls, text) {
  const el = document.createElement(tag);
  el.className = cls;
  if (text != null) el.textContent = text;
  return el;
}
function center(r) {
  const [x, z, X, Z] = r.bounds;
  return [(x + X) / 2, 0.19, (z + Z) / 2];
}
// The horizontal line through the room centre ends at the first pair of
// opposite walls. Its length changes with both orbit and zoom.
export function roomWidth(project, { bounds: [x, z, X, Z] }) {
  const [origin] = project([0, 0, 0]);
  const dx = Math.abs(project([1, 0, 0])[0] - origin);
  const dz = Math.abs(project([0, 0, 1])[0] - origin);
  const scale = Math.hypot(dx, dz);
  const units = scale ? Math.min(((X - x) * scale) / dx, ((Z - z) * scale) / dz) : 0;
  return { units, pixels: units * scale };
}
// Reserve the button and its caption as one box. Keep the nearest free
// position, or leave the control in the dock when its model is out of view.
export function fixtureBox(x, y, width, w, h, boxes) {
  const height = 80;
  if (x < 0 || x > w || y < 0 || y > h || w < width + 8 || h < height + 8) return;
  const sx = (u) => clamp(u, width / 2 + 4, w - width / 2 - 4);
  const sy = (v) => clamp(v, height / 2 + 4, h - height / 2 - 4);
  const cx = sx(x),
    cy = sy(y + 11);
  const free = (u, v) =>
    boxes.every(
      ([a, b, s, t]) =>
        Math.abs(u - a) >= (s + width) / 2 + 4 || Math.abs(v - b) >= (t + height) / 2 + 4,
    );
  if (free(cx, cy)) return [cx, cy, width, height];
  // A small screen may need a diagonal shift between two controls.
  const xs = new Set([cx]),
    ys = new Set([cy]);
  for (const [a, b, s, t] of boxes) {
    for (const sign of [-1, 1]) {
      xs.add(sx(a + sign * ((s + width) / 2 + 5)));
      ys.add(sy(b + sign * ((t + height) / 2 + 5)));
    }
  }
  let best,
    distance = 106;
  for (const u of xs)
    for (const v of ys) {
      const d = Math.hypot(u - x, v - y - 11);
      if (d < distance && free(u, v)) {
        best = [u, v, width, height];
        distance = d;
      }
    }
  return best;
}

function available(state) {
  return state && !['unavailable', 'unknown'].includes(state.state);
}
function symbol(entity) {
  const domain = entity?.split('.')[0];
  if (domain === 'climate') return 'climate';
  if (!domain || domain === 'light') return 'bulb';
  if (['button', 'input_button', 'scene'].includes(domain)) return 'play';
  if (['switch', 'input_boolean', 'fan'].includes(domain)) return 'power';
  return 'sensor';
}

// Invert two projected unit vectors on the floor plane. This works for
// orthographic cameras at any orbit angle and for exported Lite images.
export function roomAt(project, rooms, elevation, x, y) {
  const h = elevation + 0.15;
  const [u, v] = project([0, h, 0]);
  const [ax, ay] = project([1, h, 0]),
    [bx, by] = project([0, h, 1]);
  const a = ax - u,
    b = bx - u,
    c = ay - v,
    d = by - v,
    det = a * d - b * c;
  if (Math.abs(det) < 1e-5) return;
  const X = ((x - u) * d - (y - v) * b) / det,
    Z = ((y - v) * a - (x - u) * c) / det;
  return rooms.find(({ bounds: [x0, z0, x1, z1] }) => X >= x0 && X < x1 && Z >= z0 && Z < z1);
}

export class Rooms {
  constructor(card) {
    this.card = card;
    this.layer = card.el('.rooms');
    this.dock = card.el('.room-dock');
    this.bar = card.el('.focusbar');
    this.panel = card.el('.climate');
    this.groups = [];
    this.pending = new Set();
    const { stage, view, floor, cfg } = card;
    this.fleet = new Fleet(card);
    this.cameras = new CameraViewer(card);
    this.stoves = [];
    const stoveRooms = stoveLocations(card.home);
    this.pins = [];
    this.gateRoom = floor.gate?.room || 'gate';
    // On touch screens a browser can hit-test the compatibility click again
    // after pointerup has moved the camera and inserted new buttons.
    this.pressOrigin = (e) => {
      if (e.isPrimary) this.pressedButton = e.target.closest('button');
    };
    this.guardClick = (e) => {
      // Keep keyboard, assistive, and programmatic activation independent of touch.
      if (!e.detail && !e.pointerType) return;
      const origin = this.pressedButton;
      this.pressedButton = undefined;
      const button = e.target.closest('button');
      if (origin !== undefined && button && button !== origin) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    };
    card.ui.addEventListener('pointerdown', this.pressOrigin, true);
    card.ui.addEventListener('click', this.guardClick, true);
    this.dismiss = (e) => {
      if (this.ac && !e.composedPath().includes(this.panel)) this.climate(null);
      if (this.fleet.open && !e.composedPath().includes(this.fleet.root)) this.fleet.close();
    };
    card.ui.addEventListener('pointerdown', this.dismiss);
    if (!floor.rooms.length && !this.fleet.button) return;
    this.selector = element('select', 'room-picker');
    this.selector.setAttribute('aria-label', 'Focus room');
    this.selector.add(new Option('Rooms', ''));
    for (const room of floor.rooms) {
      const items = [];
      for (const z of floorLights(floor).filter((z) => z.room === room.id)) {
        const entity = cfg.entities[z.id];
        const override =
          entity && cfg.controls.find((c) => c.entity === entity && c.rooms.includes(room.id));
        items.push({ ...override, entity, key: z.id, name: override?.name || z.name || z.id });
      }
      const devices = cfg.devices[room.id];
      if (room.air_devices)
        for (const [air, name] of Object.entries(airNames)) {
          if (!hasAir(room, air)) continue;
          const entity =
            air === 'tower_speed'
              ? devices?.tower_fan
              : devices?.[air] || (air === 'tower_swing' ? devices?.tower_fan : null);
          if (air === 'tower_speed' && !entity?.startsWith('fan.')) continue;
          items.push({ air, name, symbol: air, entity, roomId: room.id });
        }
      if (room.fixtures?.desk)
        items.push({ desk: room, symbol: 'desk', name: 'Desk', entity: deskEntity(devices) });
      if (room.water_pump === true) {
        items.push({
          pump: room.id,
          symbol: 'pump',
          name: 'Pump',
          entity: devices?.water_pump,
          location: (floor.short_name || floor.name) + ' · ' + (room.name || room.id),
        });
      }
      for (const kind of ['stove', 'tv', 'soundbar', 'washer', 'dishwasher']) {
        const entity = devices?.[kind] || (kind === 'tv' ? devices?.media_player : undefined);
        if (kind === 'soundbar' && !room.fixtures?.soundbar) continue;
        if (!entity && !(['tv', 'soundbar'].includes(kind) && room.fixtures?.[kind])) continue;
        if ((kind === 'washer' || kind === 'dishwasher') && !room.fixtures?.[kind]) continue;
        const symbol = kind === 'stove' && room.hob_layout === 'induction_3' ? 'induction' : kind;
        if (kind === 'stove') {
          if (!stoveRooms.has(room.id)) continue;
          const badge = control(
            symbol,
            deviceTitle(kind, room),
            () =>
              this.current === room || card.appliances.has(kind, entity, room.id)
                ? this.act({ kind, entity, roomId: room.id })
                : this.focus(room, kind),
            'Stove',
          );
          badge.dataset.stove = room.id;
          badge.hidden = true;
          card.el('.stove-status').append(badge);
          this.stoves.push({ entity, room, badge });
        }
        items.push({
          kind,
          roomId: room.id,
          entity,
          name: kind === 'soundbar' ? 'Soundbar' : deviceTitle(kind, room),
          symbol,
          details: kind === 'tv' ? devices?.media_player || entity : entity,
        });
      }
      for (const c of cfg.controls)
        if (c.rooms.includes(room.id) && !items.some((i) => i.entity === c.entity)) items.push(c);
      const group = element('div', 'room');
      group.dataset.room = room.id;
      this.selector.add(new Option(room.name || room.id, room.id));
      const fixtures = new Map();
      const nodes = items.map((item) => {
        const { entity } = item;
        const state = card.ha.states[entity];
        const label = item.name || state?.attributes?.friendly_name || entity;
        let pin, surface;
        if (item.kind) {
          if (entity && item.kind !== 'soundbar') {
            pin = control(item.symbol, label, () =>
              card.appliances.has(item.kind, entity, room.id)
                ? this.act(item)
                : this.focus(room, item.kind),
            );
            pin.className = 'appliance-pin';
            pin.dataset.appliance = item.kind;
            hold(pin, () => this.info(item.details));
            this.layer.append(pin);
          }
          if (room.surfaces?.[item.kind] && card.ui.dataset.quality === 'lite') {
            surface = element('div', 'surface ' + item.kind);
            this.layer.prepend(surface);
          }
          const heat =
            item.kind === 'stove' && room.fixtures?.stove ? element('div', 'heat') : null;
          if (heat) {
            heat.innerHTML = icon('heat');
            heat.hidden = true;
            this.layer.append(heat);
          }
          this.pins.push({
            kind: item.kind,
            pin,
            room,
            heat,
            surface,
            point: room.fixtures?.[item.kind] || center(room),
          });
        }
        const device = this.device(item, label);
        let key = item.air || item.kind;
        if (item.desk) key = 'desk';
        if (item.pump) key = 'water_pump';
        if (key === 'tower_swing' || key === 'tower_speed') key = 'tower_fan';
        if (key && !fixtures.has(key)) {
          const part = key === 'tower_fan' ? 'tower' : 'purifier';
          const point =
            room.fixtures?.[key] || (item.air && view.deviceCenter?.(room.air_devices[part]));
          if (point) {
            const anchor = element('div', 'room');
            anchor.dataset.room = room.id;
            anchor.dataset.fixture = key;
            this.layer.append(anchor);
            fixtures.set(key, { point, anchor });
          }
        }
        const fixture = fixtures.get(key);
        (fixture?.anchor || group).append(device.btn);
        return { item, ...device, label, pin, surface, fixture };
      });
      const summary = control('', room.name || room.id, () => this.roomTap(entry));
      summary.className = 'device summary';
      summary.dataset.summary = room.id;
      group.append(summary);
      const speed = nodes.find((n) => n.item.air === 'tower_speed');
      const entry = { room, group, nodes, summary, fixtures, speed };
      this.layer.append(group);
      this.groups.push(entry);
    }
    this.back = control('back', 'All rooms', () => this.focus(null));
    this.back.hidden = true;
    this.selector.onchange = () =>
      this.focus(floor.rooms.find((r) => r.id === this.selector.value));
    this.roomButton = control('bulb', 'Room lights', () =>
      this.roomTap(this.groups.find((g) => g.room === this.current)),
    );
    this.roomButton.className = 'room-switch';
    if (floor.rooms.length) this.bar.append(this.back, this.selector, this.roomButton);
    this.down = (e) => {
      this.start =
        !this.fleet.selected && e.isPrimary && e.button === 0 && !e.target.closest('button')
          ? [e.clientX, e.clientY]
          : null;
    };
    this.move = (e) => {
      if (this.start && Math.hypot(e.clientX - this.start[0], e.clientY - this.start[1]) > 6)
        this.start = null;
    };
    this.up = (e) => {
      this.move(e);
      if (!this.start || !view.project) return;
      this.start = null;
      if (this.fleet.pick(e)) return;
      if (!floor.rooms.length) return;
      const rect = stage.getBoundingClientRect();
      // The appliance can also be selected on its projected control panel.
      const item = this.card.appliances.at(
        floor,
        view,
        e.clientX - rect.left,
        e.clientY - rect.top,
        this.current,
      );
      if (item) return this.card.appliances.show(item.k, item.id, item.room.id);
      const r =
        view.pickRoom?.(e) ||
        roomAt(
          view.project,
          floor.rooms,
          floor.elevation,
          e.clientX - rect.left,
          e.clientY - rect.top,
        );
      if (r && r !== this.current) this.focus(r);
      else if (!r && this.current) this.focus(null);
    };
    stage.addEventListener('pointerdown', this.down);
    stage.addEventListener('pointermove', this.move);
    stage.addEventListener('pointerup', this.up);
    this.cancel = () => {
      this.start = null;
    };
    stage.addEventListener('pointercancel', this.cancel);
    this.filter();
  }
  device(item, label) {
    const { entity, key } = item;
    const btn = control(item.symbol || item.kind || (key ? 'bulb' : symbol(entity)), label, () =>
      this.act(item),
    );
    btn.className = 'device';
    if ((item.pump || item.air) && entity) hold(btn, () => this.info(entity));
    if (item.desk) {
      btn.dataset.desk = item.desk.id;
      btn.setAttribute('aria-haspopup', 'dialog');
      if (!entity) btn.dataset.preview = 'true';
    }
    if (key) btn.dataset.circuit = key;
    if (key && !entity) {
      btn.dataset.preview = 'true';
      btn.setAttribute('aria-label', label + ' · Unlinked light · Preview only');
    }
    if (item.kind) {
      btn.dataset.appliance = item.kind;
      if (entity) hold(btn, () => this.info(item.details));
      else btn.dataset.preview = 'true';
    }
    if (!item.kind && item.action !== 'none') lightDetails(btn, this.card, entity);
    if (entity) btn.dataset.entity = entity;
    const short =
      item.key === 'front_panels' && label === 'Front panels'
        ? 'Panels'
        : String(label).split(' · ').pop();
    const caption = element(
      'span',
      'caption',
      short.toLowerCase() === 'air conditioning' ? 'AC' : short,
    );
    const value = element('span', 'reading');
    btn.append(value, caption);
    return { btn, caption, value };
  }
  preferred({ room, lights }) {
    const keys = [this.card.cfg.room_lights[room.id]].flat();
    return lights.filter(
      ({ item, btn }) =>
        !btn.disabled &&
        keys.includes(item.key || item.entity) &&
        (!item.action || item.action === 'toggle'),
    );
  }
  roomTap(entry) {
    if (!entry) return;
    const { room, lights } = entry;
    if (this.current && this.current !== room) return this.focus(room);
    if (lights.some((l) => l.btn.getAttribute('aria-busy') === 'true')) return;
    const active = lights.filter((n) => n.btn.getAttribute('aria-pressed') === 'true');
    const target = active.length ? 0 : 1;
    const handled = new Set();
    for (const { item, btn } of target ? this.preferred(entry) : active) {
      const id = item.entity || item.key;
      if (handled.has(id) || btn.disabled || (item.action && item.action !== 'toggle')) continue;
      handled.add(id);
      if (item.entity) this.card.commands.changeLight(item.entity, target);
      else this.card.toggle(item.key, target);
    }
    if (!handled.size && room !== this.current) this.focus(room);
  }
  dispose() {
    const { stage, ui } = this.card;
    if (this.down) {
      stage.removeEventListener('pointerdown', this.down);
      stage.removeEventListener('pointermove', this.move);
      stage.removeEventListener('pointerup', this.up);
      stage.removeEventListener('pointercancel', this.cancel);
    }
    ui.removeEventListener('pointerdown', this.pressOrigin, true);
    ui.removeEventListener('click', this.guardClick, true);
    ui.removeEventListener('pointerdown', this.dismiss);
    this.desk?.dialog.close();
    this.cameras.dispose();
    this.card.el('.stove-status').replaceChildren();
    this.fleet.dispose();
    this.climate(null);
    this.layer.replaceChildren();
    this.dock.replaceChildren();
    this.bar.replaceChildren();
    ui.classList.remove('focused', 'gate-focus', 'fixture-focus');
  }
  focus(room, kind) {
    if (!this.selector) return;
    if (room !== this.current && this.card.assist?.voice) this.card.assist.cancelVoice();
    this.climate(null);
    this.fleet.close();
    this.desk?.dialog.close();
    this.current = room;
    this.cameras.focus(room);
    this.selector.value = room?.id || '';
    this.back.hidden = !room;
    const { view, floor, ui } = this.card;
    ui.classList.toggle('focused', !!room);
    ui.classList.toggle('gate-focus', room?.id === this.gateRoom);
    const detail =
      room?.fixtures?.[kind] &&
      (['washer', 'dishwasher'].includes(kind) ||
        (kind === 'stove' && room.hob_layout === 'induction_3')) &&
      view.fixture;
    ui.classList.toggle('fixture-focus', !!detail);
    if (detail) {
      const point = [...room.fixtures[kind]];
      point[1] += floor.elevation;
      view.fixture(point, kind, room.fixture_hide?.[kind]);
    } else if (room?.focus && view.project) {
      // Aim into a shaft or other tall room instead of centering at floor level.
      const { target, span, direction } = room.focus;
      const [x, y, z] = target;
      view.focus([x, y + floor.elevation, z], span, view.fixture ? direction : undefined);
    } else if (room && view.project) {
      const [x, z, X, Z] = room.bounds;
      const point = center(room);
      point[1] += floor.elevation;
      const span = Math.max(2.7, 1.46 * Math.hypot(X - x, Z - z));
      const count = this.groups
        .find((g) => g.room === room)
        .controls.filter((n) => !n.fixture).length;
      const { stage } = this.card;
      // Give crowded rooms enough space for touch targets. Limit the extra
      // zoom so the room remains recognizable, even with many entities.
      const available = Math.min(stage.clientWidth, stage.clientHeight / 0.8);
      const fit = (available * roomWidth(view.project, room).units) / (count * 64 + 24);
      if (room.air_devices?.tower && view.fixture)
        view.focus([point[0], floor.elevation + 0.77, point[2]], 6.45, [0.91, 1.49, -0.46]);
      else view.focus(point, count > 1 && fit ? clamp(fit, span * 0.48, span) : span);
    } else view.focus(null);
    this.filter();
  }
  filter() {
    const { el, hideUnlinked } = this.card;
    if (!this.roomButton) return this.card.filterFooter();
    const r = this.current;
    this.roomButton.hidden = true;
    const footer = el('footer');
    footer.querySelectorAll('.extra').forEach((e) => e.remove());
    this.dock.replaceChildren();
    const shown = new Set();
    for (const entry of this.groups) {
      const active = !r || entry.room === r;
      // Use the same circuits for the layout, badges and group actions. Hidden
      // preview lights still belong to the renderer and keep their state.
      const controls = entry.nodes.filter(
        (n) =>
          (!hideUnlinked || n.item.entity) &&
          (n !== entry.speed || this.card.air.read(entry.room.id, 'tower_speed').supported),
      );
      entry.controls = controls;
      entry.lights = controls.filter((n) => n.item.key || n.item.entity?.startsWith('light.'));
      entry.summary.innerHTML = icon(entry.lights.length ? 'bulb' : 'sensor');
      if (entry.lights.some((n) => n.btn.dataset.preview)) entry.summary.dataset.preview = 'true';
      else delete entry.summary.dataset.preview;
      // Keep the original controls anchored to the room. Only the selected
      // room needs a second set of controls in the scrollable strip.
      const strip = active && r && controls.length ? element('div', 'room') : null;
      if (strip) {
        entry.group.scrollLeft = 0;
        strip.dataset.room = entry.room.id;
        if (entry.room.air_devices) {
          strip.dataset.airGroup = 'true';
          if (controls.length > 7) strip.dataset.many = 'true';
          strip.style.setProperty('--count', controls.length);
        }
        this.dock.append(strip);
      }
      entry.visible =
        active && controls.length ? (r ? controls.filter((n) => !n.fixture) : [entry.summary]) : [];
      for (const fixture of entry.fixtures.values()) {
        fixture.count = strip ? controls.filter((n) => n.fixture === fixture).length : 0;
        fixture.anchor.hidden = true;
      }
      entry.group.hidden = !entry.visible.length || !this.card.view.project;
      entry.summary.hidden = !!r || !controls.length;
      for (const n of entry.nodes) {
        n.btn.hidden = !strip || !controls.includes(n);
        n.docked = n.btn.hidden ? null : this.device(n.item, n.label);
        if (n.docked) strip.append(n.docked.btn);
        n.footer = null;
        const identity = n.item.air
          ? entry.room.id + '.' + n.item.air
          : n.item.entity || n.item.pump;
        if (!r && !n.item.key && identity && controls.includes(n) && !shown.has(identity)) {
          const b = control(
            n.item.symbol || n.item.kind || symbol(n.item.entity),
            n.label,
            () => this.act(n.item),
            n.label,
          );
          if (n.item.kind) {
            b.dataset.appliance = n.item.kind;
            hold(b, () => this.info(n.item.details));
          }
          if (!n.item.kind && n.item.action !== 'none') lightDetails(b, this.card, n.item.entity);
          if (n.item.air === 'tower_speed') hold(b, () => this.info(n.item.entity));
          b.className = 'extra';
          n.footer = b;
          shown.add(identity);
          footer.append(b);
        }
      }
    }
    this.card.filterFooter();
    footer.scrollLeft = this.dock.scrollLeft = 0;
    this.sync();
    this.place();
  }
  place() {
    const { view, stage, floor } = this.card;
    if (!view?.project) return;
    const w = stage.clientWidth,
      h = stage.clientHeight;
    if (this.fleet.button && this.fleet.height !== h) {
      this.fleet.height = h;
      this.fleet.root.style.setProperty('--available-height', Math.max(88, h - 75) + 'px');
    }
    const boxes = [];
    for (const entry of this.groups) {
      const { room, group, visible } = entry;
      if (!visible.length) continue;
      if (this.current) {
        const point = center(room);
        point[1] += floor.elevation;
        const [x, y] = view.project(point);
        // Follow the camera, including orbit and pan. Never clamp a group to
        // the screen edge over a different room when its anchor goes offscreen.
        group.hidden = x < 0 || x > w || y < 0 || y > h;
        // Keep a single row inside this room, even when zoomed back out.
        // Excess controls scroll here and remain available in the dock.
        const width = Math.min(w - 12, roomWidth(view.project, room).pixels - 16);
        const step = clamp(
          Math.floor(width / visible.length),
          58,
          w < 380 && entry.fixtures.size ? 68 : 80,
        );
        const cols = Math.max(1, Math.floor(width / step));
        group.classList.toggle('overflow', cols < visible.length);
        const used = Math.min(cols, visible.length) * step;
        if (!group.hidden) boxes.push([x, y + 11, used, 80]);
        group.style.width = used + 'px';
        group.style.setProperty('--step', step + 'px');
        group.style.transform = `translate3d(${Math.round(x)}px,${Math.round(y)}px,0) translate(-50%, calc(-50% + 11px))`;
        continue;
      }
      const point = [...(room.anchor || center(room))];
      point[1] += floor.elevation;
      const [x, y] = view.project(point);
      const size = w < 610 ? 34 : 40;
      const perRow = Math.max(1, Math.floor((w - 26) / size));
      const n = Math.min(perRow, visible.length);
      const width = n * size,
        height = Math.ceil(visible.length / perRow) * size;
      const cx = clamp(x, width / 2 + 4, w - width / 2 - 4),
        cy = clamp(y, height / 2 + 4, h - height / 2 - 4);
      // Don't let a neighbouring marker intercept a tap. Hidden markers
      // remain reachable through the room selector and scrollable dock.
      const overlaps = () =>
        boxes.some(
          ([a, b, s, t]) =>
            Math.abs(cx - a) < (s + width) / 2 && Math.abs(cy - b) < (t + height) / 2,
        );
      group.hidden = overlaps() || x < 0 || x > w || y < 0 || y > h;
      if (group.hidden) continue;
      boxes.push([cx, cy, width, height]);
      group.style.width = width + 'px';
      group.style.setProperty('--step', size + 'px');
      group.style.transform = `translate3d(${Math.round(cx)}px,${Math.round(cy)}px,0) translate(-50%,-50%)`;
    }
    if (this.current) {
      const { fixtures } = this.groups.find((g) => g.room === this.current);
      if (fixtures.size) this.placeFixtures(fixtures, boxes, w, h);
    }
    for (const { pin, room, point, surface, heat, kind } of this.pins) {
      if (pin) pin.hidden = true;
      const [x, y] = view.project([point[0], point[1] + floor.elevation, point[2]]);
      if (heat) {
        heat.style.left = Math.round(x) + 'px';
        heat.style.top = Math.round(y) + 'px';
      }
      if (surface) {
        const [width, height, yaw] = room.surfaces[kind];
        const a = (yaw * Math.PI) / 180,
          cos = Math.cos(a),
          sin = Math.sin(a);
        const [u, v, b] = [point[0], point[1] + floor.elevation, point[2]];
        const [ax, ay] = view.project([u + width * cos, v, b - width * sin]);
        const [bx, by] = view.project(
          kind === 'tv' ? [u, v - height, b] : [u + height * sin, v, b + height * cos],
        );
        const dx = ax - x,
          dy = ay - y,
          ex = bx - x,
          ey = by - y;
        surface.style.transform = `matrix(${dx / 100},${dy / 100},${ex / 100},${ey / 100},${x - (dx + ex) / 2},${y - (dy + ey) / 2})`;
        surface.style.visibility = dx * ey > ex * dy ? 'visible' : 'hidden';
      }
      if (this.current || !pin) continue;
      // Prefer the real fixture. Offset only if a room bulb would obscure it.
      for (const [dx, dy] of [
        [0, 0],
        [0, -40],
        [40, 0],
        [-40, 0],
        [0, 40],
      ]) {
        const u = x + dx,
          v = y + dy;
        if (
          u < 19 ||
          u > w - 19 ||
          v < 19 ||
          v > h - 19 ||
          boxes.some(
            ([a, b, s, t]) => Math.abs(u - a) < (s + 36) / 2 && Math.abs(v - b) < (t + 36) / 2,
          )
        )
          continue;
        boxes.push([u, v, 36, 36]);
        pin.hidden = false;
        pin.style.left = Math.round(u) + 'px';
        pin.style.top = Math.round(v) + 'px';
        break;
      }
    }
  }
  placeFixtures(fixtures, boxes, w, h) {
    const { stage, view, floor } = this.card;
    const rect = stage.getBoundingClientRect();
    // Reserve the room picker, status, and camera controls as well as the light row.
    for (const el of this.card.ui.querySelectorAll(
      '.focusbar, .stove-status button:not([hidden]), .camera, .view-tools > button, .fleet > button',
    )) {
      const b = el.getBoundingClientRect();
      if (b.width && b.height)
        boxes.push([b.x - rect.x + b.width / 2, b.y - rect.y + b.height / 2, b.width, b.height]);
    }
    // Preserve a clear view of the objects in a busy work area. If the
    // viewport is tight, prefer keeping the controls reachable.
    const keepClear =
      this.current?.fixtures?.desk || this.current?.fixtures?.soundbar
        ? Array.from(fixtures.values(), ({ point }) => {
            const [x, y] = view.project([point[0], point[1] + floor.elevation, point[2]]);
            return [x, y, 42, 40];
          })
        : [];
    for (const { anchor, point, count } of fixtures.values()) {
      if (!count) continue;
      const [x, y] = view.project([point[0], point[1] + floor.elevation, point[2]]);
      const step = w < 380 ? 66 : 72;
      const box =
        (keepClear.length && fixtureBox(x, y, step * count, w, h, boxes.concat(keepClear))) ||
        fixtureBox(x, y, step * count, w, h, boxes);
      anchor.hidden = !box;
      if (!box) continue;
      boxes.push(box);
      const [u, v] = box;
      anchor.style.setProperty('--step', step + 'px');
      anchor.style.transform = `translate3d(${Math.round(u)}px,${Math.round(v)}px,0) translate(-50%, -50%)`;
      const dx = x - u,
        dy = y - v + 11;
      anchor.style.setProperty('--distance', Math.hypot(dx, dy) + 'px');
      anchor.style.setProperty('--angle', Math.atan2(dy, dx) + 'rad');
    }
  }
  sync() {
    // Fan capabilities can arrive after the floor has loaded.
    if (
      this.groups.some(
        ({ speed, controls, room }) =>
          speed &&
          controls.includes(speed) !== this.card.air.read(room.id, 'tower_speed').supported,
      )
    )
      return this.filter();
    if (this.desk?.dialog.open) this.desk.paint();
    const { state, ha, buttons } = this.card;
    const devices = applianceStates(ha);
    this.fleet.sync();
    for (const { entity, room, badge } of this.stoves) {
      const s = devices[entity],
        on = powerState(s),
        unit = s?.attributes?.unit_of_measurement;
      const reading =
        on && ['W', 'kW'].includes(unit) && Number.isFinite(Number(s.state))
          ? ' · ' + Number(Number(s.state).toFixed(unit === 'W' ? 0 : 2)) + ' ' + unit
          : '';
      const label =
        (!this.current ? (room.name || room.id) + ' · ' : '') +
        deviceTitle('stove', room) +
        (on == null ? ' unknown' : ' on') +
        reading;
      badge.hidden = on === false || (!!this.current && this.current !== room);
      badge.dataset.power = on == null ? 'unknown' : on ? 'on' : 'off';
      if (badge.lastChild.textContent !== label) badge.lastChild.textContent = label;
      badge.title =
        label +
        ' · ' +
        (this.current === room ? 'View details' : 'Go to ' + (room.name || room.id));
      badge.setAttribute('aria-label', badge.title);
    }
    for (const { heat, room } of this.pins)
      if (heat) heat.hidden = this.current !== room || !state[':device:' + room.id + ':stove'];
    for (const { nodes } of this.groups)
      for (const n of nodes) {
        const {
          item: { key, entity },
          label,
          btn,
          value,
          docked,
          footer,
        } = n;
        if (n.item.desk) {
          const { reading, local } = deskStatus(this.card, n.item.desk);
          const title = ['Desk', reading, local ? 'Preview only' : 'Adjust height']
            .filter(Boolean)
            .join(' · ');
          for (const b of [btn, docked?.btn, footer]) {
            if (!b) continue;
            b.title = title;
            b.setAttribute('aria-label', title);
            if (b === footer) b.lastChild.textContent = 'Desk' + (reading ? ' · ' + reading : '');
            else b.querySelector('.reading').textContent = reading;
          }
          continue;
        }
        if (n.item.air) {
          this.card.air.paint(n);
          continue;
        }
        if (n.item.pump) {
          this.card.pumps.paint(n);
          continue;
        }
        const s = (n.item.kind ? devices : ha.states)[entity];
        if (n.item.kind) {
          const status = entity
            ? powerState(s)
            : !!state[':device:' + n.item.roomId + ':' + n.item.kind];
          if (n.surface) n.surface.hidden = !status;
          const text = status == null ? 'Unavailable' : status ? 'On' : 'Off';
          const machine = ['washer', 'dishwasher'].includes(n.item.kind);
          const detail = machine
            ? applianceState(devices, this.card.cfg.devices[n.item.roomId], n.item.kind)
            : null;
          const volume = s?.attributes?.volume_level;
          const audio =
            n.item.kind === 'soundbar' &&
            status &&
            (s?.attributes?.is_volume_muted
              ? 'Muted'
              : Number.isFinite(volume)
                ? Math.round(volume * 100) + '%'
                : '');
          const title = label + ' · ' + (audio || detail?.summary || text);
          if (n.item.kind === 'soundbar' || n.item.kind === 'tv') {
            value.textContent =
              status == null ? 'N/A' : n.item.kind === 'soundbar' ? audio || text : '';
            if (docked) docked.value.textContent = value.textContent;
          }
          // The dock has space for cycle details. Keep the map label short.
          const short = {
            soundbar: 'Soundbar',
            washer: 'Washer',
            dishwasher: 'Dishwasher',
            induction: 'Hob',
            stove: 'Stove',
          };
          const caption = value.textContent ? label : title;
          n.caption.textContent = (n.fixture && short[n.item.symbol]) || caption;
          if (docked) docked.caption.textContent = caption;
          for (const b of [btn, docked?.btn, footer, n.pin])
            if (b) {
              b.dataset.power = status == null ? 'unknown' : status ? 'on' : 'off';
              b.title = title + (entity ? ' · Hold for details' : ' · Preview only');
              b.setAttribute('aria-label', b.title);
              if (b === footer) b.lastChild.textContent = title;
            }
          continue;
        }
        const disabled =
          (key ? buttons.get(key).disabled : entity && !available(s)) ||
          this.pending.has(entity) ||
          this.card.commands.lights.has(entity);
        const on = key
          ? state[key] > 0
          : entity?.startsWith('light.')
            ? this.card.commands.level(entity) > 0
            : s?.state === 'on' ||
              (entity?.startsWith('climate.') && s?.state !== 'off' && !disabled);
        if (key && ':rgb:' + key in state) {
          const rgb = state[':rgb:' + key];
          for (const b of [btn, docked?.btn, buttons.get(key)]) {
            if (!b) continue;
            b.classList.toggle('rainbow', on && rgb === -1);
            b.classList.toggle('rgb-lamp', on && rgb != null);
            if (rgb == null) {
              b.style.removeProperty('--lamp');
              continue;
            }
            b.style.setProperty(
              '--lamp',
              rgb === -1 ? '#f599c3' : '#' + rgb.toString(16).padStart(6, '0'),
            );
          }
        }
        const a = s?.attributes || {};
        const reading = entity?.startsWith('climate.')
          ? a.current_temperature != null
            ? a.current_temperature + '°'
            : ''
          : entity?.startsWith('sensor.') && available(s)
            ? s.state + (a.unit_of_measurement || '')
            : '';
        value.textContent = reading;
        if (docked) docked.value.textContent = reading;
        for (const b of [btn, docked?.btn, footer])
          if (b) {
            b.disabled = disabled;
            b.setAttribute('aria-pressed', !!on);
            b.setAttribute('aria-busy', this.card.commands.lights.has(entity));
            b.title =
              label +
              ' · ' +
              (disabled
                ? 'Unavailable'
                : entity
                  ? reading || s?.state
                  : 'Unlinked light · Preview only') +
              (b.hasAttribute('aria-keyshortcuts') ? ' · Hold for details' : '');
          }
      }
    for (const entry of this.groups) {
      const { summary, room, lights } = entry;
      const count = lights.filter((n) => n.btn.getAttribute('aria-pressed') === 'true').length;
      const name = room.name || room.id;
      summary.setAttribute('aria-pressed', count > 0);
      const preferred = this.preferred(entry);
      summary.title = count
        ? name + ' · ' + count + ' on · Turn off room lights'
        : preferred.length
          ? name + ' · Turn on ' + preferred.map((n) => n.label).join(', ')
          : 'Focus ' + name;
      if (summary.dataset.preview) {
        const n = lights.filter((l) => l.btn.dataset.preview).length;
        summary.title +=
          ' · ' + n + ' unlinked ' + (n === 1 ? 'light' : 'lights') + ' (preview only)';
      }
      if (room === this.current) {
        if (summary.dataset.preview) this.roomButton.dataset.preview = 'true';
        else delete this.roomButton.dataset.preview;
        this.roomButton.hidden = !lights.length || (!count && !preferred.length);
        this.roomButton.title = summary.title;
        this.roomButton.setAttribute('aria-label', summary.title);
        this.roomButton.setAttribute('aria-pressed', count > 0);
      }
      summary.setAttribute('aria-label', summary.title);
    }
    if (this.ac) this.paintClimate();
  }
  info(id) {
    moreInfo(this.card, id);
  }
  act({ entity, key, action, kind, pump, air, roomId, desk }) {
    if (desk) {
      if (!this.desk?.dialog.open) this.desk = new DeskPanel(this.card, desk);
      return;
    }
    if (air) return this.card.air.toggle(roomId, air);
    if (pump) return this.card.pumps.toggle(pump);
    if ((kind === 'tv' || kind === 'soundbar') && !entity) {
      const id = ':device:' + roomId + ':' + kind;
      this.card.local[id] = !this.card.local[id];
      this.card.notice(
        (kind === 'tv' ? 'TV' : 'Soundbar') + ' preview only. Link it in Devices.',
        1800,
      );
      return this.card.sync();
    }
    if (kind && this.card.appliances.has(kind, entity, roomId))
      return this.card.appliances.show(kind, entity, roomId);
    if (kind) return this.info(entity);
    if (!entity) return this.card.toggle(key);
    action ||= actionsFor(entity)[0];
    if (action === 'none') return;
    if (action === 'more-info') return this.info(entity);
    if (action === 'climate') return this.climate(entity);
    if (action === 'toggle' && key) return this.card.toggle(key);
    if (action === 'toggle' && entity.startsWith('light.'))
      return this.card.commands.changeLight(entity);
    this.call(entity, action === 'activate' ? 'turn_on' : action);
  }
  async call(id, service, data = {}) {
    if (this.pending.has(id) || !available(this.card.ha.states[id])) return;
    this.pending.add(id);
    this.sync();
    try {
      await this.card.ha.callService(id.split('.')[0], service, { entity_id: id, ...data });
    } catch {
      if (this.card.rooms === this)
        this.card.notice('Unable to change ' + id + '. Check device availability and permissions.');
    } finally {
      this.pending.delete(id);
      if (this.card.rooms === this) this.sync();
    }
  }
  climate(id) {
    this.ac = id;
    this.panel.hidden = !id;
    this.panel.replaceChildren();
    if (!id) return;
    const { cfg, home } = this.card;
    const keys = new Set(cfg.controls.filter((c) => c.entity === id).flatMap((c) => c.rooms));
    const names = home.floors.flatMap((f) =>
      f.rooms.filter((r) => keys.has(r.id)).map((r) => r.name || r.id),
    );
    const header = element('div', 'ac-title');
    const name =
      cfg.controls.find((c) => c.entity === id)?.name ||
      this.card.ha.states[id]?.attributes?.friendly_name ||
      id;
    header.append(
      element('strong', '', name),
      control('close', 'Close climate', () => this.climate(null)),
    );
    const row = element('div', 'ac-adjust');
    this.temp = element('b', 'target');
    this.currentTemp = element('div', 'ac-current');
    this.dec = control('minus', 'Lower target', () => this.adjust(-1));
    this.inc = control('plus', 'Raise target', () => this.adjust(1));
    row.append(this.dec, this.temp, this.inc);
    this.modes = element('div', 'ac-modes');
    this.panel.append(
      header,
      element('div', 'ac-rooms', names.join(' · ')),
      row,
      this.currentTemp,
      this.modes,
      control('chevron', 'Climate details', () => this.info(id), 'More details'),
    );
    this.paintClimate();
  }
  adjust(direction) {
    const a = this.card.ha.states[this.ac]?.attributes;
    if (!Number.isFinite(a?.temperature)) return;
    const step = a.target_temp_step > 0 ? a.target_temp_step : 1;
    const temperature = clamp(
      +(a.temperature + step * direction).toFixed(3),
      a.min_temp ?? -Infinity,
      a.max_temp ?? Infinity,
    );
    this.call(this.ac, 'set_temperature', { temperature });
  }
  paintClimate() {
    const s = this.card.ha.states[this.ac],
      a = s?.attributes || {};
    const unit = this.card.ha.config?.unit_system?.temperature || '°C';
    const busy = !available(s) || this.pending.has(this.ac);
    const canSet =
      Number.isFinite(a.temperature) && (a.supported_features == null || a.supported_features & 1);
    this.temp.textContent = canSet ? a.temperature + unit : '—';
    this.dec.disabled = busy || !canSet || a.temperature <= a.min_temp;
    this.inc.disabled = busy || !canSet || a.temperature >= a.max_temp;
    this.currentTemp.textContent = !available(s)
      ? 'Unavailable'
      : [
          a.current_temperature != null ? 'Room ' + a.current_temperature + unit : '',
          a.hvac_action || s.state,
        ]
          .filter(Boolean)
          .join('  ·  ');
    const modes = Array.isArray(a.hvac_modes) ? a.hvac_modes : [];
    if (this.modes.dataset.keys !== modes.join(',')) {
      this.modes.dataset.keys = modes.join(',');
      this.modes.replaceChildren(
        ...modes.map((mode) => {
          const label = mode.replaceAll('_', ' ');
          return control(
            '',
            label,
            () => this.call(this.ac, 'set_hvac_mode', { hvac_mode: mode }),
            label,
          );
        }),
      );
    }
    for (const [i, b] of [...this.modes.children].entries()) {
      b.disabled = busy;
      b.setAttribute('aria-pressed', s?.state === modes[i]);
    }
  }
}
