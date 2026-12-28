import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { fleetFor, wheelsFor, bikeWheels, vehicleSize, bikeSize } from './model.js';

// Capture the parked transforms before the animation mixer or house shader
// changes them. Geometry and textures are borrowed from the loaded GLB.
export function vehicleModels(root, floor) {
  const models = new Map();
  for (const vehicle of fleetFor(floor)) {
    const node = root.getObjectByName(vehicle.node);
    if (!node) continue;
    const parked = node.clone();
    parked.position.set(0, 0, 0);
    parked.quaternion.identity();
    parked.visible = true;
    models.set(vehicle.node, { vehicle, node, parked });
  }
  return models;
}

const wheelNames = {
  fl: 'FrontL',
  fr: 'FrontR',
  rl: 'RearL',
  rr: 'RearR',
  front: 'Front',
  rear: 'Rear',
};

export function inspectionView(model, canvas, draw, position) {
  const { vehicle, parked } = model;
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.001, 10000);
  const car = parked.clone();
  const owned = new Map();
  const wheelNodes = {};
  car.traverse((o) => {
    if (o.name) wheelNodes[o.name] = o;
    if (!o.isMesh) return;
    if (o.userData.vehicleLight) o.visible = false;
    const original = o.material;
    if (!owned.has(original)) {
      const paint = new T.MeshPhongMaterial({
        color: original.color,
        map: original.map || null,
        side: T.DoubleSide,
        specular: new T.Color(0x484e55),
        shininess: 36,
        transparent: original.opacity < 1,
        opacity: original.opacity,
        vertexColors: !!original.vertexColors,
      });
      owned.set(original, paint);
    }
    o.material = owned.get(original);
  });
  scene.add(car);
  const box = new T.Box3().setFromObject(car),
    center = box.getCenter(new T.Vector3()),
    size = box.getSize(new T.Vector3());
  const span = Math.max(0.1, Math.hypot(size.x, size.z) * 1.09, size.y * 1.6);
  car.position.sub(center);
  car.updateMatrixWorld(true);
  const slots = wheelsFor(vehicle);
  const anchors = {};
  for (const key of Object.keys(slots)) {
    const name = wheelNames[key];
    const wheel =
      wheelNodes[vehicle.node + '_' + name] ||
      wheelNodes[name] ||
      wheelNodes[vehicle.wheel_nodes?.[key]];
    anchors[key] = wheel
      ? wheel.getWorldPosition(new T.Vector3())
      : new T.Vector3(
          slots === bikeWheels ? 0 : (key.endsWith('l') ? 1 : -1) * size.x * 0.43,
          -size.y * 0.24,
          (key.startsWith('f') ? 1 : -1) * size.z * 0.33,
        );
  }
  const parts = {};
  let engine;
  if (slots === bikeWheels) {
    for (const [key, t, z] of [
      ['power', 0.5, 0.05],
      ['controls', 0.7, 0.59],
      ['air', 0.68, 0.253],
    ]) {
      const pt = anchors.rear.clone().lerp(anchors.front, t);
      pt.y += size.y * z;
      parts[key] = pt;
    }
    const left = wheelNodes[vehicle.node + '_EngineL'];
    const right = wheelNodes[vehicle.node + '_EngineR'];
    if (left && right)
      engine = [right.getWorldPosition(new T.Vector3()), left.getWorldPosition(new T.Vector3())];
  }
  const fill = new T.HemisphereLight(0xfffaf0, 0xc8d9f0, 1.55);
  const key = new T.DirectionalLight(0xfff4e5, 2.25);
  key.position.set(4, 7, 3);
  const rim = new T.DirectionalLight(0xdfedff, 1.3);
  rim.position.set(-3, 3, -4);
  scene.add(fill, key, rim);
  const shadow = new T.Mesh(
    new T.PlaneGeometry(size.x * 1.7, size.z * 1.36),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader:
        'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec2 st;void main(){vec2 q=abs(st-.5)*2.; float r=pow(q.x,3.)+pow(q.y,4.);gl_FragColor=vec4(.018,.028,.04,.38*exp(-5.*r));}',
    }),
  );
  shadow.position.y = -size.y * 0.5 - 0.001;
  shadow.rotation.x = -Math.PI / 2;
  shadow.renderOrder = -1;
  scene.add(shadow);
  camera.position
    .set(...(slots === bikeWheels ? [-1, 0.22, 0.325] : [1, 1.3, 1.08]))
    .normalize()
    .multiplyScalar(span * 3);
  camera.far = Math.max(100, span * 10);
  const orbit = new OrbitControls(camera, canvas);
  orbit.enableZoom = orbit.enablePan = false;
  orbit.maxPolarAngle = Math.PI * 0.455;
  orbit.minPolarAngle = 0.15;
  orbit.rotateSpeed = 0.64;
  orbit.update();
  orbit.addEventListener('change', draw);
  return {
    render(renderer, w, h) {
      const side = slots === bikeWheels ? bikeSize(w, h) : vehicleSize(w, h);
      camera.left = (-span * w) / (2 * side);
      camera.right = -camera.left;
      camera.top = (span * h) / (2 * side);
      camera.bottom = -camera.top;
      camera.updateProjectionMatrix();
      renderer.autoClear = true;
      renderer.render(scene, camera);
      const points = {};
      for (const [k, pt] of Object.entries(anchors)) {
        const p = pt.clone().project(camera);
        // A dashed lead identifies a tyre behind the bodywork.
        const far = slots !== bikeWheels && camera.position.x * pt.x < 0;
        points[k] = [((1 + p.x) * w) / 2, ((1 - p.y) * h) / 2, far];
      }
      // Follow the visible crankcase. Interpolate across the engine when
      // rotating past either end of the bike to avoid a sudden side flip.
      if (engine) {
        const side = camera.position.x / camera.position.length();
        parts.power.lerpVectors(engine[0], engine[1], (1 + side) / 2);
      }
      const projected = {};
      for (const [key, pt] of Object.entries(parts)) {
        const p = pt.clone().project(camera);
        projected[key] = [((1 + p.x) * w) / 2, ((1 - p.y) * h) / 2];
      }
      position(points, w, h, projected);
    },
    dispose() {
      orbit.dispose();
      for (const mat of owned.values()) mat.dispose();
      shadow.geometry.dispose();
      shadow.material.dispose();
    },
  };
}
