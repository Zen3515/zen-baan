import { control, icon } from './ui.js';
import { bindTalk, embeddedSpeechHost, localSource } from './local-voice.js';
import { listen } from './speech.js';

// Only include circuits already linked to a light button in this room.
// Exclude previews, read-only overrides, appliance switches and broad groups.
export function focusedLights(card, turnOn = false) {
  const room = card.rooms?.current;
  const entry = room && card.rooms.groups?.find((group) => group.room === room);
  if (!entry) return [];
  const preference = turnOn && card.cfg.room_lights?.[room.id];
  const preferred = preference && new Set([preference].flat());
  const candidates = new Set();
  for (const { item } of entry.lights) {
    const id = item.entity;
    if (!id || (item.action && item.action !== 'toggle')) continue;
    if (!item.key && !id.startsWith('light.')) continue;
    if (!/^(light|switch|input_boolean)\.[a-z0-9_]+$/.test(id)) continue;
    if (preferred && !preferred.has(item.key || id)) continue;
    if (Array.isArray(card.ha.states[id]?.attributes?.entity_id)) continue;
    candidates.add(id);
  }
  return [...candidates];
}

// An Assist reply cannot supply a service or expand the current room's targets.
export async function applyRoomLights(card, response) {
  const room = card.rooms?.current;
  if (!room || room.id !== response.room || card.index !== response.floor)
    return 'Room changed. Please repeat the request.';
  const requested = response.on ? 'on' : 'off';
  const ids = focusedLights(card, response.on).filter((id) => response.entities.includes(id));
  const available = ids.filter((id) => ['on', 'off'].includes(card.ha.states[id]?.state));
  if (!available.length) return 'No available room lights. Check the bindings and Assist exposure.';
  const changes = available.filter((id) => card.ha.states[id].state !== requested);
  const results = await Promise.all(
    changes.map((id) => card.commands.changeLight(id, Number(response.on))),
  );
  const label = room.name || room.id;
  if (results.some((result) => !result)) return label + ' · Some lights could not be changed.';
  const status = changes.length ? 'Turning lights ' + requested : 'Lights already ' + requested;
  return label + ' · ' + status + (available.length < ids.length ? ' · Some unavailable' : '');
}

export class Assist {
  constructor(card) {
    this.card = card;
    this.button = control('', 'Assist', () => this.open());
    this.resetPress = bindTalk(
      this.button,
      () => this.hold(),
      () => this.release(),
      () => this.cancelVoice(),
      () => this.voiceEnabled,
    );
    this.hud = document.createElement('div');
    this.hud.className = 'voice-status';
    this.hud.setAttribute('role', 'status');
    this.hud.hidden = true;
    this.hud.innerHTML = '<i></i><div><b></b><span></span></div>';
    card.el('.feedback').append(this.hud);
    this.button.className = 'assist-launch';
    this.button.setAttribute('aria-haspopup', 'dialog');
    this.button.hidden = true;
    const dialog = (this.dialog = document.createElement('dialog'));
    dialog.className = 'assist-dialog';
    dialog.setAttribute('aria-label', 'Home Assistant Assist');
    dialog.innerHTML =
      '<div class="assist-heading">' +
      icon('assist') +
      '<h2>Assist</h2></div>' +
      '<p></p><select aria-label="Assistant"></select>' +
      '<div class="assist-ideas"></div><div role="status" aria-live="polite"></div>' +
      '<form><input aria-label="Ask Assist" placeholder="Ask Assist…" maxlength="1024" autocomplete="off"></form>' +
      '<div class="voice-help">' +
      icon('mic') +
      '<span></span></div>';
    card.ui.append(dialog);
    const el = (selector) => dialog.querySelector(selector);
    el('.assist-heading').append(control('close', 'Close Assist', () => this.close()));
    this.subtitle = el('p');
    this.help = el('.voice-help span');
    this.install = control('', 'Install speech pack', () => this.installPack(), 'Install');
    this.install.hidden = true;
    el('.voice-help').append(this.install);
    this.picker = el('select');
    this.picker.onchange = () => {
      this.selected = this.picker.value;
      this.showHelp();
      this.status.textContent = '';
      this.update();
    };
    this.status = el('[role=status]');
    this.ideas = el('.assist-ideas');
    this.input = el('input');
    this.input.oninput = () => this.update();
    this.mic = control('mic', 'Speak', () => this.speak());
    this.send = control('send', 'Send', null);
    this.send.type = 'submit';
    el('form').append(this.mic, this.send);
    el('form').onsubmit = (e) => {
      e.preventDefault();
      this.ask(this.input.value);
    };
    dialog.onkeydown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        this.close();
      }
    };
    dialog.onclose = () => {
      if (!dialog.open && this.session) this.close();
    };
    dialog.oncancel = (e) => {
      e.preventDefault();
      this.close();
    };
    dialog.onclick = (e) => {
      if (e.target === dialog) {
        const box = dialog.getBoundingClientRect();
        if (
          e.clientX < box.left ||
          e.clientX > box.right ||
          e.clientY < box.top ||
          e.clientY > box.bottom
        )
          this.close();
      }
    };
  }

  sync() {
    const { cfg, ha, home } = this.card;
    const available = !!(
      cfg?.show_assist &&
      home &&
      ha?.callWS &&
      ha.config?.components?.includes('assist_pipeline')
    );
    this.button.hidden = !available;
    this.button.disabled = !available || ha?.connected === false;
    const voice = available && cfg.assist_voice;
    if (this.voiceEnabled !== voice || this.fallback !== cfg?.assist_fallback) {
      this.fallback = cfg?.assist_fallback;
      this.voiceEnabled = voice;
      this.button.innerHTML = icon(voice ? 'mic' : 'assist');
      this.button.title = voice
        ? cfg.assist_fallback
          ? 'Tap for chat · Hold to ask Assist'
          : 'Tap for Assist · Hold to navigate by voice'
        : 'Open Assist chat';
      this.button.setAttribute('aria-description', this.button.title);
      if (voice) this.button.setAttribute('aria-keyshortcuts', 'Space');
      else this.button.removeAttribute('aria-keyshortcuts');
    }
    if (this.button.disabled) this.close();
  }

  close() {
    this.resetPress();
    this.cancelVoice();
    this.session?.abort();
    this.session = null;
    this.stopRecording = null;
    if (this.dialog.open) this.dialog.close();
  }

  async open() {
    if (this.button.disabled) return;
    if (this.voice) {
      this.cancelVoice();
      return;
    }
    if (this.dialog.open) return;
    const { card } = this;
    const session = (this.session = new AbortController());
    this.pipelines = [];
    this.help.textContent = '';
    this.install.hidden = true;
    this.picker.replaceChildren();
    this.input.value = '';
    const focused = card.rooms?.current;
    this.subtitle.textContent = focused
      ? 'Focused room · ' + (focused.name || focused.id)
      : (card.cfg.title || card.home.name || card.cfg.house) + ' · Focus a room for light commands';
    this.ideas.replaceChildren();
    const suggest = (text) => this.ideas.append(control('', text, () => this.ask(text), text));
    const floors = card.home.floors;
    if (floors.length > 1) {
      const other = card.index === floors[1].id ? floors[0] : floors[1];
      const number = other === floors[1] ? 'second' : 'first';
      const label = other.short_name;
      suggest(
        label && /^\d+f$/i.test(label) && parseInt(label) !== floors.indexOf(other) + 1
          ? 'Show ' + label
          : 'Show me the ' + number + ' floor',
      );
    }
    const names = floors.flatMap((f) => (f.rooms || []).map((r) => r.name));
    const room = names.find(
      (name) =>
        name &&
        names.indexOf(name) === names.lastIndexOf(name) &&
        !floors.some((f) => f.name === name),
    );
    if (room) suggest('Show ' + room);
    else if (card.home.exterior) suggest('Show the whole house');
    this.status.textContent = 'Loading assistants…';
    this.update();
    this.dialog.showModal();
    try {
      const { pipelines, selected } = await this.assistants();
      if (session.signal.aborted) return;
      this.pipelines = pipelines;
      if (!this.pipelines.length) throw new Error();
      this.picker.replaceChildren(...this.pipelines.map((p) => new Option(p.name, p.id)));
      this.picker.value = selected.id;
      this.showHelp();
      this.status.textContent = '';
      this.update();
      // Keep the app keyboard closed until the user chooses to type.
      if (!embeddedSpeechHost()) this.input.focus({ preventScroll: true });
    } catch {
      if (!session.signal.aborted)
        this.status.textContent =
          'Could not load Assist. Check your Home Assistant voice assistants.';
    }
  }

  async assistants() {
    const list = await this.card.ha.callWS({ type: 'assist_pipeline/pipeline/list' });
    const pipelines = list.pipelines.filter((p) => p.conversation_engine);
    const selected =
      pipelines.find((p) => p.id === this.selected) ||
      pipelines.find((p) => p.id === list.preferred_pipeline) ||
      pipelines[0];
    return { pipelines, selected };
  }

  async showHelp() {
    if (!this.voiceEnabled) return;
    const { signal } = this.session;
    const pipeline = this.pipelines.find((p) => p.id === this.picker.value);
    this.install.hidden = true;
    const source = await localSource(this.card.ha, pipeline);
    if (signal.aborted || pipeline.id !== this.picker.value) return;
    this.installSpeech = source.install;
    this.help.textContent = source.listen
      ? this.card.cfg.assist_fallback
        ? 'Hold for ' +
          source.label +
          '. Other requests can go to ' +
          pipeline.name +
          ' and control devices.'
        : 'Hold the toolbar mic for ' + source.label + '.'
      : source.install
        ? 'Get the ' + source.label + ' speech pack to navigate on this device.'
        : source.problem;
    this.install.hidden = !source.install;
    this.install.disabled = false;
  }

  async installPack() {
    const { signal } = this.session;
    const install = this.installSpeech;
    this.install.disabled = true;
    this.help.textContent = 'Installing speech pack…';
    try {
      if (!(await install())) throw new Error();
      if (!signal.aborted && install === this.installSpeech) this.showHelp();
    } catch {
      if (signal.aborted || install !== this.installSpeech) return;
      this.help.textContent = 'Could not install the speech pack. You can still type.';
      this.install.disabled = false;
    }
  }

  voiceStatus(phase, title, detail) {
    this.button.dataset.voice = phase;
    this.hud.dataset.voice = phase;
    this.hud.querySelector('b').textContent = title;
    this.hud.querySelector('span').textContent = detail;
    this.hud.hidden = false;
  }

  cancelVoice() {
    this.voice?.abort();
    this.voice = null;
    this.endSpeech = null;
    this.hud.hidden = true;
    this.hud.querySelector('span').textContent = '';
    delete this.button.dataset.voice;
  }

  release() {
    if (!this.voice) return;
    if (!this.endSpeech) {
      this.cancelVoice();
      this.card.notice('Hold until you see “Listening”, then speak.', 3000);
      return;
    }
    this.voiceStatus('working', 'Transcribing…', 'Tap the mic to cancel');
    this.endSpeech();
  }

  async hold() {
    if (!this.voiceEnabled || this.button.disabled) return;
    this.cancelVoice();
    const { card } = this;
    const room = card.rooms?.current;
    const localOnly = !card.cfg.assist_fallback;
    const voice = (this.voice = new AbortController());
    const { signal } = voice;
    this.voiceStatus('working', 'Opening microphone…', 'Keep holding');
    const cancel = () => this.cancelVoice();
    window.addEventListener('blur', cancel, { signal });
    window.addEventListener(
      'keydown',
      (e) => {
        if (e.key !== 'Escape') return;
        e.preventDefault();
        e.stopPropagation();
        cancel();
      },
      { signal, capture: true },
    );
    const timeout = () => {
      cancel();
      card.notice('Voice request timed out. Check device state before retrying.');
    };
    let timer = setTimeout(timeout, 12000);
    signal.addEventListener('abort', () => clearTimeout(timer), { once: true });
    try {
      const { selected } = await this.assistants();
      if (signal.aborted) return;
      if (!selected) throw new Error('Set up a voice assistant in Home Assistant first.');
      const source = await localSource(card.ha, selected);
      if (signal.aborted) return;
      if (!source.listen) {
        this.cancelVoice();
        card.notice(
          source.install ? 'Tap the mic to install the local speech pack.' : source.problem,
        );
        return;
      }
      // Some on-device engines finalize on silence. Never act before release.
      let released;
      const lifted = new Promise((resolve) => {
        released = resolve;
      });
      signal.addEventListener('abort', released, { once: true });
      const text = await source.listen(signal, (stop) => {
        if (!stop || signal.aborted) return;
        this.voiceStatus(
          'listening',
          room && !localOnly ? 'Listening · ' + (room.name || room.id) : 'Listening…',
          (localOnly ? 'Navigation only' : selected.name) + ' · Slide away to cancel',
        );
        this.endSpeech = () => {
          clearTimeout(timer);
          timer = setTimeout(timeout, 32000);
          stop();
          released();
        };
      });
      if (signal.aborted) return;
      // If speech ended before release there is no active recorder to stop.
      this.endSpeech = released;
      await lifted;
      if (signal.aborted) return;
      clearTimeout(timer);
      timer = setTimeout(timeout, 65000);
      this.voiceStatus('working', localOnly ? 'Finding view…' : 'Asking Assist…', text);
      const result = await this.submit(
        {
          ...(localOnly ? { navigation_only: true } : { pipeline: selected.id }),
          text,
        },
        signal,
        room,
      );
      if (signal.aborted) return;
      this.cancelVoice();
      if (result.destination) this.navigate(result.destination);
      else card.notice(result.speech || 'Assist returned no response.', 6000);
    } catch (err) {
      if (signal.aborted) return;
      this.cancelVoice();
      card.notice(
        err.name === 'NotAllowedError'
          ? 'Allow microphone access, then hold the mic again.'
          : err.message || 'Could not complete your request. Tap to type.',
      );
    }
  }

  update(busy = false) {
    const pipeline = this.pipelines.find((p) => p.id === this.picker.value);
    this.busy = busy || !pipeline;
    this.picker.disabled = this.busy;
    this.picker.hidden = !pipeline;
    this.input.disabled = !pipeline;
    this.input.readOnly = this.busy;
    this.send.disabled = this.busy || !this.input.value.trim();
    for (const b of this.ideas.children) b.disabled = this.busy;
    this.mic.hidden = !(
      this.voiceEnabled &&
      pipeline?.stt_engine &&
      navigator.mediaDevices?.getUserMedia &&
      window.MediaRecorder &&
      window.OfflineAudioContext
    );
    this.mic.disabled = this.busy && !this.stopRecording;
    const label = this.stopRecording ? 'Stop recording' : 'Speak';
    this.mic.title = label;
    this.mic.setAttribute('aria-label', label);
    this.mic.innerHTML = icon(this.stopRecording ? 'stop' : 'mic');
  }

  async speak() {
    if (!this.voiceEnabled || !this.session) return;
    if (this.stopRecording) return this.stopRecording();
    if (this.busy) return;
    const { signal } = this.session;
    this.status.textContent = 'Opening microphone…';
    this.update(true);
    try {
      const text = await listen(this.card.ha.connection, this.picker.value, signal, (stop) => {
        this.stopRecording = stop;
        this.status.textContent = stop ? 'Listening… Tap stop when finished.' : 'Transcribing…';
        this.update(true);
      });
      if (signal.aborted) return;
      this.update();
      this.ask(text);
    } catch (err) {
      if (signal.aborted) return;
      this.stopRecording = null;
      this.status.textContent =
        err.name === 'NotAllowedError'
          ? 'Allow microphone access or type your request.'
          : 'Could not hear you. Try again or type your request.';
      this.update();
    }
  }

  async submit(request, signal, room) {
    signal.throwIfAborted();
    const { ha, cfg, index } = this.card;
    if (room !== this.card.rooms?.current)
      throw new Error('Room changed. Please repeat the request.');
    const aliases = cfg.room_aliases || {};
    const reply = await ha.callWS({
      type: 'zen_baan/assist',
      ...(!request.navigation_only && room
        ? { focus: { room: room.id, lights: focusedLights(this.card) } }
        : {}),
      house: cfg.house,
      current: index,
      ...(Object.keys(aliases).length ? { room_aliases: aliases } : {}),
      ...request,
    });
    signal.throwIfAborted();
    if (room !== this.card.rooms?.current || index !== this.card.index)
      throw new Error('The view changed during the request.');
    if (reply.room_lights && !request.navigation_only)
      return { speech: await applyRoomLights(this.card, reply.room_lights) };
    return reply;
  }

  async ask(text) {
    if (this.busy || !text.trim()) return;
    const { session } = this;
    this.input.value = text;
    this.update(true);
    this.status.textContent = 'Asking Assist…';
    try {
      const { destination, speech } = await this.submit(
        {
          pipeline: this.picker.value,
          text: text.trim(),
        },
        session.signal,
        this.card.rooms?.current,
      );
      if (session.signal.aborted) return;
      if (!destination) {
        this.status.textContent = speech || 'Assist returned no response.';
        this.update();
        this.input.select();
        return;
      }
      this.navigate(destination);
    } catch (err) {
      if (session.signal.aborted) return;
      this.status.textContent = err.message || 'Could not reach Assist. Try again.';
      this.update();
    }
  }

  navigate(destination) {
    const { card } = this;
    const floor = card.views.find((f) => f.id === destination.floor);
    const room = floor?.rooms?.find((r) => r.id === destination.room);
    if (!floor || (destination.room && !room))
      return card.notice('Reload the floor plan to update the available views.');
    this.close();
    if (card.index !== floor.id || !card.view || card.rooms?.fleet?.selected) {
      card.loadFloor(floor.id, false, room);
    } else {
      card.rooms?.focus(room || null);
    }
    const nav = card.el('nav');
    const tab = nav.querySelector('[aria-pressed=true]');
    if (tab && nav.scrollWidth > nav.clientWidth) {
      const offset = tab.getBoundingClientRect().left - nav.getBoundingClientRect().left;
      nav.scrollLeft += offset - (nav.clientWidth - tab.clientWidth) / 2;
    }
  }
}
