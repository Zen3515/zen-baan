import * as T from 'three';

// Render the lower storey with the same projection as the upper one. The samples
// are premultiplied throughout both blur passes to keep the silhouette clean.
const fullscreen = `
varying vec2 coord;
void main(){
 coord=uv;
 gl_Position=vec4(position.xy,0.,1.);
}`;
const gaussian = `
varying vec2 coord;
uniform vec2 delta;
uniform sampler2D inputMap;
uniform vec2 pairs[18];
uniform int taps;
void main(){
 vec4 sum=texture2D(inputMap,coord);
 float scale=1.;
 for(int i=0;i<18;i++){
  if(i>=taps)break;
  vec2 off=delta*pairs[i].x;
  float weight=pairs[i].y;
  sum+=(texture2D(inputMap,coord-off)+texture2D(inputMap,coord+off))*weight;
  scale+=2.*weight;
 }
 gl_FragColor=sum/scale;
}`;
const composite = `
varying vec2 coord;
uniform sampler2D inputMap;
uniform vec3 sky;
uniform vec2 screen;
void main(){
 vec4 c=texture2D(inputMap,coord);
 vec3 color=c.rgb/max(c.a,.001);
 float luma=dot(color,vec3(.2126,.7152,.0722));
 color=mix(color,vec3(luma),.13);
 vec2 edge=min(coord,1.-coord)*screen;
 float veil=mix(.60,.69,sky.z);
 vec2 fe=smoothstep(vec2(0.),vec2(min(120.,screen.x*.12),min(130.,screen.y*.158)),edge);
 veil*=fe.x*fe.y;
 gl_FragColor=vec4(color,veil*c.a);
 #include <colorspace_fragment>
 gl_FragColor.rgb*=gl_FragColor.a;
}`;

export function lowerBackdrop(renderer, ground, camera, sky) {
  const cam = new T.Camera();
  const geometry = new T.PlaneGeometry(2, 2);
  const image = { value: null },
    delta = { value: new T.Vector2() },
    screen = { value: new T.Vector2() };
  const taps = { value: 0 },
    pairs = { value: Array.from({ length: 18 }, () => new T.Vector2()) };
  // Adjacent texel pairs are integrated with bilinear reads. Change weights, never
  // skip texels at wider blur radii. Sigma is specified in CSS pixels.
  function weights(sigma) {
    const f = (i) => Math.exp(-0.5 * (i / sigma) ** 2);
    taps.value = Math.min(18, Math.ceil(1.55 * sigma));
    for (let i = 0; i < taps.value; i++) {
      const a = 1 + i * 2,
        b = a + 1,
        p = f(a),
        q = f(b);
      pairs.value[i].set(a + q / (p + q), p + q);
    }
  }
  function pass(fragmentShader) {
    const mesh = new T.Mesh(
      geometry,
      new T.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        vertexShader: fullscreen,
        fragmentShader,
        uniforms: { inputMap: image, delta, screen, sky, pairs, taps },
      }),
    );
    mesh.frustumCulled = false;
    return mesh;
  }
  const blur = pass(gaussian),
    compositePass = pass(composite);
  let raw = null,
    alongX = null,
    soft = null,
    oldView = '',
    oldRadius = -1;
  function reset() {
    for (const r of [raw, alongX, soft]) r?.dispose();
    raw = alongX = soft = null;
    oldView = '';
    oldRadius = -1;
  }
  function draw(radius, lightKey) {
    renderer.getSize(screen.value);
    const { x: w, y: h } = screen.value;
    const factor = Math.min(0.52, 850 / w, 720 / h);
    const W = Math.max(1, Math.round(w * factor)),
      H = Math.max(1, Math.round(h * factor));
    if (raw && (raw.width !== W || raw.height !== H)) reset();
    if (!raw) {
      raw = new T.WebGLRenderTarget(W, H);
      alongX = new T.WebGLRenderTarget(W, H, { depthBuffer: false });
      soft = new T.WebGLRenderTarget(W, H, { depthBuffer: false });
    }
    const key = [
      ...camera.position.toArray(),
      ...camera.quaternion.toArray(),
      ...camera.projectionMatrix.elements,
      ...lightKey,
    ].join('|');
    if (oldView !== key) {
      renderer.setRenderTarget(raw);
      renderer.render(ground, camera);
      oldView = key;
      oldRadius = -1;
    }
    if (oldRadius !== radius) {
      image.value = raw.texture;
      weights((radius * W) / w);
      delta.value.set(1 / W, 0);
      renderer.setRenderTarget(alongX);
      renderer.render(blur, cam);
      image.value = alongX.texture;
      weights((radius * H) / h);
      delta.value.set(0, 1 / H);
      renderer.setRenderTarget(soft);
      renderer.render(blur, cam);
      oldRadius = radius;
    }
    image.value = soft.texture;
    renderer.setRenderTarget(null);
    renderer.render(compositePass, cam);
  }
  return {
    draw,
    dispose() {
      reset();
      geometry.dispose();
      blur.material.dispose();
      compositePass.material.dispose();
    },
  };
}
