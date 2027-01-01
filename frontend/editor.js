import { DeviceEditor } from './device-editor.js';
import { assistDefaults, getAsset, fleetFor, manifest, modes, skies } from './model.js';
import { OpeningEditor } from './opening-editor.js';

import { RoomEditor } from './room-editor.js';
import { AnimationEditor } from './animation-editor.js';
import { gateSettings } from './animations.js';
import styles from './editor.css' with { type: 'text' };

const title = (v) => v[0].toUpperCase() + v.slice(1);
const choice = (list) => ({
  select: { mode: 'dropdown', options: list.map((value) => ({ value, label: title(value) })) },
});
const appearance = [
  { name: 'house', required: true, selector: { text: {} } },
  { name: 'title', selector: { text: {} } },
  {
    name: 'show_assist',
    label: 'Show Assist button',
    selector: { boolean: {} },
  },
  {
    name: 'assist_voice',
    label: 'Allow voice input',
    helper: 'Hold to navigate or speak in Assist chat. Turn off for text only.',
    selector: { boolean: {} },
  },
  { name: 'quality', selector: choice(modes) },
  { name: 'lighting', selector: choice(skies) },
  {
    name: 'sun_transition',
    label: 'Sunrise and sunset lead time (0 for horizon only)',
    selector: { number: { min: 0, max: 180, step: 1, mode: 'box', unit_of_measurement: 'min' } },
  },
  {
    name: 'sunrise_entity',
    label: 'Next sunrise · optional override',
    selector: { entity: { domain: 'sensor', device_class: 'timestamp' } },
  },
  {
    name: 'sunset_entity',
    label: 'Next sunset · optional override',
    selector: { entity: { domain: 'sensor', device_class: 'timestamp' } },
  },
  {
    name: 'markers',
    label: 'Room buttons',
    selector: {
      select: {
        mode: 'dropdown',
        options: [
          { value: 'show', label: 'Show' },
          { value: 'focus', label: 'On focus' },
        ],
      },
    },
  },
  { name: 'sizing', label: 'Height', selector: choice(['auto', 'fullscreen', 'fixed']) },
  {
    name: 'height',
    label: 'Fixed height',
    selector: { number: { min: 320, max: 1600, step: 10, unit_of_measurement: 'px' } },
  },
  { name: 'blur', selector: { number: { min: 0, max: 24, step: 1, unit_of_measurement: 'px' } } },
  { name: 'accent', selector: { text: {} } },
];
class Editor extends HTMLElement {
  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    root.innerHTML =
      '<style>' +
      styles +
      '</style><nav><button aria-pressed="true">Home</button><button disabled aria-pressed="false">Animations</button><button disabled aria-pressed="false">Rooms</button><button disabled aria-pressed="false">Devices</button></nav><div id="devices" hidden></div><div id="rooms" hidden></div><div id="animations" hidden></div>';
    this.devices = new DeviceEditor(root.querySelector('#devices'), (next) => this.send(next));
    this.panel = root.querySelector('#animations');
    this.tabs = [...root.querySelectorAll('nav button')];
    this.tabs.forEach((button, index) => (button.onclick = () => this.tab(index)));
    this.rooms = new RoomEditor(root.querySelector('#rooms'), (controls) =>
      this.send({ ...this.raw, controls }),
    );
    this.animations = new AnimationEditor(this.panel, (rules) => {
      const entities = { ...this.raw.entities };
      delete entities.gate;
      delete entities.gate_switch;
      delete entities.gate_lock;
      delete entities.gate_latch_problem;
      delete entities.vehicle;
      const next = { ...this.raw, entities, animations: rules };
      delete next.gate_timeout;
      for (const key of gateSettings) delete next[key];
      delete next.invert_position;
      delete next.on_means_closed;
      this.send(next);
    });
    this.opening = new OpeningEditor((next) => this.send(next));
    this.form = document.createElement('ha-form');
    this.form.computeHelper = (field) => field.helper;
    this.form.computeLabel = (field) =>
      field.label ||
      {
        house: 'House folder',
        accent: 'Accent color (#rrggbb)',
        blur: 'Lower floor blur',
      }[field.name] ||
      title(field.name);
    this.note = document.createElement('p');
    this.form.addEventListener('value-changed', (e) => {
      e.stopPropagation();
      const next = { ...this.raw, ...e.detail.value };
      // Keep the previous voice preference while its switch is hidden.
      if (this.raw.show_assist === false) next.assist_voice = this.raw.assist_voice;
      for (const [key, value] of Object.entries(assistDefaults))
        if (next[key] === value) delete next[key];
      const entities = { ...this.raw.entities };
      for (const key of ['sunrise_entity', 'sunset_entity'])
        if (!e.detail.value[key]) delete next[key];
      for (const key of Object.keys(next)) {
        if (key.startsWith('device:')) {
          if (next[key]) entities[key.slice(7)] = next[key];
          else delete entities[key.slice(7)];
          delete next[key];
        } else if (next[key] == null || next[key] === '') delete next[key];
      }
      next.entities = entities;

      if (next.sizing === 'fixed') next.height = Number.isFinite(next.height) ? next.height : 540;
      else if (next.sizing === 'fullscreen') next.height = 'fullscreen';
      else delete next.height;
      delete next.sizing;
      if (next.house !== this.raw.house) {
        delete next.default_floor;
        delete next.user_floors;
        next.entities = {};
        delete next.animations;
        delete next.controls;
        delete next.light_modes;
        delete next.gate_timeout;
        for (const key of gateSettings) delete next[key];
        delete next.invert_position;
        delete next.on_means_closed;
        delete next.room_lights;
        delete next.fan_speeds;
        delete next.devices;
        delete next.cameras;
        delete next.tyres;
        delete next.vehicle_sensors;
        delete next.vehicle_names;
      }
      this.send(next);
    });
    root.append(this.opening.root, this.form, this.note);
  }
  send(next) {
    this.setConfig(next);
    this.dispatchEvent(
      new CustomEvent('config-changed', {
        detail: { config: next },
        bubbles: true,
        composed: true,
      }),
    );
  }
  tab(index) {
    index = Number(index);
    const open = index === 1;
    this.tabs.forEach((b, i) => b.setAttribute('aria-pressed', index === i));
    this.devices.root.hidden = index !== 3;
    if (index === 3) this.devices.open(this.home, this.raw);
    this.rooms.root.hidden = index !== 2;
    if (index === 2) this.rooms.open(this.home, this.raw);
    this.panel.hidden = !open;
    this.form.hidden = this.note.hidden = index !== 0;
    this.opening.root.hidden = index !== 0 || !this.home;
    if (!open) this.animations.close();
    else if (this.home && !this.animations.opened) this.animations.open(this.home, this.raw);
  }
  set hass(ha) {
    this.opening.hass = ha;
    this.devices.hass = ha;
    this.rooms.hass = ha;
    this.animations.hass = ha;
    this.form.hass = ha;
    this.refresh();
  }
  setConfig(raw) {
    this.raw = raw;
    this.opening.setConfig(raw);
    if (!this.rooms.root.hidden) this.rooms.update(raw);
    if (!this.devices.root.hidden) this.devices.update(raw);
    const data = {
      ...assistDefaults,
      sun_transition: 60,
      ...raw,
      sizing: Number.isFinite(raw.height) ? 'fixed' : raw.height || 'auto',
    };
    if (data.sizing !== 'fixed') delete data.height;
    if (this.schema) this.sizeFields();
    for (const [k, v] of Object.entries(raw.entities || {})) data['device:' + k] = v;
    this.form.data = data;
    this.refresh();
  }
  sizeFields() {
    this.form.schema = this.schema.filter(
      (field) =>
        (field.name !== 'height' || Number.isFinite(this.raw.height)) &&
        (field.name !== 'assist_voice' || this.raw.show_assist !== false),
    );
  }
  disconnectedCallback() {
    this.request?.abort();
    this.opening.reset();
    this.tab(false);
    this.house = undefined;
  }
  connectedCallback() {
    this.refresh();
  }
  refresh() {
    const house = this.raw?.house;
    if (
      !this.form.hass ||
      !this.isConnected ||
      !this.raw ||
      (house === this.house && this.form.schema)
    )
      return;
    this.request?.abort();
    const job = (this.request = new AbortController());
    this.tab(false);
    this.home = null;
    this.opening.reset();
    this.tabs[1].disabled = true;
    this.house = house;
    this.tabs[2].disabled = true;
    this.tabs[3].disabled = true;
    this.schema = appearance;
    this.sizeFields();
    this.note.textContent =
      'Enter only the folder name, e.g. home for /config/zen_baan/home/house.json.';
    if (!house) return;
    getAsset(this.form.hass, house, 'house.json', job.signal)
      .then((r) => r.json())
      .then(manifest)
      .then((home) => {
        if (job.signal.aborted) return;
        const schema = [...appearance];
        const bind = (id, label, domain) =>
          schema.push({ name: 'device:' + id, label, selector: { entity: { domain } } });
        for (const f of home.floors)
          for (const z of f.zones) {
            bind(z.id, (f.name || f.id) + ' · ' + (z.name || z.id), [
              'light',
              'switch',
              'input_boolean',
            ]);
          }
        this.home = home;
        this.opening.open(home);
        this.tabs[1].disabled = false;
        this.tabs[2].disabled = !home.floors.some((f) => f.rooms.length);
        this.tabs[3].disabled = !home.floors.some((f) => f.rooms.length || fleetFor(f).length);
        this.schema = schema;
        this.sizeFields();
        this.note.textContent =
          'Unassigned lights are local previews. Changing the house folder clears entity bindings.';
      })
      .catch(() => {
        if (!job.signal.aborted)
          this.note.textContent =
            'Check /config/zen_baan/' + house + '/house.json and enter only the folder name.';
      });
  }
}
if (!customElements.get('zen-baan-editor')) customElements.define('zen-baan-editor', Editor);
