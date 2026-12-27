import { control } from './ui.js';
import { moreInfo } from './devices.js';

// Only configured HA entities are eligible. A house file never supplies a feed URL.
export class CameraViewer {
  constructor(card) {
    this.card = card;
    this.groups = card.home.floors.flatMap((f) =>
      f.rooms.flatMap((r) => {
        const feeds = [...new Set(card.cfg.cameras[r.id] || [])];
        return feeds.length
          ? [
              {
                floor: f.id,
                room: r.id,
                name: r.name || r.id,
                label: (f.name || f.id) + ' · ' + (r.name || r.id),
                feeds,
              },
            ]
          : [];
      }),
    );
    if (!this.groups.length) return;
    this.trigger = control('cctv', 'Cameras', () => this.open(), 'Cameras');
    this.trigger.className = 'show-feeds';
    this.trigger.setAttribute('aria-haspopup', 'dialog');
    this.count = document.createElement('b');
    this.trigger.append(this.count);
    card.el('.view-tools').prepend(this.trigger);
    const dialog = (this.dialog = document.createElement('dialog'));
    dialog.className = 'feeds';
    dialog.setAttribute('aria-label', 'Room cameras');
    dialog.innerHTML = `<div class="feeds-head"><select aria-label="Camera area"></select></div>
   <div class="monitor"></div>
   <div class="transport"><div class="feed-caption" aria-live="polite"><b></b><small></small></div></div>
   <div class="feed-list" aria-label="Cameras in this area"></div>`;
    card.ui.append(dialog);
    this.area = dialog.querySelector('select');
    for (const group of this.groups) this.area.add(new Option(group.label, group.room));
    this.area.onchange = () =>
      this.choose(
        this.groups.find((g) => g.room === this.area.value),
        0,
      );
    this.area.disabled = this.groups.length === 1;
    this.monitor = dialog.querySelector('.monitor');
    this.list = dialog.querySelector('.feed-list');
    this.caption = dialog.querySelector('.feed-caption b');
    this.subtitle = dialog.querySelector('.feed-caption small');
    this.prev = control('chevron', 'Previous camera', () => this.move(-1));
    this.next = control('chevron', 'Next camera', () => this.move(1));
    const transport = dialog.querySelector('.transport');
    transport.prepend(this.prev);
    transport.append(this.next);
    const head = dialog.firstChild;
    this.mode = control(
      '',
      'Camera mode',
      () => {
        this.still = !this.still;
        this.refresh(true);
      },
      'Live',
    );
    this.mode.className = 'feed-mode';
    this.exit = control('close', 'Close cameras', () => this.close());
    head.append(
      this.mode,
      control('sensor', 'Camera details', () => {
        const id = this.id;
        this.close();
        moreInfo(card, id);
      }),
      this.exit,
    );
    dialog.onclick = (e) => {
      if (e.target === dialog) this.close();
    };
    dialog.oncancel = (e) => {
      e.preventDefault();
      this.close();
    };
    dialog.onkeydown = (e) => {
      if (e.target === this.area) return;
      if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
        this.move(e.key === 'ArrowLeft' ? -1 : 1);
      }
    };
    let start;
    this.monitor.ontouchstart = (e) => {
      start = e.touches.length === 1 ? e.touches[0] : null;
    };
    this.monitor.ontouchend = (e) => {
      if (!start || e.touches.length) return;
      const end = e.changedTouches[0],
        dx = end.clientX - start.clientX,
        dy = end.clientY - start.clientY;
      start = null;
      if (Math.abs(dx) > 52 && Math.abs(dx) > Math.abs(dy) * 2) this.move(dx < 0 ? 1 : -1);
    };
    this.focus(null);
  }
  focus(room) {
    if (!this.trigger) return;
    this.group =
      this.groups.find((g) => (room ? g.room === room.id : g.floor === this.card.floor.id)) ||
      (!room ? this.groups[0] : null);
    this.trigger.hidden = !this.group;
    if (!this.group) return;
    const n = room ? this.group.feeds.length : new Set(this.groups.flatMap((g) => g.feeds)).size;
    this.count.textContent = n;
    this.trigger.title = 'Cameras · ' + (room ? this.group.name + ' · ' : '') + n;
    this.trigger.setAttribute('aria-label', this.trigger.title);
  }
  open() {
    if (!this.group || this.dialog.open) return;
    this.card.rooms.fleet.close();
    this.card.rooms.climate(null);
    this.still = false;
    this.dialog.showModal();
    this.card.view?.pause?.(true);
    this.choose(this.group, 0);
    this.exit.focus({ preventScroll: true });
  }
  choose(group, index) {
    this.active = group;
    this.area.value = group.room;
    this.index = index;
    this.id = group.feeds[index];
    this.prev.hidden = this.next.hidden = this.list.hidden = group.feeds.length < 2;
    if (this.list.dataset.room !== group.room) {
      this.list.dataset.room = group.room;
      this.list.replaceChildren(
        ...group.feeds.map((id, i) => control('', id, () => this.choose(group, i), id)),
      );
    }
    this.refresh(true);
    const item = this.list.children[index];
    this.list.scrollLeft = item.offsetLeft - (this.list.clientWidth - item.offsetWidth) / 2;
  }
  move(delta) {
    const g = this.active;
    if (g.feeds.length > 1) this.choose(g, (this.index + delta + g.feeds.length) % g.feeds.length);
  }
  release() {
    this.request?.abort();
    this.request = null;
    if (this.url) URL.revokeObjectURL(this.url);
    this.url = null;
    this.child = null;
    this.monitor.replaceChildren();
  }
  refresh(force = false) {
    if (!this.dialog?.open) return;
    const ha = this.card.ha,
      id = this.id,
      s = ha.states[id];
    const name = (key) =>
      ha.states[key]?.attributes?.friendly_name || key.slice(7).replaceAll('_', ' ');
    const available = !!s && !['unavailable', 'unknown', 'off'].includes(s.state);
    const fallback = typeof window.loadCardHelpers !== 'function';
    if (!force && this.available === available && this.child) this.child.hass = ha;
    if (
      !force &&
      this.available === available &&
      this.active.feeds.every((k, i) => this.states[i] === ha.states[k])
    )
      return;
    this.states = this.active.feeds.map((k) => ha.states[k]);
    this.caption.textContent = name(id);
    this.subtitle.textContent =
      'Camera ' +
      (this.index + 1) +
      ' of ' +
      this.active.feeds.length +
      (available
        ? this.still || fallback
          ? ' · Snapshot'
          : ''
        : s?.state === 'off'
          ? ' · Camera off'
          : ' · Unavailable');
    this.mode.lastChild.textContent = fallback ? 'Refresh' : this.still ? 'Go live' : 'Snapshot';
    this.mode.title = fallback
      ? 'Refresh snapshot'
      : this.still
        ? 'Request live view'
        : 'Use snapshot';
    this.mode.setAttribute('aria-label', this.mode.title);
    this.mode.disabled = !available;
    this.active.feeds.forEach((key, i) => {
      const b = this.list.children[i];
      b.lastChild.textContent = b.title = name(key);
      b.setAttribute('aria-label', name(key));
      b.setAttribute('aria-pressed', i === this.index);
    });
    if (!force && this.available === available && available) return;
    this.available = available;
    this.release();
    if (!available) {
      this.monitor.textContent = s?.state === 'off' ? 'Camera is off' : 'Camera unavailable';
      return;
    }
    this.mount();
  }
  async mount() {
    // Dropping the old HA card disconnects its stream. Ignore late helper loads
    // if the user has already closed the viewer or moved to another camera.
    const request = (this.request = new AbortController());
    this.monitor.textContent = 'Opening camera…';
    try {
      // Standalone card previews outside Lovelace may have no card helpers.
      if (typeof window.loadCardHelpers !== 'function') {
        const res = await this.card.ha.callApiRaw(
          'GET',
          'camera_proxy/' + this.id,
          undefined,
          undefined,
          request.signal,
        );
        if (!res.ok) throw Error();
        const blob = await res.blob();
        if (request.signal.aborted) return;
        const img = document.createElement('img');
        img.className = 'feed-snapshot';
        img.alt = this.caption.textContent;
        img.src = this.url = URL.createObjectURL(blob);
        await img.decode();
        if (request.signal.aborted) return;
        this.monitor.replaceChildren(img);
        return;
      }
      const helpers = await window.loadCardHelpers();
      if (request !== this.request) return;
      const child = helpers.createCardElement({
        type: 'picture-entity',
        entity: this.id,
        camera_view: this.still ? 'auto' : 'live',
        show_name: false,
        show_state: false,
        aspect_ratio: '16:9',
        fit_mode: 'contain',
        tap_action: { action: 'none' },
        hold_action: { action: 'none' },
      });
      if (child.localName === 'hui-error-card') throw Error();
      child.hass = this.card.ha;
      this.child = child;
      this.monitor.replaceChildren(child);
    } catch {
      if (request !== this.request) return;
      this.monitor.textContent = 'Could not load this view. ';
      this.monitor.append(control('', 'Retry camera', () => this.refresh(true), 'Retry'));
    }
  }
  close() {
    if (!this.dialog?.open) return;
    this.release();
    this.states = [];
    this.dialog.close();
    this.card.view?.pause?.(document.hidden || this.card.offscreen);
  }
  dispose() {
    this.close();
    this.dialog?.remove();
    this.trigger?.remove();
  }
}
