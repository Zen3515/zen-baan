import { aliasLength, maxAliases } from './model.js';
import { control, icon } from './ui.js';

const label = (item) => item.name || item.id;
const matchKey = (text) =>
  String(text)
    .normalize()
    .toLowerCase()
    .replace(/[\s\u200b._-]+/g, '');
const aliasesFor = (raw, room) => raw.room_aliases?.[room.id] ?? room.aliases ?? [];
const count = (n, noun) => n + ' ' + noun + (n === 1 ? '' : 's');

function meter(element, zones, raw) {
  element.hidden = !zones.length;
  const linked = zones.filter((zone) => raw.entities?.[zone.id]).length;
  element.classList.toggle('complete', linked === zones.length);
  element.textContent = linked + '/' + zones.length;
  element.title = element.ariaLabel = linked + ' of ' + zones.length + ' lights linked';
}

// Build from zones, not light_links. A shared staircase has one physical circuit.
export function roomGroups(home) {
  return home.floors
    .map((floor) => {
      const rows = floor.rooms.map((room) => ({
        room,
        zones: floor.zones.filter((zone) => zone.room === room.id),
      }));
      const other = floor.zones.filter((zone) => !zone.room);
      if (other.length) rows.push({ zones: other });
      return { floor, rows };
    })
    .filter(({ rows }) => rows.length);
}

export class RoomDirectory {
  constructor(save, devices, buttons) {
    this.save = save;
    this.devices = devices;
    this.buttons = buttons;
    this.root = document.createElement('section');
    this.root.id = 'directory';
    this.root.hidden = true;
    this.root.innerHTML = `
      <div class="directory-head">
        <div><strong>Rooms &amp; lights</strong><small></small></div>
        <button type="button">Extra buttons</button>
      </div>
      <label class="find-room"><input type="search" aria-label="Search rooms, aliases and lights" placeholder="Search rooms, aliases and lights"></label>
      <div class="floor-list"></div>
      <p role="status" hidden>No matches. Try a room, floor or light name.</p>`;
    this.root.querySelector('button').onclick = () => buttons();
    this.list = this.root.querySelector('.floor-list');
    this.search = this.root.querySelector('input');
    this.search.oninput = () => this.filter();
    this.shortcut = document.createElement('button');
    this.shortcut.type = 'button';
    this.shortcut.id = 'room-shortcut';
    this.shortcut.hidden = true;
    this.shortcut.innerHTML =
      icon('bulb') + '<span>Rooms &amp; lights<small></small></span>' + icon('chevron');
    this.groups = [];
  }

  set hass(ha) {
    this.ha = ha;
    for (const form of this.list.querySelectorAll('ha-form')) form.hass = ha;
  }

  reset() {
    this.groups = [];
    this.list.replaceChildren();
    this.search.value = '';
    this.shortcut.hidden = true;
  }

  open(home, raw) {
    this.reset();
    this.groups = roomGroups(home);
    this.hasRooms = home.floors.some((f) => f.rooms.length);
    this.root.querySelector('button').hidden = !this.hasRooms;
    for (const group of this.groups) {
      const { floor, rows } = group;
      const node = (group.node = document.createElement('details'));
      node.className = 'floor-group';
      node.dataset.floor = floor.id;
      node.innerHTML = `<summary>${icon('chevron')}<b></b><span class="meter"></span></summary>`;
      node.querySelector('b').textContent = [floor.short_name, label(floor)]
        .filter(Boolean)
        .join(' · ');
      node.open = this.groups.length === 1;
      for (const row of rows) {
        const entry = (row.node = document.createElement('details'));
        entry.className = 'room-row';
        const { room } = row;
        if (room) entry.dataset.room = room.id;
        entry.innerHTML = `<summary><span><b></b><small></small></span><span class="meter"></span>${icon('chevron')}</summary>`;
        entry.querySelector('b').textContent = room
          ? label(room)
          : floor.rooms.length
            ? 'Other lights'
            : 'Floor lights';
        entry.ontoggle = () => {
          if (entry.open && !row.body) this.expand(row);
          else if (!entry.open && row.body) {
            row.body.remove();
            row.body = row.form = null;
          }
        };
        node.append(entry);
      }
      this.list.append(node);
    }
    this.update(raw);
  }

  filter() {
    const query = matchKey(this.search.value);
    let results = 0;
    for (const group of this.groups) {
      let matches = 0;
      for (const row of group.rows) {
        row.node.hidden = !!query && !row.terms.some((s) => s.includes(query));
        if (!row.node.hidden) matches++;
      }
      group.node.hidden = !matches;
      if (query) {
        group.wasOpen ??= group.node.open;
        group.node.open = !!matches;
      } else if (group.wasOpen !== undefined) {
        group.node.open = group.wasOpen;
        delete group.wasOpen;
      }
      results += matches;
    }
    this.root.querySelector('[role=status]').hidden = results !== 0;
  }

  update(raw) {
    this.raw = raw;
    if (!this.groups.length) return;
    let total = 0,
      linked = 0,
      rooms = 0;
    for (const { floor, node, rows } of this.groups) {
      total += floor.zones.length;
      linked += floor.zones.filter((z) => raw.entities?.[z.id]).length;
      rooms += floor.rooms.length;
      meter(node.querySelector('.meter'), floor.zones, raw);
      for (const row of rows) {
        const { room, zones, body, form } = row;
        const names = room ? aliasesFor(raw, room) : [];
        row.terms = [
          floor.short_name,
          label(floor),
          room?.id,
          row.node.querySelector('b').textContent,
          ...names,
          ...zones.flatMap((z) => [z.id, label(z), raw.entities?.[z.id]]),
        ]
          .filter(Boolean)
          .map(matchKey);
        meter(row.node.querySelector('.meter'), zones, raw);
        const summary = row.node.querySelector('small');
        summary.textContent = names.join(' · ');
        summary.hidden = !names.length;
        if (form) form.data = Object.fromEntries(zones.map((z) => [z.id, raw.entities?.[z.id]]));
        if (body && room) this.renderNames(row, names);
      }
    }
    const info = [
      rooms && count(rooms, 'room'),
      total && linked + ' of ' + total + ' lights linked',
    ]
      .filter(Boolean)
      .join(' · ');
    this.shortcut.querySelector('small').textContent = info;
    this.root.querySelector('small').textContent = info;
  }

  expand(row) {
    const { room, zones } = row;
    const body = (row.body = document.createElement('div'));
    body.className = 'room-fields';
    if (room) {
      body.innerHTML = `<label>Assist aliases
          <input type="text" autocomplete="off" placeholder="Add a name in any language">
        </label>
        <small role="alert" hidden></small>
        <div class="alias-list"></div>`;
      const input = body.querySelector('input');
      const add = () => {
        const names = aliasesFor(this.raw, room);
        const next = [...names];
        const used = new Set([label(room), ...names].map(matchKey));
        for (const part of input.value.split(/[,，\n]/)) {
          const name = part.trim();
          if (!name || used.has(matchKey(name))) continue;
          next.push(name);
          used.add(matchKey(name));
        }
        const error = body.querySelector('[role=alert]');
        error.hidden = next.length <= maxAliases && next.every((n) => [...n].length <= aliasLength);
        if (!error.hidden) {
          error.textContent =
            'Use up to ' + maxAliases + ' names of ' + aliasLength + ' characters each.';
          return;
        }
        input.value = '';
        if (next.length !== names.length) this.saveNames(room, next);
      };
      input.onchange = add;
      input.onkeydown = (event) => {
        if (!event.isComposing && (event.key === 'Enter' || event.key === ',')) {
          event.preventDefault();
          add();
        }
      };
      const addButton = control('plus', 'Add alias', add);
      // Clicking Add should not blur the input before the click is delivered.
      addButton.onmousedown = (event) => event.preventDefault();
      body.querySelector('label').after(addButton);
    }
    if (zones.length) {
      const form = (row.form = document.createElement('ha-form'));
      form.hass = this.ha;
      form.computeLabel = (field) => field.label;
      form.schema = zones.map((z) => ({
        name: z.id,
        label: label(z),
        selector: { entity: { domain: ['light', 'switch', 'input_boolean'] } },
      }));
      form.addEventListener('value-changed', (event) => {
        event.stopPropagation();
        const entities = { ...this.raw.entities };
        for (const zone of zones) {
          const id = event.detail.value[zone.id];
          if (id) entities[zone.id] = id;
          else delete entities[zone.id];
        }
        this.save({ ...this.raw, entities });
      });
      body.append(form);
    }
    if (room) {
      const actions = document.createElement('div');
      actions.className = 'room-actions';
      actions.append(
        control('settings', 'Devices in ' + label(room), () => this.devices(room.id), 'Devices'),
        control('plus', 'Add button in ' + label(room), () => this.buttons(room.id), 'Add button'),
      );
      body.append(actions);
    }
    row.node.append(body);
    this.update(this.raw);
  }

  renderNames({ room, body }, names) {
    const chips = body.querySelector('.alias-list');
    chips.replaceChildren(
      ...names.map((name, i) =>
        control(
          'close',
          'Remove ' + name,
          () =>
            this.saveNames(
              room,
              names.filter((_, j) => i !== j),
            ),
          name,
        ),
      ),
    );
    if (room.aliases?.length && this.raw.room_aliases?.[room.id] !== undefined)
      chips.append(
        control('reset', 'Restore aliases', () => this.saveNames(room, room.aliases), 'Restore'),
      );
  }

  saveNames(room, names) {
    const next = { ...this.raw };
    const overrides = { ...next.room_aliases };
    if (JSON.stringify(names) === JSON.stringify(room.aliases || [])) delete overrides[room.id];
    else overrides[room.id] = names;
    if (Object.keys(overrides).length) next.room_aliases = overrides;
    else delete next.room_aliases;
    this.save(next);
  }
}
