// All HTML here is static. Home names and device labels are set via textContent.
const paths = {
  assist:
    'M5 4h14a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3h-7l-5 3v-3H5a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3zM6 11v1m3-3v5m3-7v9m3-7v5m3-3v1',
  mic: 'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0z M5 11a7 7 0 0 0 14 0M12 18v4M9 22h6',
  stop: 'M5 5h14v14H5z',
  send: 'M12 20V4m-7 7 7-7 7 7',
  roof: 'm2 10 10-7 10 7M5 10v10h14V10M8 15h8m-4-3v6',
  panels: 'M5 4h14l3 12H2L5 4Zm5 0L9 16m5-12 1 12M4 10h16M12 16v4m-5 0h10',
  fit: 'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5M8 12l4-3 4 3v4H8Z',
  cctv: 'M3 5h12v14H3z M15 10l6-4v12l-6-4 M6 8h2',
  heat: 'M6 20c-4-6 4-7 0-14m6 13c-5-7 5-8 0-17m6 18c-4-6 4-7 0-14',
  soundbar: 'M3 14h18v5H3z M6 16.5h.1m11.9 0h.1 M6 9v-2m4 3V4m4 6V3m4 6V6',
  desk: 'M3 10h18v3H3zM6 13v8m12-8v8M9 6l3-3 3 3M9 17l3 3 3-3',
  desk_up: 'M12 20V4m-7 7 7-7 7 7',
  desk_down: 'M12 4v16m-7-7 7 7 7-7',
  desk_sit: 'M6 4v11h10l3 5M8 15v5M9 9l2 3h6l3 5M11 5a1.5 1.5 0 1 0 0 .1',
  desk_stand: 'M11 5a1.5 1.5 0 1 0 0 .1M11 9v5l-2 7m2-7 3 7M7 14l2-5h4l4 3h4m-2 0v9',
  tv: 'M3 5h18v13H3z M8 21h8 M12 18v3',
  appliances: 'M3 4h7v7H3z M14 4h7v7h-7z M3 15h7v6H3z M14 15h7v6h-7z',
  locate:
    'M12 2v4m0 12v4M2 12h4m12 0h4 M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0 M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  washer:
    'M4 2h16v20H4zM4 7h16M7 4.5h1m7 0h2 M17 14a5 5 0 1 1-10 0 5 5 0 1 1 10 0M7 14q2-2 5 0t5 0',
  dishwasher: 'M3 3h18v18H3z M3 8h18 M6 5.5h.5m9 0h2M6 17h12M7 11l2 6m2-6 2 6m2-6 2 6',
  induction:
    'M2 2h20v20H2z M9 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M10 15a2.7 2.7 0 1 1-5.4 0 2.7 2.7 0 1 1 5.4 0 M20 11a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  stove:
    'M3 3h18v18H3z M10 8a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M18 8a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M10 16a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M18 16a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  tyre: 'M6 3a13 13 0 0 0 0 17h12a13 13 0 0 0 0-17 M12 7v5m0 3v.4 M7 20v1m5-1v1m5-1v1',
  climate:
    'M12 2v20M9 4l3 3 3-3M9 20l3-3 3 3M3.3 7l17.4 10M3.3 17 20.7 7M3.5 10.5l4-1.2-1-4.1M20.5 13.5l-4 1.2 1 4.1M6.5 18.8l1-4.1-4-1.2M17.5 5.2l-1 4.1 4 1.2',
  sensor: 'M3 12h4l3-8 4 16 3-8h4',
  tower_fan: 'M9 19V5a3 3 0 0 1 6 0v14M6 21h12M12 6v8M12 17v.1',
  tower_speed: 'M3 18a10 10 0 1 1 18 0H3ZM12 15l5-7M6 12l1 .3M9 7l.5 1M13 6l-.2 1M18 12l-1 .3',
  tower_swing: 'M12 4v12M3 11h4m-4 0v4m0-4q9 11 18 0m0 0v4m0-4h-4 M6 19q6 4 12 0',
  purifier:
    'M5 8h14v13H5z M5 12h14 M9 16h.1M12 16h.1M15 16h.1 M8 5c-2-2 1-2 0-4M12 5c-2-2 1-2 0-4M16 5c-2-2 1-2 0-4',
  pump: 'M12 2C9 6 5 10 5 14a7 7 0 0 0 14 0c0-4-4-8-7-12Z M8.5 14a3.5 3.5 0 0 0 3.5 3.5',
  power: 'M12 3v9M7 5.5a8 8 0 1 0 10 0',
  steps: 'm3 7 5 5-5 5m7-10 5 5-5 5m7-10 5 5-5 5',
  house: 'M3 8.5 12 3l9 5.5-9 5.4z M3 8.5v7l9 5.5 9-5.5v-7 M12 14v7 M7.5 11.2V6l4.5-2.8L16.5 6v5.2',
  settings:
    'M4 6h6m4 0h6M4 12h11m4 0h1M4 18h3m4 0h9 M14 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0M19 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0M11 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0 M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5',
  night: 'M21 14a9 9 0 0 1-11-11A9.1 9.1 0 1 0 21 14Z',
  dusk: 'M2 17h20M6 21h12M6 14a6 6 0 0 1 12 0M12 3v2M3 6l1.5 1.5M21 6l-1.5 1.5M2 13h1m18 0h1',
  reset: 'M3 9h6M3 9V3M3.5 9a9 9 0 1 1 .7 7',
  plus: 'M5 12h14M12 5v14',
  minus: 'M5 12h14',
  close: 'M6 6l12 12M6 18 18 6',
  bulb: 'M9 17v-2a6 6 0 1 1 6 0v2H9M10 21h4M12 17v-5',
  car: 'M4 11l2-6h12l2 6 2 2v5H2v-5l2-2h16M5 14h2m10 0h2M4 18v2m16-2v2',
  gate: 'M3 21V4h3v17m12 0V4h3v17M6 7h12M6 18h12M10 7v11m4-11v11',
  unavailable: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M5.6 18.4 18.4 5.6',
  warning: 'M10.3 4.1a2 2 0 0 1 3.4 0l8 13.6a2 2 0 0 1-1.7 3H4a2 2 0 0 1-1.7-3ZM12 9v5m0 3v.1',
  play: 'M6 4v16l13-8z',
  pause: 'M8 5v14M16 5v14',
  back: 'M9 5l-7 7 7 7M3 12h18',
  chevron: 'm9 6 6 6-6 6',
};
export const icon = (key) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[key]}"/></svg>`;
export function control(key, label, fn, text = '') {
  const b = document.createElement('button');
  b.type = 'button';
  b.title = label;
  b.setAttribute('aria-label', label);
  if (key) b.innerHTML = icon(key);
  if (text) {
    const s = document.createElement('span');
    s.textContent = text;
    b.append(s);
  }
  b.onclick = fn;
  return b;
}
export const shell = `
<ha-card>
  <header>
    <div class="identity"><div class="mark">${icon('house')}</div><div class="info"><strong></strong><small></small></div></div>
    <nav aria-label="Floors"></nav>
    <aside><div class="solar" hidden><span></span>${icon('steps')}<i></i></div></aside>
  </header>
  <div role="alert" aria-atomic="true">
    <button class="latch-alert" type="button" hidden>${icon('warning')}${icon('unavailable')}<span></span></button>
  </div>
  <main>
    <div class="stage"></div>
    <div class="rooms"></div>
    <div class="focusbar"></div>
    <div class="bearing" hidden><i aria-hidden="true">N</i><span></span></div>
    <div class="exterior-tools"></div>
    <div class="stove-status" aria-live="polite"></div>
    <div class="view-tools"><div class="fleet"></div></div>
    <div class="message" role="status"></div>
    <div class="motion"></div><div class="camera"></div>
  </main>
  <div class="feedback"><div class="notice" role="status" hidden></div></div>
  <div class="room-dock" role="group" aria-label="Focused room controls"></div>
  <footer aria-label="Room lighting"></footer>
  <div class="shade" hidden></div>
  <section hidden aria-label="Display settings">
    <div><b>Display</b></div>
    <label>Lighting<select id="lighting"><option value="auto">Follow sun</option><option value="day">Day</option><option value="dusk">Dusk</option><option value="night">Night</option></select></label>
    <label>Quality<select id="quality"><option value="auto">Automatic</option><option value="ultra">Ultra</option><option value="balanced">Balanced</option><option value="lite">Lite</option></select></label>
    <label>Floor blur<input id="blur" type="range" min="0" max="24" step="1"></label>
    <label>Room buttons<select id="markers"><option value="show">Show</option><option value="focus">On focus</option></select></label>
    <label class="preview-switch">Hide unlinked buttons<input id="hide-unlinked" type="checkbox" role="switch" aria-describedby="preview-help"></label>
    <p></p>
    <p class="preview-key" id="preview-help"><span><b>!</b> Unlinked controls affect the preview only.</span><span>Hidden lights stay as set. Room buttons control linked lights only.</span></p>
  </section>
  <div class="climate" role="dialog" aria-label="Climate" hidden></div>
  <dialog class="gate-prompt" aria-labelledby="gate-question" aria-describedby="gate-detail">
    <div class="gate-copy"><div class="gate-symbol">${icon('gate')}</div><div><b id="gate-question"></b><p id="gate-detail"></p></div></div>
    <div class="gate-actions"><button type="button" class="gate-cancel" autofocus>Cancel</button><button type="button" class="gate-confirm"></button></div>
  </dialog>
</ha-card>`;
