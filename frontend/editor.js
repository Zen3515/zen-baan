import { DeviceEditor } from './device-editor.js';
import { assistDefaults, getAsset, fleetFor, manifest, modes, skies } from './model.js';
import { OpeningEditor } from './opening-editor.js';

import { RoomDirectory } from './room-directory.js';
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
    helper: 'Hold to speak or use the microphone in chat. Turn off for text only.',
    selector: { boolean: {} },
  },
  {
    name: 'assist_fallback',
    label: 'Use Assist on hold',
    helper:
      'Try navigation first, then room lights and the selected assistant. It can control devices. Turn off for navigation only.',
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
    this.directory = new RoomDirectory(
      (next) => this.send(next),
      (room) => {
        this.tab(3);
        this.devices.room.value = room;
        this.devices.update(this.raw);
        this.devices.room.focus();
      },
      (room) => {
        this.directory.root.hidden = true;
        this.rooms.root.hidden = false;
        this.rooms.open(this.home, this.raw, room);
        this.rooms.back.focus();
      },
    );
    this.rooms.back.onclick = () => this.tab(2);
    this.directory.shortcut.onclick = () => {
      this.tab(2);
      this.tabs[2].focus();
    };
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
    this.display = document.createElement('details');
    this.display.id = 'display';
    this.display.innerHTML = '<summary>Display &amp; sun settings</summary><ha-form></ha-form>';
    this.options = this.display.querySelector('ha-form');
    this.options.computeLabel = this.form.computeLabel;
    this.options.computeHelper = this.form.computeHelper;
    const change = (e) => {
      e.stopPropagation();
      const next = { ...this.raw, ...e.detail.value };
      // Keep the previous voice preference while its switch is hidden.
      if (this.raw.show_assist === false) next.assist_voice = this.raw.assist_voice;
      if (this.raw.show_assist === false || this.raw.assist_voice === false)
        next.assist_fallback = this.raw.assist_fallback;
      for (const [key, value] of Object.entries(assistDefaults))
        if (next[key] === value) delete next[key];
      if (e.currentTarget === this.options) {
        for (const key of ['sunrise_entity', 'sunset_entity'])
          if (!e.detail.value[key]) delete next[key];
        if (next.sizing === 'fixed') next.height = Number.isFinite(next.height) ? next.height : 540;
        else if (next.sizing === 'fullscreen') next.height = 'fullscreen';
        else delete next.height;
      }
      delete next.sizing;
      for (const key of Object.keys(next)) {
        if (next[key] == null || next[key] === '') delete next[key];
      }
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
        delete next.room_aliases;
        delete next.fan_speeds;
        delete next.devices;
        delete next.cameras;
        delete next.tyres;
        delete next.vehicle_sensors;
        delete next.vehicle_names;
      }
      this.send(next);
    };
    this.form.addEventListener('value-changed', change);
    this.options.addEventListener('value-changed', change);
    root.append(
      this.directory.root,
      this.directory.shortcut,
      this.form,
      this.note,
      this.opening.root,
      this.display,
    );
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
    this.rooms.root.hidden = true;
    this.directory.root.hidden = index !== 2;
    this.directory.shortcut.hidden = index !== 0 || this.tabs[2].disabled;
    this.display.hidden = index !== 0;
    if (index === 2) this.directory.update(this.raw);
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
    this.form.hass = this.options.hass = this.directory.hass = ha;
    this.refresh();
  }
  setConfig(raw) {
    this.raw = raw;
    this.opening.setConfig(raw);
    this.directory.update(raw);
    if (!this.rooms.root.hidden) this.rooms.update(raw);
    if (!this.devices.root.hidden) this.devices.update(raw);
    const data = {
      ...assistDefaults,
      sun_transition: 60,
      ...raw,
      sizing: Number.isFinite(raw.height) ? 'fixed' : raw.height || 'auto',
    };
    if (data.sizing !== 'fixed') delete data.height;
    this.sizeFields();
    this.form.data = this.options.data = data;
    this.refresh();
  }
  sizeFields() {
    const base = ['house', 'title', ...Object.keys(assistDefaults)];
    this.form.schema = appearance.filter(
      (field) =>
        base.includes(field.name) &&
        (field.name !== 'assist_voice' || this.raw.show_assist !== false) &&
        (field.name !== 'assist_fallback' ||
          (this.raw.show_assist !== false && this.raw.assist_voice !== false)),
    );
    this.options.schema = appearance.filter(
      (field) =>
        !base.includes(field.name) && (field.name !== 'height' || Number.isFinite(this.raw.height)),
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
    this.directory.reset();
    this.sizeFields();
    this.note.textContent =
      'Enter only the folder name, e.g. home for /config/zen_baan/home/house.json.';
    if (!house) return;
    getAsset(this.form.hass, house, 'house.json', job.signal)
      .then((r) => r.json())
      .then(manifest)
      .then((home) => {
        if (job.signal.aborted) return;
        this.directory.open(home, this.raw);
        this.home = home;
        this.opening.open(home);
        this.tabs[1].disabled = false;
        this.tabs[2].disabled = this.directory.shortcut.hidden = !this.directory.groups.length;
        this.tabs[3].disabled = !home.floors.some((f) => f.rooms.length || fleetFor(f).length);
        this.note.textContent = 'Changing the house folder clears device links and room settings.';
      })
      .catch(() => {
        if (!job.signal.aborted)
          this.note.textContent =
            'Check /config/zen_baan/' + house + '/house.json and enter only the folder name.';
      });
  }
}
if (!customElements.get('zen-baan-editor')) customElements.define('zen-baan-editor', Editor);
