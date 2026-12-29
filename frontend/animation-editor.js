import { getAsset, vehicleLabel } from './model.js';
import {
  rulesFor,
  normalize,
  paired,
  collisions,
  triggers,
  speeds,
  gateSeconds,
  gateTimeout,
  latchState,
  latchWarnings,
  positionGate,
  controlAllowed,
  motionValue,
  describeMotion,
} from './animations.js';
import { icon } from './ui.js';

const markup = `
  <div class="line">
    <label>Floor<select id="floor"></select></label>
    <label>Mapping<select id="mapping"></select></label>
    <button id="add" title="New mapping" aria-label="New mapping">${icon('plus')}</button>
  </div>
  <p id="summary" role="status"></p>
  <div id="fields" hidden>
    <div class="line">
      <label>Name<input id="label" type="text" maxlength="64" placeholder="Front gate"></label>
      <label>Use as<select id="role"><option value="custom">Object</option><option value="gate">Gate</option><option value="vehicle">Vehicle</option></select></label>
    </div>
    <div class="player">
      <div id="canvas" hidden></div>
      <div class="player-head">
        <button id="load">${icon('house')}<span>Show model</span></button>
        <select id="direction" aria-label="Preview direction"><option value="forward">Forward</option><option value="return">Return</option></select>
      </div>
      <div class="timeline">
        <button id="play" aria-label="Play preview">${icon('play')}</button>
        <input type="range" id="position" min="0" max="1000" value="0" aria-label="Scrub animation">
        <output id="time"></output>
      </div>
      <small id="hint"></small>
    </div>
    <div class="line clips">
      <label>Forward clip<select id="clip"></select></label>
      <label>Return clip<select id="reverse"></select></label>
    </div>
    <div class="line">
      <label>Trigger<select id="mode"></select></label>
      <label>Speed<select id="speed"></select></label>
    </div>
    <div id="gate-travel" hidden>
      <div class="line">
        <label>Opening time (s)<input type="number" min="0.5" max="120" step="0.1" inputmode="decimal" id="gate-open" placeholder="Clip speed"></label>
        <label>Closing time (s)<input type="number" min="0.5" max="120" step="0.1" inputmode="decimal" id="gate-close" placeholder="Same as opening"></label>
      </div>
      <small>Enter the seconds for a full trip. These times override clip speed in 3D. Leave both blank to use the model’s timing.</small>
      <label hidden><input type="checkbox" id="gate-smooth">Smooth position updates</label>
      <small id="gate-smooth-help" hidden>The 3D gate follows measured positions at the sensor’s reporting pace. The badge shows the latest reading.</small>
    </div>
    <label id="match" hidden>Active state<input id="state" type="text" placeholder="e.g. cleaning"></label>
    <div id="entity"></div>
    <div id="gate-command" hidden>
      <label hidden><input type="checkbox" id="gate-contact-invert">On means closed</label>
      <ha-form id="gate-relay"></ha-form>
      <ha-form id="gate-unlock" hidden></ha-form>
      <small id="gate-help"></small>
      <ha-form id="gate-latch" hidden></ha-form>
      <small id="latch-help" hidden></small>
      <label>Sensor timeout (seconds)<input type="number" min="3" max="180" step="1" placeholder="15" id="gate-timeout"></label>
      <small id="timeout-help" hidden></small>
      <label><input type="checkbox" id="gate-invert">100% means closed</label>
    </div>
    <small id="presence-help" hidden>Choose a presence sensor or tracker. On or home means parked. Off or away means the vehicle has left.</small>
    <div class="checks">
      <label><input type="checkbox" id="sync">Synchronize with entity state</label>
      <label><input type="checkbox" id="control">Allow device control</label>
    </div>
    <small id="explain"></small>
    <p id="warning" role="alert" hidden></p>
    <label id="confirm" hidden><input type="checkbox" id="replace">Replace conflicting mappings</label>
    <div class="actions">
      <button id="delete">Remove</button>
      <button id="discard">Cancel</button>
      <button id="save">Apply mapping</button>
    </div>
  </div>
  <p id="feedback" role="status"></p>`;

function options(select, list, selected) {
  select.replaceChildren(...list.map(([v, label]) => new Option(label, v)));
  select.value = selected;
}
function nextId(rules) {
  let n = 1;
  while (rules.some((r) => r.id === 'motion' + n)) n++;
  return 'motion' + n;
}

export class AnimationEditor {
  constructor(container, commit) {
    this.root = container;
    this.commit = commit;
    container.innerHTML = markup;
    const el = (this.el = (key) => container.querySelector('#' + key));
    options(el('mode'), Object.entries(triggers), 'binary');
    options(
      el('speed'),
      speeds.map((s) => [s, s + '×']),
      1,
    );
    el('floor').onchange = () => this.changeFloor(el('floor').value);
    el('mapping').onchange = () => this.edit(el('mapping').value);
    el('add').onclick = () => this.edit('');
    el('save').onclick = () => this.save();
    el('delete').onclick = () => this.remove();
    el('discard').onclick = () => this.edit(this.original?.id || this.onFloor()[0]?.id);
    el('clip').onchange = () => {
      el('reverse').value = '';
      this.resetPreview();
      this.changed();
    };
    el('reverse').onchange = () => {
      el('direction').value = el('reverse').value ? 'return' : 'forward';
      this.resetPreview(false);
      this.changed();
    };
    el('direction').onchange = () => this.resetPreview(false);
    el('role').onchange = () => {
      if (!this.original && !this.triggerChosen) {
        el('mode').value = { gate: 'position', vehicle: 'presence', custom: 'binary' }[
          el('role').value
        ];
      }
      this.changed();
    };
    el('mode').onchange = () => {
      this.triggerChosen = true;
      if (el('mode').value === 'loop') this.resetPreview();
      this.changed();
    };
    for (const id of [
      'speed',
      'sync',
      'control',
      'gate-invert',
      'gate-contact-invert',
      'gate-smooth',
    ])
      el(id).onchange = () => this.changed();
    for (const id of ['label', 'state']) el(id).oninput = () => this.changed();
    el('replace').onchange = () => this.validate();
    el('load').onclick = () => (this.view ? this.closeModel() : this.loadModel());
    el('play').onclick = () => this.play();
    el('position').oninput = () => {
      this.pause();
      if (!this.view) this.loadModel();
      this.seek();
    };
    this.makePicker();
  }

  makePicker() {
    this.picker = document.createElement('ha-form');
    this.picker.schema = [{ name: 'entity', selector: { entity: {} } }];
    this.picker.computeLabel = () => 'Home Assistant entity';
    this.picker.addEventListener('value-changed', (e) => {
      e.stopPropagation();
      this.setEntity(e.detail.value.entity);
    });
    this.el('entity').append(this.picker);
    this.command = this.el('gate-relay');
    this.command.schema = [{ name: 'gate_switch', selector: { entity: { domain: 'switch' } } }];
    this.command.computeLabel = () => 'Gate toggle switch (optional)';
    this.command.addEventListener('value-changed', (e) => {
      e.stopPropagation();
      this.switchID = e.detail.value.gate_switch || '';
      this.command.data = this.switchID ? { gate_switch: this.switchID } : {};
      this.changed();
    });
    this.unlock = this.el('gate-unlock');
    this.unlock.schema = [{ name: 'gate_lock', selector: { entity: { domain: 'lock' } } }];
    this.unlock.computeLabel = () => 'Door lock · unlock only (optional)';
    this.unlock.addEventListener('value-changed', (e) => {
      e.stopPropagation();
      this.lockID = e.detail.value.gate_lock || '';
      this.unlock.data = this.lockID ? { gate_lock: this.lockID } : {};
      this.changed();
    });
    this.latch = this.el('gate-latch');
    this.latch.schema = [
      { name: 'gate_latch_problem', selector: { entity: { domain: 'binary_sensor' } } },
    ];
    this.latch.computeLabel = () => 'Gate latch problem (optional)';
    this.latch.addEventListener('value-changed', (e) => {
      e.stopPropagation();
      this.setLatch(e.detail.value.gate_latch_problem);
      this.changed();
    });
    for (const id of ['gate-timeout', 'gate-open', 'gate-close'])
      this.el(id).oninput = () => this.changed();
  }
  set hass(ha) {
    this.ha = ha;
    this.picker.hass = ha;
    this.command.hass = ha;
    this.unlock.hass = ha;
    this.latch.hass = ha;
    if (this.opened && !this.el('fields').hidden) this.liveLabel();
  }
  setLatch(id) {
    this.latchID = id || '';
    this.latch.data = id ? { gate_latch_problem: id } : {};
  }
  setEntity(id) {
    this.entity = id || '';
    this.picker.data = this.entity ? { entity: this.entity } : {};
    this.el('control').checked = false;
    this.changed();
  }

  open(home, cfg) {
    this.close();
    this.opened = true;
    this.home = home;
    this.cfg = cfg;
    this.el('feedback').textContent = '';
    this.el('floor').disabled = this.el('add').disabled = this.el('mapping').disabled = true;
    try {
      this.rules = rulesFor(home, cfg);
      if (cfg.animations === undefined && cfg.gate_timeout == null)
        for (const r of this.rules) delete r.gate_timeout;
    } catch (err) {
      this.el('summary').textContent = err.message + ' Check the animations list in the card YAML.';
      return;
    }
    this.el('floor').disabled = false;
    const first = home.floors.find((f) => f.id === cfg.default_floor)?.id || home.floors[0].id;
    options(
      this.el('floor'),
      home.floors.map((f) => [f.id, f.name || f.id]),
      first,
    );
    this.changeFloor(first);
  }
  close() {
    this.opened = false;
    this.request?.abort();
    this.closeModel();
    this.el('fields').hidden = true;
  }
  onFloor() {
    return this.rules.filter((r) => r.floor === this.floor.id);
  }
  async changeFloor(id) {
    const el = this.el;
    this.request?.abort();
    this.closeModel();
    const job = (this.request = new AbortController());
    this.floor = this.home.floors.find((f) => f.id === id);
    this.clips = [];
    el('feedback').textContent = '';
    el('mapping').replaceChildren();
    el('fields').hidden = true;
    el('add').disabled = el('mapping').disabled = true;
    el('summary').textContent = 'Reading animation names…';
    if (!this.floor.model) {
      el('summary').textContent = 'This floor only has an image. Choose a floor with a GLB.';
      return;
    }
    try {
      const res = await this.ha.callApiRaw(
        'GET',
        `zen_baan/${this.cfg.house}/${this.floor.model}/clips`,
        undefined,
        undefined,
        job.signal,
      );
      if (!res.ok) throw Error('Clip discovery failed');
      const clips = await res.json();
      if (job.signal.aborted) return;
      this.clips = clips;
      if (!clips.length) {
        el('summary').textContent = 'No animation clips in this floor’s model.';
        return;
      }
      el('summary').textContent =
        clips.length + ' clip' + (clips.length === 1 ? '' : 's') + ' in ' + this.floor.model;
      el('add').disabled = false;
      this.edit(this.onFloor()[0]?.id);
    } catch {
      if (!job.signal.aborted)
        el('summary').textContent =
          'Could not read clips. Check the model and restart Home Assistant after upgrading Zen Baan.';
    }
  }
  edit(id) {
    const el = this.el,
      local = this.onFloor();
    const original = (this.original = local.find((r) => r.id === id));
    const rule = original || {
      name: '',
      clip: this.clips[0].name,
      mode: 'binary',
      speed: 1,
      sync: true,
    };
    this.customId = original && !['gate', 'vehicle'].includes(id) ? id : nextId(this.rules);
    el('fields').hidden = false;
    el('feedback').textContent = '';
    const list = local.map((r) => [r.id, vehicleLabel(this.floor, r, this.cfg) || r.name || r.id]);
    if (!original) list.push(['', 'New mapping']);
    options(el('mapping'), list, original?.id || '');
    el('mapping').disabled = !local.length;
    el('label').value = rule.name || '';
    el('role').value = ['gate', 'vehicle'].includes(id) ? id : 'custom';
    this.triggerChosen = false;
    el('mode').value = rule.mode;
    el('state').value = rule.on_state || '';
    el('speed').value = rule.speed;
    el('sync').checked = rule.sync;
    el('control').checked = !!rule.control;
    const clipList = this.clips.map((c) => [
      c.name,
      c.name + ' · ' + Number(c.duration.toFixed(2)) + 's',
    ]);
    options(el('clip'), clipList, rule.clip);
    options(el('reverse'), [['', 'Play backward'], ...clipList], rule.reverse_clip || '');
    this.switchID = rule.gate_switch || '';
    this.command.data = this.switchID ? { gate_switch: this.switchID } : {};
    this.lockID = rule.gate_lock || '';
    this.unlock.data = this.lockID ? { gate_lock: this.lockID } : {};
    this.setLatch(rule.gate_latch_problem);
    el('gate-contact-invert').checked = !!rule.on_means_closed;
    el('gate-invert').checked = !!rule.invert_position;
    el('gate-timeout').value = rule.gate_timeout ?? '';
    el('gate-open').value = rule.gate_open_seconds ?? '';
    el('gate-close').value = rule.gate_close_seconds ?? '';
    el('gate-smooth').checked = rule.gate_smoothing !== false;
    this.entity = rule.entity || '';
    this.picker.data = this.entity ? { entity: this.entity } : {};
    el('delete').hidden = !original;
    this.deleting = false;
    el('delete').textContent = 'Remove';
    el('replace').checked = false;
    this.resetPreview();
    this.validate();
    this.refreshControls();
  }
  travelSettings() {
    const el = this.el;
    if (el('role').value !== 'gate' || !['position', 'binary'].includes(el('mode').value))
      return {};
    const result = {};
    if (el('gate-open').value) result.gate_open_seconds = Number(el('gate-open').value);
    if (el('gate-close').value) result.gate_close_seconds = Number(el('gate-close').value);
    if (!el('gate-smooth').checked) result.gate_smoothing = false;
    return result;
  }
  smoothGate() {
    const el = this.el;
    return positionGate({
      id: el('role').value,
      mode: el('mode').value,
      sync: el('sync').checked,
      entity: this.entity,
    });
  }
  draft() {
    const el = this.el,
      role = el('role').value,
      mode = el('mode').value;
    return normalize({
      id: role === 'custom' ? this.customId : role,
      floor: this.floor.id,
      name: el('label').value.trim() || el('clip').value,
      clip: el('clip').value,
      ...(el('reverse').value && mode !== 'loop' ? { reverse_clip: el('reverse').value } : {}),
      ...(mode === 'match' ? { on_state: el('state').value.trim() } : {}),
      ...(this.entity ? { entity: this.entity } : {}),
      mode,
      speed: Number(el('speed').value),
      sync: el('sync').checked,
      control: el('control').checked,
      ...this.travelSettings(),
      ...(role === 'gate' && this.entity.startsWith('sensor.') && el('gate-invert').checked
        ? { invert_position: true }
        : {}),
      ...(role === 'gate' &&
      this.entity.startsWith('binary_sensor.') &&
      ['binary', 'position'].includes(mode) &&
      el('gate-contact-invert').checked
        ? { on_means_closed: true }
        : {}),
      ...(role === 'gate' && this.latchID && el('sync').checked
        ? { gate_latch_problem: this.latchID }
        : {}),
      ...(role === 'gate' && (this.switchID || this.lockID) && el('sync').checked
        ? {
            ...(this.switchID ? { gate_switch: this.switchID } : {}),
            ...(this.lockID ? { gate_lock: this.lockID } : {}),
            ...(el('gate-timeout').value ? { gate_timeout: Number(el('gate-timeout').value) } : {}),
          }
        : {}),
    });
  }
  changed() {
    this.deleting = false;
    this.el('delete').textContent = 'Remove';
    this.el('replace').checked = false;
    this.el('feedback').textContent = 'Apply this mapping before switching or saving the card.';
    this.refreshControls();
    this.validate();
  }
  refreshControls() {
    const el = this.el;
    const gate = el('role').value === 'gate';
    const label = gate
      ? 'Gate position sensor'
      : el('mode').value === 'presence'
        ? 'Presence entity'
        : 'Home Assistant entity';
    if (this.pickerLabel !== label) {
      this.pickerLabel = label;
      this.picker.computeLabel = () => label;
    }
    el('control').parentElement.hidden = gate && /^(binary_sensor|sensor)\./.test(this.entity);
    el('gate-invert').parentElement.hidden =
      !this.entity.startsWith('sensor.') || !['binary', 'position'].includes(el('mode').value);
    if (gate && this.entity.startsWith('sensor.') && el('mode').value === 'binary')
      el('mode').value = 'position';
    el('gate-travel').hidden = !gate || !['binary', 'position'].includes(el('mode').value);
    const contact = this.entity.startsWith('binary_sensor.') && !el('gate-travel').hidden;
    el('gate-contact-invert').parentElement.hidden = !contact;
    this.command.hidden = !!this.lockID;
    this.unlock.hidden = !this.lockID && (!contact || !!this.switchID);
    this.latch.hidden = el('latch-help').hidden =
      !this.latchID && (!this.entity || el('gate-travel').hidden);
    el('gate-help').textContent = this.lockID
      ? 'Only the sensor moves the door. Confirm to unlock once. Close and lock by hand.'
      : this.switchID
        ? 'Confirm to send one toggle. Clear the switch to change the action.'
        : contact
          ? 'On normally means open. Choose a switch or an unlock-only lock. Leave both empty for read-only status.'
          : 'Use a 0–100% sensor for position or a binary sensor for open and closed. Unlock only requires a binary sensor.';
    const timing = this.travelSettings();
    el('speed').disabled = !!timing.gate_open_seconds;
    el('gate-close').placeholder = timing.gate_open_seconds ? 'Same as opening' : 'Clip speed';
    const measured = this.smoothGate();
    el('gate-smooth').parentElement.hidden = !measured;
    el('gate-smooth-help').hidden = !measured || !el('gate-smooth').checked;
    const suggested = gateTimeout(timing);
    el('gate-timeout').placeholder = String(suggested);
    const timeout = Number(el('gate-timeout').value) || suggested;
    el('gate-timeout').parentElement.hidden = measured;
    el('timeout-help').hidden = measured || !(this.switchID || this.lockID);
    el('timeout-help').textContent =
      timeout <= Math.max(timing.gate_open_seconds || 0, timing.gate_close_seconds || 0)
        ? 'This timeout may expire before the gate arrives. Allow at least ' +
          suggested +
          ' seconds.'
        : 'Leave blank for automatic timing (' + suggested + ' s).';
    el('gate-command').hidden = !gate || !el('sync').checked;
    el('gate-timeout').disabled = measured || !(this.switchID || this.lockID);
    el('presence-help').hidden = el('mode').value !== 'presence';
    el('match').hidden = el('mode').value !== 'match';
    el('reverse').disabled = el('mode').value === 'loop';
    el('direction').disabled = el('mode').value === 'loop';
    if (el('direction').disabled) el('direction').value = 'forward';
    el('control').disabled = !el('sync').checked || !controlAllowed(this.entity);
    if (el('control').disabled) el('control').checked = false;
    const disabled = this.cfg.quality === 'lite' || !window.WebGL2RenderingContext;
    for (const k of ['play', 'load', 'position']) el(k).disabled = disabled;
    if (disabled)
      el('hint').textContent =
        '3D preview needs a WebGL 2 device and a non-Lite quality setting. Mappings still work here.';
    this.liveLabel();
  }
  liveLabel() {
    const el = this.el;
    const latch = latchState(this.ha, this.latchID);
    const help = latch
      ? latchWarnings[latch] || 'No latch problem reported'
      : 'Use a separate sensor that turns on when the latch fails to engage. The alert appears on every floor.';
    if (el('latch-help').textContent !== help) el('latch-help').textContent = help;
    let text = 'Preview only. Link an entity to follow its state.';
    if (this.entity && !el('sync').checked) text = 'Preview only. Synchronization is off.';
    if (this.entity && el('sync').checked) {
      let v = null;
      try {
        v = motionValue(this.draft(), this.ha.states[this.entity]);
      } catch {}
      if (el('role').value === 'gate' && this.lockID) {
        text =
          'Door · ' +
          describeMotion({ id: 'gate' }, v) +
          ' · Lock · ' +
          (this.ha.states[this.lockID]?.state || 'unknown');
      } else {
        text =
          (v == null ? 'No position available' : 'Current position ' + Math.round(v * 100) + '%') +
          ' · ' +
          (el('control').checked
            ? 'Tap the dashboard status to open Home Assistant controls.'
            : 'Read only');
      }
    }
    if (el('role').value === 'gate' && this.switchID && el('sync').checked)
      text = this.smoothGate()
        ? 'Confirm to send one toggle. The gate follows the position sensor, including partial stops.'
        : 'Confirm to send one toggle. The sensor confirms the position.';
    if (el('explain').textContent !== text) el('explain').textContent = text;
  }
  validate() {
    const el = this.el;
    let warning = '',
      conflict = false,
      result;
    try {
      const rule = this.draft();
      paired(this.clips, rule);
      const others = this.rules.filter((r) => r !== this.original);
      const matches = collisions(this.clips, rule, others);
      const same = others.find((r) => r.id === rule.id);
      if (same) matches.push(same);
      conflict = matches.length > 0;
      if (conflict)
        warning =
          'Shared animation or role with ' + matches.map((r) => r.name || r.id).join(', ') + '.';
      if (!conflict || el('replace').checked) {
        const rules = this.rules
          .filter((r) => !matches.includes(r))
          .map((r) => (r === this.original ? rule : r));
        if (!this.original) rules.push(rule);
        result = { rule, rules };
      }
    } catch (err) {
      warning = err.message;
    }
    el('warning').hidden = !warning;
    el('warning').textContent = warning;
    el('confirm').hidden = !conflict;
    el('save').disabled = !result;
    return result;
  }
  save() {
    const result = this.validate();
    if (!result) return;
    this.rules = result.rules;
    this.commit(this.rules);
    this.edit(result.rule.id);
    this.el('feedback').textContent = 'Applied. Save the dashboard card to keep this mapping.';
  }
  remove() {
    if (!this.deleting) {
      this.deleting = true;
      this.el('delete').textContent = 'Confirm removal';
      return;
    }
    this.rules = this.rules.filter((r) => r !== this.original);
    this.commit(this.rules);
    this.edit(this.onFloor()[0]?.id);
    this.el('feedback').textContent = 'Mapping removed. Save the card to keep this change.';
  }
  closeModel() {
    this.pause();
    this.job?.abort();
    this.job = null;
    this.view?.dispose();
    this.view = null;
    this.el('canvas').replaceChildren();
    this.el('canvas').hidden = true;
    this.el('load').querySelector('span').textContent = 'Show model';
    this.el('hint').textContent = 'Preview is local. No device commands are sent.';
  }
  async loadModel() {
    if (this.el('load').disabled) return;
    if (this.job) return this.pending;
    const job = (this.job = new AbortController());
    const el = this.el;
    el('canvas').hidden = false;
    el('hint').textContent = 'Loading local model…';
    this.pending = (async () => {
      try {
        const { scene } = await import('./scene.js');
        if (job.signal.aborted) return;
        const pickable = new Set(this.clips.flatMap((c) => c.nodes.map((n) => n.index)));
        const view = await scene(
          el('canvas'),
          { ...this.floor, bindings: [], pickable },
          null,
          (name) => getAsset(this.ha, this.cfg.house, name, job.signal),
          'balanced',
          0,
          () => {
            if (!job.signal.aborted) this.closeModel();
          },
          null,
          (index) => this.pick(index),
        );
        if (job.signal.aborted) {
          view.dispose();
          return;
        }
        this.view = view;
        el('load').querySelector('span').textContent = 'Hide model';
        el('hint').textContent = 'Tap an animated object to select its clip. Drag to orbit.';
        this.seek();
      } catch {
        if (job.signal.aborted) return;
        this.closeModel();
        el('hint').textContent = '3D preview unavailable. Try a WebGL 2 browser.';
      }
    })();
    return this.pending;
  }
  pick(index) {
    const matches = this.clips
      .filter((c) => c.nodes.some((n) => n.index === index))
      .sort((a, b) => a.nodes.length - b.nodes.length);
    if (!matches.length) {
      this.el('hint').textContent = 'No animated object at that point.';
      return;
    }
    const existing = this.onFloor().find((r) => matches.some((c) => c.name === r.clip));
    if (existing && existing === this.original) this.resetPreview();
    else if (existing) this.edit(existing.id);
    else {
      this.edit('');
      this.el('clip').value = matches[0].name;
      this.el('clip').onchange();
    }
    const label = matches[0].nodes.find((n) => n.index === index).name;
    this.el('hint').textContent = label + ' · ' + matches.map((c) => c.name).join(', ');
  }
  sample() {
    const el = this.el;
    const back = el('direction').value === 'return';
    const named = back && el('reverse').value;
    const clip = this.clips?.find((c) => c.name === (named || el('clip').value));
    const t = Number(el('position').value) / 1000;
    return { clip, t, fraction: back && !named ? 1 - t : t };
  }
  seek() {
    const { clip, t, fraction } = this.sample();
    if (!clip) return;
    this.el('time').textContent = Math.round(t * 100) + '%';
    const vehicle = clip.nodes.some(
      (n) =>
        n.name === this.floor.vehicle?.node || this.floor.vehicles?.some((v) => v.node === n.name),
    );
    const linear = !!gateSeconds(this.travelSettings(), true) || this.smoothGate();
    this.view?.sample(clip.name, fraction, vehicle, vehicle ? this.floor.gate?.clip : null, linear);
  }
  resetPreview(forward = true) {
    this.pause();
    this.el('position').value = 0;
    if (forward) this.el('direction').value = 'forward';
    this.seek();
  }
  pause() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.el('play').innerHTML = icon('play');
    this.el('play').setAttribute('aria-label', 'Play preview');
  }
  async play() {
    if (this.frame) {
      this.pause();
      return;
    }
    if (!this.view) await this.loadModel();
    const { clip, t } = this.sample();
    if (!clip || !this.view || this.frame) return;
    const el = this.el;
    let previous = performance.now(),
      elapsed = t === 1 ? 0 : t;
    el('play').innerHTML = icon('pause');
    el('play').setAttribute('aria-label', 'Pause preview');
    const tick = (now) => {
      const seconds =
        gateSeconds(this.travelSettings(), el('direction').value === 'return') ??
        clip.duration / Number(el('speed').value);
      elapsed += Math.max(0, now - previous) / Math.max(1, seconds * 1000);
      previous = now;
      el('position').value = Math.round(Math.min(1, elapsed) * 1000);
      this.seek();
      if (elapsed >= 1) this.pause();
      else this.frame = requestAnimationFrame(tick);
    };
    this.frame = requestAnimationFrame(tick);
  }
}
