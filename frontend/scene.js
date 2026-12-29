import * as T from 'three';
import { floorLights } from './model.js';
import { deskMotion } from './desk.js';
import { airMotion } from './air-motion.js';
import { vehicleModels, inspectionView } from './vehicle-view.js';
import { createPlayer } from './player.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { standard, studio, contactShadow } from './materials.js';
import { lowerBackdrop } from './backdrop.js';

// Restrict GLBs to embedded content. No model gets to initiate external requests.
async function readModel(asset, filename) {
  const buffer = await (await asset(filename)).arrayBuffer();
  if (new DataView(buffer).getUint32(0, true) !== 0x46546c67) throw new Error('Invalid GLB.');
  const manager = new T.LoadingManager();
  manager.setURLModifier((url) => {
    if (!/^(blob:|data:)/.test(url)) throw new Error('Embed all resources inside the GLB.');
    return url;
  });
  return new GLTFLoader(manager).parseAsync(buffer, '');
}
async function texture(asset, name) {
  const url = URL.createObjectURL(await (await asset(name)).blob());
  try {
    const tex = await new T.TextureLoader().loadAsync(url);
    tex.flipY = false;
    tex.anisotropy = 2;
    return tex;
  } finally {
    URL.revokeObjectURL(url);
  }
}
function cleanup(scene) {
  const seen = new Set();
  scene.traverse((o) => {
    o.geometry?.dispose();
    for (const mat of [o.material].flat()) {
      if (!mat || seen.has(mat)) continue;
      seen.add(mat);
      for (const property of Object.values(mat))
        if (property?.isTexture) {
          property.dispose();
          property.source.data?.close?.();
        }
      mat.dispose();
    }
  });
}

async function layer(floor, asset, sky) {
  const scene = new T.Scene();
  let atlas, player, exterior;
  const dispose = () => {
    player?.dispose();
    cleanup(scene);
    atlas?.dispose();
    exterior?.dispose();
  };
  try {
    const { scene: root, animations, parser } = await readModel(asset, floor.model);
    root.scale.multiplyScalar(floor.scale);
    root.position.y += floor.elevation;
    scene.add(root);
    const hiddenBelow = (floor.hide_below || [])
      .map((key) => root.getObjectByName(key))
      .filter((o) => o?.visible);
    if (floor.bake) atlas = await texture(asset, floor.bake.map);
    const models = vehicleModels(root, floor);
    const light = atlas ? studio(root, floor, sky, atlas) : standard(scene, floor);
    async function attachExterior(ext, load) {
      // A cached ground layer can outlive the request that loaded it.
      const { scene: shell } = await readModel(load, ext.model);
      const windows = [];
      const panels = ext.solar && shell.getObjectByName(ext.solar.node);
      if (ext.solar && !panels) {
        cleanup(shell);
        throw new Error('Solar preview node missing from exterior model.');
      }
      scene.add(shell);
      shell.traverse((mesh) => {
        if (!mesh.isMesh) return;
        const keys = ext.windows?.[mesh.material.name];
        if (!Array.isArray(keys) || !mesh.material.emissive) return;
        windows.push([mesh.material, keys]);
      });
      // The existing baked ground shader ignores these lights. A standard
      // ground model already has its own daylight and point lights.
      const daylight = atlas && standard(shell, { zones: [] });
      const map = atlas && ext.map ? await texture(load, ext.map) : null;
      const maps = new Set();
      if (map)
        root.traverse((obj) => {
          const slot = obj.material?.uniforms?.atlas;
          if (slot) maps.add(slot);
        });
      const cutaways = (ext.hide || [])
        .map((key) => root.getObjectByName(key))
        .filter((o) => o?.visible || hiddenBelow.includes(o));
      return {
        get active() {
          return shell.visible;
        },
        dispose() {
          map?.dispose();
        },
        show(value) {
          shell.visible = value;
          for (const uniform of maps) uniform.value = value ? map : atlas;
          for (const node of cutaways) node.visible = !value;
        },
        update(state) {
          if (!shell.visible) return;
          if (panels) panels.visible = !!state[':panels'];
          if (daylight) daylight(sky, state);
          for (const [material, keys] of windows) {
            const brightness = keys.reduce((a, key) => Math.max(a, state[key] || 0), 0);
            material.emissive
              .setRGB(1, 0.66, 0.33)
              .multiplyScalar(brightness * (0.34 + 0.51 * sky.z + 0.3 * sky.y));
          }
        },
      };
    }
    const lift = deskMotion(floor, root);
    const swing = airMotion(floor, root);
    const surfaces = [];
    for (const r of floor.rooms || [])
      if (r.air_devices) {
        const led = (part, key, location, radius) => {
          const parent = root.getObjectByName(r.air_devices[part]);
          if (!parent) return;
          const lamp = new T.Mesh(
            new T.SphereGeometry(radius, 12, 8),
            new T.MeshBasicMaterial({
              color: 0x71fcea,
              toneMapped: false,
            }),
          );
          lamp.position.fromArray(location);
          lamp.visible = false;
          parent.add(lamp);
          surfaces.push([lamp, ':device:' + r.id + ':' + key]);
        };
        for (const [part, points] of Object.entries(r.air_devices.indicators || {}))
          for (const [x, y, z, radius] of points)
            led(part, part === 'tower' ? 'tower_fan' : 'purifier', [x, y, z], radius);
      }
    // Keep the screen and power indicator in the depth-tested scene. They
    // add no render calls while off and remain occluded behind walls.
    for (const room of floor.rooms || [])
      for (const [kind, [w, h, yaw]] of Object.entries(room.surfaces || {})) {
        const geometry = new T.PlaneGeometry(w, h);
        const material = new T.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          vertexShader:
            'varying vec2 st; void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
          fragmentShader: `varying vec2 st;
        void main(){
          ${
            kind === 'tv'
              ? `float t=smoothstep(0.,1.,.7*st.x+.6*st.y);
          gl_FragColor=vec4(mix(vec3(.045,.13,.32),vec3(.47,.86,.96),t),.90);`
              : `vec2 edge=min(st,1.-st);
          float d=min(edge.x,edge.y*${room.hob_layout === 'induction_3' ? '1.0' : '2.0'});
          float rim=exp(-20.*d);
          gl_FragColor=vec4(1.,.055+.30*rim,.007,${room.hob_layout === 'induction_3' ? '.05+.94*rim' : '.32+.68*rim'});`
          }
          #include <colorspace_fragment>
        }`,
        });
        const mesh = new T.Mesh(geometry, material);
        mesh.position.fromArray(room.fixtures[kind]);
        mesh.position.y += floor.elevation;
        mesh.rotation.order = 'YXZ';
        mesh.rotation.y = T.MathUtils.degToRad(yaw);
        if (kind === 'stove') mesh.rotation.x = -Math.PI / 2;
        mesh.visible = false;
        surfaces.push([mesh, ':device:' + room.id + ':' + kind]);
        scene.add(mesh);
      }
    // The display on each machine faces down the aisle, toward -X.
    for (const r of floor.rooms || [])
      for (const kind of ['washer', 'dishwasher', 'soundbar']) {
        const p = r.fixtures?.[kind];
        if (!p) continue;
        const led = new T.Mesh(
          new T.PlaneGeometry(
            kind === 'washer' ? 0.142 : kind === 'soundbar' ? 0.034 : 0.079,
            kind === 'soundbar' ? 0.008 : 0.016,
          ),
          new T.MeshBasicMaterial({ color: 0x57ecde, side: T.DoubleSide, toneMapped: false }),
        );
        led.position.fromArray(p);
        led.position.y += floor.elevation;
        led.rotation.y = -Math.PI / 2;
        led.visible = false;
        surfaces.push([led, ':device:' + r.id + ':' + kind]);
        scene.add(led);
      }
    // Each room can name meshes that hide its appliance from the detail camera.
    let restore = [];
    function cutaway(prefixes) {
      for (const obj of restore) obj.visible = true;
      restore = [];
      if (!prefixes?.length) return;
      root.traverse((o) => {
        const name = o.userData.name || o.name.replaceAll('_', ' ');
        if (o.visible && prefixes.some((prefix) => name.startsWith(prefix))) {
          restore.push(o);
          o.visible = false;
        }
      });
    }
    if (floor.shadow) contactShadow(scene, floor.shadow);
    // A stair can cross a room (or run over it). Its mesh identifies the
    // correct room even for treads below the current floor plane.
    const stairs = new Map();
    for (const z of floorLights(floor)) {
      if (!z.flight || !z.room) continue;
      const room = floor.rooms.find((r) => r.id === z.room);
      root.getObjectByName(z.flight.node)?.traverse((o) => stairs.set(o, room));
    }
    // Convert the authored closed point once, before the mixer moves the
    // gate. The same layer can later be reused in different camera views.
    let latch;
    if (floor.gate?.latch && floor.bindings?.some((r) => r.gate_latch_problem)) {
      const gate = root.getObjectByName(floor.gate.node);
      if (gate) {
        latch = new T.Object3D();
        latch.position.fromArray(floor.gate.latch.closed);
        latch.position.y += floor.elevation;
        gate.worldToLocal(latch.position);
        gate.add(latch);
      }
    }
    const bindings = floor.bindings || [];
    player = createPlayer(root, animations, bindings, floor.ambient_clips);
    const road = floor.vehicle?.road && root.getObjectByName(floor.vehicle.road);
    const animatedRoad =
      road && animations.some((a) => a.tracks.some((t) => t.name === road.name + '.scale'));
    const vehicleBinding = bindings.find((r) =>
      animations
        .find((a) => a.name === r.clip)
        ?.tracks.some((t) => t.name.startsWith(floor.vehicle?.node + '.')),
    );
    return {
      scene,
      latch,
      cutaway,
      dispose,
      async configure(value, ext, load) {
        if (ext && !exterior) exterior = await attachExterior(ext, load);
        for (const obj of hiddenBelow) obj.visible = true;
        exterior?.show(!!ext);
        if (value) for (const obj of hiddenBelow) obj.visible = false;
      },
      duration: player.duration,
      models,
      pickVehicle(ray, available) {
        let nearest = Infinity,
          selected;
        for (const { node, vehicle } of models.values()) {
          if (!node.visible || !available.has(vehicle.node)) continue;
          const hit = ray
            .intersectObject(node, true)
            .find((h) => h.object.visible && h.object.isMesh);
          if (hit && hit.distance < nearest) {
            selected = vehicle.node;
            nearest = hit.distance;
          }
        }
        return selected;
      },
      pickRoom(ray) {
        const hit = ray
          .intersectObject(root, true)
          .find(
            (h) =>
              h.object.visible && (stairs.has(h.object) || h.point.y >= floor.elevation - 0.08),
          );
        if (!hit) return;
        if (stairs.has(hit.object)) return stairs.get(hit.object);
        const { x, z } = hit.point;
        return floor.rooms.find(
          ({ bounds: [x0, z0, x1, z1] }) => x >= x0 && x < x1 && z >= z0 && z < z1,
        );
      },
      hit(ray) {
        const hits = ray.intersectObject(root, true);
        for (const { object } of hits) {
          let obj = object;
          while (obj && obj !== root) {
            const index = parser.associations.get(obj)?.nodes;
            if (index !== undefined && floor.pickable?.has(index)) return index;
            obj = obj.parent;
          }
        }
        return null;
      },
      update(state, dt, direct, reduced, preview, foreground = true) {
        let moving = false;
        if (preview) player.previewAt(preview.name, preview.fraction, preview.gate, preview.linear);
        else
          moving = player.update(
            state,
            dt,
            direct,
            reduced,
            performance.now() / 1000,
            foreground && !exterior?.active,
          );
        moving =
          swing(state, dt, foreground && !exterior?.active && !preview && !reduced) || moving;
        moving = lift(state, dt, direct || reduced || !foreground) || moving;
        const vehicle = vehicleBinding ? state[vehicleBinding.key] : state.vehicle;
        if (road) road.visible = animatedRoad ? road.scale.z > 0.001 : vehicle > 0.001;
        for (const [mesh, key] of surfaces) mesh.visible = !exterior?.active && !!state[key];
        exterior?.update(state);
        light(sky, { ...state, vehicle });
        return moving;
      },
    };
  } catch (err) {
    dispose();
    throw err;
  }
}

// An idle renderer belongs exclusively to one mounted card. A pending load
// borrows it until disposal, so a cancelled load cannot mutate the next one.
function context(quality) {
  const ultra = quality === 'ultra';
  const renderer = new T.WebGLRenderer({
    antialias: ultra,
    alpha: true,
    powerPreference: ultra ? 'high-performance' : 'low-power',
  });
  const sky = new T.Vector3(1, 0, 0),
    cache = new Map();
  return {
    quality,
    renderer,
    sky,
    async get(view, asset, below) {
      const floor = view.base || view;
      const item = cache.get(floor) || (await layer(floor, asset, sky));
      cache.delete(floor);
      cache.set(floor, item);
      await item.configure(below, view.exterior, asset);
      if (cache.size > 2) {
        const first = cache.keys().next().value;
        cache.get(first).dispose();
        cache.delete(first);
      }
      return item;
    },
    dispose() {
      for (const item of cache.values()) item.dispose();
      cache.clear();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

export async function scene(
  stage,
  floor,
  below,
  asset,
  quality,
  blur,
  fallback,
  saved,
  onPick,
  pool,
) {
  const ultra = quality === 'ultra';
  const ctx = pool?.idle || context(quality);
  if (pool) pool.idle = null;
  const { renderer: render, sky } = ctx;
  const canvas = render.domElement;
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 10000);
  const controls = new OrbitControls(camera, canvas);
  if (floor.roofView) {
    controls.enableRotate = false;
    controls.mouseButtons.LEFT = T.MOUSE.PAN;
    controls.touches.ONE = T.TOUCH.PAN;
  }
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.minZoom = 0.4;
  controls.maxZoom = 10;
  let fly, overview, notify, ready;
  const lastProjection = new T.Matrix4(),
    lastView = new T.Matrix4();
  const lastLatch = new T.Matrix4();
  let moved = true;
  function pose() {
    return { center: controls.target.toArray(), eye: camera.position.toArray(), zoom: camera.zoom };
  }
  function moveTo(dest) {
    const start = pose();
    fly = { start, dest, time: performance.now() };
    draw();
  }
  function fixture(point, kind, hide) {
    const hob = kind === 'stove';
    const at = [...point];
    if (!hob) {
      at[0] += 0.21;
      at[1] -= 0.27;
      at[2] += kind === 'washer' ? -0.17 : 0.2;
    }
    focus(at, hob ? 1.61 : 2.12);
    current.cutaway(hide);
    const dir = hob
      ? new T.Vector3(0.0001, 3.08, -1)
      : new T.Vector3(-1, 1.08, kind === 'washer' ? -0.055 : 0.07);
    fly.dest.eye = dir
      .normalize()
      .multiplyScalar(Math.max(30, ...fitted.span) * 2)
      .add(new T.Vector3(...at))
      .toArray();
  }
  function focus(point, span, direction) {
    current.cutaway(false);
    if (!point) {
      if (overview) moveTo(overview);
      overview = null;
      return;
    }
    overview ||= pose();
    const at = new T.Vector3(...point);
    moveTo({
      center: point,
      eye: (direction
        ? new T.Vector3(...direction).normalize().multiplyScalar(Math.max(30, ...fitted.span) * 2)
        : camera.position.clone().sub(controls.target)
      )
        .add(at)
        .toArray(),
      zoom: T.MathUtils.clamp(
        Math.min(
          (camera.right * 2) / span,
          (camera.top * 2) / (span * (floor.roofView ? 1.08 : 0.8)),
        ),
        0.65,
        controls.maxZoom,
      ),
    });
  }
  function project(point) {
    const p = new T.Vector3(...point).project(camera);
    return [((p.x + 1) * stage.clientWidth) / 2, ((1 - p.y) * stage.clientHeight) / 2];
  }
  const observer = new ResizeObserver(resize);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let current,
    lower,
    backdrop,
    frame,
    disposed = false,
    hidden = false,
    previousTime = 0;
  let preview, inspection;
  const lamps = floorLights(floor).filter((z) => z.rgb);
  const lowerLights = below && floorLights(below);
  const spectrum = new T.Color();
  let loopTimer;
  let active = false,
    initialized = false,
    animated = {},
    target,
    fitted;
  let pixelCap = ultra ? 3500000 : 1000000;
  let slow = 0,
    direct = false;
  const draw = () => {
    if (!frame && !disposed && !hidden && target) frame = requestAnimationFrame(paint);
  };
  function resize() {
    moved = true;
    const w = stage.clientWidth || 1,
      h = stage.clientHeight || 1;
    const aspect = w / h;
    const width = Math.max(fitted.span[0], fitted.span[1] * aspect);
    camera.left = -width / 2;
    camera.right = width / 2;
    camera.top = width / (2 * aspect);
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
    render.setPixelRatio(
      Math.min(
        ultra ? 2 : 1.25,
        Math.max(ultra && floor.exterior ? 1.4 : 1, window.devicePixelRatio || 1),
        Math.sqrt(pixelCap / (w * h)),
      ),
    );
    render.setSize(w, h, false);
    draw();
  }
  function reset() {
    fly = overview = null;
    const { target: center, azimuth = 45, elevation = 35.264 } = fitted;
    const a = T.MathUtils.degToRad(azimuth),
      b = T.MathUtils.degToRad(elevation);
    controls.target.fromArray(center);
    camera.position
      .set(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b))
      .multiplyScalar(Math.max(30, ...fitted.span) * 2)
      .add(controls.target);
    camera.zoom = 1;
    camera.updateProjectionMatrix();
    controls.update();
    draw();
  }
  function paint(now) {
    frame = 0;
    clearTimeout(loopTimer);
    if (disposed || hidden) return;
    if (inspection) {
      inspection.render(render, stage.clientWidth || 1, stage.clientHeight || 1);
      return;
    }
    if (!ultra && now - previousTime < 31) {
      draw();
      return;
    }
    const dt = Math.min(0.25, (now - previousTime) / 1000);
    if (previousTime && dt > 0.09 && dt < 0.25 && ++slow % 6 === 0 && pixelCap > 400000) {
      pixelCap = Math.max(400000, Math.round(pixelCap * 0.55));
      resize();
    }
    active = false;
    if (fly) {
      const { start, dest, time } = fly;
      const t = reduced ? 1 : 1 - Math.pow(1 - T.MathUtils.clamp((now - time) / 360, 0, 1), 3);
      controls.target.fromArray(start.center).lerp(new T.Vector3(...dest.center), t);
      camera.position.fromArray(start.eye).lerp(new T.Vector3(...dest.eye), t);
      camera.zoom = T.MathUtils.lerp(start.zoom, dest.zoom, t);
      camera.updateProjectionMatrix();
      controls.update();
      if (t === 1) fly = null;
      else active = true;
    }
    function ease(a, b) {
      if (!initialized || reduced || Math.abs(b - a) < 0.004) return b;
      active = true;
      return a + (b - a) * (1 - Math.exp(-10 * dt));
    }
    const blend = target[':solar'];
    const weights =
      blend == null ? null : [Math.max(0, blend), 1 - Math.abs(blend), Math.max(0, -blend)];
    ['day', 'dusk', 'night'].forEach((name, i) =>
      sky.setComponent(i, ease(sky.getComponent(i), weights?.[i] ?? +(target.sky === name))),
    );
    for (const [key, v] of Object.entries(target)) {
      if (key.startsWith(':device:') || key === ':panels') animated[key] = v;
      if (key === 'sky' || key.startsWith(':')) continue;
      if (key === 'vehicle' || key === 'gate' || key.startsWith('@')) animated[key] = v;
      else animated[key] = ease(animated[key] || 0, target[':rgb:' + key] === null ? 0 : v || 0);
    }
    let rainbow = false;
    for (const z of lamps) {
      const key = ':rgb:' + z.id;
      const rgb = target[key];
      // Fade out with the last rendered hue, including the last rainbow frame.
      if (!target[z.id] || rgb === null) continue;
      if (rgb === -1 && !reduced) {
        rainbow = true;
        animated[key] = spectrum.setHSL((now % 9000) / 9000, 1, 0.62, T.SRGBColorSpace).getHex();
      } else animated[key] = rgb === -1 ? undefined : rgb;
    }
    active = current.update(animated, dt, direct, reduced, preview) || active;
    render.autoClear = true;
    if (lower) {
      active = lower.update(animated, dt, direct, reduced, undefined, false) || active;
      backdrop.draw(blur, [
        sky.x,
        sky.y,
        sky.z,
        ...Object.keys(animated)
          .filter((k) => k.startsWith(':device:'))
          .map((k) => animated[k]),
        ...below.bindings.map((r) => animated[r.key]),
        ...lowerLights.map((z) => animated[z.id]),
      ]);
      render.autoClear = false;
      render.clearDepth();
    }
    render.render(current.scene, camera);
    render.autoClear = true;
    initialized = true;
    if (
      moved ||
      (current.latch && !current.latch.matrixWorld.equals(lastLatch)) ||
      !camera.projectionMatrix.equals(lastProjection) ||
      !camera.matrixWorld.equals(lastView)
    ) {
      notify?.();
      if (current.latch) lastLatch.copy(current.latch.matrixWorld);
      lastProjection.copy(camera.projectionMatrix);
      lastView.copy(camera.matrixWorld);
      moved = false;
    }
    if (ready) {
      const fn = ready;
      ready = null;
      fn();
    }
    previousTime = now;
    if (active) draw();
    else if (rainbow)
      loopTimer = setTimeout(
        () => {
          previousTime = 0;
          draw();
        },
        ultra ? 58 : 110,
      );
  }
  let press;
  function down(e) {
    press = e.isPrimary ? [e.clientX, e.clientY] : null;
  }
  function pointerRay(e) {
    const rect = canvas.getBoundingClientRect();
    const ray = new T.Raycaster();
    ray.setFromCamera(
      {
        x: (2 * (e.clientX - rect.left)) / rect.width - 1,
        y: 1 - (2 * (e.clientY - rect.top)) / rect.height,
      },
      camera,
    );
    return ray;
  }
  function pick(e) {
    if (!press || Math.hypot(e.clientX - press[0], e.clientY - press[1]) > 5) return;
    onPick(current.hit(pointerRay(e)));
  }
  if (onPick) {
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointerup', pick);
  }
  function lost(e) {
    e.preventDefault();
    if (!disposed) fallback();
  }
  function dispose(keep = false) {
    if (disposed) return;
    disposed = true;
    current.cutaway(false);
    cancelAnimationFrame(frame);
    clearTimeout(loopTimer);
    observer.disconnect();
    canvas.removeEventListener('webglcontextlost', lost);
    canvas.removeEventListener('pointerdown', down);
    canvas.removeEventListener('pointerup', pick);
    inspection?.dispose();
    controls.dispose();
    backdrop?.dispose();
    if (keep && pool && !render.getContext().isContextLost()) pool.idle = ctx;
    else ctx.dispose();
    canvas.remove();
  }
  try {
    canvas.addEventListener('webglcontextlost', lost);
    current = await ctx.get(floor, asset, false);
    if (below?.model && blur > 0) {
      lower = await ctx.get(below, asset, true);
      backdrop = lowerBackdrop(render, lower.scene, camera, { value: sky });
    }
    const box = new T.Box3().setFromObject(current.scene);
    const width = box.getSize(new T.Vector3()).length() * 1.08 || 10;
    fitted = floor.camera || {
      target: box.getCenter(new T.Vector3()).toArray(),
      span: [width, width * 0.82],
    };
    // Keep depth precision for thin glazing, flashings and photovoltaic cell lines.
    if (floor.exterior) camera.far = Math.max(30, ...fitted.span, width) * 5;
    stage.append(canvas);
    reset();
    if (saved && !floor.roofView) {
      controls.target.fromArray(saved.center);
      camera.position.fromArray(saved.eye);
      camera.zoom = saved.zoom;
      controls.update();
    }
    resize();
    observer.observe(stage);
    controls.addEventListener('change', draw);
    controls.addEventListener('start', () => {
      fly = null;
    });
  } catch (err) {
    dispose();
    throw err;
  }
  return {
    dispose,
    reset,
    duration: current.duration,
    pose: () => overview || pose(),
    focus,
    fixture,
    project,
    latchPoint: () => current.latch?.getWorldPosition(new T.Vector3()).toArray(),
    pickRoom: (e) => current.pickRoom(pointerRay(e)),
    // Older exports may only name the air devices. Resolve their position
    // once from the model, including parent transforms and the floor scale.
    deviceCenter(name) {
      const node = current.scene.getObjectByName(name);
      if (!node) return;
      const box = new T.Box3().setFromObject(node);
      if (box.isEmpty()) return;
      const point = box.getCenter(new T.Vector3());
      point.y -= floor.elevation;
      return point.toArray();
    },
    parkedBounds(name) {
      const node = current.models.get(name)?.node;
      if (!node) return;
      const box = new T.Box3().setFromObject(node);
      return [...box.min.toArray(), ...box.max.toArray()];
    },
    pickVehicle: (e, available) => current.pickVehicle(pointerRay(e), available),
    inspect(name, position) {
      inspection?.dispose();
      inspection = null;
      controls.enabled = true;
      const model = current.models.get(name);
      if (model) {
        controls.enabled = false;
        inspection = inspectionView(model, canvas, draw, position);
      }
      previousTime = 0;
      resize();
      return !!inspection;
    },
    listen(fn, firstFrame) {
      notify = fn;
      ready = firstFrame;
      draw();
    },
    capture() {
      if (!initialized || render.getContext().isContextLost()) return;
      // The default framebuffer is discarded between paints. Draw once for the fade.
      cancelAnimationFrame(frame);
      previousTime = 0;
      paint(performance.now());
      const copy = document.createElement('canvas');
      const scale = Math.min(1, Math.sqrt(980000 / (canvas.width * canvas.height)));
      copy.width = canvas.width * scale;
      copy.height = canvas.height * scale;
      copy.getContext('2d').drawImage(canvas, 0, 0, copy.width, copy.height);
      return copy;
    },
    pause(value) {
      hidden = value;
      if (!hidden) draw();
    },
    zoom(multiplier) {
      fly = null;
      camera.zoom = T.MathUtils.clamp(camera.zoom * multiplier, controls.minZoom, controls.maxZoom);
      camera.updateProjectionMatrix();
      draw();
    },
    sample(clip, fraction, car, gate, linear) {
      preview = { name: clip, fraction, gate, linear };
      target = { sky: 'day', gate: 0, vehicle: car ? 0.5 : 0 };
      draw();
    },
    update(state, preview = false) {
      // The clock and ancillary sensors have no effect on the 3D scene.
      if (
        target &&
        direct === preview &&
        Object.keys(state).length === Object.keys(target).length &&
        Object.keys(state).every((k) => state[k] === target[k])
      )
        return;
      direct = preview;
      target = state;
      draw();
    },
  };
}
