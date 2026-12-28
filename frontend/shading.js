import { rigUniforms, rigShadows } from './vehicles.js';
export const vertexShader = `
uniform float floorY;
attribute vec4 color;
attribute float _sun;
varying vec3 pos, norm;
varying vec2 lighting;
void main(){
 vec4 p=modelMatrix*vec4(position,1.);
 pos=p.xyz-vec3(0.,floorY,0.);
 norm=normalize(mat3(modelMatrix)*normal);
 lighting=vec2(color.r,_sun);
 gl_Position=projectionMatrix*viewMatrix*p;
}`;
export const fragmentShader = `
varying vec3 pos, norm;
varying vec2 lighting;
uniform vec3 paint;
uniform vec3 litGlass;
uniform vec3 tint[ZONE_COUNT];
uniform float opacity, gloss, grain, kind, movement, flightId;
uniform vec4 vehicle;
${rigUniforms}
uniform vec3 sky;
uniform vec4 atlasUV;
uniform float atlasEdge;
uniform float power[ZONE_COUNT];
uniform sampler2D atlas;
float hash(vec2 p) {
 vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
 p3+=dot(p3,p3.yzx+19.19);
 return fract((p3.x+p3.y)*p3.z);
}
float fb(vec2 p) {
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float spot(vec3 d,vec3 N, float r) {
 float d2=dot(d,d);
 float a=max(0.,1.-d2/(r*r));float co=max(0.,dot(d,N)*inversesqrt(d2+.004));
 return a*a*(.29+.8*co)/(.53+d2*.65);
}
float rect(vec2 q,vec2 b){vec2 d=abs(q)-b;return length(max(d,0.))+min(max(d.x,d.y),0.);}
void main(){
 vec3 n=normalize(norm)*(gl_FrontFacing?1.:-1.);
 vec3 v=vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]);
 vec3 s=normalize(vec3(-.58,1.,-.32));
 float up=clamp(n.y,0.,1.);
 float ao=clamp((lighting.r-.20)*1.25,.16,1.);
 float sun=lighting.g;
 float day=sky.x,dusk=sky.y,night=sky.z;
 bool flatLand=up>.98 && pos.y<.0131 && pos.y>-.171 && pos.z<atlasEdge && kind<.5;
 if(flatLand){
   vec2 uv=(pos.xz+atlasUV.xy)*atlasUV.zw;
   vec2 b=texture2D(atlas,uv).rg;
   ao=b.r;sun=b.g;
 }
 vec3 base=paint;
 vec2 uv=pos.xz+vec2(.25*pos.y,pos.y);
 if(grain==1.){
   float rings=fb(vec2(uv.x*4.,uv.y*96.+fb(uv*5.)*2.));
   base*=vec3(1.29,.965,.8)*(.68+.47*rings+.18*fb(uv*vec2(13,207)));
 }else if(grain==2.){
   base*=vec3(.91,.99,1.02)*(.66+.43*fb(uv*25.)+.27*fb(uv*89.));
 }else if(grain==3.){
   float stripe=fb(uv*4.+fb(uv*vec2(11.,5.)));
   base*=vec3(1.,.964,.94)*(.97-.19*pow(1.-abs(stripe-.5),15.));
 }else if(grain==4.){
   base*=vec3(.99,1.11,.88)*(.42+.59*fb(uv*16.)+.57*fb(uv*243.));
 }else if(grain==8.){
   base*=.93+.13*fb(uv*vec2(161,206));
   sun=.66+.34*sun;ao=.22+.78*ao;
 }else if(grain==9.){
   base*=.865+.235*fb(uv*68.);
 }else if(grain==5.){
   base*=vec3(1.06,1.1,.85);
   sun=mix(sun,1.,.35);
   ao=max(.56,ao);
 }else if(grain==6.){
   base*=.84+.28*fb(uv*vec2(7,96.));
 }
 if(grain==7.){
  ao=.88+.12*ao; sun=.86+.14*sun;
  base*=vec3(1.45,1.26,1.18)*(.87+.24*fb(uv*55.));
 }
 #ifdef WARM_WOOD
 if(grain==1.)base*=vec3(1.11,1.025,.99);
 #endif
 float co=max(dot(n,s),0.);
 if(grain==5.)co=max(co,.38*abs(dot(n,s))+.15);
 float diffuse=sun*co;
 float amb=.76+.10*n.y+.09*n.x+.04*n.z;
 float lamps=0.; vec3 fixtureLight=vec3(0.);
 /* LIGHTS */
 vec3 ambient=day*vec3(.91,.88,.86)+dusk*vec3(.37,.30,.34)+night*vec3(.074,.116,.197);
 vec3 sundye=day*vec3(.94,.798,.585)+dusk*vec3(.72,.387,.166)+night*vec3(.069,.115,.211);
 vec3 light=ambient*amb+sundye*diffuse;
 light+=fixtureLight*(.84+night*.71+dusk*.43);
 vec3 reflected=vec3(0.);
 ${rigShadows}
 #if defined(VEHICLE) && !defined(VEHICLE_LIGHTS)
 if((kind<.5 || kind==4.) && pos.y<.71){
   vec2 a=pos.xz-vehicle.xy;
   vec2 b=vec2(a.x*vehicle.w-a.y*vehicle.z,dot(a,vehicle.zw));
   #ifndef RIG_COUNT
   if(up>.98 && pos.y<-.118){
    float d=rect(b-vec2(0,.8),vec2(.425,1.1));
    float soft=rect(b-vec2(.22*vehicle.w-.125*vehicle.z,.8+.22*vehicle.z+.125*vehicle.w),vec2(.484,1.24));
    float shadow=(1.-smoothstep(-.06,.145,soft))*(day*.31+dusk*.24+night*.14);
    light*=1.-shadow;
    ao*=.40+.60*smoothstep(-.1,.29,d);
    ao*=.60+.40*smoothstep(.001,.098,length(vec2(abs(b.x)-.46,abs(b.y-.797)-.797)));
   }
   #endif
   if(b.y>2.07){
    float spread=.11+.22*(b.y-2.);
    float beam=1.-smoothstep(.01,spread,abs(abs(b.x)-.324));
    light+=vec3(1.52,1.6,1.62)*beam*movement*(1.-.8*day)*(1.-smoothstep(2.1,4.07,b.y));
   }
   if(b.y<-.43)light+=vec3(.92,.02,.01)*(1.-.82*day)*movement*(1.-smoothstep(.10,.69,length(vec2(abs(b.x)-.33,b.y+.4))));
 }
 #endif
 vec3 c=base*light*(.048+.952*pow(ao,1.34));
 c+=litGlass;
 float fres=pow(1.-clamp(dot(n,v),0.,1.),4.);
 if(gloss>.03){
   vec3 refl=reflect(-v,n);
   float env=smoothstep(-.15,.8,refl.y);
   float key=pow(max(dot(refl,s),0.),22.);
   float band=smoothstep(.36,.39,refl.y)*(1.-smoothstep(.53,.57,refl.y));
   reflected=vec3(.75,.84,.94)*(env*.20+band*.16+.35*fres)+key*vec3(1.,.91,.83);
   if(gloss>.30){
    float bounce=smoothstep(.03,.38,refl.y);
    float belt=smoothstep(-.09,.0,refl.y)*(1.-smoothstep(.0,.13,refl.y));
    reflected+=vec3(.29,.27,.23)*belt+.15*pow(abs(refl.z),9.)*vec3(.81,.86,.94);
    if(gloss>.75)c*=.50+.37*bounce+.12*n.y+.085*fb(uv*76.);
   }
   c+=reflected*gloss*ao*(day*.92+dusk*.54+night*.18+.38*lamps);
 }
 #ifdef VEHICLE_LIGHTS
 if(kind==2.)c+=vec3(1.9,1.75,1.54);
 if(kind==3.)c=vec3(1.85,.012,.003);
 #elif defined(VEHICLE)
 if(kind==2.)c+=movement*vec3(1.3,1.45,1.55);
 if(kind==3.)c+=movement*vec3(1.,.017,.004);
 #endif
 #if defined(VEHICLE) || defined(RIG_COUNT)
 if(kind==1. && pos.y<.15)c*=.68+.32*smoothstep(-.15,.15,pos.y);
 #endif
 c=c/(1.+max(c-.68,vec3(0.))*.77);
 gl_FragColor=vec4(c,opacity);
 #include <colorspace_fragment>
}`;
