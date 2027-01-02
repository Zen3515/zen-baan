import {
  floorLights,
  airConflict,
  pumpConflict,
  pumpDomains,
  fleetFor,
  wheelsFor,
  bikeWheels,
  stoveLocations,
} from './model.js';
import { deskKeys } from './desk.js';
import { speedCycle, supportsSpeed, validSpeeds } from './fan-speed.js';
import { bikeSensors, carSensors } from './vehicle-data.js';
import { vehicleName } from './devices.js';

function picker(name, label, domain) {
  return { name, label, selector: { entity: { domain } } };
}
const statusDomains = ['binary_sensor', 'sensor', 'switch', 'input_boolean'];
const roomFields = [
  picker('stove', 'Electric stove · power status', statusDomains),
  picker('tv', 'TV · power status', [...statusDomains, 'media_player']),
  picker('media_player', 'TV · hold for details (optional)', 'media_player'),
];

const tvFields = roomFields.filter((field) => field.name !== 'stove');

// Editing one room or car should never discard mappings in another.
export class DeviceEditor {
  constructor(root, save) {
    this.root = root;
    this.save = save;
    root.innerHTML = `<div class="device-settings">
    <label>Room<select id="device-room"></select></label>
    <fieldset id="room-light"><legend>Turn on from overview</legend></fieldset>
    <small>When the room is dark, the bulb turns on only checked lights. Leave all unchecked to focus the room. When any are on, the bulb turns off all controllable lights in this room.</small>
    <ha-form id="camera-list"></ha-form>
    <small>Select one or more cameras for this room or outdoor area. Only the camera you open will load.</small>
    <div id="pump-row" hidden>
      <ha-form id="pump-switch"></ha-form>
      <small id="pump-help">Choose a dedicated switch or input_boolean helper for this room. Room lights never change the pump.</small>
      <small id="pump-error" role="alert" hidden>Choose a different entity. This one is already assigned.</small>
    </div>
    <div id="strip-options" hidden>
      <ha-form id="strip-loop"></ha-form>
      <small>Choose the RGB light under Rooms. Active effects cycle through the rainbow. Select a separate mode entity only if the light has no effect attribute.</small>
    </div>
    <ha-form id="appliances"></ha-form>
    <small id="desk-error" hidden role="alert">Choose a distinct button for each desk action.</small>
    <small id="air-error" hidden role="alert">Use different entities for fan power, swing and purifier. Check that they are not assigned elsewhere.</small>
    <small id="air-help" hidden>Swing follows the tower fan’s oscillation setting by default. If it has its own switch, select that switch too.</small>
    <div id="fan-speed-row" hidden>
      <label>Fan speed cycle (%)
        <input id="fan-speeds" type="text" autocomplete="off" aria-describedby="fan-speed-help fan-speed-error">
      </label>
      <small>Enter at least two percentages separated by commas, in tap order. Clear to use the default speeds.</small>
      <small id="fan-speed-help"></small>
      <small id="fan-speed-error" role="alert" hidden></small>
    </div>
    <small id="machine-help" hidden>Choose a switch to control power with confirmation, or a sensor for display only. Use a separate cycle phase and remaining minutes if available. Power does not start a program.</small>
    <small id="stove-help" hidden>The stove shows whole-appliance power. Use an on/off sensor or a power sensor that reads zero when off. Tap the stove in room view for details.</small>
    <small>Hold the TV to open its controls.</small>
  </div>
  <div class="device-settings">
    <label>Vehicle<select id="device-car"></select></label>
    <label>Vehicle name<input id="vehicle-name" type="text" maxlength="64"></label>
    <b>Tyre pressure</b>
    <ha-form id="tyres"></ha-form>
    <b>Vehicle details</b>
    <ha-form id="vehicle-sensors"></ha-form>
    <small>Choose any sensors to enable the vehicle view. Only assigned readings appear. Battery, range and engine readings are shown inside the vehicle view.</small>
  </div>`;
    this.el = (s) => root.querySelector(s);
    this.room = this.el('#device-room');
    this.car = this.el('#device-car');
    this.light = this.el('#room-light');
    this.room.onchange = this.car.onchange = () => this.update(this.raw);
    this.light.onchange = (e) => {
      const selected = [...this.light.querySelectorAll('input:checked')].map((el) => el.value);
      const key = e.target.value;
      this.change('room_lights', this.room.value, selected.length > 1 ? selected : selected[0]);
      Array.from(this.light.querySelectorAll('input'))
        .find((el) => el.value === key)
        ?.focus({ preventScroll: true });
    };
    this.name = this.el('#vehicle-name');
    this.speeds = this.el('#fan-speeds');
    this.speeds.onchange = () => {
      const text = this.speeds.value.trim();
      const values = text.split(',').map((v) => (/^\d+%?$/.test(v.trim()) ? parseInt(v, 10) : NaN));
      const error = this.el('#fan-speed-error');
      if (
        text &&
        (!validSpeeds(values) || speedCycle(this.fanState()?.attributes, values).speeds.length < 2)
      ) {
        this.speeds.setAttribute('aria-invalid', 'true');
        error.textContent =
          'Use distinct whole numbers from 1 to 100 that give at least two fan speeds. The previous cycle is unchanged.';
        error.hidden = false;
        return;
      }
      this.change('fan_speeds', this.room.value, text ? values : null);
    };
    this.speeds.onkeydown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        this.speeds.blur();
      }
    };
    this.name.onchange = () => this.change('vehicle_names', this.car.value, this.name.value.trim());
    this.name.onkeydown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        this.name.blur();
      }
    };
    this.cameras = this.el('#camera-list');
    this.cameras.schema = [
      {
        name: 'feeds',
        label: 'Cameras',
        selector: { entity: { domain: 'camera', multiple: true } },
      },
    ];
    this.cameras.computeLabel = (field) => field.label;
    this.cameras.addEventListener('value-changed', (e) => {
      e.stopPropagation();
      const feeds = [...new Set(e.detail.value.feeds || [])];
      this.change('cameras', this.room.value, feeds.length ? feeds : null);
    });
    this.loop = this.el('#strip-loop');
    this.loop.schema = [];
    this.loop.computeLabel = (f) => f.label;
    this.loop.addEventListener('value-changed', (e) => {
      e.stopPropagation();
      if (this.el('#strip-options').hidden) return;
      const next = { ...this.raw.light_modes };
      for (const [index, zone] of this.rgbZones.entries()) {
        const field = this.loop.schema[index].name;
        const entity = e.detail.value[field];
        if (entity) next[zone.id] = entity;
        else delete next[zone.id];
      }
      const cfg = { ...this.raw, light_modes: next };
      if (
        Object.entries(cfg.devices || {}).some(([room, fields]) => airConflict(cfg, room, fields))
      ) {
        this.update(this.raw);
        this.el('#air-error').hidden = false;
        return;
      }
      if (!Object.keys(next).length) delete cfg.light_modes;
      this.save(cfg);
    });
    this.pump = this.el('#pump-switch');
    this.pump.schema = [picker('water_pump', 'Water pump · switch or toggle helper', pumpDomains)];
    this.pump.computeLabel = (field) => field.label;
    this.pump.addEventListener('value-changed', (e) => {
      e.stopPropagation();
      if (this.el('#pump-row').hidden) return;
      const room = this.room.value;
      const id = e.detail.value?.water_pump;
      const existing = { ...this.raw.devices?.[room] };
      if (pumpConflict(this.raw, room, id)) {
        this.el('#pump-error').hidden = false;
        this.pump.data = { water_pump: existing.water_pump };
        return;
      }
      this.el('#pump-error').hidden = true;
      if (id) existing.water_pump = id;
      else delete existing.water_pump;
      this.change('devices', room, Object.keys(existing).length ? existing : null);
    });
    this.el('#appliances').schema = tvFields;
    // HA renders forms even while the Devices tab is hidden.
    this.el('#tyres').schema = [];
    this.el('#vehicle-sensors').schema = [];
    for (const [id, key, selector] of [
      ['appliances', 'devices', this.room],
      ['tyres', 'tyres', this.car],
      ['vehicle-sensors', 'vehicle_sensors', this.car],
    ]) {
      const form = this.el('#' + id);
      form.computeLabel = (field) => field.label;
      form.addEventListener('value-changed', (e) => {
        e.stopPropagation();
        const fields = Object.fromEntries(
          form.schema.map(({ name }) => [name, e.detail.value[name]]).filter(([, v]) => v),
        );
        // Keep any existing mappings outside the currently displayed fields.
        if (key === 'devices') {
          for (const [name, value] of Object.entries(this.raw.devices?.[selector.value] || {})) {
            if (!form.schema.some((f) => f.name === name)) fields[name] = value;
          }
        }
        if (key === 'devices') {
          const desk = Object.keys(deskKeys)
            .map((k) => fields[k])
            .filter(Boolean);
          if (new Set(desk).size !== desk.length) {
            this.update(this.raw);
            this.el('#desk-error').hidden = false;
            return;
          }
        }
        if (key === 'devices' && airConflict(this.raw, selector.value, fields)) {
          this.update(this.raw);
          this.el('#air-error').hidden = false;
          return;
        }
        this.change(key, selector.value, Object.keys(fields).length ? fields : null);
      });
    }
  }
  change(key, id, value) {
    if (!id) return;
    const next = { ...this.raw };
    const map = { ...next[key] };
    if (value) map[id] = value;
    else delete map[id];
    if (Object.keys(map).length) next[key] = map;
    else delete next[key];
    this.save(next);
  }
  set hass(ha) {
    this.ha = ha;
    for (const form of this.root.querySelectorAll('ha-form')) form.hass = ha;
    this.speedHelp();
  }
  fanState() {
    const id = this.raw?.devices?.[this.room.value]?.tower_fan;
    return this.ha?.states?.[id];
  }
  speedHelp() {
    if (this.el('#fan-speed-row').hidden) return;
    const room = this.room.value;
    const fan = this.fanState();
    const saved = this.raw.fan_speeds?.[room];
    const { speeds } = speedCycle(fan?.attributes, saved);
    this.speeds.placeholder = speedCycle(fan?.attributes).speeds.join(', ');
    this.el('#fan-speed-help').textContent =
      fan && !supportsSpeed(fan)
        ? 'This fan is not reporting percentage control.'
        : speeds.length < 2
          ? 'These values resolve to one speed. Choose a wider range.'
          : 'Tap Speed to cycle through ' + speeds.map((p) => p + '%').join(' → ') + ' and repeat.';
  }
  open(home, raw) {
    this.home = home;
    this.stoveRooms = stoveLocations(home);
    this.fleet = home.floors.flatMap(fleetFor);
    const lastRoom = this.room.value,
      lastCar = this.car.value;
    this.room.replaceChildren();
    this.car.replaceChildren();
    for (const f of home.floors) {
      for (const r of f.rooms)
        this.room.add(
          new Option((f.name || f.id) + ' · ' + (r.name || r.id), r.id, false, lastRoom === r.id),
        );
      for (const v of fleetFor(f))
        this.car.add(new Option(vehicleName(v), v.node, false, lastCar === v.node));
    }
    for (const select of [this.car, this.room])
      select.closest('.device-settings').hidden = !select.options.length;
    this.update(raw);
  }
  update(raw) {
    this.raw = raw;
    const id = this.room.value;
    this.cameras.data = { feeds: [...(raw.cameras?.[id] || [])] };
    const hasStove = this.stoveRooms.has(id);
    const appliances = this.el('#appliances');
    const room = this.home.floors.flatMap((f) => f.rooms).find((r) => r.id === id);
    this.el('#pump-row').hidden = room?.water_pump !== true;
    this.el('#pump-error').hidden = true;
    this.pump.data = { water_pump: raw.devices?.[id]?.water_pump };
    const machines = ['washer', 'dishwasher'].filter((k) => room?.fixtures?.[k]);
    this.el('#desk-error').hidden = true;
    this.el('#air-help').hidden = !room?.air_devices?.tower;
    this.el('#fan-speed-row').hidden =
      !room?.air_devices?.tower || !raw.devices?.[id]?.tower_fan?.startsWith('fan.');
    this.speeds.value = raw.fan_speeds?.[id]?.join(', ') || '';
    this.speeds.removeAttribute('aria-invalid');
    this.el('#fan-speed-error').hidden = true;
    this.speedHelp();
    this.el('#air-error').hidden = true;
    this.rgbZones = this.home.floors.flatMap((f) =>
      floorLights(f).filter((z) => z.room === id && z.rgb && !z.color_temp),
    );
    this.el('#strip-options').hidden = !this.rgbZones.length;
    this.loop.schema = this.rgbZones.map((z, i) =>
      picker(i ? 'mode_' + i : 'mode', (z.name || z.id) + ' · rainbow mode (optional)', [
        'switch',
        'binary_sensor',
        'input_boolean',
      ]),
    );
    this.loop.data = Object.fromEntries(
      this.rgbZones.map((z, i) => [this.loop.schema[i].name, raw.light_modes?.[z.id]]),
    );
    appliances.schema = [
      ...(room?.air_devices?.tower
        ? [
            picker('tower_fan', 'Tower fan · power and speed', ['fan', 'switch']),
            picker('tower_swing', 'Swing · separate switch (optional)', 'switch'),
          ]
        : []),
      ...(room?.air_devices?.purifier
        ? [picker('purifier', 'Air purifier · power', ['fan', 'switch'])]
        : []),
      ...(room?.fixtures?.soundbar
        ? [picker('soundbar', 'Soundbar · media controls', 'media_player')]
        : []),
      ...(room?.fixtures?.desk
        ? [
            ...Object.entries(deskKeys).map(([k, label]) =>
              picker(
                k,
                'Desk · ' + label + (['desk_sit', 'desk_stand'].includes(k) ? ' preset' : ''),
                ['button', 'input_button'],
              ),
            ),
            picker('desk_height', 'Desk · height feedback (optional)', 'sensor'),
          ]
        : []),
      ...machines.flatMap((machine) => {
        const label = machine === 'washer' ? 'Washing machine' : 'Dishwasher';
        return [
          picker(machine, label + ' · power switch or status', statusDomains),
          picker(machine + '_cycle', label + ' · cycle phase (optional)', 'sensor'),
          picker(machine + '_remaining', label + ' · remaining duration (optional)', 'sensor'),
        ];
      }),
      ...(hasStove ? roomFields : tvFields).map((f) =>
        f.name === 'stove' && room?.hob_layout === 'induction_3'
          ? { ...f, label: 'Induction hob · power status' }
          : f,
      ),
    ];
    this.el('#machine-help').hidden = !machines.length;
    this.el('#stove-help').hidden = !hasStove;
    const values = { ...raw.devices?.[id] };
    delete values.water_pump;
    if (!hasStove) delete values.stove;
    appliances.data = values;
    const vehicle = this.fleet.find((v) => v.node === this.car.value);
    if (vehicle) {
      for (const [i, v] of this.fleet.entries()) {
        const base = vehicleName(v),
          display = vehicleName(v, raw);
        this.car.options[i].textContent = display === base ? base : display + ' · ' + base;
      }
      this.name.placeholder = vehicleName(vehicle);
      this.name.value = raw.vehicle_names?.[vehicle.node] || '';
      const slots = wheelsFor(vehicle);
      const tyreForm = this.el('#tyres');
      if (this.slots !== slots) {
        tyreForm.schema = Object.entries(slots).map(([key, label]) =>
          picker(
            key,
            slots === bikeWheels ? label + ' tyre' : key.toUpperCase() + ' · ' + label,
            'sensor',
          ),
        );
        this.el('#vehicle-sensors').schema = Object.entries(
          slots === bikeWheels ? bikeSensors : carSensors,
        ).map(([key, label]) =>
          picker(
            key,
            {
              coolant: 'Water temperature',
              intake: 'Intake air temperature',
              rpm: 'Engine speed (rpm)',
              speed: 'Current speed (km/h)',
              battery: 'Battery (%)',
              range: 'Remaining range (km)',
              throttle: 'Throttle (%)',
            }[key] || label,
            'sensor',
          ),
        );
        this.slots = slots;
      }
      this.el('#vehicle-sensors').data = { ...raw.vehicle_sensors?.[vehicle.node] };
      tyreForm.data = { ...raw.tyres?.[vehicle.node] };
    }
    const zones = this.home.floors.flatMap((f) => floorLights(f).filter((z) => z.room === id));
    const linked = new Set(zones.map((z) => raw.entities?.[z.id]).filter(Boolean));
    const extras = (raw.controls || []).filter((c) => c.rooms.includes(id));
    const selected = [raw.room_lights?.[id]].flat();
    this.light.querySelectorAll('label').forEach((el) => el.remove());
    const option = (key, name) => {
      const label = document.createElement('label');
      const box = document.createElement('input');
      box.type = 'checkbox';
      box.value = key;
      box.checked = selected.includes(key);
      label.append(box, name);
      this.light.append(label);
    };
    for (const z of zones) {
      const entity = raw.entities?.[z.id];
      const action = extras.find((c) => c.entity === entity)?.action;
      if (!action || action === 'toggle')
        option(z.id, (z.name || z.id) + (entity ? '' : ' (preview)'));
    }
    for (const c of extras)
      if (
        c.entity.startsWith('light.') &&
        !linked.has(c.entity) &&
        (!c.action || c.action === 'toggle')
      )
        option(c.entity, c.name || c.entity);
    this.light.hidden = !this.light.querySelector('input');
    this.light.nextElementSibling.hidden = this.light.hidden;
  }
}
