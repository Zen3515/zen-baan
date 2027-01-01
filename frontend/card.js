import { Assist } from './assist.js';
import assistStyles from './assist.css' with { type: 'text' };
import { deskEntity, deskStatus } from './desk.js';
import { AirDevices } from './air-devices.js';
import { WaterPumps } from './water-pump.js';
import { Commands, lampColor } from './commands.js';
import { lightDetails, moreInfo, powerState } from './devices.js';
import { AppliancePanel, applianceStates } from './appliances.js';
import { Rooms } from './rooms.js';
import {
  floorLights,
  vehicleLabel,
  nextSolarEvent,
  config,
  getAsset,
  manifest,
  openingView,
  quality,
  solarLighting,
  solarSource,
  travel,
  viewsFor,
} from './model.js';
import { lite } from './lite.js';
import { control, icon, shell } from './ui.js';
import applianceStyles from './appliances.css' with { type: 'text' };
import styles from './style.css' with { type: 'text' };
import {
  connect,
  motionValue,
  motionKey,
  describeMotion,
  gateSeconds,
  gateActuator,
  latchState,
  latchWarnings,
} from './animations.js';
import './editor.js';

let capabilities;
function hardware() {
  if (!capabilities) {
    const test = document.createElement('canvas').getContext('webgl2');
    capabilities = {
      webgl: !!test,
      saveData: navigator.connection?.saveData,
      mobile: /Android|iPad|iPhone/i.test(navigator.userAgent),
      memory: navigator.deviceMemory ?? 4,
      cores: navigator.hardwareConcurrency ?? 4,
    };
    test?.getExtension('WEBGL_lose_context')?.loseContext();
  }
  return capabilities;
}

class ZenBaan extends HTMLElement {
  static getStubConfig() {
    return { house: 'home', quality: 'auto' };
  }
  static getConfigElement() {
    return document.createElement('zen-baan-editor');
  }
  getCardSize() {
    return Math.ceil((Number.isFinite(this.cfg?.height) ? this.cfg.height : 540) / 50);
  }

  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).innerHTML =
      '<style>' + styles + applianceStyles + assistStyles + '</style>' + shell;
    this.el = (selector) => this.shadowRoot.querySelector(selector);
    this.ui = this.el('ha-card');
    // Align CSS lamps with the WebGL cycle after a room is focused or a
    // hidden marker reappears. No per-frame DOM writes.
    this.ui.addEventListener('animationstart', (event) => {
      if (event.animationName !== 'colorloop') return;
      const animation = event.target.getAnimations?.().find((a) => a.animationName === 'colorloop');
      if (animation)
        animation.currentTime = (document.timeline?.currentTime ?? performance.now()) % 9000;
    });
    this.stage = this.el('.stage');
    this.message = this.el('.message');
    this.commands = new Commands(this);
    this.air = new AirDevices(this);
    this.pumps = new WaterPumps(this);
    this.latchAlert = this.el('.latch-alert');
    this.latchAlert.onclick = () => {
      if (this.latchID && this.ha.states[this.latchID]) moreInfo(this, this.latchID);
    };
    this.prompt = this.el('.gate-prompt');
    this.el('.gate-cancel').onclick = () => this.dismissGate();
    this.el('.gate-confirm').onclick = () => this.confirmGate();
    this.prompt.oncancel = (e) => {
      e.preventDefault();
      this.dismissGate();
    };
    this.prompt.onclick = (e) => {
      if (e.target === this.prompt) this.dismissGate();
    };
    this.selectedViews = new Map();
    this.blobs = new Map();
    this.pool = {};
    this.scheme = matchMedia('(prefers-color-scheme: dark)');
    this.sizeToView = () => {
      if (!this.cfg || !this.isConnected) return;
      // Walk shadow hosts too. Lovelace wraps a custom card in hui-card.
      let panel = this.cfg.height === 'fullscreen';
      if (this.cfg.height === 'auto') {
        panel = this.layout === 'panel';
        for (let el = this; el; el = el.parentElement || el.getRootNode()?.host) {
          if (el.localName === 'hui-panel-view') {
            panel = true;
            break;
          }
          if (
            [
              'hui-masonry-view',
              'hui-sections-view',
              'hui-dialog-edit-card',
              'hui-card-preview',
            ].includes(el.localName)
          )
            break;
        }
      }
      this.toggleAttribute('data-panel', panel);
      const vp = window.visualViewport;
      const height = vp && vp.scale === 1 ? vp.height : innerHeight;
      const available = height - Math.max(0, this.getBoundingClientRect().top);
      this.ui.style.height =
        (panel
          ? Math.max(1, Math.floor(available))
          : Number.isFinite(this.cfg.height)
            ? this.cfg.height
            : 540) + 'px';
      this.theme();
    };
    this.resize = new ResizeObserver(([entry]) => {
      this.sizeToView();
      this.ui.classList.toggle('narrow', entry.contentRect.width < 810);
      this.ui.classList.toggle('compact', entry.contentRect.width < 610);
      this.ui.classList.toggle('tiny', entry.contentRect.width < 346);
    });
    this.intersection = new IntersectionObserver(([entry]) => {
      this.offscreen = !entry.isIntersecting;
      this.visibility();
    });
    this.visibility = () => {
      if (document.hidden || this.offscreen) {
        this.assist.close();
        this.dismissGate();
        this.rooms?.cameras.close();
      }
      this.view?.pause?.(document.hidden || this.offscreen || !!this.rooms?.cameras.dialog?.open);
      this.clock();
    };
    this.sun = control('sun', 'Change lighting', () => {
      const order = ['day', 'dusk', 'night'];
      this.selectSky(order[(order.indexOf(this.state.sky) + 1) % 3]);
    });
    this.settings = control('settings', 'Display settings', () => this.showSettings(true));
    this.assist = new Assist(this);
    this.el('aside').append(this.sun, this.assist.button, this.settings);
    this.appliances = new AppliancePanel(this);
    this.el('section div').append(
      control('close', 'Close settings', () => this.showSettings(false)),
    );
    this.el('.shade').onclick = () => this.showSettings(false);
    this.el('#markers').onchange = (e) =>
      this.ui.classList.toggle('focus-only', e.target.value === 'focus');
    this.el('#hide-unlinked').onchange = (e) => {
      this.hideUnlinked = e.target.checked;
      this.ui.classList.toggle('hide-unlinked', this.hideUnlinked);
      if (this.rooms) this.rooms.filter();
      else this.filterFooter();
      // Only save the illustration while its controls are hidden.
      try {
        if (this.hideUnlinked) {
          const on = this.previewLights.filter((key) => this.local[key]);
          localStorage.setItem(this.previewKey, JSON.stringify(on));
        } else localStorage.removeItem(this.previewKey);
      } catch {
        // Storage may be disabled in an embedded dashboard.
      }
    };
    this.el('#lighting').onchange = (e) => this.selectSky(e.target.value);
    this.el('#quality').onchange = (e) => {
      this.cfg.quality = e.target.value;
      this.loadFloor();
    };
    this.el('#blur').onchange = (e) => {
      this.cfg.blur = Number(e.target.value);
      this.loadFloor();
    };
    this.ui.onkeydown = (e) => {
      if (e.key === 'Escape') {
        if (this.assist.dialog.open || this.appliances.dialog.open || this.rooms?.desk?.dialog.open)
          return;
        if (this.rooms?.cameras.dialog?.open) {
          e.preventDefault();
          e.stopPropagation();
          this.rooms.cameras.close();
        } else if (this.gateRequest) {
          e.stopPropagation();
          e.preventDefault();
          this.dismissGate();
        } else if (!this.el('section').hidden) this.showSettings(false);
        else if (this.rooms?.fleet?.selected) this.rooms.fleet.exit();
        else if (this.rooms?.fleet?.open) this.rooms.fleet.close();
        else if (this.rooms?.ac) this.rooms.climate(null);
        else this.rooms?.focus(null);
      }
    };
  }

  setConfig(raw) {
    const cfg = config(raw);
    this.stop();
    this.cfg = cfg;
    this.sizeToView();
    this.ui.style.setProperty('--zen', cfg.accent);
    this.el('#markers').value = cfg.markers;
    this.ui.classList.toggle('focus-only', cfg.markers === 'focus');
    this.el('strong').textContent = cfg.title || 'Zen Baan';
    this.begin();
  }
  theme() {
    const dark = this.ha?.themes?.darkMode ?? this.ha?.selectedTheme?.dark ?? this.scheme.matches;
    this.toggleAttribute('data-dark', !!dark);
  }
  clock() {
    clearTimeout(this.clockTimer);
    const el = this.el('.solar');
    const sun = this.cfg && solarSource(this.cfg, this.ha?.states);
    if (
      this.floor &&
      this.state &&
      this.cfg?.lighting === 'auto' &&
      !document.hidden &&
      !this.offscreen &&
      this.isConnected
    ) {
      const lit = solarLighting('auto', sun, this.cfg.sun_transition);
      if (lit.sky !== this.state.sky || lit[':solar'] !== this.state[':solar']) {
        const next = { ...this.state };
        delete next[':solar'];
        this.state = Object.assign(next, lit);
        this.showSky(lit.sky);
        this.view?.update(this.state, !!this.motion);
      }
    }
    const event = this.cfg?.lighting === 'auto' && nextSolarEvent(sun);
    el.hidden = !event;
    if (!event || document.hidden || this.offscreen || !this.isConnected) return;
    el.firstElementChild.textContent = event.label + '  ' + event.clock;
    el.title = 'Follow sun · ' + event.label + ' in ' + event.clock;
    el.style.setProperty('--progress', event.progress);
    this.clockTimer = setTimeout(() => this.clock(), 1020 - (Date.now() % 1000));
  }
  set hass(hass) {
    const userId = hass.user?.id;
    if (this.home && userId !== this.viewerId) this.stop();
    this.viewerId = userId;
    this.ha = hass;
    this.assist.sync();
    this.theme();
    if (!this.home) {
      this.begin();
      return;
    }
    this.rooms?.cameras.refresh();
    if (
      this.watchedConnection !== hass.connected ||
      this.watch.some(([id, prev, state]) => hass.states[id] !== prev || prev?.state !== state)
    )
      this.sync();
  }
  connectedCallback() {
    window.addEventListener('resize', this.sizeToView);
    window.visualViewport?.addEventListener('resize', this.sizeToView);
    this.scheme.addEventListener?.('change', this.sizeToView);
    this.sizeToView();
    this.resize.observe(this);
    this.intersection.observe(this);
    document.addEventListener('visibilitychange', this.visibility);
    this.begin();
  }
  disconnectedCallback() {
    window.removeEventListener('resize', this.sizeToView);
    window.visualViewport?.removeEventListener('resize', this.sizeToView);
    this.scheme.removeEventListener?.('change', this.sizeToView);
    this.resize.disconnect();
    this.intersection.disconnect();
    document.removeEventListener('visibilitychange', this.visibility);
    this.stop();
  }
  stop() {
    this.run?.abort();
    this.run = null;
    this.appliances.clear();
    this.home = null;
    this.assist.selected = null;
    this.assist.sync();
    this.clearFloor();
    this.pool.idle?.dispose();
    this.pool = {};
    clearTimeout(this.clockTimer);
    this.el('.solar').hidden = true;
    this.commands.clear();
    this.air.clear();
    this.pumps.clear();
    this.selectedViews.clear();
    this.blobs.clear();
    clearTimeout(this.noticeTimer);
    this.el('.notice').hidden = true;
    this.latchID = null;
    this.latchAlert.hidden = true;
    this.el('nav').replaceChildren();
    this.el('small').textContent = '';
    this.showSettings(false);
  }
  clearFloor(switching = false) {
    this.dismissGate();
    this.job?.abort();
    this.rooms?.dispose();
    this.rooms = null;
    if (!switching) {
      this.still?.remove();
      this.still = null;
    }
    if (this.view?.pose) this.selectedViews.set(this.index, this.view.pose());
    this.view?.dispose(switching);
    this.view = null;
    delete this.ui.dataset.quality;
    this.stage.replaceChildren();
    this.latchMarker = null;
    cancelAnimationFrame(this.anim);
    if (this.motion) {
      this.local.gate = 0;
      this.local.vehicle = this.local.vehicle >= 0.5 ? 1 : 0;
    }
    this.motion = null;
    this.buttons = new Map();
    this.el('.bearing').hidden = true;
    this.resetRoof = null;
    for (const key of ['footer', '.motion', '.camera', '.exterior-tools'])
      this.el(key).replaceChildren();
  }
  async begin() {
    if (!this.isConnected || !this.ha || !this.cfg || this.run) return;
    const run = (this.run = new AbortController());
    this.message.textContent = 'Opening home…';
    this.sun.disabled = this.settings.disabled = true;
    try {
      const response = await getAsset(this.ha, this.cfg.house, 'house.json', run.signal);
      const home = manifest(await response.json());
      if (run.signal.aborted) return;
      this.rules = connect(home, this.cfg);
      this.latchID = this.rules.find((r) => r.id === 'gate')?.gate_latch_problem;
      this.views = viewsFor(home);
      const first = openingView(home, this.views, this.cfg, this.viewerId);
      this.home = home;
      this.assist.sync();
      this.appliances.bind(home);
      this.panels = false;
      this.ui.classList.toggle('has-exterior', !!home.exterior);
      this.local = Object.create(null);
      this.local.gate = 0;
      this.local.vehicle = 0;
      this.restorePreviews();
      this.state = {};
      this.el('strong').textContent = this.cfg.title || home.name || 'Zen Baan';
      if (this.views.length > 1)
        for (const f of this.views) {
          const tab = control(
            f.exterior ? (f.roofView ? 'roof' : 'house') : '',
            f.name || f.id,
            () => {
              if (this.index !== f.id) this.loadFloor(f.id);
            },
            home.exterior ? f.short_name || f.name || f.id : f.name || f.id,
          );
          tab.dataset.floor = f.id;
          this.el('nav').append(tab);
        }
      this.index = first;
      this.settings.disabled = this.sun.disabled = false;
      this.loadFloor();
    } catch (err) {
      if (!run.signal.aborted)
        this.fail(err, () => {
          this.stop();
          this.begin();
        });
    }
  }
  restorePreviews() {
    this.previewLights = this.home.floors.flatMap((f) =>
      f.zones.map((z) => z.id).filter((key) => !this.cfg.entities[key]),
    );
    this.previewKey = `zen-baan:${this.ha.user?.id || ''}:${this.cfg.house}:hidden-previews`;
    let saved;
    try {
      saved = JSON.parse(localStorage.getItem(this.previewKey));
    } catch {
      // Ignore missing storage or malformed preferences.
    }
    this.hideUnlinked = Array.isArray(saved);
    if (this.hideUnlinked) {
      const on = new Set(saved);
      for (const key of this.previewLights) if (on.has(key)) this.local[key] = 1;
    }
    this.el('#hide-unlinked').checked = this.hideUnlinked;
    this.ui.classList.toggle('hide-unlinked', this.hideUnlinked);
    const hasAirPreview = this.home.floors.some((f) =>
      f.rooms.some(
        (r) =>
          (r.air_devices?.tower && !this.cfg.devices[r.id]?.tower_fan) ||
          (r.air_devices?.purifier && !this.cfg.devices[r.id]?.purifier),
      ),
    );
    const hasPumpPreview = this.home.floors.some((f) =>
      f.rooms.some((r) => r.water_pump && !this.cfg.devices[r.id]?.water_pump),
    );
    const hasFixturePreview = this.home.floors.some((f) =>
      f.rooms.some(
        (r) =>
          (r.fixtures?.tv &&
            !this.cfg.devices[r.id]?.tv &&
            !this.cfg.devices[r.id]?.media_player) ||
          (r.fixtures?.soundbar && !this.cfg.devices[r.id]?.soundbar) ||
          (r.fixtures?.desk && !deskEntity(this.cfg.devices[r.id])),
      ),
    );
    this.el('.preview-switch').hidden = this.el('.preview-key').hidden =
      !this.previewLights.length && !hasPumpPreview && !hasAirPreview && !hasFixturePreview;
  }
  fail(error, retry) {
    this.message.textContent = error.message || 'Could not load this home.';
    this.message.append(control('', 'Retry', retry, 'Retry'));
  }
  notice(text, duration = 4500) {
    const box = this.el('.notice');
    box.textContent = text;
    box.hidden = false;
    clearTimeout(this.noticeTimer);
    this.noticeTimer = setTimeout(() => (box.hidden = true), duration);
  }
  selectSky(mode) {
    this.cfg.lighting = mode;
    this.el('#lighting').value = mode;
    this.sync();
  }
  showSettings(open) {
    if (open) this.rooms?.climate(null);
    this.el('section').hidden = this.el('.shade').hidden = !open;
    this.settings.setAttribute('aria-expanded', open);
    if (!open) return;
    this.el('#quality').value = this.floor.model ? this.cfg.quality : 'lite';
    this.el('#lighting').value = this.cfg.lighting;
    this.el('#blur').value = this.cfg.blur;
    this.el('section button').focus();
  }

  async loadFloor(id = this.index, forceLite = false, room = null) {
    this.assist.close();
    const switching = id !== this.index;
    const fade = switching && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    const direction =
      this.views.findIndex((f) => f.id === id) > this.views.findIndex((f) => f.id === this.index)
        ? 1
        : -1;
    if (fade && this.view) {
      const copy = this.view.capture?.();
      if (copy) {
        this.still?.remove();
        this.still = copy;
        copy.className = 'still';
        // Keep the outgoing scene in its own frame while the new toolbar and
        // footer change the height available to the next view.
        copy.style.top = this.stage.offsetTop + 'px';
        copy.style.height = this.stage.offsetHeight + 'px';
        this.stage.after(copy);
      }
    }
    this.clearFloor(switching);
    this.index = id;
    const job = (this.job = new AbortController());
    const house = this.cfg.house;
    // Keep the compressed image/model bytes in this mounted card only. Never cache HA credentials.
    const asset = async (name) => {
      if (job.signal.aborted) throw new DOMException('Cancelled', 'AbortError');
      let blob = this.blobs.get(name);
      if (!blob) blob = await (await getAsset(this.ha, house, name, job.signal)).blob();
      if (job.signal.aborted) throw new DOMException('Cancelled', 'AbortError');
      const cap = mode === 'lite' ? 4 * 1024 * 1024 : 24 * 1024 * 1024;
      if (blob.size <= cap) {
        this.blobs.delete(name);
        this.blobs.set(name, blob);
        let size = 0;
        for (const [key, item] of [...this.blobs].reverse()) {
          size += item.size;
          if (size > cap) this.blobs.delete(key);
        }
      }
      return new Response(blob);
    };
    const f = (this.floor = this.views.find((item) => item.id === id));
    this.ui.classList.toggle('outside', !!f.exterior);
    this.ui.classList.toggle('roof-view', !!f.roofView);
    const n = this.home.floors.indexOf(f);
    const below = this.home.floors[n - 1];
    for (const tab of this.el('nav').children)
      tab.setAttribute('aria-pressed', tab.dataset.floor === id);
    const requested = this.cfg.quality;
    let mode =
      forceLite || requested === 'lite' || !f.model ? 'lite' : quality(requested, hardware());
    if (mode === 'lite' && !f.image && !forceLite && requested === 'auto' && hardware().webgl)
      mode = 'balanced';
    if (this.pool.idle && this.pool.idle.quality !== mode) {
      this.pool.idle.dispose();
      this.pool.idle = null;
    }
    this.message.textContent = this.still ? '' : 'Loading floor…';
    this.el('section p').textContent = 'Loading…';
    this.el('#blur').disabled = mode === 'lite' || !below?.model;
    this.el('#quality').disabled = !f.model;
    this.el('#quality').querySelector('[value=lite]').disabled = !f.image;
    this.createControls(f);
    this.sync();
    try {
      let loaded;
      if (mode === 'lite') {
        loaded = await lite(this.stage, f, asset, (key) => this.toggle(key), this.state);
      } else {
        const { scene } = await import('./scene.js');
        if (job.signal.aborted) return;
        loaded = await scene(
          this.stage,
          f,
          below,
          asset,
          mode,
          this.cfg.blur,
          () => {
            if (!job.signal.aborted) this.loadFloor(id, true);
          },
          this.selectedViews.get(id),
          undefined,
          this.pool,
        );
      }
      if (job.signal.aborted) {
        loaded.dispose();
        return;
      }
      this.view = loaded;
      this.message.textContent = '';
      this.ui.dataset.quality = mode;
      if (this.drive) this.drive.disabled = false;
      if (mode === 'lite' && this.drive) this.drive.title = 'Preview parked or away';
      this.el('section p').textContent =
        mode === 'lite'
          ? 'Lite · Fixed camera, no WebGL'
          : (mode === 'ultra' ? 'Ultra' : 'Balanced') +
            (f.roofView ? ' · Drag to pan, pinch to zoom' : ' · Drag to orbit, pinch to zoom');
      if (loaded.zoom)
        this.el('.camera').append(
          control('plus', 'Zoom in', () => loaded.zoom(1.25)),
          control('minus', 'Zoom out', () => loaded.zoom(0.8)),
          control('reset', 'Reset camera', () => {
            this.rooms?.focus(null);
            loaded.reset();
            this.resetRoof?.();
          }),
        );
      for (const pin of this.stage.querySelectorAll('.pin[data-zone]')) {
        const button = this.buttons.get(pin.dataset.zone);
        if (button?.dataset.preview) {
          pin.dataset.preview = 'true';
          pin.title = button.getAttribute('aria-label');
          pin.setAttribute('aria-label', pin.title);
        }
      }
      if (f.exterior) this.exteriorTools(f, mode);
      if (
        loaded.project &&
        (f.base || f).gate?.latch &&
        f.bindings.some((r) => r.gate_latch_problem)
      ) {
        this.latchMarker = control('warning', latchWarnings.on, this.latchAlert.onclick);
        this.latchMarker.className = 'latch-marker';
        this.latchMarker.hidden = true;
        this.stage.append(this.latchMarker);
      }
      if (!f.exterior || f.vehicles?.length) this.rooms = new Rooms(this);
      if (room) this.rooms?.focus(room);
      this.visibility();
      this.sync();
      loaded.listen(
        () => {
          this.placeLatch();
          this.rooms?.place();
        },
        () => {
          const copy = this.still;
          if (!copy) return;
          this.still = null;
          const timing = { duration: 285, easing: 'cubic-bezier(.22,.65,.32,1)' };
          if (!copy.animate) {
            copy.remove();
            return;
          }
          const out = copy.animate(
            [{ opacity: 1 }, { opacity: 0, transform: 'translateY(' + direction * 14 + 'px)' }],
            timing,
          );
          out.onfinish = out.oncancel = () => copy.remove();
        },
      );
    } catch (err) {
      if (job.signal.aborted) return;
      if (mode !== 'lite' && f.image) {
        console.warn('Zen Baan: 3D failed', err);
        this.notice('3D unavailable. Showing Lite view.');
        return this.loadFloor(id, true, room);
      }
      this.still?.remove();
      this.still = null;
      this.fail(err, () => this.loadFloor());
    }
  }

  exteriorTools(f, mode) {
    const tools = this.el('.exterior-tools');
    const { solar, front_bearing: bearing } = f.exterior;
    if (f.roofView) {
      this.el('.bearing').hidden = false;
      this.el('.bearing span').textContent = 'Gate ' + bearing + '°';
      const roof = f.exterior.roof;
      if (roof.focus) {
        const detail = control(
          'fit',
          'Focus roof',
          () => {
            if (detail.getAttribute('aria-pressed') === 'true') {
              this.view.focus(null);
              this.resetRoof();
            } else {
              this.view.focus(roof.focus, roof.width);
              detail.setAttribute('aria-pressed', 'true');
              detail.title = detail.lastChild.textContent = 'Full plot';
              detail.setAttribute('aria-label', detail.title);
            }
          },
          'Focus roof',
        );
        this.resetRoof = () => {
          detail.setAttribute('aria-pressed', 'false');
          detail.title = detail.lastChild.textContent = 'Focus roof';
          detail.setAttribute('aria-label', detail.title);
        };
        this.resetRoof();
        tools.append(detail);
      }
    }
    if (solar && (mode !== 'lite' || f.panels)) {
      const button = control(
        'panels',
        'Preview solar panels',
        () => {
          this.panels = !this.panels;
          update();
          this.sync();
        },
        'Preview solar',
      );
      const peak = solar.watt_peak && +((solar.watt_peak * solar.count) / 1000).toFixed(3);
      if (peak)
        button.title =
          'Preview · ' + solar.count + ' × ' + solar.watt_peak + ' W · ' + peak + ' kWp';
      const update = () => {
        button.setAttribute('aria-pressed', this.panels);
        button.lastChild.textContent = this.panels
          ? solar.count + ' panels · ' + (peak ? peak + ' kWp' : 'Preview')
          : 'Preview solar';
      };
      update();
      tools.append(button);
    }
  }
  filterFooter() {
    const room = this.rooms?.current;
    for (const z of floorLights(this.floor)) {
      const button = this.buttons.get(z.id);
      button.hidden =
        (!!room && z.room !== room.id) || (this.hideUnlinked && !this.cfg.entities[z.id]);
    }
    this.el('footer').hidden = !this.el('footer button:not([hidden])');
  }
  createControls(f) {
    for (const z of floorLights(f)) {
      const name = z.name || z.id;
      const override = this.cfg.controls.find(
        (c) => c.entity === this.cfg.entities[z.id] && c.rooms.includes(z.room),
      );
      const b = control(
        'bulb',
        name,
        () =>
          override && this.rooms ? this.rooms.act({ ...override, key: z.id }) : this.toggle(z.id),
        name,
      );
      if (!this.cfg.entities[z.id]) {
        b.dataset.preview = 'true';
        b.setAttribute('aria-label', name + ' · Unlinked light · Preview only');
      }
      lightDetails(b, this, this.cfg.entities[z.id]);
      b.dataset.zone = z.id;
      this.buttons.set(z.id, b);
      this.el(f.exterior ? '.exterior-tools' : 'footer').append(b);
    }
    this.filterFooter();
    this.status = new Map();
    this.drive = null;
    const hasVehicle = f.bindings.some((r) => r.id === 'vehicle');
    const linked = f.bindings.some((r) => ['gate', 'vehicle'].includes(r.id) && r.sync && r.entity);
    for (const rule of f.bindings) {
      const key = rule.key;
      const displayName = vehicleLabel(f.base || f, rule, this.cfg);
      const label = displayName || rule.name || rule.id;
      const local = (!rule.sync || !rule.entity) && (key.startsWith('@') || key === 'gate');
      const actuator = gateActuator(rule);
      const badge = document.createElement(actuator || rule.control || local ? 'button' : 'div');
      badge.dataset.binding = rule.id;
      if (key === 'gate' && (local || actuator)) badge.className = 'gate-command';
      badge.innerHTML =
        icon(key === 'vehicle' ? 'car' : key === 'gate' ? 'gate' : 'play') + '<span></span>';
      badge.title = label + (rule.sync && rule.entity ? ' · ' + rule.entity : ' · Preview');
      if (actuator || (local && key === 'gate')) {
        badge.setAttribute('aria-haspopup', 'dialog');
        badge.onclick = () => this.askGate(rule);
      } else if (rule.control) {
        badge.title = 'Open controls for ' + label;
        badge.onclick = () =>
          this.dispatchEvent(
            new CustomEvent('hass-more-info', {
              bubbles: true,
              composed: true,
              detail: { entityId: rule.entity },
            }),
          );
      } else if (local) {
        badge.onclick = () => {
          if (this.motion) return;
          this.local[key] = this.local[key] ? 0 : 1;
          this.sync();
        };
      }
      this.status.set(rule, { badge, label, displayName });
      this.el('.motion').append(badge);
    }
    if (hasVehicle && !linked) {
      this.drive = control('play', 'Preview drive', () => this.preview(), 'Drive out');
      this.drive.disabled = true;
      this.el('.motion').append(this.drive);
    }
  }
  askGate(rule) {
    if (this.gateRequest || this.motion || this.commands.gate || !this.status.has(rule)) return;
    const position = this.state.gate;
    const actuator = gateActuator(rule);
    if (position == null || (actuator && !this.commands.gateReady(rule))) return;
    if (rule.gate_lock) {
      const lockName = this.ha.states[actuator].attributes?.friendly_name || actuator;
      this.el('#gate-question').textContent = 'Unlock the door?';
      this.el('#gate-detail').textContent =
        lockName + ' · The door is closed. Close and lock it manually after entry.';
      this.el('.gate-confirm').textContent = 'Unlock door';
    } else {
      const action = position === 0 ? 'Open' : position === 1 ? 'Close' : 'Toggle';
      this.el('#gate-question').textContent =
        action + ' the gate' + (!actuator ? ' in preview' : '') + '?';
      this.el('#gate-detail').textContent = !actuator
        ? 'This only changes the illustration.'
        : position === 0
          ? 'The gate is closed.'
          : position === 1
            ? 'The gate is open.'
            : 'The gate is ' +
              describeMotion(rule, position) +
              ' open. The switch may open, close or stop it.';
      this.el('.gate-confirm').textContent = action + ' gate';
    }
    const latch = latchState(this.ha, rule.gate_latch_problem);
    if (latchWarnings[latch])
      this.el('#gate-detail').textContent += ' ' + latchWarnings[latch] + '.';
    this.gateRequest = {
      rule,
      position,
      latch,
      actuatorState: this.ha.states[actuator]?.state,
      timer: setTimeout(() => this.dismissGate(), 30000),
    };
    this.prompt.showModal();
    this.el('.gate-cancel').focus({ preventScroll: true });
  }
  dismissGate() {
    if (!this.gateRequest) return;
    clearTimeout(this.gateRequest.timer);
    this.gateRequest = null;
    this.prompt.close();
  }
  gateUnchanged() {
    const { rule, position, actuatorState, latch } = this.gateRequest;
    const actuator = gateActuator(rule);
    return (
      !this.motion &&
      this.status.has(rule) &&
      latchState(this.ha, rule.gate_latch_problem) === latch &&
      (actuator
        ? this.commands.gateReady(rule) &&
          motionValue(rule, this.ha.states[rule.entity]) === position &&
          this.ha.states[actuator]?.state === actuatorState
        : this.local.gate === position)
    );
  }
  confirmGate() {
    if (!this.gateRequest || !this.prompt.open) return;
    const { rule, position } = this.gateRequest;
    const ready = this.gateUnchanged() && this.isConnected && !document.hidden && !this.offscreen;
    this.dismissGate();
    if (!ready) return this.notice('Gate status changed. Check the gate and try again.');
    if (gateActuator(rule)) return this.commands.commandGate(rule);
    this.local.gate = position === 0 ? 1 : 0;
    this.sync();
  }
  preview() {
    if (!this.drive || this.motion) return;
    const returning = this.local.vehicle === 1;
    const durationFor = (id, fallback, reverse) => {
      const rule = this.floor.bindings.find((r) => r.key === id);
      if (id === 'gate' && rule && gateSeconds(rule, reverse)) return gateSeconds(rule, reverse);
      const seconds = this.view?.duration?.(id, reverse) || this.floor[id]?.seconds || fallback;
      return (rule?.seconds ?? seconds) / (rule?.speed || 1);
    };
    const hasGate = this.floor.bindings.some((r) => r.key === 'gate');
    const open = hasGate ? durationFor('gate', 2.4, false) : 0.001;
    const close = hasGate ? durationFor('gate', 2.4, true) : 0.001;
    const drive = durationFor('vehicle', 6.2, returning);
    const duration = open + drive + close;
    const start = performance.now();
    this.drive.disabled = true;
    this.motion = true;
    let previous = -100;
    const tick = (now) => {
      if (now - previous < 30) {
        this.anim = requestAnimationFrame(tick);
        return;
      }
      previous = now;
      const progress =
        this.ui.dataset.quality === 'lite' || matchMedia('(prefers-reduced-motion: reduce)').matches
          ? duration
          : Math.max(0, (now - start) / 1000);
      const done = progress >= duration;
      const pose = travel(Math.min(duration, progress), open, drive, close);
      if (returning) pose.vehicle = 1 - pose.vehicle;
      Object.assign(this.local, pose);
      if (!done) this.anim = requestAnimationFrame(tick);
      else {
        this.local.gate = 0;
        this.local.vehicle = returning ? 0 : 1;
        this.motion = false;
        this.drive.disabled = false;
      }
      const next = { ...this.state, gate: this.local.gate, vehicle: this.local.vehicle };
      this.state = next;
      this.updateMotion(next);
      this.view?.update(next, true);
    };
    tick(start);
  }
  toggle(key, target) {
    if (!this.buttons.has(key)) return;
    const id = this.cfg.entities[key];
    if (id) return this.commands.changeLight(id, target);
    this.local[key] = target ?? (this.local[key] ? 0 : 1);
    if (target == null)
      this.notice('Preview only · This light isn’t linked to Home Assistant.', 2200);
    this.sync();
  }
  sync() {
    const ids = this.cfg.entities;
    const sun = ids.sun || 'sun.sun';
    const tracked = this.rules.filter((r) => r.sync && r.entity).map((r) => r.entity);
    // Some dashboards reuse the same hass or entity object across updates.
    this.watchedConnection = this.ha.connected;
    this.watch = [
      ...Object.values(ids),
      sun,
      ...tracked,
      ...[...this.rules.map(gateActuator), this.latchID].filter(Boolean),
      ...Object.values(this.cfg.light_modes),
      ...[this.cfg.sunrise_entity, this.cfg.sunset_entity].filter(Boolean),
      ...[
        ...Object.values(this.cfg.devices),
        ...Object.values(this.cfg.tyres),
        ...Object.values(this.cfg.vehicle_sensors),
      ].flatMap(Object.values),
      ...this.cfg.controls.map((c) => c.entity),
    ].map((id) => [id, this.ha.states[id], this.ha.states[id]?.state]);
    const next = solarLighting(
      this.cfg.lighting,
      solarSource(this.cfg, this.ha.states),
      this.cfg.sun_transition,
    );
    const zones = this.home.floors.flatMap((f) => f.zones);
    if (this.floor.exterior) next[':panels'] = this.panels;
    for (const room of this.floor.rooms) {
      for (const kind of ['tv', 'soundbar']) {
        const key = ':device:' + room.id + ':' + kind;
        if (room.fixtures?.[kind]) next[key] = !!this.local[key];
      }
      if (room.fixtures?.desk) {
        const { key, height } = deskStatus(this, room);
        next[key] = height;
      }
    }
    const devices = applianceStates(this.ha);
    for (const [room, d] of Object.entries(this.cfg.devices)) {
      for (const kind of ['stove', 'tv', 'soundbar', 'washer', 'dishwasher']) {
        const id = d[kind] || (kind === 'tv' && d.media_player);
        if (id) next[':device:' + room + ':' + kind] = powerState(devices[id]);
      }
    }
    for (const rule of this.rules) {
      const key = motionKey(rule.id);
      next[key] =
        rule.entity && rule.sync
          ? motionValue(rule, this.ha.states[rule.entity])
          : (this.local[key] ?? 0);
    }
    if (this.commands.gate) next.gate = this.commands.gatePosition(next.gate);
    for (const z of zones) {
      const key = z.id;
      next[key] = ids[key] ? this.commands.level(ids[key], z.rgb) : (this.local[key] ?? 0);
      if (z.rgb) {
        const mode = this.cfg.light_modes[key];
        const loop = mode && this.commands.level(mode) > 0;
        next[':rgb:' + key] = lampColor(z, this.ha.states[ids[key]], loop);
      }
    }
    this.air.refresh();
    this.air.setVisuals(next);
    this.state = next;
    this.showSky(next.sky);
    let count = 0,
      preview = false;
    for (const [key, b] of this.buttons) {
      b.disabled = next[key] == null || this.commands.lights.has(ids[key]);
      b.setAttribute('aria-busy', this.commands.lights.has(ids[key]));
      b.title =
        b.getAttribute('aria-label') +
        ' · ' +
        (next[key] == null ? 'Unavailable' : ids[key] || 'Preview') +
        (b.hasAttribute('aria-keyshortcuts') ? ' · Hold for details' : '');
      b.setAttribute('aria-pressed', next[key] > 0);
      if (next[key] > 0) count++;
      if (!ids[key]) preview = true;
    }
    const live = floorLights(this.floor).filter((z) => ids[z.id]).length;
    const suffix = preview ? (live ? ' · ' + live + ' linked' : ' · Preview') : '';
    this.el('small').textContent =
      this.buttons.size && !this.floor.exterior
        ? count + ' light' + (count === 1 ? '' : 's') + ' on' + suffix
        : this.floor.roofView
          ? 'Roof · North up'
          : this.floor.exterior
            ? 'Whole house'
            : this.floor.name || this.floor.id;
    this.updateLatch();
    this.updateMotion(next);
    this.clock();
    this.pumps.refresh();
    this.appliances.sync();
    this.rooms?.sync();
    this.view?.update(next, !!this.motion);
  }
  showSky(sky) {
    this.ui.dataset.sky = sky;
    if (this.sun.dataset.sky !== sky) {
      this.sun.innerHTML = icon(sky === 'day' ? 'sun' : sky);
      this.sun.dataset.sky = sky;
    }
    this.sun.title = 'Lighting · ' + sky;
  }
  updateLatch() {
    // Keep the alert visible even when the gate's floor or controls are hidden.
    const latch = latchState(this.ha, this.latchID);
    const warning = latchWarnings[latch];
    const alert = this.latchAlert;
    if (warning) {
      alert.dataset.state = latch;
      alert.disabled = !this.ha.states[this.latchID] || this.ha.connected === false;
      alert.title = alert.disabled ? warning : 'View latch sensor details';
      if (alert.lastChild.textContent !== warning) alert.lastChild.textContent = warning;
    }
    alert.hidden = !warning;
    this.placeLatch();
  }
  placeLatch() {
    const marker = this.latchMarker;
    if (!marker) return;
    const point = latchState(this.ha, this.latchID) === 'on' && this.view.latchPoint();
    if (!point) {
      marker.hidden = true;
      return;
    }
    const [x, y] = this.view.project(point);
    marker.hidden = x < 0 || y < 0 || x > this.stage.clientWidth || y > this.stage.clientHeight;
    if (!marker.hidden)
      marker.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%)`;
  }
  updateMotion(next) {
    if (this.gateRequest && !this.gateUnchanged()) {
      this.dismissGate();
      this.notice('Gate status changed. Check the gate and try again.');
    }
    for (const [r, { badge, label, displayName }] of this.status) {
      const val = next[r.key];
      let title =
        (displayName || r.key.startsWith('@') ? label + ' · ' : '') + describeMotion(r, val);
      if (r.gate_lock) {
        const waiting = !!this.commands.gate;
        const lock = this.ha.states[r.gate_lock]?.state;
        badge.disabled = !this.commands.gateReady(r);
        badge.setAttribute('aria-busy', waiting);
        if (!badge.disabled) title += ' · Unlock';
        else if (waiting) title += ' · Waiting…';
        else if (val === 0 && lock === 'unlocked') title += ' · Unlocked';
        badge.title = waiting
          ? 'Waiting for the door sensor'
          : val === 1
            ? 'Door open · Close and lock manually'
            : val == null
              ? 'Door sensor unavailable'
              : !badge.disabled
                ? 'Unlock door'
                : lock === 'unlocked'
                  ? 'Door closed · Lock manually'
                  : 'Unlock unavailable';
        badge.setAttribute('aria-label', badge.title);
      } else if (r.key === 'gate' && badge.tagName === 'BUTTON' && !r.control) {
        const pending = this.commands.gate;
        badge.disabled = r.gate_switch ? !this.commands.gateReady(r) : !!this.motion;
        badge.setAttribute('aria-busy', !!pending);
        if (pending && !pending.sensorOnly) title = pending.target ? 'Opening…' : 'Closing…';
        const action = val > 0 && val < 1 ? 'Toggle gate' : val === 1 ? 'Close gate' : 'Open gate';
        badge.title = pending
          ? pending.sensorOnly
            ? 'Sending gate command'
            : 'Waiting for the gate sensor'
          : r.gate_switch
            ? badge.disabled
              ? 'Gate sensor or switch unavailable'
              : action
            : 'Preview · ' + action;
        badge.setAttribute('aria-label', pending ? title : badge.title);
      }
      if (badge.lastChild.textContent !== title) badge.lastChild.textContent = title;
      if (r.control) badge.disabled = val == null;
    }
    if (this.drive)
      this.drive.lastChild.textContent = this.motion
        ? 'Preview…'
        : next.vehicle === 1
          ? 'Return'
          : 'Drive out';
  }
}
if (!customElements.get('zen-baan-card')) {
  customElements.define('zen-baan-card', ZenBaan);
  window.customCards ||= [];
  window.customCards.push({
    type: 'zen-baan-card',
    name: 'Zen Baan',
    preview: false,
    description: 'Interactive home, room lights and a lightweight wall tablet view.',
  });
}
