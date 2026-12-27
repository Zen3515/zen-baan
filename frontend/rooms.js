import { airNames } from './air-devices.js';
import { actionsFor, clamp, stoveLocations } from './model.js';
import { Fleet, hold, moreInfo, powerState } from './devices.js';
import { control, icon } from './ui.js';
import { applianceState, deviceTitle } from './appliances.js';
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
      for (const z of floor.zones.filter((z) => z.room === room.id)) {
        const entity = cfg.entities[z.id];
        const override =
          entity && cfg.controls.find((c) => c.entity === entity && c.rooms.includes(room.id));
        items.push({ ...override, entity, key: z.id, name: override?.name || z.name || z.id });
      }
      const devices = cfg.devices[room.id];
      if (room.air_devices)
        for (const [air, name] of Object.entries(airNames)) {
          const entity = devices?.[air] || (air === 'tower_swing' ? devices?.tower_fan : null);
          items.push({ air, name, symbol: air, entity, roomId: room.id });
        }
      if (room.water_pump === true) {
        items.push({
          pump: room.id,
          symbol: 'pump',
          name: 'Pump',
          entity: devices?.water_pump,
          location: (floor.short_name || floor.name) + ' · ' + (room.name || room.id),
        });
      }
      for (const kind of ['stove', 'tv', 'washer', 'dishwasher']) {
        const entity = devices?.[kind] || (kind === 'tv' && devices?.media_player);
        if (!entity) continue;
        if ((kind === 'washer' || kind === 'dishwasher') && !room.fixtures?.[kind]) continue;
        const symbol = kind === 'stove' && room.hob_layout === 'induction_3' ? 'induction' : kind;
        if (kind === 'stove') {
          if (!stoveRooms.has(room.id)) continue;
          const badge = control(
            symbol,
            deviceTitle(kind, room),
            () => (this.current === room ? this.act({ kind, entity }) : this.focus(room, kind)),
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
          name: deviceTitle(kind, room),
          symbol,
          details: kind === 'tv' ? devices.media_player || entity : entity,
        });
      }
      for (const c of cfg.controls)
        if (c.rooms.includes(room.id) && !items.some((i) => i.entity === c.entity)) items.push(c);
      const group = element('div', 'room');
      group.dataset.room = room.id;
      this.selector.add(new Option(room.name || room.id, room.id));
      const nodes = items.map((item) => {
        const { entity } = item;
        const state = card.ha.states[entity];
        const label = item.name || state?.attributes?.friendly_name || entity;
        let pin, surface;
        if (item.kind) {
          pin = control(item.symbol, label, () => this.focus(room, item.kind));
          pin.className = 'appliance-pin';
          pin.dataset.appliance = item.kind;
          hold(pin, () => this.info(item.details));
          if (room.surfaces?.[item.kind] && card.ui.dataset.quality === 'lite') {
            surface = element('div', 'surface ' + item.kind);
            this.layer.prepend(surface);
          }
          this.layer.append(pin);
          const heat =
            item.kind === 'stove' && room.fixtures?.stove ? element('div', 'heat') : null;
          if (heat) {
            heat.innerHTML = icon('heat');
            heat.hidden = true;
            this.layer.append(heat);
          }
          this.pins.push({
            pin,
            room,
            heat,
            surface,
            point: room.fixtures?.[item.kind] || center(room),
          });
        }
        const device = this.device(item, label);
        group.append(device.btn);
        return { item, ...device, label, pin, surface };
      });
      const summary = control('', room.name || room.id, () => this.roomTap(entry));
      summary.className = 'device summary';
      summary.dataset.summary = room.id;
      group.append(summary);
      const entry = { room, group, nodes, summary };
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
    this.bar.append(this.back, this.selector, this.roomButton);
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
      if (!this.current && this.fleet.pick(e)) return;
      const rect = stage.getBoundingClientRect();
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
    if (key) btn.dataset.circuit = key;
    if (key && !entity) {
      btn.dataset.preview = 'true';
      btn.setAttribute('aria-label', label + ' · Unlinked light · Preview only');
    }
    if (item.kind) {
      btn.dataset.appliance = item.kind;
      hold(btn, () => this.info(item.details));
    }
    if (key && this.card.floor.zones.find((z) => z.id === key)?.rgb && entity?.startsWith('light.'))
      hold(btn, () => this.info(entity));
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
    this.climate(null);
    this.fleet.close();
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
    } else if (room && view.project) {
      const [x, z, X, Z] = room.bounds;
      const point = center(room);
      point[1] += floor.elevation;
      const span = Math.max(2.7, 1.46 * Math.hypot(X - x, Z - z));
      const count = this.groups.find((g) => g.room === room).controls.length;
      const { stage } = this.card;
      // Give crowded rooms enough space for touch targets. Limit the extra
      // zoom so the room remains recognizable, even with many entities.
      const available = Math.min(stage.clientWidth, stage.clientHeight / 0.8);
      const fit = (available * roomWidth(view.project, room).units) / (count * 64 + 24);
      if (room.air_devices && view.fixture)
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
      const controls = hideUnlinked ? entry.nodes.filter((n) => n.item.entity) : entry.nodes;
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
          strip.style.setProperty('--count', controls.length);
        }
        this.dock.append(strip);
      }
      entry.visible = active && controls.length ? (r ? controls : [entry.summary]) : [];
      entry.group.hidden = !entry.visible.length || !this.card.view.project;
      entry.summary.hidden = !!r || !controls.length;
      for (const n of entry.nodes) {
        n.btn.hidden = !strip || (hideUnlinked && !n.item.entity);
        n.docked = n.btn.hidden ? null : this.device(n.item, n.label);
        if (n.docked) strip.append(n.docked.btn);
        n.footer = null;
        const identity = n.item.air
          ? entry.room.id + '.' + n.item.air
          : n.item.entity || n.item.pump;
        if (!r && !n.item.key && controls.includes(n) && !shown.has(identity)) {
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
        const step = clamp(Math.floor(width / visible.length), 58, 80);
        const cols = Math.max(1, Math.floor(width / step));
        group.classList.toggle('overflow', cols < visible.length);
        group.style.width = Math.min(cols, visible.length) * step + 'px';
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
    for (const { pin, room, point, surface, heat } of this.pins) {
      pin.hidden = true;
      const [x, y] = view.project([point[0], point[1] + floor.elevation, point[2]]);
      if (heat) {
        heat.style.left = Math.round(x) + 'px';
        heat.style.top = Math.round(y) + 'px';
      }
      if (surface) {
        const kind = pin.dataset.appliance;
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
      if (this.current) continue;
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
  sync() {
    const { state, ha, buttons } = this.card;
    this.fleet.sync();
    for (const { entity, room, badge } of this.stoves) {
      const s = ha.states[entity],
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
        if (n.item.air) {
          this.card.air.paint(n);
          continue;
        }
        if (n.item.pump) {
          this.card.pumps.paint(n);
          continue;
        }
        const s = ha.states[entity];
        if (n.item.kind) {
          const status = powerState(s);
          if (n.surface) n.surface.hidden = !status;
          const text = status == null ? 'Unknown' : status ? 'On' : 'Off';
          const machine = ['washer', 'dishwasher'].includes(n.item.kind);
          const detail = machine
            ? applianceState(ha.states, this.card.cfg.devices[n.item.roomId], n.item.kind)
            : null;
          const title = label + ' · ' + (detail?.summary || text);
          n.caption.textContent = title;
          if (docked) docked.caption.textContent = title;
          for (const b of [btn, docked?.btn, footer, n.pin])
            if (b) {
              b.dataset.power = status == null ? 'unknown' : status ? 'on' : 'off';
              b.title = title + ' · Hold for details';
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
        if (key && state[':rgb:' + key] != null) {
          const rgb = state[':rgb:' + key];
          for (const b of [btn, docked?.btn, buttons.get(key)]) {
            if (!b) continue;
            b.classList.toggle('rainbow', on && rgb === -1);
            b.style.setProperty(
              '--lamp',
              rgb === -1 ? '#f599c3' : '#' + rgb.toString(16).padStart(6, '0'),
            );
            b.classList.toggle('rgb-lamp', on);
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
                  : 'Unlinked light · Preview only');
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
  act({ entity, key, action, kind, pump, air, roomId }) {
    if (air) return this.card.air.toggle(roomId, air);
    if (pump) return this.card.pumps.toggle(pump);
    if (kind && this.card.appliances.has(kind, entity))
      return this.card.appliances.show(kind, entity);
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
