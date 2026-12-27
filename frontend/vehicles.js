import * as T from 'three';

// One small, depth-tested glow texture shared by the lenses in this scene.
function glowMap() {
  const size = 64,
    data = new Uint8Array(size * size * 4).fill(255);
  for (let i = 0; i < size * size; i++) {
    const x = (((i % size) + 0.5) * 2) / size - 1;
    const y = ((Math.floor(i / size) + 0.5) * 2) / size - 1;
    const r = x * x + y * y;
    data[4 * i + 3] = Math.round(255 * (0.59 * Math.exp(-23 * r) + 0.41 * Math.exp(-5.8 * r)));
  }
  const map = new T.DataTexture(data, size, size);
  map.magFilter = map.minFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}

// Baked lighting normally replaces GLB materials. Keep the animated "Away"
// weight and the contact shadow in sync even when only sampling a single frame.
export function vehicleRigs(root) {
  const parts = new Map(),
    lamps = new Map(),
    rigs = [];
  let map;
  root.traverse((node) => {
    const { vehicle, wheelbase, footprint } = node.userData;
    if (
      vehicle !== true ||
      !Number.isFinite(wheelbase) ||
      !Array.isArray(footprint) ||
      footprint.length !== 2 ||
      !footprint.every((n) => Number.isFinite(n) && n > 0)
    )
      return;
    const rig = {
      node,
      index: rigs.length,
      origin: new T.Vector4(),
      shape: new T.Vector4(footprint[0], footprint[1], wheelbase * 0.5, 1),
      alpha: { value: 1 },
      occluders: [],
      lights: [],
      // Intensity, half the lamp spacing, front and rear positions along local +Z.
      beams: new T.Vector4(0, 0, 0, 0),
    };
    node.traverse((part) => {
      if (!part.isMesh) return;
      const off = part.morphTargetDictionary?.LampOff;
      const { vehicleLight, anchors } = part.userData;
      if (off !== undefined && (vehicleLight === 'head' || vehicleLight === 'tail')) {
        const head = vehicleLight === 'head';
        const lamp = { mesh: part, weight: off, kind: head ? 2 : 3, alpha: { value: 0 } };
        rig.lights.push(lamp);
        lamps.set(part, lamp);
        parts.set(part, rig);
        if (
          Array.isArray(anchors) &&
          anchors.length > 0 &&
          anchors.length <= 2 &&
          anchors.every(
            (a) =>
              Array.isArray(a) &&
              a.length === 3 &&
              a.every((n) => Number.isFinite(n) && Math.abs(n) < 20),
          )
        ) {
          if (head) {
            rig.beams.y = Math.abs(anchors[0][0]);
            rig.beams.z = anchors[0][2];
          } else rig.beams.w = anchors[0][2];
          lamp.glow = new T.SpriteMaterial({
            map: (map ??= glowMap()),
            color: head ? 0xfff3dd : 0xff2412,
            opacity: 0,
            blending: T.AdditiveBlending,
            depthWrite: false,
            toneMapped: false,
          });
          for (const anchor of anchors) {
            const glow = new T.Sprite(lamp.glow);
            glow.position.fromArray(anchor);
            glow.position.z += head ? 0.02 : -0.02;
            glow.scale.setScalar((head ? 0.59 : 0.48) * (anchors.length === 1 ? 0.87 : 1));
            glow.layers.enable(2);
            glow.renderOrder = 3;
            glow.raycast = () => {};
            part.add(glow);
          }
        }
        return;
      }
      const weight = part.morphTargetDictionary?.Away;
      if (weight === undefined) return;
      parts.set(part, rig);
      rig.mesh = part;
      rig.weight = weight;
    });
    if (rig.mesh) rigs.push(rig);
  });
  const direction = new T.Vector3();
  return {
    parts,
    lamps,
    defines: rigs.length
      ? { RIG_COUNT: rigs.length, ...(lamps.size ? { VEHICLE_LIGHTS: 1 } : {}) }
      : {},
    uniforms: rigs.length
      ? {
          ...(lamps.size ? { rigLamps: { value: rigs.map((r) => r.beams) } } : {}),
          rigOrigins: { value: rigs.map((r) => r.origin) },
          rigShapes: { value: rigs.map((r) => r.shape) },
        }
      : {},
    // Render only the nearest surface during the fade. Without this pass the
    // far-side wheels show through the doors. Reuse the original vertex buffers.
    prepareFade(vertexShader) {
      if (!parts.size) return;
      const depth = new T.ShaderMaterial({
        vertexShader,
        fragmentShader: 'void main(){gl_FragColor=vec4(0.);}',
        colorWrite: false,
        depthWrite: true,
        transparent: true,
        side: T.DoubleSide,
        uniforms: { kind: { value: 1 }, floorY: { value: 0 } },
      });
      depth.forceSinglePass = true;
      for (const [mesh, rig] of parts) {
        const mask = new T.Mesh(mesh.geometry, depth);
        mask.visible = false;
        mask.renderOrder = -1;
        mask.raycast = () => {};
        rig.occluders.push(mask);
        mesh.add(mask);
      }
    },
    update(sky) {
      for (const r of rigs) {
        const { node } = r;
        const value = 1 - r.mesh.morphTargetInfluences[r.weight];
        r.shape.w = r.alpha.value = T.MathUtils.clamp(value, 0, 1);
        node.visible = value > 0.0001;
        r.beams.x = 0;
        for (const lamp of r.lights) {
          const strength = T.MathUtils.clamp(
            1 - lamp.mesh.morphTargetInfluences[lamp.weight],
            0,
            r.alpha.value,
          );
          lamp.alpha.value = strength;
          lamp.mesh.visible = strength > 0.0001;
          if (lamp.glow)
            lamp.glow.opacity = strength * (0.32 + 0.43 * (sky?.y ?? 0) + 0.57 * (sky?.z ?? 0));
          if (lamp.kind === 2 && r.beams.z > r.beams.w) r.beams.x = strength;
        }
        for (const mask of r.occluders) mask.visible = value > 0.0001 && value < 0.9999;
        direction.set(0, 0, 1).applyQuaternion(node.quaternion);
        r.origin.set(node.position.x, node.position.z, direction.x, direction.z);
      }
    },
  };
}

// Center each footprint along the wheelbase. Keep the array size constant per model.
export const rigUniforms = `
#ifdef RIG_COUNT
uniform vec4 rigOrigins[RIG_COUNT], rigShapes[RIG_COUNT];
#ifdef VEHICLE_LIGHTS
uniform vec4 rigLamps[RIG_COUNT];
#endif
#endif
`;
export const rigShadows = `
#ifdef RIG_COUNT
if ((kind<.5 || kind==4.) && up>.98 && pos.y<-.118) {
  for (int i=0; i<RIG_COUNT; i++){
    vec4 o=rigOrigins[i], box=rigShapes[i];
    vec2 a=pos.xz-o.xy;
    if(box.w<.001 || dot(a,a)>25.)continue;
    vec2 axis=vec2(a.x*o.w-a.y*o.z,dot(a,o.zw));
    #ifdef VEHICLE_LIGHTS
    vec4 bulbs=rigLamps[i];
    if (bulbs.x>.001) {
      // Soft-edged light on existing paving, tightly bound to the moving lenses.
      float x=abs(axis.x)-bulbs.y;
      float z=axis.y-bulbs.z;
      float gain=bulbs.x*(.12*day+.72*dusk+night);
      if(z>0. && z<2.55) {
        float beam=1.-smoothstep(.01,.16+.29*z,abs(x));
        beam*=smoothstep(0.,.40,z)*(1.-smoothstep(.37,2.55,z));
        light+=vec3(2.12,1.99,1.75)*gain*beam;
      }
      float rear=bulbs.w-axis.y;
      if(rear>0. && rear<.94){
        float pool=1.-smoothstep(.01,.83,length(vec2(1.5*x,rear)));
        light+=vec3(1.72,.026,.013)*gain*pool*smoothstep(0.,.13,rear);
      }
    }
    #endif
    if(dot(a,a)>9.)continue;
    vec2 b=axis-vec2(0.,box.z);
    float w=box.x;
    float d=rect(b,box.xy*vec2(.84,.87));
    vec2 offset=vec2(.21*o.w-.115*o.z,.21*o.z+.115*o.w)*min(1.,w*2.5);
    float soft=rect(b-offset,box.xy*.97);
    light*=1.-(1.-smoothstep(-.05,.158,soft))*(day*.32+dusk*.24+night*.14)*box.w;
    ao*=mix(1.,.39+.61*smoothstep(-.08,.24,d),box.w);
    vec2 wheels=abs(b)-vec2(w>.25?w*.93:0.,box.z);
    ao*=mix(1.,.50+.50*smoothstep(.001,.106,length(wheels)),box.w);
  }
}
#endif
`;
