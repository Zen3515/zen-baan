import { actionsFor } from './model.js';

const labels = {
  toggle: 'Toggle',
  climate: 'Climate controls',
  'more-info': 'Home Assistant details',
  press: 'Press',
  activate: 'Activate scene',
  none: 'Display only',
};

export class RoomEditor {
  constructor(root, save) {
    this.root = root;
    this.save = save;
    root.innerHTML = `<button class="back-rooms" type="button">‹ Rooms &amp; lights</button><p>Choose an entity and the rooms where it should appear. Select multiple rooms for a shared air conditioner. Linked light circuits already have a button.</p>
      <div class="assignments"></div>
      <div class="room-edit">
      <ha-form></ha-form>
      <label>Tap action<select disabled></select></label>
      <label>Button name<input placeholder="Entity name"></label>
      <fieldset><legend>Show in</legend></fieldset>
      <div class="actions"><button class="add-device" disabled>Add button</button><button class="clear-device">Clear</button></div>
      </div>`;
    this.el = (s) => root.querySelector(s);
    this.back = this.el('.back-rooms');
    this.form = this.el('ha-form');
    this.form.schema = [{ name: 'entity', required: true, selector: { entity: {} } }];
    this.form.computeLabel = () => 'Entity';
    this.form.addEventListener('value-changed', (e) => {
      e.stopPropagation();
      this.choose(e.detail.value.entity);
    });
    this.add = this.el('.add-device');
    this.add.onclick = () => {
      const action = this.el('select').value;
      const name = this.el('input').value.trim();
      const controls = [...this.controls];
      const item = {
        entity: this.entity,
        rooms: this.selected(),
        action,
        ...(name ? { name } : {}),
      };
      controls.splice(this.index ?? controls.length, this.index == null ? 0 : 1, item);
      this.save(controls);
      this.edit();
    };
    this.el('.clear-device').onclick = () => this.edit();
    this.el('fieldset').onchange = () => this.check();
  }
  set hass(value) {
    this.form.hass = value;
  }
  choose(entity, action) {
    this.entity = entity;
    const select = this.el('select');
    select.replaceChildren();
    select.disabled = !entity;
    if (entity) {
      for (const key of actionsFor(entity)) select.add(new Option(labels[key], key));
      if (action) select.value = action;
    }
    this.check();
  }
  selected() {
    return [...this.root.querySelectorAll('input:checked')].map((el) => el.value);
  }
  check() {
    const rooms = this.selected();
    const duplicate = this.controls?.some(
      (c, i) =>
        i !== this.index && c.entity === this.entity && c.rooms.some((r) => rooms.includes(r)),
    );
    this.add.disabled = !this.entity || !rooms.length || duplicate;
    this.add.textContent = duplicate
      ? 'Already in room'
      : this.index == null
        ? 'Add button'
        : 'Save button';
  }
  edit(index) {
    this.index = index;
    const item = this.controls[index];
    this.form.data = item ? { entity: item.entity } : {};
    this.el('input').value = item?.name || '';
    for (const check of this.root.querySelectorAll('input[type=checkbox]'))
      check.checked = item?.rooms.includes(check.value) || false;
    this.choose(item?.entity, item?.action);
  }
  open(home, raw, room) {
    const field = this.el('fieldset');
    field.querySelectorAll('label').forEach((el) => el.remove());
    this.names = new Map();
    for (const f of home.floors)
      for (const r of f.rooms) {
        const label = document.createElement('label');
        const input = document.createElement('input');
        input.type = 'checkbox';
        input.value = r.id;
        this.names.set(r.id, r.name || r.id);
        label.append(input, (f.name || f.id) + ' · ' + (r.name || r.id));
        field.append(label);
      }
    this.update(raw);
    this.edit();
    if (room) {
      for (const input of field.querySelectorAll('input')) input.checked = input.value === room;
      this.check();
    }
  }
  update(raw) {
    this.controls = raw.controls || [];
    const wrapper = this.el('.assignments');
    wrapper.replaceChildren();
    this.controls.forEach((item, i) => {
      const row = document.createElement('div');
      const edit = document.createElement('button');
      edit.textContent =
        (item.name || item.entity) +
        ' · ' +
        item.rooms.map((k) => this.names.get(k) || k).join(', ');
      edit.onclick = () => this.edit(i);
      const remove = document.createElement('button');
      remove.textContent = 'Remove';
      remove.onclick = () => {
        this.save(this.controls.filter((_, j) => j !== i));
        this.edit();
      };
      row.append(edit, remove);
      wrapper.append(row);
    });
  }
}
