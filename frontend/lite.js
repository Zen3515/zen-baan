import { floorLights, fleetFor, vehicleSize, bikeSize } from './model.js';
// Fixed, pre-rendered camera. No WebGL, Three.js, GLB or continuous render loop.
export async function lite(stage, floor, asset, toggle, initialState = {}) {
  if (!floor.image) throw new Error('Add an image for this floor to enable Lite mode.');
  const root = document.createElement('div');
  root.className = 'poster';
  const urls = new Map(),
    layers = [],
    pins = [];
  let current,
    disposed = false;
  const load = (name) => {
    if (!urls.has(name))
      urls.set(
        name,
        asset(name)
          .then((r) => r.blob())
          .then((blob) => {
            if (disposed) throw new DOMException('Disposed', 'AbortError');
            return URL.createObjectURL(blob);
          }),
      );
    return urls.get(name);
  };
  const img = () => {
    const el = document.createElement('img');
    el.alt = '';
    el.draggable = false;
    root.append(el);
    return el;
  };
  const base = img();
  const site = floor.base || floor;
  const latch = floor.bindings?.some((r) => r.gate_latch_problem) && site.gate?.latch;
  // Use the pose of the actual poster. An open variant may be missing or
  // still loading after a contact change.
  const opened =
    latch &&
    new Set([
      ...Object.values(floor.gate?.open || {}),
      ...Object.values(floor.gate?.open_away || {}),
      ...[...Object.entries(floor.variants || {}), ...Object.entries(floor.panels || {})]
        .filter(([k]) => k.endsWith('-open'))
        .map(([, v]) => v),
    ]);
  let displayed;
  function show(name, src) {
    if (latch)
      base.onload = () => {
        if (disposed) return;
        displayed = name;
        notify?.();
      };
    base.src = src;
  }
  function imageFor({ sky, vehicle, gate, ':panels': panels }) {
    const away = vehicle >= 0.5;
    if (floor.exterior) {
      const variant = sky + (away ? '-away' : '') + (gate >= 0.5 ? '-open' : '');
      if (panels && floor.panels?.[sky]) return floor.panels[variant] || floor.panels[sky];
      if (floor.variants?.[variant]) return floor.variants[variant];
    }
    const open = gate >= 0.5 && floor.gate?.[away ? 'open_away' : 'open']?.[sky];
    return (
      open ||
      (away && floor.vehicle?.away?.[sky]) ||
      (['night', 'dusk'].includes(sky) && floor[sky]) ||
      floor.image
    );
  }
  let notify,
    focus,
    frame,
    inspection,
    stateNow = initialState;
  function placeInspection() {
    if (!inspection) return;
    const { info, photo, position } = inspection;
    const w = stage.clientWidth,
      h = stage.clientHeight,
      side = info.wheels.front ? bikeSize(w, h) : vehicleSize(w, h);
    photo.style.width = photo.style.height = side + 'px';
    const points = {};
    for (const [k, [x, y]] of Object.entries(info.wheels))
      points[k] = [w / 2 + (x - 0.5) * side, h / 2 + (y - 0.5) * side, k === 'fr' || k === 'rr'];
    if (info.engine) {
      const [x, y] = info.engine;
      points.power = [w / 2 + (x - 0.5) * side, h / 2 + (y - 0.5) * side];
    }
    position(points, w, h);
  }
  // Use the same orthographic convention as export-lite. Legacy posters can
  // still supply percentage pins without camera metadata.
  function project([x, y, z]) {
    const { target, azimuth = 45, elevation = 35.264, span } = floor.camera;
    const a = (azimuth * Math.PI) / 180,
      b = (elevation * Math.PI) / 180;
    const scale = Math.min(root.offsetWidth / span[0], root.offsetHeight / span[1]);
    x -= target[0];
    y -= target[1];
    z -= target[2];
    const dx = (Math.cos(a) * x - Math.sin(a) * z) * scale;
    const dy = (Math.sin(b) * (Math.sin(a) * x + Math.cos(a) * z) - Math.cos(b) * y) * scale;
    const { zoom, cx, cy } = transform;
    return [stage.clientWidth / 2 + (dx - cx) * zoom, stage.clientHeight / 2 + (dy - cy) * zoom];
  }
  const initial = { zoom: 1, cx: 0, cy: 0 };
  let transform = initial;
  function fit(point, span, instant = false) {
    focus = point ? [point, span] : null;
    const from = transform;
    transform = initial;
    const w = stage.clientWidth,
      h = stage.clientHeight;
    const [x, y] = point ? project(point) : [w / 2, h / 2];
    const ratio =
      floor.camera &&
      Math.min(root.offsetWidth / floor.camera.span[0], root.offsetHeight / floor.camera.span[1]);
    const end = {
      zoom: point
        ? Math.max(1, Math.min(8, Math.min(w, h / (floor.roofView ? 1.08 : 0.8)) / (span * ratio)))
        : 1,
      cx: x - w / 2,
      cy: y - h / 2,
    };
    const start = performance.now();
    const animate = !instant && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    cancelAnimationFrame(frame);
    const step = (now) => {
      const t = animate ? 1 - Math.pow(1 - Math.min(1, Math.max(0, (now - start) / 320)), 3) : 1;
      transform = {};
      for (const key of Object.keys(end)) transform[key] = from[key] + t * (end[key] - from[key]);
      root.style.transform = `scale(${transform.zoom}) translate(${-transform.cx}px,${-transform.cy}px)`;
      notify?.();
      if (t < 1) frame = requestAnimationFrame(step);
    };
    step(start);
  }
  function resize() {
    placeInspection();
    const scale = Math.min(
      stage.clientWidth / base.naturalWidth,
      stage.clientHeight / base.naturalHeight,
    );
    if (!Number.isFinite(scale)) return;
    root.style.width = scale * base.naturalWidth + 'px';
    root.style.height = scale * base.naturalHeight + 'px';
    if (focus) fit(...focus, true);
    else notify?.();
  }
  const observer = new ResizeObserver(resize);
  function dispose() {
    disposed = true;
    cancelAnimationFrame(frame);
    observer.disconnect();
    root.remove();
    for (const promise of urls.values())
      promise.then(
        (url) => URL.revokeObjectURL(url),
        () => {},
      );
    urls.clear();
  }
  try {
    current = imageFor(initialState);
    try {
      show(current, await load(current));
      await base.decode();
    } catch (err) {
      if (current === floor.image || disposed) throw err;
      current = floor.image;
      show(current, await load(current));
      await base.decode();
    }
    for (const item of [
      ...floorLights(floor),
      ...Object.entries(floor.overlays || {}).map(([id, overlay]) => ({ id, overlay })),
      { ...floor.gate, id: 'gate' },
      { ...floor.vehicle, id: 'vehicle' },
    ]) {
      if (item.overlay) {
        const overlay = item.rgb ? document.createElement('div') : img();
        if (item.rgb) {
          overlay.className = 'lite-rgb';
          root.append(overlay);
        }
        overlay.style.opacity = '0';
        overlay.classList.toggle('add', !['gate', 'vehicle'].includes(item.id));
        layers.push({ overlay, id: item.id, name: item.overlay, rgb: item.rgb });
      }
      if (item.pin && !floor.rooms?.some((room) => room.id === item.room)) {
        const pin = document.createElement('button');
        pin.className = 'pin';
        pin.dataset.zone = item.id;
        pin.style.left = item.pin[0] + '%';
        pin.style.top = item.pin[1] + '%';
        pin.title = item.name || item.id;
        pin.setAttribute('aria-label', pin.title);
        pin.onclick = () => toggle(item.id);
        root.append(pin);
        pins.push([pin, item.id]);
      }
    }
    resize();
    stage.append(root);
    observer.observe(stage);
  } catch (err) {
    dispose();
    throw err;
  }
  return {
    dispose,
    project: floor.camera ? project : null,
    latchPoint() {
      if (!latch || !displayed) return;
      const [x, y, z] = opened.has(displayed) ? latch.open : latch.closed;
      return [x, y + site.elevation, z];
    },
    pickVehicle(e, available) {
      if (!floor.camera) return;
      const rect = stage.getBoundingClientRect();
      const px = e.clientX - rect.left,
        py = e.clientY - rect.top;
      let closest = Infinity,
        hit;
      for (const v of fleetFor(floor)) {
        const b = v.inspection?.bounds;
        if (
          !available.has(v.node) ||
          !b ||
          (v.node === (floor.base || floor).vehicle?.node && stateNow.vehicle >= 0.5)
        )
          continue;
        const [x, y, z, X, Y, Z] = b;
        const [u, t] = project([(x + X) / 2, (y + Y) / 2, (z + Z) / 2]);
        const a = project([x, y, Z]),
          d = project([X, Y, z]);
        const radius = Math.max(6, Math.abs(a[0] - d[0]) * 0.48);
        const dist = Math.hypot(px - u, 1.35 * (py - t)) / radius;
        if (dist < 1 && dist < closest) {
          closest = dist;
          hit = v.node;
        }
      }
      return hit;
    },
    inspect(name, position, fallback) {
      inspection?.photo.remove();
      inspection = null;
      const info = fleetFor(floor).find((v) => v.node === name)?.inspection;
      if (!info) return false;
      const photo = document.createElement('img');
      photo.className = 'vehicle-photo';
      photo.draggable = false;
      photo.alt = '';
      stage.append(photo);
      inspection = { info, photo, position };
      placeInspection();
      const fail = () => {
        if (disposed || inspection?.photo !== photo) return;
        photo.remove();
        inspection = null;
        fallback?.();
      };
      photo.onerror = fail;
      load(info.image)
        .then((url) => {
          if (inspection?.photo === photo) photo.src = url;
        })
        .catch(fail);
      return 'lite';
    },
    focus: fit,
    listen(fn, first) {
      notify = fn;
      fn();
      first();
    },
    capture() {
      const copy = document.createElement('canvas');
      const box = stage.getBoundingClientRect(),
        rect = root.getBoundingClientRect();
      const scale = Math.min(1, Math.sqrt(850000 / (box.width * box.height)));
      copy.width = box.width * scale;
      copy.height = box.height * scale;
      const ctx = copy.getContext('2d');
      ctx.scale(scale, scale);
      for (const el of root.querySelectorAll('img'))
        if (el.naturalWidth) {
          ctx.globalCompositeOperation = el.classList.contains('add') ? 'screen' : 'source-over';
          ctx.globalAlpha = Number(el.style.opacity || 1);
          ctx.drawImage(el, rect.left - box.left, rect.top - box.top, rect.width, rect.height);
        }
      return copy;
    },
    update(state) {
      stateNow = state;
      const name = imageFor(state);
      if (name !== current) {
        current = name;
        load(name).then(
          (src) => {
            if (!disposed && name === current) show(name, src);
          },
          () => {
            if (!disposed && current === name) current = floor.image;
          },
        );
      }
      base.style.filter =
        name === floor.image && state.sky !== 'day'
          ? state.sky === 'night'
            ? 'brightness(.52) saturate(.74)'
            : 'sepia(.18) brightness(.82)'
          : 'none';
      for (const layer of layers) {
        const color = state[':rgb:' + layer.id];
        const opacity = layer.rgb && color === null ? 0 : (state[layer.id] ?? 0);
        if (opacity > 0 && !layer.loaded) {
          layer.loaded = true;
          load(layer.name).then(
            (url) => {
              if (disposed) return;
              if (layer.rgb) layer.overlay.style.setProperty('--mask', 'url("' + url + '")');
              else layer.overlay.src = url;
            },
            () => {
              layer.loaded = false;
            },
          );
        }
        if (layer.rgb) {
          layer.overlay.classList.toggle('rainbow', color === -1 && opacity > 0);
          if (opacity > 0 && color != null)
            layer.overlay.style.backgroundColor =
              color === -1 ? '#ff74b4' : '#' + color.toString(16).padStart(6, '0');
        }
        layer.overlay.style.opacity = opacity;
      }
      for (const [el, id] of pins) {
        el.disabled = state[id] == null;
        el.setAttribute('aria-pressed', state[id] > 0);
      }
    },
  };
}
