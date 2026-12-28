/* Three.js
The MIT License

Copyright © 2010-2025 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
*/
import{A as Re,B as Pe,C as st,D as ot,E as at,F as Fe,G as ne,H as we,I as ye,J as nt,K as rt,L as lt,M as ct,N as ht,O as K,P as dt,Q as pt,R as He,a as pe,b as ue,c as Ge,d as $e,e as Ze,f as X,g as Xe,h as Oe,i as Ye,j as me,k as Ke,l as fe,m as Y,n as V,o as B,p as ge,q as H,r as be,s as ve,t as Qe,u as $,v as Je,w as et,x as tt,y as it,z as xe}from"./chunk-C57PWKQZ.js";var re={tower_fan:"Tower fan",tower_swing:"Swing",purifier:"Purifier"},Rt=(m,e)=>m+"."+e,ut=m=>m==="on"?!0:m==="off"?!1:null,ke=class{constructor(e){this.card=e,this.local=new Map,this.pending=new Map}clear(){for(let e of this.pending.values())clearTimeout(e.timer);this.pending.clear(),this.local.clear()}read(e,t){let i=this.card,s=i.cfg.devices[e]||{},o=t==="tower_swing",n=s[t]||(o?s.tower_fan:null),a=o&&!s.tower_swing&&!!n,r=n?i.ha.states[n]:null,c=!!r&&r.entity_id===n&&ut(r.state)!==null,l=Rt(e,t),h=!n,f=h?this.local.get(l)===!0:c?a?n.startsWith("fan.")&&typeof r.attributes?.oscillating=="boolean"?r.attributes.oscillating:null:ut(r.state):null,u=o?this.read(e,"tower_fan"):null,d=this.pending.has(l),p=o&&(u.busy||u.on!==!0||!s.tower_fan&&s.tower_swing),g=a&&c&&f===null;return{id:n,key:l,native:a,local:h,on:f,disabled:!!(d||p||f===null),busy:d,label:d?"Waiting":g?"Link":f===null?"N/A":p?"Idle":f?"On":"Off",missing:g,blocked:p}}refresh(){for(let[e,t]of this.pending){let{on:i,id:s}=this.read(t.room,t.kind);(s!==t.id||i===t.target||i===null)&&(clearTimeout(t.timer),this.pending.delete(e))}}setVisuals(e){for(let t of this.card.home.floors)for(let i of t.rooms)if(i.air_devices){let s=this.read(i.id,"tower_fan").on===!0,o=(a,r)=>{e[":device:"+i.id+":"+a]=r};o("tower_fan",s);let n=this.read(i.id,"tower_swing");o("tower_swing",s&&!n.blocked&&n.on===!0),o("purifier",this.read(i.id,"purifier").on===!0)}}async toggle(e,t){let i=this.card;if(!Object.hasOwn(re,t)||!i.floor?.rooms.some(u=>u.id===e&&u.air_devices))return;let{id:s,key:o,native:n,on:a,disabled:r,local:c}=this.read(e,t);if(r)return;let l=!a;if(c){this.local.set(o,l),i.sync(),i.notice(re[t]+" preview only. Link it in Devices.",1800);return}if(!/^(fan|switch)\.[a-z0-9_]+$/.test(s))return;let h={id:s,room:e,kind:t,target:l},f=u=>{this.pending.get(o)===h&&(clearTimeout(h.timer),this.pending.delete(o),i.sync(),i.notice(re[t]+u))};this.pending.set(o,h),h.timer=setTimeout(()=>f(" did not report a change."),7e3),i.sync();try{n?await i.ha.callService("fan","oscillate",{entity_id:s,oscillating:l}):await i.ha.callService(s.split(".")[0],l?"turn_on":"turn_off",{entity_id:s})}catch{f(" could not be changed.")}}paint(e){let{roomId:t,air:i}=e.item,s=this.read(t,i),o=re[i],n=s.missing?"Link the swing switch in Devices":s.blocked?"Turn on the tower fan first":s.label==="N/A"?"Unavailable":s.label,a=o+" \xB7 "+n+(s.local?" \xB7 Preview only":"");for(let r of[e.btn,e.docked?.btn,e.footer])r&&(r.dataset.air=i,s.local&&(r.dataset.preview="true"),r.disabled=s.disabled,r.setAttribute("aria-label",a),r.setAttribute("aria-busy",String(s.busy)),r.title=a,s.on===null?(r.removeAttribute("role"),r.removeAttribute("aria-checked")):(r.setAttribute("role","switch"),r.setAttribute("aria-checked",String(s.on&&!s.blocked))),r===e.footer?r.lastChild.textContent=o+" \xB7 "+s.label:r.querySelector(".reading").textContent=s.label)}};var Ce=class{constructor(e){this.card=e,this.pending=new Map,this.preview=new Map}clear(){for(let{timer:e}of this.pending.values())clearTimeout(e);this.pending.clear(),this.preview.clear()}refresh(){for(let[e,t]of this.pending){let i=this.card.ha.states[e]?.state;(i===t.target||!["on","off"].includes(i))&&(clearTimeout(t.timer),this.pending.delete(e))}}async toggle(e){let t=this.card;if(!t.floor?.rooms.some(c=>c.id===e&&c.water_pump===!0))return;let i=t.cfg.devices[e]?.water_pump;if(!i){this.preview.set(e,!this.preview.get(e)),t.sync(),t.notice("Pump preview only. Link this room\u2019s switch in Devices.",2e3);return}let s=t.ha.states[i];if(!/^switch\.[a-z0-9_]+$/.test(i)||s?.entity_id!==i||!["on","off"].includes(s.state)||this.pending.has(i))return;let o=s.state==="on"?"off":"on",n=(t.floor.short_name||t.floor.name)+" pump",a={target:o},r=c=>{this.pending.get(i)===a&&(clearTimeout(a.timer),this.pending.delete(i),t.sync(),t.notice(n+c))};this.pending.set(i,a),a.timer=setTimeout(()=>r(" did not report a change."),7e3),t.sync();try{await t.ha.callService("switch","turn_"+o,{entity_id:i})}catch{r(" could not be switched.")}}paint(e){let{pump:t,entity:i,location:s}=e.item,o=i?this.card.ha.states[i]:null,n=i?o?.entity_id===i?o.state:null:this.preview.get(t)?"on":"off",a=this.pending.has(i),r=n==="on"||n==="off",c=a?"Waiting":r?n==="on"?"On":"Off":"Unavailable",l=s+" \xB7 Water pump \xB7 "+c+(i?"":" \xB7 Preview only");for(let h of[e.btn,e.docked?.btn,e.footer])h&&(h.dataset.pump=t,i||(h.dataset.preview="true"),h.disabled=a||!r,h.setAttribute("aria-busy",String(a)),h.setAttribute("aria-label",l),h.title=l,r?(h.setAttribute("role","switch"),h.setAttribute("aria-checked",String(n==="on"))):(h.removeAttribute("role"),h.removeAttribute("aria-checked")),h===e.footer?h.lastChild.textContent="Water pump \xB7 "+c:h.querySelector(".reading").textContent=r?c:"N/A")}};var Me=class{constructor(e){this.card=e,this.lights=new Map}clear(){clearTimeout(this.gate?.timer),this.gate=null;for(let e of this.lights.values())clearTimeout(e.timer);this.lights.clear()}gateReady(e){let t=this.card.ha.states;return!this.gate&&!!e.gate_switch&&K(e,t[e.entity])!=null&&["on","off"].includes(t[e.gate_switch]?.state)}gatePosition(e){return!this.gate||this.gate.sensorOnly?e:(this.gate.target===e&&(clearTimeout(this.gate.timer),this.gate=null),this.gate?.target??e)}async commandGate(e){if(!this.gateReady(e))return;let t=this.card,i=K(e,t.ha.states[e.entity]),s=ye(e)?{sensorOnly:!0}:{target:1-i},o=n=>{this.gate===s&&(clearTimeout(s.timer),this.gate=null,t.sync(),t.notice(n))};this.gate=s,s.sensorOnly||(s.timer=setTimeout(()=>o("Gate position unconfirmed. Check the gate sensor."),we(e)*1e3)),t.sync();try{await t.ha.callService("switch","toggle",{entity_id:e.gate_switch}),s.sensorOnly&&this.gate===s&&(this.gate=null,t.sync())}catch{o("Gate command failed. Check the switch.")}}level(e){let t=et("light",this.card.ha.states[e]),i=this.lights.get(e);return i&&(t==null||+(t>0)===i.target)&&(clearTimeout(i.timer),this.lights.delete(e)),this.lights.get(e)?.target??t}async changeLight(e,t){if(this.lights.has(e))return;let i=this.card,s=it(i.ha.states[e]);if(!s||s[2].entity_id!==e)return;let o=s[1]==="turn_on"?1:0;if(t!=null&&o!==t)return;let n={target:o},a=r=>{this.lights.get(e)===n&&(clearTimeout(n.timer),this.lights.delete(e),i.sync(),i.notice(r+" "+e))};this.lights.set(e,n),n.timer=setTimeout(()=>a("Waiting for state timed out for"),6e3),i.sync();try{await i.ha.callService(...s)}catch{a("Unable to change")}}};function mt(m,e,t){let i=e?.attributes||{},s=String(i.effect??"").trim().toLowerCase().replace(/[\s_-]+/g,""),o=["","off","none","static","staticcolor","staticcolour","fixed","solid","solidcolor","solidcolour","default","normal","noeffect","disabled","steady","0"];if("effect"in i?!o.includes(s):t)return-1;if(Array.isArray(i.rgb_color)&&i.rgb_color.length===3&&i.rgb_color.every(n=>Number.isFinite(n)&&n>=0&&n<=255))return i.rgb_color.reduce((n,a)=>n*256+Math.round(a),0);if(Array.isArray(i.hs_color)&&i.hs_color.length===2&&i.hs_color.every(Number.isFinite)){let[n,a]=i.hs_color;if(n>=0&&n<=360&&a>=0&&a<=100)return[5,3,1].reduce((r,c)=>{let l=(c+n/60)%6,h=1-a/100*Math.max(0,Math.min(l,4-l,1));return r*256+Math.round(255*h)},0)}return/^#[a-f0-9]{6}$/i.test(m.color)?parseInt(m.color.slice(1),16):16742336}var Pt={power:["voltage","rpm","fuel_rate"],controls:["gear","throttle","speed"],air:["intake","coolant"],rear:["rear_temp","rear_battery"],front:["front_temp","front_battery"]},ft={voltage:"12 V",rpm:"Engine",fuel_rate:"Fuel rate",intake:"Intake",coolant:"Water",front_temp:"Tyre",rear_temp:"Tyre",front_battery:"TPMS",rear_battery:"TPMS"};function gt(m,e,t,i){let s=[];for(let[a,r]of Object.entries(Pt)){let c=i[a],l=r.map(u=>t.find(d=>d.key===u)).filter(Boolean);if(!c&&!l.length)continue;let h=document.createElement("div");h.className="bike-group",h.dataset.part=a;let f=c?.wire;f||(f=document.createElementNS("http://www.w3.org/2000/svg","g"),f.innerHTML='<path/><circle r="3.6"/>',e.append(f)),c&&h.append(c.tag);for(let{key:u,button:d}of l)ft[u]&&(d.firstChild.textContent=ft[u]),h.append(d);m.append(h),s.push({key:a,block:h,wire:f,buttons:l,wheel:c})}function o(){for(let{block:a,wire:r,buttons:c,wheel:l}of s)a.hidden=!l&&c.every(h=>h.button.hidden),r.style.display=a.hidden?"none":""}function n(a,r,c,l){let{front:h,rear:f}=a;if(!h||!f)return;let u=fe(r,c),d=r/2,p=Math.min(r*.32,Math.max(146,c*.36)),g=c/2-u*.32,v=Math.max(4,(g-(c<460?85:r<541?124:106))*.48),x=c-v,C=h[0]<f[0]?-1:1,S=Math.min(r*.283,Math.max(72,u*.301)),T={power:-p,controls:0,air:p,front:C*S,rear:-C*S};for(let{key:_,block:A,wire:L}of s){let j=_==="front"||_==="rear",N=d+T[_],U=j?x:v;A.style.left=N+"px",A.style.top=U+"px",A.classList.toggle("lower",j);let b=_==="power"?.29:_==="air"?.68:.64,[w,k]=a[_]||l?.[_]||[f[0]+(h[0]-f[0])*b,f[1]+(h[1]-f[1])*b-u*(_==="controls"?.29:.155)];L.firstChild.setAttribute("d","M"+N+" "+(U+(j?-10:10))+" L"+w+" "+k),L.lastChild.setAttribute("cx",w),L.lastChild.setAttribute("cy",k)}}return{place:n,sync:o}}var Ft={roof:"m2 10 10-7 10 7M5 10v10h14V10M8 15h8m-4-3v6",panels:"M5 4h14l3 12H2L5 4Zm5 0L9 16m5-12 1 12M4 10h16M12 16v4m-5 0h10",fit:"M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5M8 12l4-3 4 3v4H8Z",cctv:"M3 5h12v14H3z M15 10l6-4v12l-6-4 M6 8h2",heat:"M6 20c-4-6 4-7 0-14m6 13c-5-7 5-8 0-17m6 18c-4-6 4-7 0-14",tv:"M3 5h18v13H3z M8 21h8 M12 18v3",appliances:"M3 4h7v7H3z M14 4h7v7h-7z M3 15h7v6H3z M14 15h7v6h-7z",locate:"M12 2v4m0 12v4M2 12h4m12 0h4 M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0 M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0",washer:"M4 2h16v20H4zM4 7h16M7 4.5h1m7 0h2 M17 14a5 5 0 1 1-10 0 5 5 0 1 1 10 0M7 14q2-2 5 0t5 0",dishwasher:"M3 3h18v18H3z M3 8h18 M6 5.5h.5m9 0h2M6 17h12M7 11l2 6m2-6 2 6m2-6 2 6",induction:"M2 2h20v20H2z M9 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M10 15a2.7 2.7 0 1 1-5.4 0 2.7 2.7 0 1 1 5.4 0 M20 11a4 4 0 1 1-8 0 4 4 0 1 1 8 0",stove:"M3 3h18v18H3z M10 8a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M18 8a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M10 16a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M18 16a2 2 0 1 1-4 0 2 2 0 1 1 4 0",tyre:"M6 3a13 13 0 0 0 0 17h12a13 13 0 0 0 0-17 M12 7v5m0 3v.4 M7 20v1m5-1v1m5-1v1",climate:"M12 2v20M9 4l3 3 3-3M9 20l3-3 3 3M3.3 7l17.4 10M3.3 17 20.7 7M3.5 10.5l4-1.2-1-4.1M20.5 13.5l-4 1.2 1 4.1M6.5 18.8l1-4.1-4-1.2M17.5 5.2l-1 4.1 4 1.2",sensor:"M3 12h4l3-8 4 16 3-8h4",tower_fan:"M9 19V5a3 3 0 0 1 6 0v14M6 21h12M12 6v8M12 17v.1",tower_swing:"M12 4v12M3 11h4m-4 0v4m0-4q9 11 18 0m0 0v4m0-4h-4 M6 19q6 4 12 0",purifier:"M5 8h14v13H5z M5 12h14 M9 16h.1M12 16h.1M15 16h.1 M8 5c-2-2 1-2 0-4M12 5c-2-2 1-2 0-4M16 5c-2-2 1-2 0-4",pump:"M12 2C9 6 5 10 5 14a7 7 0 0 0 14 0c0-4-4-8-7-12Z M8.5 14a3.5 3.5 0 0 0 3.5 3.5",power:"M12 3v9M7 5.5a8 8 0 1 0 10 0",steps:"m3 7 5 5-5 5m7-10 5 5-5 5m7-10 5 5-5 5",house:"M3 8.5 12 3l9 5.5-9 5.4z M3 8.5v7l9 5.5 9-5.5v-7 M12 14v7 M7.5 11.2V6l4.5-2.8L16.5 6v5.2",settings:"M4 6h6m4 0h6M4 12h11m4 0h1M4 18h3m4 0h9 M14 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0M19 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0M11 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0",sun:"M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0 M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5",night:"M21 14a9 9 0 0 1-11-11A9.1 9.1 0 1 0 21 14Z",dusk:"M2 17h20M6 21h12M6 14a6 6 0 0 1 12 0M12 3v2M3 6l1.5 1.5M21 6l-1.5 1.5M2 13h1m18 0h1",reset:"M3 9h6M3 9V3M3.5 9a9 9 0 1 1 .7 7",plus:"M5 12h14M12 5v14",minus:"M5 12h14",close:"M6 6l12 12M6 18 18 6",bulb:"M9 17v-2a6 6 0 1 1 6 0v2H9M10 21h4M12 17v-5",car:"M4 11l2-6h12l2 6 2 2v5H2v-5l2-2h16M5 14h2m10 0h2M4 18v2m16-2v2",gate:"M3 21V4h3v17m12 0V4h3v17M6 7h12M6 18h12M10 7v11m4-11v11",play:"M6 4v16l13-8z",pause:"M8 5v14M16 5v14",back:"M9 5l-7 7 7 7M3 12h18",chevron:"m9 6 6 6-6 6"},O=m=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${Ft[m]}"/></svg>`;function y(m,e,t,i=""){let s=document.createElement("button");if(s.type="button",s.title=e,s.setAttribute("aria-label",e),m&&(s.innerHTML=O(m)),i){let o=document.createElement("span");o.textContent=i,s.append(o)}return s.onclick=t,s}var bt=`
<ha-card>
  <header>
    <div class="identity"><div class="mark">${O("house")}</div><div class="info"><strong></strong><small></small></div></div>
    <nav aria-label="Floors"></nav>
    <aside><div class="solar" hidden><span></span>${O("steps")}<i></i></div></aside>
  </header>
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
    <div class="gate-copy"><div class="gate-symbol">${O("gate")}</div><div><b id="gate-question"></b><p id="gate-detail"></p></div></div>
    <div class="gate-actions"><button type="button" class="gate-cancel" autofocus>Cancel</button><button type="button" class="gate-confirm"></button></div>
  </dialog>
  <div class="notice" role="status" hidden></div>
</ha-card>`;function ie(m,e){return e?.vehicle_names?.[m.node]?.trim()||m.name||m.node.replace(/([a-z])([A-Z])/g,"$1 $2").replaceAll("_"," ")}function Q(m){let e=String(m?.state??"").trim().toLowerCase();return e==="idle"?!!m.entity_id?.startsWith("media_player."):["on","active","running","playing","paused","buffering","heat","heating","cooking","true"].includes(e)?!0:["off","standby","inactive","false"].includes(e)?!1:e&&Number.isFinite(Number(e))&&Number(e)>=0?Number(e)>0:null}function Ht(m,e=1){if(!String(m?.state??"").trim()||!Number.isFinite(Number(m.state)))return"\u2014";let t=10**e,i=Math.round((Number(m.state)+Number.EPSILON)*t)/t;return[String(i),m.attributes?.unit_of_measurement].filter(Boolean).join(" ")}function W(m,e){m.dispatchEvent(new CustomEvent("hass-more-info",{bubbles:!0,composed:!0,detail:{entityId:e}}))}function J(m,e){let t=m.onclick,i,s,o=!1;function n(){clearTimeout(s),i=null}m.onpointerdown=a=>{n(),!(!a.isPrimary||a.button!==0)&&(o=!1,i=[a.clientX,a.clientY],s=setTimeout(()=>{m.isConnected&&!m.disabled&&m.getClientRects().length&&(o=!0,e()),n()},500))},m.onpointermove=a=>{i&&Math.hypot(a.clientX-i[0],a.clientY-i[1])>8&&(o=!0,n())},m.onpointercancel=m.onpointerleave=m.onpointerup=n,m.oncontextmenu=a=>a.preventDefault(),m.onclick=a=>{(!o||a.detail===0)&&t?.(a),o=!1},m.onkeydown=a=>{a.key==="Enter"&&a.shiftKey&&(a.preventDefault(),a.repeat||e())}}function vt(m){return V(m)===Y?ue:pe}var _e=class{constructor(e){let t=this.root=e.el(".fleet");this.card=e,this.rows=[];let i=B(e.floor).filter(a=>Object.keys(V(a)).some(r=>e.cfg.tyres[a.node]?.[r])||Object.keys(vt(a)).some(r=>e.cfg.vehicle_sensors[a.node]?.[r]));if(this.vehicles=i,this.mapped=new Set(i.map(a=>a.node)),!i.length)return;let s=i.every(a=>Object.keys(V(a)).some(r=>e.cfg.tyres[a.node]?.[r])),o=s?"Tyre pressure":"Vehicles";this.listTitle=s?"All tyre pressures":"All vehicles",this.button=y("tyre",o,()=>this.open?this.close():this.show(),s?"Tyres":"Vehicles"),this.button.setAttribute("aria-expanded","false");let n=this.panel=document.createElement("div");if(n.className="pressures",n.hidden=!0,n.setAttribute("role","dialog"),n.setAttribute("aria-label",o),n.innerHTML='<div class="ac-title"><b>Tyre pressure</b></div>',n.querySelector("b").textContent=o,i.length>1){let a=document.createElement("small");a.textContent=i.length+" vehicles",n.firstChild.append(a)}this.dismiss=y("close",s?"Close tyre pressure":"Close vehicles",()=>this.close()),n.firstChild.append(this.dismiss);for(let a of i){let r=ie(a,e.cfg),c=V(a),l=document.createElement("div");l.className="vehicle-block",l.dataset.car=a.node,l.innerHTML=`<strong></strong><div class="axles">
      <svg aria-hidden="true" viewBox="0 0 54 96"><path d="M7 80V18Q7 4 18 4h18q11 0 11 14v62q0 11-10 11H17Q7 91 7 80Z" fill="currentColor" fill-opacity=".09"/>
      <path d="M11 26q16-6 32 0l-4 12H15zM14 64h26l3 9q-16 6-32 0zM11 38v24m32-24v24"/>
      <path d="m22 14 5-4 5 4"/></svg></div>`,c===Y&&(l.classList.add("bike"),l.querySelector("svg").innerHTML=`<rect x="23" y="3" width="8" height="19" rx="4"/>
          <rect x="22" y="72" width="10" height="21" rx="4"/>
          <path d="M27 17v7M8 25l12-4h14l12 4M16 26l-6 4m28-4 6 4M14 56h26M16 70h22"/>
          <path d="M17 35q0-11 10-11t10 11l-3 16 2 18q0 8-9 8t-9-8l2-18Z" fill="currentColor" fill-opacity=".14"/>
          <path d="M19 47q8 5 16 0M20 62h14M7 24l6-2m34 2-6-2"/>`);let h=y("chevron","Inspect "+r,()=>this.inspect(a.node,!0));h.className="inspect",l.firstChild.textContent=r,h.prepend(l.firstChild),l.prepend(h),l.querySelector('svg[viewBox="0 0 54 96"]').onclick=h.onclick;for(let[f,u]of Object.entries(c)){let d=e.cfg.tyres[a.node]?.[f];if(!d)continue;let p=y("",r+" \xB7 "+u,()=>W(e,d));p.dataset.wheel=f,p.innerHTML="<small></small><b></b>",p.firstChild.textContent=c===Y?u:f.toUpperCase(),l.lastChild.append(p),this.rows.push({btn:p,id:d,node:a.node,wheel:f,label:r+" \xB7 "+u})}n.append(l)}t.append(this.button,n),this.sync()}sync(){if(this.selected){let e=0;for(let{key:t,id:i,button:s}of this.metrics){let o=Ge(t,this.card.ha.states[i]);s.hidden=!o,o&&(e++,s.lastChild.textContent!==o&&(s.lastChild.textContent=o))}this.readings.hidden=!e||!!this.bike,this.bike?.sync(),this.readings.style.setProperty("--count",e)}for(let{btn:e,id:t,label:i,tag:s,wheel:o}of this.rows){let n=Ht(this.card.ha.states[t],o==="front"||o==="rear"?2:1);e.lastChild.textContent=n,e.title=i+" \xB7 "+(n==="\u2014"?"Unavailable":n),e.setAttribute("aria-label",e.title),s&&(s.lastChild.textContent=n,s.title=e.title,s.setAttribute("aria-label",e.title))}}show(){this.card.rooms.climate(null),this.open=!0,this.panel.hidden=!1,this.button.setAttribute("aria-expanded","true"),this.dismiss.focus({preventScroll:!0})}close(){this.open&&(this.open=!1,this.panel.hidden=!0,this.button.setAttribute("aria-expanded","false"),this.panel.contains(this.card.shadowRoot.activeElement)&&this.button.focus({preventScroll:!0}))}pick(e){if(this.selected||!this.button)return!1;let t=this.card.view?.pickVehicle?.(e,this.mapped);return t?(this.inspect(t,!1),!0):!1}inspect(e,t=this.fromList){let i=this.vehicles.find(l=>l.node===e);if(!i)return;let s=this.card;if(this.fromList=t,this.close(),s.rooms.climate(null),this.selected=i,s.ui.classList.add("inspecting"),!this.viewer){let l=this.viewer=document.createElement("div");l.className="inspection",l.innerHTML='<div class="inspection-top"><div class="vehicle-select"><div aria-live="polite"><small>Tyre pressure</small><b></b></div></div></div><div class="wheel-points"><svg aria-hidden="true"></svg></div><small class="orbit-hint"></small>';let h=l.firstChild,f=h.firstChild,u=y("back","Back to house",()=>this.exit(!1));if(u.className="go-house",h.prepend(u),h.append(y("tyre",this.listTitle,()=>this.exit(!0))),this.readings=document.createElement("div"),this.readings.className="vehicle-readings",l.insertBefore(this.readings,l.lastChild),this.footprint=new ResizeObserver(()=>this.fitReadings()),this.footprint.observe(this.readings),this.vehicles.length>1){let d=p=>this.inspect(this.vehicles[(this.vehicles.indexOf(this.selected)+p+this.vehicles.length)%this.vehicles.length].node);f.prepend(y("chevron","Previous vehicle",()=>d(-1))),f.append(y("chevron","Next vehicle",()=>d(1)))}s.el("main").append(l),u.focus({preventScroll:!0})}this.viewer.querySelector(".vehicle-select b").textContent=ie(i,s.cfg),this.viewer.dataset.vehicle=e,this.readings.replaceChildren(),this.metrics=[];for(let[l,h]of Object.entries(vt(i))){let f=s.cfg.vehicle_sensors[e]?.[l];if(!f)continue;let u=y("",h,()=>W(s,f));u.dataset.metric=l,u.innerHTML="<small></small><b></b>",u.firstChild.textContent=h,u.removeAttribute("aria-label"),this.readings.append(u),this.metrics.push({key:l,id:f,button:u})}this.viewer.querySelector(".vehicle-select small").textContent=this.metrics.length?"Vehicle details":"Tyre pressure";let o=this.viewer.querySelector(".wheel-points"),n=o.querySelector("svg");n.replaceChildren(),o.replaceChildren(n);let a={};for(let l of this.rows){if(l.tag=null,l.node!==e)continue;let h=l.tag=y("",l.label,()=>W(s,l.id)),f=document.createElementNS("http://www.w3.org/2000/svg","g");f.innerHTML='<path/><circle r="4.2"/>',n.append(f),h.dataset.tyre=l.wheel,h.innerHTML="<small></small><b></b>",h.firstChild.textContent=V(i)[l.wheel],o.append(h),a[l.wheel]={tag:h,wire:f}}this.bike=V(i)===Y?gt(o,n,this.metrics,a):null,s.ui.classList.toggle("bike-view",!!this.bike),this.sync(),this.fitReadings(),this.resize?.disconnect();let r=()=>{if(this.selected!==i||!o.isConnected)return;let h=[...this.panel.querySelectorAll(".vehicle-block")].find(u=>u.dataset.car===e).querySelector(".axles svg").cloneNode(!0);h.classList.add("wheel-plan"),o.prepend(h);let f=()=>{let u=o.clientWidth,d=o.clientHeight,p=Math.min(u*.46,d*.79),g={};for(let v of Object.keys(V(i))){let x=v.length>2?0:v.endsWith("l")?-.218:.218;g[v]=[u/2+p*x,d/2+(v.startsWith("f")?-.32:.32)*p]}h.style.height=p+"px",h.style.width=p*54/96+"px",this.bike?this.bike.place(g,u,d):xt(g,u,d,a)};this.resize=new ResizeObserver(f),this.resize.observe(o),f()},c=s.view.inspect?.(e,this.bike?.place||((l,h,f)=>xt(l,h,f,a)),r);this.viewer.lastChild.textContent=c===!0?"Drag to rotate  \xB7  Tap a reading for details":"Tap a reading for details",c||r()}fitReadings(){if(!this.selected)return;let e=this.readings.offsetHeight;this.card.ui.style.setProperty("--metrics-height",e?e+10+"px":"0px")}exit(e=this.fromList){if(this.selected){this.selected=null,this.footprint?.disconnect(),this.card.ui.style.removeProperty("--metrics-height"),this.metrics=[],this.readings=null,this.resize?.disconnect(),this.viewer?.remove(),this.viewer=null;for(let t of this.rows)t.tag=null;this.bike=null,this.card.ui.classList.remove("inspecting","bike-view"),this.card.view?.inspect?.(null),e?this.show():this.button.focus({preventScroll:!0})}}dispose(){this.selected&&this.exit(!1),this.root.replaceChildren()}};function xt(m,e,t,i){let s=e<580,o=t<300,n=Math.min(e*(s?.32:.35),t*.62+66,e/2-(s?56:72)),a=Math.min(t/2-(o?27:43),Math.max(t*.31,Math.min(e*.32,t*.36))),r=Object.entries(m).sort((l,h)=>l[1][1]-h[1][1]),c=r.length/2;for(let l of[0,1]){let h=r.slice(l*c,(l+1)*c).sort((f,u)=>f[1][0]-u[1][0]);for(let[f,[u,[d,p,g]]]of h.entries()){if(!i[u])continue;let{tag:v,wire:x}=i[u];x.classList.toggle("opposite",!!g);let C=c===1?d>=e/2:f===1,S=e/2+(C?n:-n),T=t/2+(l?a:-a);v.style.left=S+"px",v.style.top=T+"px",x.firstChild.setAttribute("d","M"+S+" "+T+" L"+d+" "+p),x.lastChild.setAttribute("cx",d),x.lastChild.setAttribute("cy",p)}}}var Wt=["stove","dishwasher","washer"],he=(m,e)=>({washer:"Washing machine",dishwasher:"Dishwasher",stove:e.hob_layout==="induction_3"?"Induction hob":"Stove",tv:"TV"})[m],ce=m=>m?.state!=null&&!["unknown","unavailable","none",""].includes(String(m.state).trim().toLowerCase()),wt=m=>String(m||"").trim().replace(/[_-]+/g," ").replace(/^./,e=>e.toUpperCase()).slice(0,56);function Dt(m){if(!ce(m))return"";let e=String(m.state).trim(),t=(m.attributes?.unit_of_measurement||"min").toLowerCase(),i=/^(\d{1,3}):([0-5]\d)(?::([0-5]\d))?$/.exec(e),s=i?Number(i[1])*60+Number(i[2])+Number(i[3]||0)/60:Number(e)*({s:1/60,sec:1/60,min:1,minutes:1,h:60,hr:60}[t]??NaN);if(!Number.isFinite(s)||s<=0||s>10080)return"";let o=Math.ceil(s),n=Math.floor(o/60),a=o%60;return(n?n+" h ":"")+(a?a+" min ":"")+"left"}function We(m,e={},t){let i=e[t],s=m[i],o=m[e[t+"_cycle"]],n=m[e[t+"_remaining"]],a=Q(s),r=i?ce(s)?a===null?wt(s.state):a?"On":"Off":"Unavailable":"Unlinked",c=t!=="stove"&&a!==!1&&ce(s)&&ce(o)?wt(o.state):"",l=/^(idle|standby|off|finished|complete|completed|done|end|error|fault|cancelled)$/i.test(c),h=t!=="stove"&&a!==!1&&ce(s)&&!l?Dt(n):"",f=s?.attributes?.unit_of_measurement,u=a&&["W","kW"].includes(f)&&Number.isFinite(Number(s.state))?Number(Number(s.state).toFixed(f==="W"?0:2))+" "+f:"";return{id:i,power:a,status:r,stage:c,left:h,reading:u,summary:[c||r,h||u].filter(Boolean).join(" \xB7 ")}}var Ut={stove:'<rect x="6" y="6" width="52" height="52" rx="6" fill="#283331"/><g fill="none" stroke="#bdcecb" stroke-width="1.7"><circle cx="20" cy="19" r="7"/><circle cx="20" cy="40" r="9"/><circle cx="43" cy="30" r="12"/></g><path d="M15 53h9m4 0h9m4 0h8" stroke="#abb8b6"/><rect class="a-glow" x="6" y="6" width="52" height="52" rx="6" stroke="#ff874b" stroke-width="3" fill="none"/>',dishwasher:'<rect x="10" y="4" width="44" height="56" rx="4" fill="#9da9a8"/><rect x="11" y="5" width="42" height="50" rx="3" fill="#fffefa"/><path d="M11 17h42M15 56h34" stroke="#bac6c3"/><rect x="21" y="20" width="22" height="4" rx="2" fill="#7c8987"/><rect x="37" y="9" width="12" height="5" rx="1" fill="#263434"/><path d="M39 11.5h8" stroke="#5de1dc" stroke-width="2" class="a-glow"/><circle cx="17" cy="11" r="2" fill="#627372"/><circle cx="24" cy="11" r="2" fill="#9da9a8"/>',washer:'<rect x="10" y="4" width="44" height="56" rx="4" fill="#505c65"/><path d="M11 17h42M14 55h36" stroke="#98a7af"/><rect x="14" y="8" width="10" height="5" rx="1" fill="#9da9a8"/><circle cx="31" cy="11" r="4" fill="#efefea"/><rect x="38" y="8" width="12" height="6" rx="1" fill="#29353c"/><path d="M40 11h8" stroke="#65f2ea" stroke-width="2" class="a-glow"/><circle cx="32" cy="36" r="15" stroke="#aebbbc" stroke-width="3" fill="#26353e"/><path class="a-glow" d="M20 37q6-4 12 0t12 0a12 12 0 0 1-24 0" fill="#62babc"/><path d="M25 35q0-5 5-7" fill="none" stroke="#bdcfda" stroke-width="2" stroke-linecap="round"/>'};function D(m,e,t){let i=document.createElement(m);return i.className=e,t&&(i.textContent=t),i}var ze=class{constructor(e){this.card=e,this.rows=[],this.waiting=new Map,this.button=y("appliances","Appliances",()=>this.show(),"Appliances"),this.button.className="appliance-menu",this.button.hidden=!0,this.button.setAttribute("aria-haspopup","dialog"),this.count=D("b","appliance-count"),this.button.append(this.count),e.el("aside").insertBefore(this.button,e.sun);let t=this.dialog=D("dialog","appliances");t.setAttribute("aria-labelledby","appliance-heading"),t.innerHTML='<div class="a-head"><div><h2 id="appliance-heading">Appliances</h2><p></p></div></div><div class="a-list"></div><div class="a-request" hidden><h3></h3><p></p><div></div></div><p class="a-message" role="status"></p>',e.ui.append(t),this.header=t.querySelector(".a-head"),this.header.append(y("close","Close appliances",()=>t.close())),this.list=t.querySelector(".a-list"),this.tabs=D("div","a-tabs"),this.tabs.setAttribute("role","group"),this.tabs.setAttribute("aria-label","Choose appliance"),this.list.before(this.tabs),this.summary=this.header.querySelector("p"),this.message=t.querySelector(".a-message"),this.request=t.querySelector(".a-request"),this.cancel=y("","Cancel",()=>this.reset(!0),"Cancel"),this.confirm=y("","Confirm",()=>this.send(),"Confirm"),this.request.querySelector("div").append(this.cancel,this.confirm),t.onclick=i=>{i.target===t&&t.close()},t.oncancel=i=>{this.target&&(i.preventDefault(),this.reset(!0))},t.onclose=()=>this.reset(!1)}clear(){this.dialog.close(),this.reset(!1);for(let e of this.rows)e.request?.abort(),e.url&&URL.revokeObjectURL(e.url);this.rows=[],this.selected=null,this.tabs.replaceChildren(),this.list.replaceChildren();for(let e of this.waiting.values())clearTimeout(e.timer);this.waiting.clear(),this.button.hidden=!0,this.card.ui.classList.remove("has-appliances")}bind(e){this.clear();for(let t of Wt)for(let i of e.floors)for(let s of i.rooms){if(!s.fixtures?.[t]||t==="stove"&&s.hob_layout!=="induction_3")continue;let o=this.card.cfg.devices[s.id]||{},n=he(t,s),a={k:t,floor:i,room:s,fields:o,label:n,id:o[t]};this.rows.push(a);let r=a.tab=y("",n+" \xB7 "+s.name,()=>this.select(a),{stove:"Hob",dishwasher:"Dishwasher",washer:"Washer"}[t]);r.dataset.selectMachine=t,this.tabs.append(r);let c=a.item=D("article","a-item");c.dataset.machine=t;let l=D("div","a-top"),h=D("div","a-art"),f=D("div","a-copy");h.innerHTML='<svg viewBox="0 0 64 64" aria-hidden="true">'+Ut[t]+"</svg>",a.status=D("b","a-status"),a.text=D("div","a-meta"),f.append(D("div","a-room",(i.short_name||i.name)+" \xB7 "+s.name),a.text),a.art=h,a.art.setAttribute("aria-hidden","true"),l.append(f,a.status);let u=D("div","a-actions"),d=y("locate","View "+n+" in 3D",()=>this.locate(a),"Locate");a.details=y("","Details for "+n,()=>{this.dialog.close(),W(this.card,a.id)},"Details"),a.power=y("power","Power",()=>this.change(a),"Power"),a.power.className="a-power",u.append(d,a.details,a.power),c.append(h,l,u),this.list.append(c)}if(this.rows.length>1)for(let t of this.rows)this.rows.some(i=>i!==t&&i.k===t.k)&&(t.tab.textContent=t.label+" \xB7 "+(t.floor.short_name||t.floor.name)+" "+t.room.name);this.tabs.hidden=this.rows.length<2,this.button.hidden=!this.rows.length,this.card.ui.classList.toggle("has-appliances",!!this.rows.length),this.sync()}at(e,t,i,s,o){let n,a=1/0;for(let r of this.rows){if(r.floor.id!==e.id||o&&o.id!==r.room.id||!r.id&&this.card.hideUnlinked)continue;let[c,l,h]=r.room.fixtures[r.k],[f,u]=t.project([c,l+e.elevation,h]),[d,p]=t.project([c+.38,l+e.elevation,h]),g=Math.hypot(f-i,u-s);g<a&&g<Math.max(12,Math.min(68,Math.hypot(d-f,p-u)))&&(n=r,a=g)}return n}find(e,t,i){return this.rows.find(s=>s.k===e&&s.id===t&&(!i||s.room.id===i))}has(e,t,i){return!!this.find(e,t,i)}show(e,t,i){let s=this.find(e,t,i)||this.rows.find(o=>o.room.id===this.card.rooms?.current?.id)||this.rows.find(o=>o.floor.id===this.card.index)||this.rows[0];s&&(this.card.showSettings(!1),this.reset(!1),this.select(s),this.dialog.open||this.dialog.showModal(),this.dialog.scrollTop=0)}select(e){if(!this.target){this.selected=e,this.header.querySelector("h2").textContent=e.label,this.message.textContent="";for(let t of this.rows)t.item.hidden=t!==e,t.tab.setAttribute("aria-pressed",t===e);this.sync(),this.picture(e)}}async picture(e){let t=e.room.appliance_images?.[e.k];if(!t||e.request||e.url)return;let i=e.request=new AbortController;try{let o=await(await $(this.card.ha,this.card.cfg.house,t,i.signal)).blob();if(i.signal.aborted)return;e.url=URL.createObjectURL(o);let n=new Image;n.alt="",n.src=e.url,await n.decode(),i.signal.aborted||e.art.replaceChildren(n)}catch{e.url&&URL.revokeObjectURL(e.url),e.url=null}finally{e.request=null}}async locate(e){let t=this.card;this.dialog.close(),t.index!==e.floor.id&&await t.loadFloor(e.floor.id),!(t.index!==e.floor.id||!t.rooms)&&t.rooms.focus(e.room,e.k)}reset(e){let t=this.target?.row;this.target=null,this.tabs.hidden=this.rows.length<2,this.list.hidden=!1,this.request.hidden=!0,e&&t?.power.focus()}updateRow(e){let{fields:t,k:i,id:s,label:o}=e,n=this.card,{power:a,reading:r,status:c,stage:l,left:h}=We(n.ha.states,t,i),f=this.waiting.get(s);f&&a===f.desired&&(clearTimeout(f.timer),this.waiting.delete(s));let u=this.waiting.has(s);e.item.dataset.state=a===!0?"on":a===!1?"off":"unknown",e.tab.dataset.state=e.item.dataset.state,e.status.textContent=u?"Waiting\u2026":c,e.text.textContent=s?c==="Unavailable"?"Check connection":[l,h,r].filter(Boolean).join(" \xB7 ")||(i==="stove"?"Whole hob power":"Power status"):"Link in Devices";let d=i!=="stove"&&/^(switch|input_boolean)\./.test(s||"");e.power.hidden=!n.appliancePreview&&!d,e.details.hidden=!s||!!n.appliancePreview,e.power.disabled=u||a==null;let p=a==null?"Power":a?"Turn off":"Turn on";return e.power.lastElementChild.textContent=p,e.power.setAttribute("aria-label",p+" "+o),e.power.setAttribute("aria-busy",u),a===!0}sync(){if(!this.rows.length)return;let e=0;for(let t of this.rows)this.updateRow(t)&&e++;this.count.textContent=e,this.count.hidden=!e,this.button.title="Appliances \xB7 "+e+" on",this.summary.textContent=(this.card.appliancePreview?"Preview \xB7 ":"")+e+" of "+this.rows.length+" on",this.target&&!this.valid(this.target)&&(this.reset(!1),this.message.textContent="Status changed. Check the appliance and try again.")}change(e){let t=this.card,i=t.ha.states[e.id];if(!this.dialog.open||!this.rows.includes(e)||this.waiting.has(e.id))return;let s=Q(i);if(s==null)return;if(t.appliancePreview){t.appliancePreview(e.k,!s);return}if(this.target={row:e,original:i.state,id:e.id},!this.valid(this.target)){this.reset(!1);return}let o=s?"Turn off":"Turn on";this.request.querySelector("h3").textContent=o+" the "+e.label.toLowerCase()+"?",this.request.querySelector("p").textContent=(i.attributes?.friendly_name||e.id)+" \xB7 "+e.floor.short_name+" \xB7 "+e.room.name+". "+(s?"This may interrupt an active cycle.":"This changes power only. No program is selected."),this.confirm.textContent=o,this.confirm.setAttribute("aria-label",o),this.tabs.hidden=!0,this.list.hidden=!0,this.request.hidden=!1,this.message.textContent="",this.cancel.focus()}valid({row:e,id:t,original:i}){let s=this.card;return this.rows.includes(e)&&e.k!=="stove"&&/^(switch|input_boolean)\.[a-z0-9_]+$/.test(t)&&(i==="on"||i==="off")&&s.cfg.devices[e.room.id]?.[e.k]===t&&s.ha.states[t]?.state===i}async send(){let e=this.target,t=this.card;if(!e||!this.dialog.open)return;if(this.reset(!1),!this.valid(e)||!t.isConnected||document.hidden||this.waiting.has(e.id)){this.message.textContent="Status changed. Check the appliance and try again.";return}let i=e.original==="off",s=n=>{this.waiting.get(e.id)===o&&(clearTimeout(o.timer),this.waiting.delete(e.id),this.message.textContent=n,this.sync())},o={desired:i,timer:setTimeout(()=>s("No updated power state received. Check the machine."),15e3)};this.waiting.set(e.id,o),this.sync();try{await t.ha.callService(e.id.split(".")[0],i?"turn_on":"turn_off",{entity_id:e.id})}catch{s("Power command failed. Check the connection and try again.")}}};var Le=class{constructor(e){if(this.card=e,this.groups=e.home.floors.flatMap(n=>n.rooms.flatMap(a=>{let r=[...new Set(e.cfg.cameras[a.id]||[])];return r.length?[{floor:n.id,room:a.id,name:a.name||a.id,label:(n.name||n.id)+" \xB7 "+(a.name||a.id),feeds:r}]:[]})),!this.groups.length)return;this.trigger=y("cctv","Cameras",()=>this.open(),"Cameras"),this.trigger.className="show-feeds",this.trigger.setAttribute("aria-haspopup","dialog"),this.count=document.createElement("b"),this.trigger.append(this.count),e.el(".view-tools").prepend(this.trigger);let t=this.dialog=document.createElement("dialog");t.className="feeds",t.setAttribute("aria-label","Room cameras"),t.innerHTML=`<div class="feeds-head"><select aria-label="Camera area"></select></div>
   <div class="monitor"></div>
   <div class="transport"><div class="feed-caption" aria-live="polite"><b></b><small></small></div></div>
   <div class="feed-list" aria-label="Cameras in this area"></div>`,e.ui.append(t),this.area=t.querySelector("select");for(let n of this.groups)this.area.add(new Option(n.label,n.room));this.area.onchange=()=>this.choose(this.groups.find(n=>n.room===this.area.value),0),this.area.disabled=this.groups.length===1,this.monitor=t.querySelector(".monitor"),this.list=t.querySelector(".feed-list"),this.caption=t.querySelector(".feed-caption b"),this.subtitle=t.querySelector(".feed-caption small"),this.prev=y("chevron","Previous camera",()=>this.move(-1)),this.next=y("chevron","Next camera",()=>this.move(1));let i=t.querySelector(".transport");i.prepend(this.prev),i.append(this.next);let s=t.firstChild;this.mode=y("","Camera mode",()=>{this.still=!this.still,this.refresh(!0)},"Live"),this.mode.className="feed-mode",this.exit=y("close","Close cameras",()=>this.close()),s.append(this.mode,y("sensor","Camera details",()=>{let n=this.id;this.close(),W(e,n)}),this.exit),t.onclick=n=>{n.target===t&&this.close()},t.oncancel=n=>{n.preventDefault(),this.close()},t.onkeydown=n=>{n.target!==this.area&&["ArrowLeft","ArrowRight"].includes(n.key)&&(n.preventDefault(),this.move(n.key==="ArrowLeft"?-1:1))};let o;this.monitor.ontouchstart=n=>{o=n.touches.length===1?n.touches[0]:null},this.monitor.ontouchend=n=>{if(!o||n.touches.length)return;let a=n.changedTouches[0],r=a.clientX-o.clientX,c=a.clientY-o.clientY;o=null,Math.abs(r)>52&&Math.abs(r)>Math.abs(c)*2&&this.move(r<0?1:-1)},this.focus(null)}focus(e){if(!this.trigger||(this.group=this.groups.find(i=>e?i.room===e.id:i.floor===this.card.floor.id)||(e?null:this.groups[0]),this.trigger.hidden=!this.group,!this.group))return;let t=e?this.group.feeds.length:new Set(this.groups.flatMap(i=>i.feeds)).size;this.count.textContent=t,this.trigger.title="Cameras \xB7 "+(e?this.group.name+" \xB7 ":"")+t,this.trigger.setAttribute("aria-label",this.trigger.title)}open(){!this.group||this.dialog.open||(this.card.rooms.fleet.close(),this.card.rooms.climate(null),this.still=!1,this.dialog.showModal(),this.card.view?.pause?.(!0),this.choose(this.group,0),this.exit.focus({preventScroll:!0}))}choose(e,t){this.active=e,this.area.value=e.room,this.index=t,this.id=e.feeds[t],this.prev.hidden=this.next.hidden=this.list.hidden=e.feeds.length<2,this.list.dataset.room!==e.room&&(this.list.dataset.room=e.room,this.list.replaceChildren(...e.feeds.map((s,o)=>y("",s,()=>this.choose(e,o),s)))),this.refresh(!0);let i=this.list.children[t];this.list.scrollLeft=i.offsetLeft-(this.list.clientWidth-i.offsetWidth)/2}move(e){let t=this.active;t.feeds.length>1&&this.choose(t,(this.index+e+t.feeds.length)%t.feeds.length)}release(){this.request?.abort(),this.request=null,this.url&&URL.revokeObjectURL(this.url),this.url=null,this.child=null,this.monitor.replaceChildren()}refresh(e=!1){if(!this.dialog?.open)return;let t=this.card.ha,i=this.id,s=t.states[i],o=r=>t.states[r]?.attributes?.friendly_name||r.slice(7).replaceAll("_"," "),n=!!s&&!["unavailable","unknown","off"].includes(s.state),a=typeof window.loadCardHelpers!="function";if(!e&&this.available===n&&this.child&&(this.child.hass=t),!(!e&&this.available===n&&this.active.feeds.every((r,c)=>this.states[c]===t.states[r]))&&(this.states=this.active.feeds.map(r=>t.states[r]),this.caption.textContent=o(i),this.subtitle.textContent="Camera "+(this.index+1)+" of "+this.active.feeds.length+(n?this.still||a?" \xB7 Snapshot":"":s?.state==="off"?" \xB7 Camera off":" \xB7 Unavailable"),this.mode.lastChild.textContent=a?"Refresh":this.still?"Go live":"Snapshot",this.mode.title=a?"Refresh snapshot":this.still?"Request live view":"Use snapshot",this.mode.setAttribute("aria-label",this.mode.title),this.mode.disabled=!n,this.active.feeds.forEach((r,c)=>{let l=this.list.children[c];l.lastChild.textContent=l.title=o(r),l.setAttribute("aria-label",o(r)),l.setAttribute("aria-pressed",c===this.index)}),!(!e&&this.available===n&&n))){if(this.available=n,this.release(),!n){this.monitor.textContent=s?.state==="off"?"Camera is off":"Camera unavailable";return}this.mount()}}async mount(){let e=this.request=new AbortController;this.monitor.textContent="Opening camera\u2026";try{if(typeof window.loadCardHelpers!="function"){let s=await this.card.ha.callApiRaw("GET","camera_proxy/"+this.id,void 0,void 0,e.signal);if(!s.ok)throw Error();let o=await s.blob();if(e.signal.aborted)return;let n=document.createElement("img");if(n.className="feed-snapshot",n.alt=this.caption.textContent,n.src=this.url=URL.createObjectURL(o),await n.decode(),e.signal.aborted)return;this.monitor.replaceChildren(n);return}let t=await window.loadCardHelpers();if(e!==this.request)return;let i=t.createCardElement({type:"picture-entity",entity:this.id,camera_view:this.still?"auto":"live",show_name:!1,show_state:!1,aspect_ratio:"16:9",fit_mode:"contain",tap_action:{action:"none"},hold_action:{action:"none"}});if(i.localName==="hui-error-card")throw Error();i.hass=this.card.ha,this.child=i,this.monitor.replaceChildren(i)}catch{if(e!==this.request)return;this.monitor.textContent="Could not load this view. ",this.monitor.append(y("","Retry camera",()=>this.refresh(!0),"Retry"))}}close(){this.dialog?.open&&(this.release(),this.states=[],this.dialog.close(),this.card.view?.pause?.(document.hidden||this.card.offscreen))}dispose(){this.close(),this.dialog?.remove(),this.trigger?.remove()}};function P(m,e,t){let i=document.createElement(m);return i.className=e,t!=null&&(i.textContent=t),i}function Se(m){let[e,t,i,s]=m.bounds;return[(e+i)/2,.19,(t+s)/2]}function yt(m,{bounds:[e,t,i,s]}){let[o]=m([0,0,0]),n=Math.abs(m([1,0,0])[0]-o),a=Math.abs(m([0,0,1])[0]-o),r=Math.hypot(n,a),c=r?Math.min((i-e)*r/n,(s-t)*r/a):0;return{units:c,pixels:c*r}}function It(m,e,t,i,s,o){if(m<0||m>i||e<0||e>s||i<t+8||s<88)return;let a=g=>X(g,t/2+4,i-t/2-4),r=g=>X(g,80/2+4,s-80/2-4),c=a(m),l=r(e+11),h=(g,v)=>o.every(([x,C,S,T])=>Math.abs(g-x)>=(S+t)/2+4||Math.abs(v-C)>=(T+80)/2+4);if(h(c,l))return[c,l,t,80];let f=new Set([c]),u=new Set([l]);for(let[g,v,x,C]of o)for(let S of[-1,1])f.add(a(g+S*((x+t)/2+5))),u.add(r(v+S*((C+80)/2+5)));let d,p=106;for(let g of f)for(let v of u){let x=Math.hypot(g-m,v-e-11);x<p&&h(g,v)&&(d=[g,v,t,80],p=x)}return d}function de(m){return m&&!["unavailable","unknown"].includes(m.state)}function kt(m){let e=m?.split(".")[0];return e==="climate"?"climate":!e||e==="light"?"bulb":["button","input_button","scene"].includes(e)?"play":["switch","input_boolean","fan"].includes(e)?"power":"sensor"}function Vt(m,e,t,i,s){let o=t+.15,[n,a]=m([0,o,0]),[r,c]=m([1,o,0]),[l,h]=m([0,o,1]),f=r-n,u=l-n,d=c-a,p=h-a,g=f*p-u*d;if(Math.abs(g)<1e-5)return;let v=((i-n)*p-(s-a)*u)/g,x=((s-a)*f-(i-n)*d)/g;return e.find(({bounds:[C,S,T,_]})=>v>=C&&v<T&&x>=S&&x<_)}var Ae=class{constructor(e){this.card=e,this.layer=e.el(".rooms"),this.dock=e.el(".room-dock"),this.bar=e.el(".focusbar"),this.panel=e.el(".climate"),this.groups=[],this.pending=new Set;let{stage:t,view:i,floor:s,cfg:o}=e;this.fleet=new _e(e),this.cameras=new Le(e),this.stoves=[];let n=me(e.home);if(this.pins=[],this.gateRoom=s.gate?.room||"gate",this.pressOrigin=a=>{a.isPrimary&&(this.pressedButton=a.target.closest("button"))},this.guardClick=a=>{if(!a.detail&&!a.pointerType)return;let r=this.pressedButton;this.pressedButton=void 0;let c=a.target.closest("button");r!==void 0&&c&&c!==r&&(a.preventDefault(),a.stopImmediatePropagation())},e.ui.addEventListener("pointerdown",this.pressOrigin,!0),e.ui.addEventListener("click",this.guardClick,!0),this.dismiss=a=>{this.ac&&!a.composedPath().includes(this.panel)&&this.climate(null),this.fleet.open&&!a.composedPath().includes(this.fleet.root)&&this.fleet.close()},e.ui.addEventListener("pointerdown",this.dismiss),!(!s.rooms.length&&!this.fleet.button)){this.selector=P("select","room-picker"),this.selector.setAttribute("aria-label","Focus room"),this.selector.add(new Option("Rooms",""));for(let a of s.rooms){let r=[];for(let p of H(s).filter(g=>g.room===a.id)){let g=o.entities[p.id],v=g&&o.controls.find(x=>x.entity===g&&x.rooms.includes(a.id));r.push({...v,entity:g,key:p.id,name:v?.name||p.name||p.id})}let c=o.devices[a.id];if(a.air_devices)for(let[p,g]of Object.entries(re)){let v=c?.[p]||(p==="tower_swing"?c?.tower_fan:null);r.push({air:p,name:g,symbol:p,entity:v,roomId:a.id})}a.water_pump===!0&&r.push({pump:a.id,symbol:"pump",name:"Pump",entity:c?.water_pump,location:(s.short_name||s.name)+" \xB7 "+(a.name||a.id)});for(let p of["stove","tv","washer","dishwasher"]){let g=c?.[p]||p==="tv"&&c?.media_player;if(!g&&!(p==="tv"&&a.fixtures?.tv)||(p==="washer"||p==="dishwasher")&&!a.fixtures?.[p])continue;let v=p==="stove"&&a.hob_layout==="induction_3"?"induction":p;if(p==="stove"){if(!n.has(a.id))continue;let x=y(v,he(p,a),()=>this.current===a||e.appliances.has(p,g,a.id)?this.act({kind:p,entity:g,roomId:a.id}):this.focus(a,p),"Stove");x.dataset.stove=a.id,x.hidden=!0,e.el(".stove-status").append(x),this.stoves.push({entity:g,room:a,badge:x})}r.push({kind:p,roomId:a.id,entity:g,name:he(p,a),symbol:v,details:p==="tv"&&c?.media_player||g})}for(let p of o.controls)p.rooms.includes(a.id)&&!r.some(g=>g.entity===p.entity)&&r.push(p);let l=P("div","room");l.dataset.room=a.id,this.selector.add(new Option(a.name||a.id,a.id));let h=new Map,f=r.map(p=>{let{entity:g}=p,v=e.ha.states[g],x=p.name||v?.attributes?.friendly_name||g,C,S;if(p.kind){g&&(C=y(p.symbol,x,()=>e.appliances.has(p.kind,g,a.id)?this.act(p):this.focus(a,p.kind)),C.className="appliance-pin",C.dataset.appliance=p.kind,J(C,()=>this.info(p.details)),this.layer.append(C)),a.surfaces?.[p.kind]&&e.ui.dataset.quality==="lite"&&(S=P("div","surface "+p.kind),this.layer.prepend(S));let L=p.kind==="stove"&&a.fixtures?.stove?P("div","heat"):null;L&&(L.innerHTML=O("heat"),L.hidden=!0,this.layer.append(L)),this.pins.push({kind:p.kind,pin:C,room:a,heat:L,surface:S,point:a.fixtures?.[p.kind]||Se(a)})}let T=this.device(p,x),_=p.air==="tower_swing"?"tower_fan":p.air||p.kind;if(_&&!h.has(_)){let L=_==="tower_fan"?"tower":"purifier",j=a.fixtures?.[_]||p.air&&i.deviceCenter?.(a.air_devices[L]);if(j){let N=P("div","room");N.dataset.room=a.id,N.dataset.fixture=_,this.layer.append(N),h.set(_,{point:j,anchor:N})}}let A=h.get(_);return(A?.anchor||l).append(T.btn),{item:p,...T,label:x,pin:C,surface:S,fixture:A}}),u=y("",a.name||a.id,()=>this.roomTap(d));u.className="device summary",u.dataset.summary=a.id,l.append(u);let d={room:a,group:l,nodes:f,summary:u,fixtures:h};this.layer.append(l),this.groups.push(d)}this.back=y("back","All rooms",()=>this.focus(null)),this.back.hidden=!0,this.selector.onchange=()=>this.focus(s.rooms.find(a=>a.id===this.selector.value)),this.roomButton=y("bulb","Room lights",()=>this.roomTap(this.groups.find(a=>a.room===this.current))),this.roomButton.className="room-switch",s.rooms.length&&this.bar.append(this.back,this.selector,this.roomButton),this.down=a=>{this.start=!this.fleet.selected&&a.isPrimary&&a.button===0&&!a.target.closest("button")?[a.clientX,a.clientY]:null},this.move=a=>{this.start&&Math.hypot(a.clientX-this.start[0],a.clientY-this.start[1])>6&&(this.start=null)},this.up=a=>{if(this.move(a),!this.start||!i.project||(this.start=null,this.fleet.pick(a))||!s.rooms.length)return;let r=t.getBoundingClientRect(),c=this.card.appliances.at(s,i,a.clientX-r.left,a.clientY-r.top,this.current);if(c)return this.card.appliances.show(c.k,c.id,c.room.id);let l=i.pickRoom?.(a)||Vt(i.project,s.rooms,s.elevation,a.clientX-r.left,a.clientY-r.top);l&&l!==this.current?this.focus(l):!l&&this.current&&this.focus(null)},t.addEventListener("pointerdown",this.down),t.addEventListener("pointermove",this.move),t.addEventListener("pointerup",this.up),this.cancel=()=>{this.start=null},t.addEventListener("pointercancel",this.cancel),this.filter()}}device(e,t){let{entity:i,key:s}=e,o=y(e.symbol||e.kind||(s?"bulb":kt(i)),t,()=>this.act(e));o.className="device",(e.pump||e.air)&&i&&J(o,()=>this.info(i)),s&&(o.dataset.circuit=s),s&&!i&&(o.dataset.preview="true",o.setAttribute("aria-label",t+" \xB7 Unlinked light \xB7 Preview only")),e.kind&&(o.dataset.appliance=e.kind,i?J(o,()=>this.info(e.details)):o.dataset.preview="true"),s&&H(this.card.floor).find(c=>c.id===s)?.rgb&&i?.startsWith("light.")&&J(o,()=>this.info(i)),i&&(o.dataset.entity=i);let n=e.key==="front_panels"&&t==="Front panels"?"Panels":String(t).split(" \xB7 ").pop(),a=P("span","caption",n.toLowerCase()==="air conditioning"?"AC":n),r=P("span","reading");return o.append(r,a),{btn:o,caption:a,value:r}}preferred({room:e,lights:t}){let i=[this.card.cfg.room_lights[e.id]].flat();return t.filter(({item:s,btn:o})=>!o.disabled&&i.includes(s.key||s.entity)&&(!s.action||s.action==="toggle"))}roomTap(e){if(!e)return;let{room:t,lights:i}=e;if(this.current&&this.current!==t)return this.focus(t);if(i.some(a=>a.btn.getAttribute("aria-busy")==="true"))return;let s=i.filter(a=>a.btn.getAttribute("aria-pressed")==="true"),o=s.length?0:1,n=new Set;for(let{item:a,btn:r}of o?this.preferred(e):s){let c=a.entity||a.key;n.has(c)||r.disabled||a.action&&a.action!=="toggle"||(n.add(c),a.entity?this.card.commands.changeLight(a.entity,o):this.card.toggle(a.key,o))}!n.size&&t!==this.current&&this.focus(t)}dispose(){let{stage:e,ui:t}=this.card;this.down&&(e.removeEventListener("pointerdown",this.down),e.removeEventListener("pointermove",this.move),e.removeEventListener("pointerup",this.up),e.removeEventListener("pointercancel",this.cancel)),t.removeEventListener("pointerdown",this.pressOrigin,!0),t.removeEventListener("click",this.guardClick,!0),t.removeEventListener("pointerdown",this.dismiss),this.cameras.dispose(),this.card.el(".stove-status").replaceChildren(),this.fleet.dispose(),this.climate(null),this.layer.replaceChildren(),this.dock.replaceChildren(),this.bar.replaceChildren(),t.classList.remove("focused","gate-focus","fixture-focus")}focus(e,t){if(!this.selector)return;this.climate(null),this.fleet.close(),this.current=e,this.cameras.focus(e),this.selector.value=e?.id||"",this.back.hidden=!e;let{view:i,floor:s,ui:o}=this.card;o.classList.toggle("focused",!!e),o.classList.toggle("gate-focus",e?.id===this.gateRoom);let n=e?.fixtures?.[t]&&(["washer","dishwasher"].includes(t)||t==="stove"&&e.hob_layout==="induction_3")&&i.fixture;if(o.classList.toggle("fixture-focus",!!n),n){let a=[...e.fixtures[t]];a[1]+=s.elevation,i.fixture(a,t,e.fixture_hide?.[t])}else if(e?.focus&&i.project){let{target:a,span:r,direction:c}=e.focus,[l,h,f]=a;i.focus([l,h+s.elevation,f],r,i.fixture?c:void 0)}else if(e&&i.project){let[a,r,c,l]=e.bounds,h=Se(e);h[1]+=s.elevation;let f=Math.max(2.7,1.46*Math.hypot(c-a,l-r)),u=this.groups.find(v=>v.room===e).controls.filter(v=>!v.fixture).length,{stage:d}=this.card,g=Math.min(d.clientWidth,d.clientHeight/.8)*yt(i.project,e).units/(u*64+24);e.air_devices&&i.fixture?i.focus([h[0],s.elevation+.77,h[2]],6.45,[.91,1.49,-.46]):i.focus(h,u>1&&g?X(g,f*.48,f):f)}else i.focus(null);this.filter()}filter(){let{el:e,hideUnlinked:t}=this.card;if(!this.roomButton)return this.card.filterFooter();let i=this.current;this.roomButton.hidden=!0;let s=e("footer");s.querySelectorAll(".extra").forEach(n=>n.remove()),this.dock.replaceChildren();let o=new Set;for(let n of this.groups){let a=!i||n.room===i,r=t?n.nodes.filter(l=>l.item.entity):n.nodes;n.controls=r,n.lights=r.filter(l=>l.item.key||l.item.entity?.startsWith("light.")),n.summary.innerHTML=O(n.lights.length?"bulb":"sensor"),n.lights.some(l=>l.btn.dataset.preview)?n.summary.dataset.preview="true":delete n.summary.dataset.preview;let c=a&&i&&r.length?P("div","room"):null;c&&(n.group.scrollLeft=0,c.dataset.room=n.room.id,n.room.air_devices&&(c.dataset.airGroup="true",c.style.setProperty("--count",r.length)),this.dock.append(c)),n.visible=a&&r.length?i?r.filter(l=>!l.fixture):[n.summary]:[];for(let l of n.fixtures.values())l.count=c?r.filter(h=>h.fixture===l).length:0,l.anchor.hidden=!0;n.group.hidden=!n.visible.length||!this.card.view.project,n.summary.hidden=!!i||!r.length;for(let l of n.nodes){l.btn.hidden=!c||t&&!l.item.entity,l.docked=l.btn.hidden?null:this.device(l.item,l.label),l.docked&&c.append(l.docked.btn),l.footer=null;let h=l.item.air?n.room.id+"."+l.item.air:l.item.entity||l.item.pump;if(!i&&!l.item.key&&h&&r.includes(l)&&!o.has(h)){let f=y(l.item.symbol||l.item.kind||kt(l.item.entity),l.label,()=>this.act(l.item),l.label);l.item.kind&&(f.dataset.appliance=l.item.kind,J(f,()=>this.info(l.item.details))),f.className="extra",l.footer=f,o.add(h),s.append(f)}}}this.card.filterFooter(),s.scrollLeft=this.dock.scrollLeft=0,this.sync(),this.place()}place(){let{view:e,stage:t,floor:i}=this.card;if(!e?.project)return;let s=t.clientWidth,o=t.clientHeight;this.fleet.button&&this.fleet.height!==o&&(this.fleet.height=o,this.fleet.root.style.setProperty("--available-height",Math.max(88,o-75)+"px"));let n=[];for(let a of this.groups){let{room:r,group:c,visible:l}=a;if(!l.length)continue;if(this.current){let _=Se(r);_[1]+=i.elevation;let[A,L]=e.project(_);c.hidden=A<0||A>s||L<0||L>o;let j=Math.min(s-12,yt(e.project,r).pixels-16),N=X(Math.floor(j/l.length),58,s<380&&a.fixtures.size?68:80),U=Math.max(1,Math.floor(j/N));c.classList.toggle("overflow",U<l.length);let b=Math.min(U,l.length)*N;c.hidden||n.push([A,L+11,b,80]),c.style.width=b+"px",c.style.setProperty("--step",N+"px"),c.style.transform=`translate3d(${Math.round(A)}px,${Math.round(L)}px,0) translate(-50%, calc(-50% + 11px))`;continue}let h=[...r.anchor||Se(r)];h[1]+=i.elevation;let[f,u]=e.project(h),d=s<610?34:40,p=Math.max(1,Math.floor((s-26)/d)),v=Math.min(p,l.length)*d,x=Math.ceil(l.length/p)*d,C=X(f,v/2+4,s-v/2-4),S=X(u,x/2+4,o-x/2-4),T=()=>n.some(([_,A,L,j])=>Math.abs(C-_)<(L+v)/2&&Math.abs(S-A)<(j+x)/2);c.hidden=T()||f<0||f>s||u<0||u>o,!c.hidden&&(n.push([C,S,v,x]),c.style.width=v+"px",c.style.setProperty("--step",d+"px"),c.style.transform=`translate3d(${Math.round(C)}px,${Math.round(S)}px,0) translate(-50%,-50%)`)}if(this.current){let{fixtures:a}=this.groups.find(r=>r.room===this.current);a.size&&this.placeFixtures(a,n,s,o)}for(let{pin:a,room:r,point:c,surface:l,heat:h,kind:f}of this.pins){a&&(a.hidden=!0);let[u,d]=e.project([c[0],c[1]+i.elevation,c[2]]);if(h&&(h.style.left=Math.round(u)+"px",h.style.top=Math.round(d)+"px"),l){let[p,g,v]=r.surfaces[f],x=v*Math.PI/180,C=Math.cos(x),S=Math.sin(x),[T,_,A]=[c[0],c[1]+i.elevation,c[2]],[L,j]=e.project([T+p*C,_,A-p*S]),[N,U]=e.project(f==="tv"?[T,_-g,A]:[T+g*S,_,A+g*C]),b=L-u,w=j-d,k=N-u,z=U-d;l.style.transform=`matrix(${b/100},${w/100},${k/100},${z/100},${u-(b+k)/2},${d-(w+z)/2})`,l.style.visibility=b*z>k*w?"visible":"hidden"}if(!(this.current||!a))for(let[p,g]of[[0,0],[0,-40],[40,0],[-40,0],[0,40]]){let v=u+p,x=d+g;if(!(v<19||v>s-19||x<19||x>o-19||n.some(([C,S,T,_])=>Math.abs(v-C)<(T+36)/2&&Math.abs(x-S)<(_+36)/2))){n.push([v,x,36,36]),a.hidden=!1,a.style.left=Math.round(v)+"px",a.style.top=Math.round(x)+"px";break}}}}placeFixtures(e,t,i,s){let{stage:o,view:n,floor:a}=this.card,r=o.getBoundingClientRect();for(let c of this.card.ui.querySelectorAll(".focusbar, .stove-status button:not([hidden]), .camera, .view-tools > button, .fleet > button")){let l=c.getBoundingClientRect();l.width&&l.height&&t.push([l.x-r.x+l.width/2,l.y-r.y+l.height/2,l.width,l.height])}for(let{anchor:c,point:l,count:h}of e.values()){if(!h)continue;let[f,u]=n.project([l[0],l[1]+a.elevation,l[2]]),d=i<380?66:72,p=It(f,u,d*h,i,s,t);if(c.hidden=!p,!p)continue;t.push(p);let[g,v]=p;c.style.setProperty("--step",d+"px"),c.style.transform=`translate3d(${Math.round(g)}px,${Math.round(v)}px,0) translate(-50%, -50%)`;let x=f-g,C=u-v+11;c.style.setProperty("--distance",Math.hypot(x,C)+"px"),c.style.setProperty("--angle",Math.atan2(C,x)+"rad")}}sync(){let{state:e,ha:t,buttons:i}=this.card;this.fleet.sync();for(let{entity:s,room:o,badge:n}of this.stoves){let a=t.states[s],r=Q(a),c=a?.attributes?.unit_of_measurement,l=r&&["W","kW"].includes(c)&&Number.isFinite(Number(a.state))?" \xB7 "+Number(Number(a.state).toFixed(c==="W"?0:2))+" "+c:"",h=(this.current?"":(o.name||o.id)+" \xB7 ")+he("stove",o)+(r==null?" unknown":" on")+l;n.hidden=r===!1||!!this.current&&this.current!==o,n.dataset.power=r==null?"unknown":r?"on":"off",n.lastChild.textContent!==h&&(n.lastChild.textContent=h),n.title=h+" \xB7 "+(this.current===o?"View details":"Go to "+(o.name||o.id)),n.setAttribute("aria-label",n.title)}for(let{heat:s,room:o}of this.pins)s&&(s.hidden=this.current!==o||!e[":device:"+o.id+":stove"]);for(let{nodes:s}of this.groups)for(let o of s){let{item:{key:n,entity:a},label:r,btn:c,value:l,docked:h,footer:f}=o;if(o.item.air){this.card.air.paint(o);continue}if(o.item.pump){this.card.pumps.paint(o);continue}let u=t.states[a];if(o.item.kind){let x=a?Q(u):!!e[":device:"+o.item.roomId+":tv"];o.surface&&(o.surface.hidden=!x);let C=x==null?"Unknown":x?"On":"Off",T=["washer","dishwasher"].includes(o.item.kind)?We(t.states,this.card.cfg.devices[o.item.roomId],o.item.kind):null,_=r+" \xB7 "+(T?.summary||C),A={washer:"Washer",dishwasher:"Dishwasher",induction:"Hob",stove:"Stove"};o.caption.textContent=o.fixture&&A[o.item.symbol]||_,h&&(h.caption.textContent=_);for(let L of[c,h?.btn,f,o.pin])L&&(L.dataset.power=x==null?"unknown":x?"on":"off",L.title=_+(a?" \xB7 Hold for details":" \xB7 Preview only"),L.setAttribute("aria-label",L.title),L===f&&(L.lastChild.textContent=_));continue}let d=(n?i.get(n).disabled:a&&!de(u))||this.pending.has(a)||this.card.commands.lights.has(a),p=n?e[n]>0:a?.startsWith("light.")?this.card.commands.level(a)>0:u?.state==="on"||a?.startsWith("climate.")&&u?.state!=="off"&&!d;if(n&&e[":rgb:"+n]!=null){let x=e[":rgb:"+n];for(let C of[c,h?.btn,i.get(n)])C&&(C.classList.toggle("rainbow",p&&x===-1),C.style.setProperty("--lamp",x===-1?"#f599c3":"#"+x.toString(16).padStart(6,"0")),C.classList.toggle("rgb-lamp",p))}let g=u?.attributes||{},v=a?.startsWith("climate.")?g.current_temperature!=null?g.current_temperature+"\xB0":"":a?.startsWith("sensor.")&&de(u)?u.state+(g.unit_of_measurement||""):"";l.textContent=v,h&&(h.value.textContent=v);for(let x of[c,h?.btn,f])x&&(x.disabled=d,x.setAttribute("aria-pressed",!!p),x.setAttribute("aria-busy",this.card.commands.lights.has(a)),x.title=r+" \xB7 "+(d?"Unavailable":a?v||u?.state:"Unlinked light \xB7 Preview only"))}for(let s of this.groups){let{summary:o,room:n,lights:a}=s,r=a.filter(h=>h.btn.getAttribute("aria-pressed")==="true").length,c=n.name||n.id;o.setAttribute("aria-pressed",r>0);let l=this.preferred(s);if(o.title=r?c+" \xB7 "+r+" on \xB7 Turn off room lights":l.length?c+" \xB7 Turn on "+l.map(h=>h.label).join(", "):"Focus "+c,o.dataset.preview){let h=a.filter(f=>f.btn.dataset.preview).length;o.title+=" \xB7 "+h+" unlinked "+(h===1?"light":"lights")+" (preview only)"}n===this.current&&(o.dataset.preview?this.roomButton.dataset.preview="true":delete this.roomButton.dataset.preview,this.roomButton.hidden=!a.length||!r&&!l.length,this.roomButton.title=o.title,this.roomButton.setAttribute("aria-label",o.title),this.roomButton.setAttribute("aria-pressed",r>0)),o.setAttribute("aria-label",o.title)}this.ac&&this.paintClimate()}info(e){W(this.card,e)}act({entity:e,key:t,action:i,kind:s,pump:o,air:n,roomId:a}){if(n)return this.card.air.toggle(a,n);if(o)return this.card.pumps.toggle(o);if(s==="tv"&&!e){let r=":device:"+a+":tv";return this.card.local[r]=!this.card.local[r],this.card.notice("TV preview only. Link it in Devices.",1800),this.card.sync()}if(s&&this.card.appliances.has(s,e,a))return this.card.appliances.show(s,e,a);if(s)return this.info(e);if(!e)return this.card.toggle(t);if(i||(i=xe(e)[0]),i!=="none"){if(i==="more-info")return this.info(e);if(i==="climate")return this.climate(e);if(i==="toggle"&&t)return this.card.toggle(t);if(i==="toggle"&&e.startsWith("light."))return this.card.commands.changeLight(e);this.call(e,i==="activate"?"turn_on":i)}}async call(e,t,i={}){if(!(this.pending.has(e)||!de(this.card.ha.states[e]))){this.pending.add(e),this.sync();try{await this.card.ha.callService(e.split(".")[0],t,{entity_id:e,...i})}catch{this.card.rooms===this&&this.card.notice("Unable to change "+e+". Check device availability and permissions.")}finally{this.pending.delete(e),this.card.rooms===this&&this.sync()}}}climate(e){if(this.ac=e,this.panel.hidden=!e,this.panel.replaceChildren(),!e)return;let{cfg:t,home:i}=this.card,s=new Set(t.controls.filter(c=>c.entity===e).flatMap(c=>c.rooms)),o=i.floors.flatMap(c=>c.rooms.filter(l=>s.has(l.id)).map(l=>l.name||l.id)),n=P("div","ac-title"),a=t.controls.find(c=>c.entity===e)?.name||this.card.ha.states[e]?.attributes?.friendly_name||e;n.append(P("strong","",a),y("close","Close climate",()=>this.climate(null)));let r=P("div","ac-adjust");this.temp=P("b","target"),this.currentTemp=P("div","ac-current"),this.dec=y("minus","Lower target",()=>this.adjust(-1)),this.inc=y("plus","Raise target",()=>this.adjust(1)),r.append(this.dec,this.temp,this.inc),this.modes=P("div","ac-modes"),this.panel.append(n,P("div","ac-rooms",o.join(" \xB7 ")),r,this.currentTemp,this.modes,y("chevron","Climate details",()=>this.info(e),"More details")),this.paintClimate()}adjust(e){let t=this.card.ha.states[this.ac]?.attributes;if(!Number.isFinite(t?.temperature))return;let i=t.target_temp_step>0?t.target_temp_step:1,s=X(+(t.temperature+i*e).toFixed(3),t.min_temp??-1/0,t.max_temp??1/0);this.call(this.ac,"set_temperature",{temperature:s})}paintClimate(){let e=this.card.ha.states[this.ac],t=e?.attributes||{},i=this.card.ha.config?.unit_system?.temperature||"\xB0C",s=!de(e)||this.pending.has(this.ac),o=Number.isFinite(t.temperature)&&(t.supported_features==null||t.supported_features&1);this.temp.textContent=o?t.temperature+i:"\u2014",this.dec.disabled=s||!o||t.temperature<=t.min_temp,this.inc.disabled=s||!o||t.temperature>=t.max_temp,this.currentTemp.textContent=de(e)?[t.current_temperature!=null?"Room "+t.current_temperature+i:"",t.hvac_action||e.state].filter(Boolean).join("  \xB7  "):"Unavailable";let n=Array.isArray(t.hvac_modes)?t.hvac_modes:[];this.modes.dataset.keys!==n.join(",")&&(this.modes.dataset.keys=n.join(","),this.modes.replaceChildren(...n.map(a=>{let r=a.replaceAll("_"," ");return y("",r,()=>this.call(this.ac,"set_hvac_mode",{hvac_mode:a}),r)})));for(let[a,r]of[...this.modes.children].entries())r.disabled=s,r.setAttribute("aria-pressed",e?.state===n[a])}};async function Ct(m,e,t,i,s={}){if(!e.image)throw new Error("Add an image for this floor to enable Lite mode.");let o=document.createElement("div");o.className="poster";let n=new Map,a=[],r=[],c,l=!1,h=b=>(n.has(b)||n.set(b,t(b).then(w=>w.blob()).then(w=>{if(l)throw new DOMException("Disposed","AbortError");return URL.createObjectURL(w)})),n.get(b)),f=()=>{let b=document.createElement("img");return b.alt="",b.draggable=!1,o.append(b),b},u=f();function d({sky:b,vehicle:w,gate:k,":panels":z}){let M=w>=.5;if(e.exterior){let E=b+(M?"-away":"")+(k>=.5?"-open":"");if(z&&e.panels?.[b])return e.panels[E]||e.panels[b];if(e.variants?.[E])return e.variants[E]}return k>=.5&&e.gate?.[M?"open_away":"open"]?.[b]||M&&e.vehicle?.away?.[b]||["night","dusk"].includes(b)&&e[b]||e.image}let p,g,v,x,C=s;function S(){if(!x)return;let{info:b,photo:w,position:k}=x,z=m.clientWidth,M=m.clientHeight,q=b.wheels.front?fe(z,M):Ke(z,M);w.style.width=w.style.height=q+"px";let E={};for(let[R,[G,I]]of Object.entries(b.wheels))E[R]=[z/2+(G-.5)*q,M/2+(I-.5)*q,R==="fr"||R==="rr"];k(E,z,M)}function T([b,w,k]){let{target:z,azimuth:M=45,elevation:q=35.264,span:E}=e.camera,R=M*Math.PI/180,G=q*Math.PI/180,I=Math.min(o.offsetWidth/E[0],o.offsetHeight/E[1]);b-=z[0],w-=z[1],k-=z[2];let ee=(Math.cos(R)*b-Math.sin(R)*k)*I,se=(Math.sin(G)*(Math.sin(R)*b+Math.cos(R)*k)-Math.cos(G)*w)*I,{zoom:Z,cx:oe,cy:te}=A;return[m.clientWidth/2+(ee-oe)*Z,m.clientHeight/2+(se-te)*Z]}let _={zoom:1,cx:0,cy:0},A=_;function L(b,w,k=!1){g=b?[b,w]:null;let z=A;A=_;let M=m.clientWidth,q=m.clientHeight,[E,R]=b?T(b):[M/2,q/2],G=e.camera&&Math.min(o.offsetWidth/e.camera.span[0],o.offsetHeight/e.camera.span[1]),I={zoom:b?Math.max(1,Math.min(8,Math.min(M,q/(e.roofView?1.08:.8))/(w*G))):1,cx:E-M/2,cy:R-q/2},ee=performance.now(),se=!k&&!matchMedia("(prefers-reduced-motion: reduce)").matches;cancelAnimationFrame(v);let Z=oe=>{let te=se?1-Math.pow(1-Math.min(1,Math.max(0,(oe-ee)/320)),3):1;A={};for(let ae of Object.keys(I))A[ae]=z[ae]+te*(I[ae]-z[ae]);o.style.transform=`scale(${A.zoom}) translate(${-A.cx}px,${-A.cy}px)`,p?.(),te<1&&(v=requestAnimationFrame(Z))};Z(ee)}function j(){S();let b=Math.min(m.clientWidth/u.naturalWidth,m.clientHeight/u.naturalHeight);Number.isFinite(b)&&(o.style.width=b*u.naturalWidth+"px",o.style.height=b*u.naturalHeight+"px",g?L(...g,!0):p?.())}let N=new ResizeObserver(j);function U(){l=!0,cancelAnimationFrame(v),N.disconnect(),o.remove();for(let b of n.values())b.then(w=>URL.revokeObjectURL(w),()=>{});n.clear()}try{c=d(s);try{u.src=await h(c),await u.decode()}catch(b){if(c===e.image||l)throw b;c=e.image,u.src=await h(c),await u.decode()}for(let b of[...H(e),...Object.entries(e.overlays||{}).map(([w,k])=>({id:w,overlay:k})),{...e.gate,id:"gate"},{...e.vehicle,id:"vehicle"}]){if(b.overlay){let w=b.rgb?document.createElement("div"):f();b.rgb&&(w.className="lite-rgb",o.append(w)),w.style.opacity="0",w.classList.toggle("add",!["gate","vehicle"].includes(b.id)),a.push({overlay:w,id:b.id,name:b.overlay,rgb:b.rgb})}if(b.pin&&!e.rooms?.some(w=>w.id===b.room)){let w=document.createElement("button");w.className="pin",w.dataset.zone=b.id,w.style.left=b.pin[0]+"%",w.style.top=b.pin[1]+"%",w.title=b.name||b.id,w.setAttribute("aria-label",w.title),w.onclick=()=>i(b.id),o.append(w),r.push([w,b.id])}}j(),m.append(o),N.observe(m)}catch(b){throw U(),b}return{dispose:U,project:e.camera?T:null,pickVehicle(b,w){if(!e.camera)return;let k=m.getBoundingClientRect(),z=b.clientX-k.left,M=b.clientY-k.top,q=1/0,E;for(let R of B(e)){let G=R.inspection?.bounds;if(!w.has(R.node)||!G||R.node===(e.base||e).vehicle?.node&&C.vehicle>=.5)continue;let[I,ee,se,Z,oe,te]=G,[ae,Et]=T([(I+Z)/2,(ee+oe)/2,(se+te)/2]),jt=T([I,ee,te]),Nt=T([Z,oe,se]),Ot=Math.max(6,Math.abs(jt[0]-Nt[0])*.48),Ne=Math.hypot(z-ae,1.35*(M-Et))/Ot;Ne<1&&Ne<q&&(q=Ne,E=R.node)}return E},inspect(b,w,k){x?.photo.remove(),x=null;let z=B(e).find(E=>E.node===b)?.inspection;if(!z)return!1;let M=document.createElement("img");M.className="vehicle-photo",M.draggable=!1,M.alt="",m.append(M),x={info:z,photo:M,position:w},S();let q=()=>{l||x?.photo!==M||(M.remove(),x=null,k?.())};return M.onerror=q,h(z.image).then(E=>{x?.photo===M&&(M.src=E)}).catch(q),"lite"},focus:L,listen(b,w){p=b,b(),w()},capture(){let b=document.createElement("canvas"),w=m.getBoundingClientRect(),k=o.getBoundingClientRect(),z=Math.min(1,Math.sqrt(85e4/(w.width*w.height)));b.width=w.width*z,b.height=w.height*z;let M=b.getContext("2d");M.scale(z,z);for(let q of o.querySelectorAll("img"))q.naturalWidth&&(M.globalCompositeOperation=q.classList.contains("add")?"screen":"source-over",M.globalAlpha=Number(q.style.opacity||1),M.drawImage(q,k.left-w.left,k.top-w.top,k.width,k.height));return b},update(b){C=b;let w=d(b);w!==c&&(c=w,h(w).then(k=>{!l&&w===c&&(u.src=k)},()=>{!l&&c===w&&(c=e.image)})),u.style.filter=w===e.image&&b.sky!=="day"?b.sky==="night"?"brightness(.52) saturate(.74)":"sepia(.18) brightness(.82)":"none";for(let k of a){let z=b[k.id]??0;if(z>0&&!k.loaded&&(k.loaded=!0,h(k.name).then(M=>{l||(k.rgb?k.overlay.style.setProperty("--mask",'url("'+M+'")'):k.overlay.src=M)},()=>{k.loaded=!1})),k.rgb){let M=b[":rgb:"+k.id]??16738756;k.overlay.classList.toggle("rainbow",M===-1&&z>0),k.overlay.style.backgroundColor=M===-1?"#ff74b4":"#"+M.toString(16).padStart(6,"0")}k.overlay.style.opacity=z}for(let[k,z]of r)k.disabled=b[z]==null,k.setAttribute("aria-pressed",b[z]>0)}}}var Mt=`/* Appliance overview and device close-ups. */
aside .appliance-menu {
  order: -1;
  position: relative;
  background: var(--panel);
  color: var(--ink);
  border: 1px solid var(--line);
  border-radius: 13px;
  padding: 0 10px;
  font-size: 13px;
  font-weight: 600;
  min-height: 40px;
}
.appliance-count {
  font-variant-numeric: tabular-nums;
  display: grid;
  place-items: center;
  min-width: 19px;
  height: 19px;
  padding: 0 4px;
  background: var(--zen);
  color: #fff;
  border-radius: 20px;
  font-size: 11px;
}
@media (max-width: 1040px) {
  aside .appliance-menu span {
    display: none;
  }
  aside .appliance-menu {
    padding: 0;
  }
  .appliance-count {
    position: absolute;
    right: -4px;
    top: -5px;
  }
}
.has-appliances.compact .identity {
  max-width: calc(100% - 136px);
}
.has-appliances.compact .appliance-menu span {
  display: none;
}
.has-appliances.compact .appliance-menu {
  padding: 0;
}
.has-appliances.compact .appliance-count {
  position: absolute;
  right: -4px;
  top: -5px;
}
.appliances {
  --muted: #586d65;
  --accent: #1e6154;
  --on: #d7eee5;
  --flat: #fcfcf8;
  --pale: #eff1eb;
  background: var(--paper);
  color: var(--ink);
  font: inherit;
  padding: 20px;
  border: 1px solid var(--line);
  width: min(430px, calc(100vw - 24px));
  border-radius: 24px;
  box-shadow: 0 24px 86px #091f2933;
  max-height: calc(100dvh - 28px);
  overscroll-behavior: contain;
}
.appliances::backdrop {
  background: #17252161;
  backdrop-filter: blur(3px);
}
[data-sky='night'] .appliances {
  --muted: #bccdce;
  --accent: #ace6cf;
  --on: #214b43;
  --flat: #263541;
  --pale: #344552;
}
.a-head,
.a-top,
.a-actions,
.a-request > div {
  display: flex;
  gap: 12px;
  align-items: center;
}
.a-head {
  justify-content: space-between;
  margin: 0 0 14px;
}
.appliances button {
  border-radius: 12px;
  min-height: 42px;
  font-size: 13px;
  line-height: 1.2;
  font-weight: 600;
  color: var(--ink);
}
.a-head button {
  background: var(--flat);
  border: 1px solid var(--line);
  width: 42px;
}
.appliances h2,
.appliances h3,
.appliances p {
  margin: 0;
  letter-spacing: -0.02em;
}
.appliances h2 {
  font-size: 23px;
  font-weight: 650;
}
.appliances h3 {
  font-size: 16px;
  line-height: 1.31;
}
.appliances p,
.a-room,
.a-meta {
  font-size: 13px;
  color: var(--muted);
  line-height: 1.4;
}
.a-room {
  font-size: 12px;
  margin-bottom: 2px;
}
.a-meta {
  margin-top: 3px;
  overflow-wrap: anywhere;
  font-variant-numeric: tabular-nums;
}
.a-list {
  display: grid;
  gap: 10px;
}
.a-item,
.a-request {
  padding: 14px 14px 8px;
  background: var(--flat);
  border: 1px solid var(--line);
  border-radius: 17px;
}
.a-top {
  align-items: flex-start;
}
.a-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin: 0 0 12px;
  padding: 4px;
  border-radius: 16px;
  background: var(--pale);
}
.a-tabs button {
  flex: 1;
  padding: 0 8px;
  min-width: 0;
  overflow-wrap: anywhere;
}
.a-tabs button[aria-pressed='true'] {
  background: var(--flat);
  color: var(--accent);
  box-shadow: 0 1px 4px #071e2319;
}
.a-tabs button[data-state='on']::before {
  content: '';
  border-radius: 50%;
  width: 6px;
  height: 6px;
  background: var(--accent);
  flex: none;
}
.a-art {
  display: grid;
  place-items: center;
  background: var(--pale);
  height: clamp(104px, 31dvh, 250px);
  border-radius: 14px;
  margin-bottom: 18px;
}
.a-art img,
.a-art svg {
  height: clamp(86px, 26dvh, 210px);
  object-fit: contain;
  width: 100%;
  filter: drop-shadow(0 11px 7px #2035312b);
}
.a-art svg {
  fill: initial;
  stroke: none;
}
.a-top .a-meta {
  color: var(--ink);
  font-size: 14px;
}
.a-top .a-room {
  font-size: 13px;
}
.a-item[data-state='on'] .a-status::before {
  content: '\u25CF';
  font-size: 10px;
  margin-right: 6px;
}
@media (max-width: 405px) {
  .appliances {
    padding: 13px;
  }
  .a-tabs button {
    padding: 0 4px;
    gap: 4px;
  }
  .a-actions {
    flex-wrap: wrap;
  }
}
.a-item:not([data-state='on']) .a-glow {
  opacity: 0;
}
.a-item[data-state='on'] .a-art {
  background: var(--on);
}
.a-item[data-machine='stove'][data-state='on'] .a-art {
  background: #fae6cf;
}
.a-copy {
  min-width: 0;
  flex: 1;
}
.a-status {
  border-radius: 9px;
  padding: 5px 8px;
  background: var(--pale);
  color: var(--muted);
  max-width: 32%;
  font-size: 12px;
  overflow-wrap: anywhere;
  line-height: 1.3;
}
.a-item[data-state='on'] .a-status {
  color: var(--accent);
  background: var(--on);
}
.a-item[data-machine='stove'][data-state='on'] .a-status {
  color: #8d3516;
  background: #ffddbf;
}
.a-actions {
  margin-top: 11px;
  padding-top: 6px;
  border-top: 1px solid var(--line);
  gap: 5px;
}
.a-actions button {
  padding: 0 9px;
  color: var(--accent);
}
.a-actions button svg {
  width: 17px;
  height: 17px;
}
.a-actions .a-power {
  margin-left: auto;
  background: var(--zen);
  color: #fff;
  padding: 0 13px;
}
.a-item[data-state='on'] .a-power {
  color: var(--ink);
  background: var(--pale);
}
.a-request {
  padding: 20px;
}
.a-request p {
  margin: 10px 0 20px;
  line-height: 1.6;
  overflow-wrap: anywhere;
}
.a-request button {
  flex: 1;
  background: var(--pale);
}
.a-request button:last-child {
  background: var(--zen);
  color: white;
}
.appliances button.a-power:hover:not(:disabled),
.a-request button:last-child:hover {
  color: white;
  background: #164d42;
}
.a-message:empty {
  display: none;
}
.appliances .a-message {
  padding: 14px 4px 0;
}
@media (max-width: 460px) {
  .appliances {
    padding: 14px;
    border-radius: 20px;
  }
  .a-item {
    padding: 12px 10px 6px;
  }
  .a-top {
    gap: 9px;
  }
  .a-actions button {
    padding: 0 5px;
    min-height: 44px;
  }
  .a-actions .a-power {
    padding: 0 10px;
  }
  .a-status {
    padding: 4px 6px;
  }
}
.fixture-focus .rooms .room,
.fixture-focus .rooms .heat {
  display: none;
}
[data-appliance='washer'][data-power='on']:is(.device, .appliance-pin),
[data-appliance='dishwasher'][data-power='on']:is(.device, .appliance-pin) {
  background: #caf1e7;
  color: #104a3e;
  box-shadow: 0 0 0 2px #317d674a;
}
footer [data-appliance='dishwasher'][data-power='on'] svg,
footer [data-appliance='washer'][data-power='on'] svg {
  color: #179883;
}
.has-appliances.focused
  .room-dock
  .device:is([data-appliance='stove'], [data-appliance='washer'], [data-appliance='dishwasher']) {
  margin: 0 6px;
  width: auto;
  max-width: 204px;
  min-height: 58px;
  border-radius: 17px;
  gap: 10px;
  justify-content: flex-start;
  padding: 8px 15px;
}
.has-appliances.focused .room-dock [data-appliance]:not([data-appliance='tv']) .caption {
  position: static;
  max-width: 146px;
  margin: 0;
  font-size: 13px;
  font-weight: 600;
  line-height: 1.4;
  white-space: normal;
  text-align: left;
  color: inherit;
  box-shadow: none;
  background: none;
  padding: 0;
  overflow-wrap: anywhere;
}
.has-appliances.focused .room-dock .room:has([data-appliance]:not([data-appliance='tv'])) {
  gap: 10px;
}
@media (max-width: 399px) {
  .appliances button {
    font-size: 12px;
  }
  .a-actions {
    gap: 2px;
  }
  .a-actions button {
    padding: 0 7px;
    min-width: 0;
  }
  .a-actions .a-power {
    padding: 0 10px;
  }
}
`;var _t=`:host {
  display: block;
  min-width: 0;
  --zen: #276356;
}
* {
  box-sizing: border-box;
}
[hidden],
footer:empty,
.camera:empty,
.motion:empty,
.message:empty {
  display: none !important;
}
ha-card {
  --paper: #f6f5ef;
  --ink: #25332f;
  --dim: #65726e;
  --line: #26332916;
  --panel: #fffefaed;
  --float: 0 2px 5px #393a2410, 0 7px 19px #393a2408;
  --glow: #ffe7b1;
  --warm: #99621b;
  background: var(--paper);
  color: var(--ink);
  font: 500 14px/1.4 var(--ha-font-family-body, Arial, sans-serif);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  position: relative;
  border: 1px solid var(--line);
  border-radius: var(--ha-card-border-radius, 20px);
  transition:
    background-color 0.35s,
    color 0.25s;
}
ha-card[data-sky='dusk'] {
  --paper: #f4e5d7;
  --dim: #7f6457;
  --panel: #fffbf4ed;
}
ha-card[data-sky='night'] {
  --paper: #18232e;
  --panel: #253340f2;
  --line: #fff2;
  --ink: #fff6e7;
  --dim: #b9c4c6;
  --warm: #ffda81;
  --glow: #f4b65032;
  background: var(--paper);
}
button,
select,
input {
  font: inherit;
  color: inherit;
  cursor: pointer;
  accent-color: var(--zen);
}
button {
  border: none;
  background: none;
  padding: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  min-height: 40px;
  min-width: 40px;
  flex-shrink: 0;
  transition: background 0.18s;
  -webkit-tap-highlight-color: transparent;
}
button:disabled {
  opacity: 0.52;
  cursor: default;
}
button:focus-visible,
select:focus-visible,
input:focus-visible {
  outline: 2px solid var(--zen);
  outline-offset: -2px;
}
button:active:not(:disabled) {
  transform: scale(0.97);
}
@media (hover: hover) {
  button:hover:not(:disabled):not([aria-pressed='true']):not([aria-checked='true']) {
    background: var(--line);
  }
}
svg {
  width: 19px;
  height: 19px;
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 1.8;
  flex: none;
}
header,
.identity,
nav,
footer,
.motion,
aside,
section div,
section label {
  display: flex;
  align-items: center;
}
header {
  padding: 16px 20px 0;
  gap: 14px;
  justify-content: space-between;
  z-index: 1;
}
.identity {
  min-width: 0;
  gap: 10px;
}
.mark {
  width: 39px;
  height: 39px;
  flex-shrink: 0;
  background: var(--zen);
  color: white;
  display: grid;
  place-items: center;
  border-radius: 13px;
}
.mark svg {
  width: 26px;
  height: 26px;
  stroke-width: 1.45;
}
.info {
  display: flex;
  flex-direction: column;
  min-width: 0;
  gap: 2px;
}
strong,
small {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
strong {
  font-weight: 630;
  font-size: 18px;
  letter-spacing: -0.045em;
  line-height: 1.25;
}
small {
  font-size: 12px;
  color: var(--dim);
  letter-spacing: 0.01em;
  font-weight: 450;
}
nav {
  padding: 3px;
  background: var(--line);
  border-radius: 14px;
  overflow: auto;
  max-width: 54%;
  scrollbar-width: none;
}
nav:empty {
  display: none;
}
ha-card:not(.compact) header {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
}
ha-card:not(.compact) nav {
  max-width: min(440px, 44vw);
}
ha-card:not(.compact) aside {
  justify-self: end;
  grid-column: 3;
}
nav button {
  padding: 0 15px;
  border-radius: 11px;
  font-size: 13px;
  min-height: 35px;
  color: var(--dim);
}
nav button[aria-pressed='true'] {
  background: var(--panel);
  color: var(--ink);
  box-shadow: var(--float);
  font-weight: 600;
}
aside {
  gap: 3px;
  flex-shrink: 0;
}
aside button {
  border-radius: 50%;
}
aside button:first-child {
  color: var(--warm);
  background: var(--panel);
}
main {
  flex: 1;
  position: relative;
  min-height: 0;
}
.stage {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  overflow: hidden;
}
.stage canvas {
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  position: absolute;
  cursor: grab;
}
.stage canvas:active {
  cursor: grabbing;
}
.poster {
  position: relative;
}
.poster img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  transition: opacity 0.22s;
}
.poster img.add {
  mix-blend-mode: screen;
}
.poster {
  isolation: isolate;
}
.pin {
  position: absolute;
  z-index: 1;
  transform: translate(-50%, -50%);
  border-radius: 50%;
}
.pin:active:not(:disabled) {
  transform: translate(-50%, -50%);
}
.pin:before {
  content: '';
  width: 10px;
  height: 10px;
  border: 2px solid white;
  border-radius: 50%;
  background: #344d43;
  box-shadow: 0 1px 4px #0006;
}
.pin[aria-pressed='true']:before {
  background: #ffba35;
  box-shadow:
    0 0 5px 3px #efb03e99,
    0 0 23px 12px #ffbd4d66;
}
.motion,
.camera,
section,
.notice {
  position: absolute;
  box-shadow: var(--float);
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: 14px;
}
.motion,
.camera {
  overflow: hidden;
  bottom: 12px;
}
.motion {
  max-width: calc(100% - 92px);
  overflow-x: auto;
  white-space: nowrap;
  right: 70px;
  font-size: 12px;
}
.motion > * {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  padding: 0 12px;
  gap: 6px;
  height: 40px;
}
.motion > * + * {
  border-left: 1px solid var(--line);
}
.motion svg {
  width: 17px;
}
.motion button {
  color: white;
  background: var(--zen);
}
.motion button:hover:not(:disabled) {
  background: var(--zen);
  filter: brightness(1.1);
}
.camera {
  right: 18px;
  display: flex;
  flex-direction: column;
}
.camera button + button {
  border-top: 1px solid var(--line);
}
footer {
  border-top: 1px solid var(--line);
  padding: 12px 16px;
  gap: 6px;
  overflow: auto;
  scrollbar-width: thin;
}
footer button {
  border-radius: 13px;
  align-items: center;
  gap: 9px;
  padding: 7px 12px 7px 8px;
  min-height: 44px;
  white-space: nowrap;
  font-size: 13px;
}
footer svg {
  border-radius: 50%;
  background: var(--line);
  width: 30px;
  height: 30px;
  padding: 6px;
  color: var(--dim);
}
footer button[aria-pressed='true'] {
  background: var(--panel);
  box-shadow: var(--float);
}
footer button[aria-pressed='true'] svg {
  background: var(--glow);
  color: var(--warm);
}
footer button[aria-pressed='true'] path {
  fill: var(--glow);
}
footer button[data-preview],
.room-switch[data-preview] {
  position: relative;
}
.message {
  max-width: 86%;
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  text-align: center;
  color: var(--dim);
  overflow-wrap: anywhere;
}
.message button {
  display: flex;
  margin: 10px auto;
  background: var(--zen);
  color: white;
  border-radius: 10px;
  padding: 0 15px;
}
.shade {
  position: absolute;
  inset: 0;
  z-index: 3;
  background: #1f2d2517;
}
section {
  right: 12px;
  top: 12px;
  z-index: 4;
  padding: 12px 16px;
  width: min(296px, 94%);
  max-height: calc(100% - 24px);
  overflow: auto;
}
section div,
section label {
  justify-content: space-between;
  gap: 5px;
}
section div {
  font-size: 16px;
  margin-bottom: 6px;
}
section label {
  padding: 9px 0;
  border-top: 1px solid var(--line);
  font-size: 13px;
}
section select {
  background: var(--paper);
  border: 1px solid var(--line);
  border-radius: 9px;
  padding: 8px;
}
.preview-switch {
  cursor: pointer;
  min-height: 46px;
}
#hide-unlinked {
  appearance: none;
  -webkit-appearance: none;
  margin: 0;
  border-radius: 14px;
  width: 42px;
  height: 24px;
  background: var(--dim);
  padding: 3px;
}
#hide-unlinked:checked {
  background: var(--zen);
}
#hide-unlinked::before {
  content: '';
  display: block;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: white;
}
#hide-unlinked:checked::before {
  transform: translateX(18px);
}
#hide-unlinked:focus-visible {
  outline-color: var(--ink);
  outline-offset: 2px;
}
.hide-unlinked .pin[data-preview],
.hide-unlinked .preview-key span:first-child,
ha-card:not(.hide-unlinked) .preview-key span:last-child {
  display: none;
}
section p {
  margin: 6px 0;
  font-size: 12px;
  color: var(--dim);
}
.notice {
  bottom: 78px;
  left: 50%;
  transform: translateX(-50%);
  max-width: 94%;
  padding: 8px 15px;
  z-index: 5;
  min-width: 180px;
  text-align: center;
}
.compact header {
  flex-wrap: wrap;
  gap: 6px;
  padding: 12px 12px 0;
}
.compact nav {
  order: 3;
  max-width: 100%;
  width: 100%;
  margin-top: 5px;
}
.compact nav button {
  flex: 1;
  padding: 0 9px;
}
.compact .identity {
  max-width: calc(100% - 90px);
}
.compact footer {
  padding: 8px;
  gap: 3px;
}
.compact .motion {
  max-width: calc(100% - 70px);
  right: auto;
  left: 9px;
  bottom: 8px;
}
.compact .motion > * {
  flex-shrink: 0;
  padding: 0 8px;
}
.compact .camera {
  bottom: 8px;
  right: 9px;
}
.compact .stage {
  bottom: 37px;
}
.compact .camera {
  flex-direction: row;
}
.compact .camera button:not(:last-child) {
  display: none;
}
.compact .camera button + button {
  border: 0;
}
.compact .mark {
  width: 34px;
  height: 34px;
}
.compact strong {
  font-size: 16px;
}
.tiny .motion span {
  max-width: 110px;
  overflow: hidden;
}
.tiny .motion > div:first-child {
  display: none;
}
@media (prefers-reduced-motion: reduce) {
  * {
    transition: none !important;
  }
}

:host {
  width: 100%;
}
:host([data-panel]) ha-card {
  border: 0;
  border-radius: 0;
  box-shadow: none;
}
:host([data-dark]) ha-card {
  --paper: #171e24;
  --ink: #edf3f0;
  --dim: #a8b6b8;
  --panel: #293238f5;
  --line: #d1efef1a;
  --float: 0 2px 5px #0002, 0 10px 24px #0001;
  --warm: #ffda90;
  --glow: #e9a64833;
  color-scheme: dark;
}
:host([data-dark]) ha-card[data-sky='dusk'] {
  --paper: #242125;
  --panel: #353136f5;
}
:host([data-dark]) ha-card[data-sky='night'] {
  --paper: #101922;
  --panel: #202d39f5;
}
header,
footer {
  flex-shrink: 0;
}
aside .solar + button {
  background: var(--panel);
  color: var(--warm);
}
.solar {
  position: relative;
  font-size: 12px;
  color: var(--dim);
  margin-right: 8px;
  padding: 4px 0 7px;
  display: flex;
  align-items: center;
  gap: 6px;
  font-variant-numeric: tabular-nums;
  white-space: pre;
}
.solar i,
.solar i:before {
  position: absolute;
  inset: auto 0 1px;
  height: 3px;
  background: var(--line);
  border-radius: 4px;
}
.solar i:before {
  content: '';
  bottom: 0;
  transform: scaleX(var(--progress));
  transform-origin: left;
  background: var(--warm);
}
.solar svg {
  width: 15px;
  height: 15px;
  color: var(--warm);
}
.narrow .solar svg,
.tiny .solar {
  display: none;
}
.narrow:not(.compact) .solar {
  font-size: 10px;
  margin-right: 1px;
}
.compact .solar {
  font-size: 10px;
  margin-right: 2px;
}
.compact .identity {
  flex: 1;
}
.still,
.rooms {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  overflow: hidden;
}
.compact .rooms {
  height: calc(100% - 37px);
}
/* Fade a single opaque snapshot over the new floor. Live controls stay in
   their final hit regions even when Chromium composites a large Lite image. */
.still {
  background: var(--paper);
  z-index: 1;
}
.room {
  position: absolute;
  top: 0;
  left: 0;
  display: grid;
  grid-template-columns: repeat(auto-fit, var(--step));
  justify-items: center;
  align-items: center;
  grid-auto-rows: var(--step);
}
.device {
  position: relative;
  pointer-events: auto;
  border-radius: 50%;
  min-width: 0;
  min-height: 0;
  width: calc(var(--step) - 6px);
  height: calc(var(--step) - 6px);
  color: var(--ink);
  background: var(--panel);
  box-shadow: 0 2px 9px #101a213b;
  outline: 1px solid #ffffff44;
  transition:
    background-color 0.18s,
    box-shadow 0.18s;
}
.device[aria-pressed='true'] {
  background: #ffe7b1;
  color: #7d5211;
  box-shadow:
    0 0 0 3px #ffcc5340,
    0 2px 10px #592f092e;
}
.device[data-entity^='climate.'] {
  background: #e0f2ff;
  color: #134a72;
}
.device[aria-pressed='true'][data-entity^='climate.'] {
  background: #2676aa;
  color: white;
  box-shadow:
    0 0 0 3px #7cceff66,
    0 2px 10px #102f452e;
}
.device:hover:not(:disabled):not([aria-pressed='true']):not([aria-checked='true']) {
  background: var(--panel);
  color: var(--ink);
  box-shadow:
    0 0 0 3px #8fc6bc99,
    0 4px 12px #0003;
}
.device svg {
  width: 17px;
  height: 17px;
}
.device .caption,
.device .reading {
  display: none;
}
.focused .rooms .room {
  display: flex;
  height: 94px;
}
.focused .rooms .room.overflow {
  overflow-x: auto;
  scrollbar-width: none;
  scroll-snap-type: x mandatory;
}
.focused .rooms .device {
  flex: none;
  scroll-snap-align: center;
  margin-inline: calc((var(--step) - 52px) / 2);
}
.focused .rooms .caption {
  pointer-events: none;
}
.focused .device {
  width: 52px;
  height: 52px;
  margin-bottom: 22px;
}
.focused .device svg {
  width: 24px;
  height: 24px;
}
.focused .device .caption {
  display: block;
  position: absolute;
  top: calc(100% + 5px);
  padding: 3px 6px;
  border-radius: 7px;
  background: var(--panel);
  color: var(--ink);
  font-size: 11px;
  white-space: nowrap;
  text-overflow: ellipsis;
  overflow: hidden;
  max-width: calc(var(--step) - 4px);
  box-shadow: var(--float);
}
.focused .device .reading:not(:empty) {
  display: block;
  font-size: 10px;
  position: absolute;
  bottom: 2px;
  max-width: 48px;
  white-space: nowrap;
  text-overflow: ellipsis;
  overflow: hidden;
}
.focusbar,
.climate {
  position: absolute;
  background: var(--panel);
  box-shadow: var(--float);
  border: 1px solid var(--line);
  border-radius: 14px;
}
.focusbar {
  left: 20px;
  top: 14px;
  display: flex;
  align-items: center;
  max-width: 60%;
}
.focusbar:empty,
.focused:not(.gate-focus) .motion {
  display: none;
}
.focusbar button {
  min-width: 36px;
  border-radius: 12px;
}
.room-picker {
  min-height: 39px;
  min-width: 0;
  border: 0;
  background: transparent;
  field-sizing: content;
  padding: 0 12px;
  font-size: 13px;
  border-radius: 12px;
}
.room-picker option {
  background: var(--paper);
}
.compact .focusbar {
  left: 11px;
  top: 10px;
}
.climate {
  right: 17px;
  bottom: 86px;
  padding: 14px 18px;
  z-index: 3;
  width: min(308px, calc(100% - 24px));
  max-height: calc(100% - 100px);
  overflow: auto;
  border-radius: 20px;
  background: var(--paper);
  box-shadow: 0 8px 36px #0003;
}
.ac-title,
.ac-adjust,
.ac-modes {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.ac-rooms,
.ac-current {
  font-size: 13px;
  color: var(--dim);
}
.ac-adjust {
  margin: 16px 0 3px;
}
.ac-adjust button {
  border-radius: 50%;
  background: var(--panel);
  box-shadow: var(--float);
  width: 46px;
  height: 46px;
}
.ac-adjust .target {
  font-size: 32px;
  font-weight: 500;
  letter-spacing: -0.04em;
}
.ac-current {
  text-align: center;
  text-transform: capitalize;
}
.ac-modes {
  flex-wrap: wrap;
  gap: 4px;
  margin: 16px 0 7px;
}
.ac-modes button {
  border-radius: 11px;
  font-size: 13px;
  background: var(--line);
  flex: auto;
  padding: 0 11px;
  text-transform: capitalize;
}
.ac-modes button[aria-pressed='true'] {
  background: var(--zen);
  color: #fff;
}
.climate > button {
  flex-direction: row-reverse;
  color: var(--dim);
  font-size: 13px;
  width: 100%;
  border-radius: 9px;
}
footer {
  padding-bottom: max(10px, env(safe-area-inset-bottom, 0px));
  scrollbar-width: thin;
}
.compact .climate {
  right: 12px;
  bottom: 72px;
}
.focus-only:not(.focused) .rooms .room,
.focus-only:not(.focused) .rooms .appliance-pin {
  display: none;
}
.lite-rgb {
  position: absolute;
  inset: 0;
  pointer-events: none;
  -webkit-mask: var(--mask, linear-gradient(transparent, transparent)) center/100% 100%;
  mask: var(--mask, linear-gradient(transparent, transparent)) center/100% 100%;
  mix-blend-mode: screen;
}
.motion .gate-command {
  background: var(--panel);
  color: var(--ink);
}
.motion .gate-command svg {
  color: var(--warm);
}
.motion .gate-command:not(:disabled):after {
  content: '';
  width: 6px;
  height: 6px;
  margin: 3px 2px 0 5px;
  border: solid currentColor;
  border-width: 1.5px 1.5px 0 0;
  transform: rotate(-45deg);
}
.motion .gate-command[aria-label$='Close gate']:after {
  transform: rotate(135deg);
  margin-top: -3px;
}
.motion .gate-command:hover:not(:disabled) {
  background: var(--line);
  color: var(--ink);
}
button[aria-busy='true'][aria-pressed='true'] {
  opacity: 1;
}
.motion [data-binding='gate'][aria-busy='true'] {
  color: var(--warm);
  opacity: 1;
}
.gate-focus .motion > :not([data-binding='gate']) {
  display: none;
}
.device[aria-pressed='true'] svg {
  stroke-width: 2.2;
}
.device.rgb-lamp[aria-pressed='true'],
footer button.rgb-lamp[aria-pressed='true'] svg {
  background: var(--lamp);
  color: white;
  filter: drop-shadow(0 1px 3px #0005);
}
.rainbow[aria-pressed='true'].device,
footer button.rainbow[aria-pressed='true'] svg,
.lite-rgb.rainbow {
  animation: colorloop 9s linear infinite;
}
@keyframes colorloop {
  0%,
  100% {
    background-color: #ff4040;
  }
  16.67% {
    background-color: #ffff40;
  }
  33.33% {
    background-color: #40ff40;
  }
  50% {
    background-color: #40ffff;
  }
  66.67% {
    background-color: #4040ff;
  }
  83.33% {
    background-color: #ff40ff;
  }
}
@media (prefers-reduced-motion: reduce) {
  .rainbow[aria-pressed='true'].device,
  footer button.rainbow[aria-pressed='true'] svg,
  .lite-rgb.rainbow {
    animation: none;
  }
}
.focused .device:has(.reading:not(:empty)) svg {
  margin-bottom: 9px;
  width: 21px;
  height: 21px;
}
.room-switch[aria-pressed='true'] {
  background: #ffe7b1;
  color: #7d5211;
}
.appliance-pin {
  position: absolute;
  pointer-events: auto;
  margin: -17px 0 0 -17px;
  width: 34px;
  height: 34px;
  min-height: 0;
  min-width: 0;
  border-radius: 50%;
  color: var(--ink);
  background: var(--panel);
  border: 1px solid var(--line);
  box-shadow: 0 2px 9px #101a2140;
}
.appliance-pin svg {
  width: 17px;
  height: 17px;
}
[data-appliance] {
  touch-action: manipulation;
  user-select: none;
  -webkit-touch-callout: none;
}
[data-appliance][data-power='unknown'] svg {
  opacity: 0.45;
}
[data-appliance='tv'][data-power='on']:is(.device, .appliance-pin) {
  background: #c2e6ff;
  color: #133865;
  box-shadow:
    0 0 0 3px #88ddff50,
    0 2px 14px #3287fd80;
}
[data-appliance='stove'][data-power='on']:is(.device, .appliance-pin) {
  background: #ffcfb2;
  color: #812609;
  box-shadow:
    0 0 0 3px #ff7f4240,
    0 2px 14px #fa5a2180;
}
footer [data-appliance][data-power='on'] svg {
  background: #c2e6ff;
  color: #133865;
}
footer [data-appliance='stove'][data-power='on'] svg {
  background: #ffcfb2;
  color: #812609;
}
.view-tools {
  position: absolute;
  top: 14px;
  right: 20px;
  z-index: 2;
  left: 20px;
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  pointer-events: none;
}
.fleet:empty {
  display: none;
}
.show-feeds,
.fleet > * {
  pointer-events: auto;
  background: var(--panel);
  border: 1px solid var(--line);
  box-shadow: var(--float);
  border-radius: 14px;
}
.show-feeds,
.fleet > button {
  padding: 0 13px;
  min-height: 41px;
  font-size: 13px;
}
.fleet > button[aria-expanded='true'] {
  background: var(--zen);
  color: white;
}
.compact .view-tools {
  left: 11px;
  right: 11px;
  top: 10px;
  max-width: calc(100% - 22px);
}
.compact .show-feeds span,
.compact .fleet > button span {
  display: none;
}
.pressures {
  position: absolute;
  right: 0;
  top: 49px;
  width: min(318px, 100%);
  background: var(--paper);
  padding: 8px 14px 14px;
  max-height: var(--available-height, 58vh);
  overflow: auto;
  box-shadow: 0 8px 32px #0003;
  border-radius: 18px;
}
.pressures .ac-title button {
  margin-right: -7px;
}
.vehicle-block {
  border-top: 1px solid var(--line);
  padding: 10px 0 4px;
}
.vehicle-block strong {
  display: block;
  font-size: 13px;
  text-align: center;
  letter-spacing: 0;
}
.axles {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 54px minmax(0, 1fr);
  gap: 6px 10px;
  margin: 8px 0;
  align-items: center;
}
.axles svg {
  width: 52px;
  height: 92px;
  grid-column: 2;
  grid-row: 1/3;
  color: var(--dim);
  stroke-width: 1.4;
}
.axles button {
  border: 1px solid var(--line);
  border-radius: 11px;
  background: var(--panel);
  font-size: 13px;
  gap: 6px;
  flex-wrap: wrap;
  padding: 5px;
  font-variant-numeric: tabular-nums;
  min-height: 44px;
}
.axles button b {
  font-weight: 550;
  overflow-wrap: anywhere;
}
.axles button small {
  font-size: 10px;
}
[data-wheel='fl'],
[data-wheel='rl'] {
  grid-column: 1;
}
[data-wheel='fr'],
[data-wheel='rr'] {
  grid-column: 3;
}
[data-wheel='fl'],
[data-wheel='fr'] {
  grid-row: 1;
}
[data-wheel='rl'],
[data-wheel='rr'] {
  grid-row: 2;
}
.surface {
  position: absolute;
  width: 100px;
  height: 100px;
  transform-origin: 0 0;
  pointer-events: none;
  top: 0;
  left: 0;
  border-radius: 4px;
}
.surface.tv {
  background: linear-gradient(35deg, #386199, #b3eefd);
  opacity: 0.9;
}
.surface.stove {
  box-shadow:
    inset 0 0 10px 6px #ff822a,
    0 0 13px 3px #ff54187a;
  background: #ff431151;
}
.vehicle-block strong {
  overflow-wrap: anywhere;
}
.bike [data-wheel='front'] {
  grid-column: 1;
  grid-row: 1;
}
.bike [data-wheel='rear'] {
  grid-column: 3;
  grid-row: 2;
}
.bike .axles button small {
  font-size: 11px;
}
.bike .axles button {
  flex-direction: column;
  gap: 0;
}
.pressures {
  overscroll-behavior: contain;
  scrollbar-width: thin;
}
.pressures .ac-title {
  position: sticky;
  top: -8px;
  background: var(--paper);
  padding: 4px 0;
  margin-top: -4px;
  z-index: 1;
  gap: 10px;
}
.pressures .ac-title small {
  margin-right: auto;
}
.compact .pressures {
  width: min(308px, 100%);
}
.compact .vehicle-block {
  padding: 6px 0 2px;
}
.compact .axles {
  margin: 4px 0;
}
.gate-prompt {
  width: min(360px, calc(100vw - 32px));
  padding: 22px;
  background: var(--paper);
  color: var(--ink);
  border: 1px solid var(--line);
  border-radius: 21px;
  box-shadow: 0 20px 70px #0004;
}
.gate-prompt::backdrop {
  background: rgba(10, 18, 25, 0.56);
}
.gate-copy,
.gate-actions {
  display: flex;
  gap: 12px;
}
.gate-symbol {
  display: grid;
  place-items: center;
  flex: none;
  color: var(--warm);
  background: var(--glow);
  width: 42px;
  height: 42px;
  border-radius: 14px;
}
.gate-symbol svg {
  width: 23px;
  height: 23px;
}
.gate-copy b {
  font-size: 18px;
  letter-spacing: -0.02em;
}
.gate-copy p {
  font-size: 14px;
  margin: 4px 0 0;
  font-weight: 400;
  color: var(--dim);
}
.gate-actions {
  margin-top: 22px;
  gap: 10px;
}
.gate-actions button {
  border-radius: 12px;
  min-height: 46px;
  flex: 1;
  font-weight: 600;
  background: var(--line);
}
.gate-actions .gate-confirm {
  background: var(--zen);
  color: #fff;
}
.room-dock,
.focused footer,
.focused .poster .pin {
  display: none;
}
.focused .room-dock:not(:empty) {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  min-height: 96px;
  overflow-x: auto;
  border-top: 1px solid var(--line);
  padding: 6px 10px max(6px, env(safe-area-inset-bottom));
  scrollbar-width: thin;
}
.room-dock .room {
  position: relative;
  display: flex;
  flex: none;
  height: 82px;
  --step: 96px;
  margin-inline: auto;
  align-items: center;
}
.room-dock .device {
  margin-inline: 22px;
  flex-shrink: 0;
}
.compact .room-dock .room {
  --step: 76px;
}
.compact .room-dock .device {
  margin-inline: 12px;
}
.vehicle-block .inspect {
  width: 100%;
  min-height: 34px;
  gap: 5px;
  margin: -3px auto;
  border-radius: 8px;
}
.vehicle-block .inspect svg {
  width: 14px;
  height: 14px;
  color: var(--dim);
}
.axles svg {
  cursor: pointer;
}
.inspecting .rooms,
.inspecting .focusbar,
.inspecting .camera,
.inspecting .motion,
.inspecting .view-tools,
.inspecting .stove-status,
.inspecting .room-dock:not(:empty),
.inspecting footer {
  display: none;
}
.inspecting .poster {
  visibility: hidden;
}
.inspection {
  container: showroom / size;
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
}
.inspection button {
  pointer-events: auto;
}
.inspection-top {
  position: absolute;
  top: 9px;
  left: 16px;
  right: 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  z-index: 1;
}
.inspection-top > button,
.vehicle-select {
  display: flex;
  align-items: center;
  background: var(--panel);
  border: 1px solid var(--line);
  box-shadow: var(--float);
  border-radius: 14px;
}
.inspection-top button {
  min-height: 44px;
  min-width: 44px;
  border-radius: 14px;
}
.vehicle-select > div {
  display: grid;
  gap: 1px;
  text-align: center;
  min-width: 0;
  padding: 5px 12px;
}
.vehicle-select {
  min-width: 0;
}
.vehicle-select b {
  font-size: 16px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  letter-spacing: -0.02em;
}
.vehicle-select small {
  font-size: 11px;
}
.vehicle-select button:first-child svg {
  transform: rotate(180deg);
}
.inspection .wheel-points,
.inspecting .stage {
  position: absolute;
  inset: 65px 0 calc(34px + var(--metrics-height, 0px));
  overflow: hidden;
}
.wheel-points > svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  color: var(--dim);
  stroke-width: 1.5;
  overflow: visible;
}
.wheel-points > svg path {
  stroke: var(--dim);
  filter: drop-shadow(0 0 2px var(--paper));
}
.wheel-points > svg circle {
  stroke: white;
  fill: var(--zen);
  stroke-width: 2px;
  filter: drop-shadow(0 1px 3px #0006);
}
.wheel-points .opposite path {
  stroke-dasharray: 5 5;
}
.wheel-points .opposite circle {
  fill: none;
  stroke: var(--dim);
  stroke-dasharray: 3 3;
}
.wheel-points .wheel-plan {
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
}
.wheel-points button {
  position: absolute;
  transform: translate(-50%, -50%);
  display: grid;
  gap: 2px;
  text-align: center;
  width: 128px;
  padding: 11px 8px;
  box-shadow: var(--float);
  background: var(--panel);
  border-radius: 15px;
  border: 1px solid var(--line);
  font-variant-numeric: tabular-nums;
}
.wheel-points button:active:not(:disabled) {
  transform: translate(-50%, -50%) scale(0.97);
}
.wheel-points button:hover:not(:disabled) {
  background: var(--paper);
}
.wheel-points button b {
  font-size: 19px;
  letter-spacing: -0.025em;
  overflow-wrap: anywhere;
}
.compact .wheel-points button {
  width: 102px;
  padding: 8px 3px;
}
.compact .wheel-points button b {
  font-size: 16px;
}
.compact .inspection-top {
  left: 9px;
  right: 9px;
}
.compact .vehicle-select > div {
  padding-inline: 4px;
}
.inspection .orbit-hint {
  position: absolute;
  bottom: 11px;
  text-align: center;
  width: 100%;
  left: 0;
}
.vehicle-photo {
  position: absolute;
  pointer-events: none;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
}

/* Small ! on preview bulbs also works without hover. */
button[data-preview]::after,
.preview-key b {
  display: grid;
  place-content: center;
  width: 15px;
  height: 15px;
  box-sizing: border-box;
  color: #482706;
  background: #ffc65a;
  border: 1.5px solid var(--paper);
  border-radius: 50%;
  font:
    800 11px/1 Arial,
    sans-serif;
  letter-spacing: 0;
}
button[data-preview]::after {
  content: '!';
  pointer-events: none;
  position: absolute;
  right: -3px;
  top: -3px;
}
footer button[data-preview]::after {
  left: 27px;
  top: 4px;
}
.device.summary[data-preview]::after {
  width: 13px;
  height: 13px;
  font-size: 10px;
  right: -2px;
  top: -2px;
}
.preview-key b {
  display: inline-grid;
  vertical-align: middle;
}
.focused .notice {
  bottom: 112px;
  pointer-events: none;
}
.stove-status {
  position: absolute;
  left: 20px;
  top: 64px;
  display: grid;
  gap: 5px;
  justify-items: start;
  max-width: calc(100% - 40px);
}
.compact .stove-status {
  left: 11px;
  top: 60px;
}
.stove-status button {
  min-height: 40px;
  border-radius: 13px;
  padding: 0 13px;
  font-weight: 650;
  font-size: 13px;
  color: #722000;
  background: #ffd8b8;
  border: 1px solid #ffb581;
  box-shadow: 0 2px 12px #7a210025;
}
.stove-status button:hover:not(:disabled) {
  background: #ffc391;
}
.stove-status button[data-power='unknown'] {
  background: var(--panel);
  color: var(--ink);
  border-color: var(--line);
}
.heat {
  position: absolute;
  transform: translate(-50%, -125%);
  pointer-events: none;
}
.heat svg {
  width: 30px;
  height: 30px;
  stroke-width: 2.25;
  color: #ff942e;
  filter: drop-shadow(0 1px 2px #6d1500) drop-shadow(0 0 6px #ff6c12);
}
@media (prefers-reduced-motion: no-preference) {
  .heat svg {
    animation: warm-up 1.6s ease-in-out 2;
  }
  @keyframes warm-up {
    50% {
      opacity: 0.72;
      transform: translateY(-5px);
    }
  }
}
.show-feeds b {
  font-size: 11px;
  color: var(--ink);
  border-radius: 10px;
  background: var(--line);
  padding: 1px 6px;
  line-height: 17px;
}
.compact .view-tools > button,
.compact .fleet > button {
  padding: 0 9px;
  gap: 4px;
}
.compact .focusbar {
  max-width: min(62%, calc(100% - 139px));
}
.tiny .show-feeds b {
  display: none;
}
.tiny .focusbar {
  max-width: calc(100% - 115px);
}
.view-tools button:hover:not(:disabled):not([aria-pressed='true']) {
  background: var(--paper);
}
.feeds {
  color: var(--ink);
  background: var(--paper);
  padding: 0;
  border: 1px solid var(--line);
  border-radius: 20px;
  width: min(840px, calc(100vw - 22px), max(306px, (100vh - 193px) * 1.7778));
  max-width: calc(100vw - 22px);
  max-height: calc(100% - 22px);
  box-shadow: 0 16px 90px #0006;
  overflow: auto;
}
.feeds::backdrop {
  background: #080f19ac;
}
.feeds-head,
.transport,
.feed-list {
  display: flex;
  align-items: center;
  padding: 9px 12px;
  gap: 6px;
}
.feeds-head select {
  flex: 1;
  min-width: 0;
  background: var(--paper);
  border: none;
  color: var(--ink);
  font-size: 14px;
  font-weight: 600;
  padding: 8px 2px;
  text-overflow: ellipsis;
}
.feeds button {
  border-radius: 12px;
}
.feeds .feed-mode {
  padding: 0 11px;
  font-size: 12px;
  background: var(--line);
  min-height: 34px;
}
.monitor {
  width: 100%;
  aspect-ratio: 16/9;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #0a1016;
  color: #e4edf6;
  overflow: hidden;
  touch-action: pan-y;
  position: relative;
}
.monitor > *:not(button) {
  width: 100%;
  display: block;
  --ha-card-border-radius: 0px;
  --ha-card-border-width: 0px;
  --ha-card-box-shadow: none;
  --ha-card-background: #0a1016;
}
.monitor button {
  padding: 0 8px;
  text-decoration: underline;
}
.transport {
  padding: 12px 15px;
}
.transport button {
  background: var(--line);
  width: 44px;
  height: 44px;
}
.transport button:first-child svg {
  transform: rotate(180deg);
}
.feed-caption {
  flex: 1;
  min-width: 0;
  text-align: center;
  display: grid;
  gap: 2px;
}
.feed-caption b {
  font-size: 16px;
  letter-spacing: -0.02em;
  white-space: nowrap;
  text-overflow: ellipsis;
  overflow: hidden;
}
.feed-list {
  position: relative;
  border-top: 1px solid var(--line);
  overflow-x: auto;
  scrollbar-width: thin;
  overscroll-behavior: contain;
}
.feed-list button {
  max-width: 90%;
  padding: 0 14px;
  font-size: 13px;
}
.feed-list button span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.feed-list button[aria-pressed='true'] {
  background: var(--zen);
  color: white;
}
@media (max-width: 480px) {
  .feeds-head {
    gap: 2px;
    padding: 7px;
  }
  .feeds-head select {
    font-size: 13px;
  }
  .feeds .feed-mode {
    padding: 0 8px;
  }
}
@media (max-height: 480px) and (orientation: landscape) {
  .feeds {
    width: min(98vw, max(320px, (100vh - 140px) * 1.7778));
  }
  .feeds .feed-list {
    display: none;
  }
  .transport,
  .feeds-head {
    padding: 5px 12px;
  }
}

.monitor .feed-snapshot {
  height: 100%;
  object-fit: contain;
}

/* The outer views share the floor selector, without adding fictitious rooms. */
.has-exterior nav button {
  min-height: 39px;
  padding: 0 13px;
  white-space: nowrap;
  gap: 6px;
}
.has-exterior nav svg {
  width: 16px;
  height: 16px;
}
.has-exterior.narrow nav button {
  padding: 0 10px;
}
.has-exterior.narrow nav svg {
  display: none;
}
.has-exterior.compact nav button {
  padding: 0 6px;
  min-width: 0;
  min-height: 41px;
}
.has-exterior.tiny nav button {
  padding: 0 4px;
  font-size: 12px;
}
.exterior-tools,
.bearing {
  display: flex;
  align-items: center;
  position: absolute;
  gap: 8px;
  left: 18px;
  z-index: 1;
}
.exterior-tools {
  bottom: 16px;
}
.bearing {
  top: 18px;
  color: var(--dim);
  font-size: 12px;
  font-weight: 600;
  gap: 10px;
  pointer-events: none;
}
.bearing i {
  display: grid;
  justify-items: center;
  gap: 3px;
  font-style: normal;
  color: var(--ink);
  font-size: 11px;
}
.bearing i:after {
  content: '';
  width: 15px;
  height: 19px;
  background: linear-gradient(90deg, var(--ink) 50%, var(--dim) 50%);
  clip-path: polygon(50% 0, 100% 100%, 50% 78%, 0 100%);
}
.exterior-tools button {
  min-height: 43px;
  gap: 8px;
  font-size: 13px;
  font-weight: 580;
  background: var(--panel);
  padding: 0 15px;
  border: 1px solid var(--line);
  border-radius: 14px;
  box-shadow: var(--float);
}
.exterior-tools button[aria-pressed='true'] {
  background: var(--zen);
  color: white;
}
.exterior-tools button[data-zone] {
  position: relative;
}
.exterior-tools button[data-zone][aria-pressed='true'] {
  background: #ffe2a8;
  color: #634420;
}
ha-card.outside {
  background-image:
    radial-gradient(ellipse at 48% 42%, #fffefa 12%, transparent 74%),
    linear-gradient(150deg, #f6f6f1, #e7e4da);
}
ha-card.outside[data-sky='dusk'] {
  background-image:
    radial-gradient(ellipse at 48% 46%, #ffe8c8, transparent 70%),
    linear-gradient(150deg, #faf1df, #deccc4);
}
ha-card.outside[data-sky='night'],
:host([data-dark]) ha-card.outside {
  background-image:
    radial-gradient(ellipse at 47% 42%, #32425388, transparent 70%),
    linear-gradient(150deg, var(--paper), #101923);
}
:host([data-dark]) ha-card.outside[data-sky='dusk'] {
  background-image:
    radial-gradient(ellipse at 48% 42%, #52413e90, transparent 75%),
    linear-gradient(150deg, #22232c, #221e24);
}
.outside .exterior-tools {
  max-width: calc(100% - 400px);
  flex-wrap: wrap;
}
.outside.compact .exterior-tools {
  max-width: calc(100% - 24px);
}
.roof-view.compact .exterior-tools button {
  padding: 0 6px;
}
.compact .exterior-tools {
  top: 11px;
  bottom: auto;
  left: auto;
  right: 12px;
  gap: 5px;
}
.compact .bearing {
  top: 13px;
  left: 14px;
}
.compact .exterior-tools button {
  padding: 0 8px;
  gap: 5px;
  font-size: 12px;
}
.roof-view.compact .exterior-tools button:first-child:not(:only-child) svg,
.roof-view.compact .exterior-tools button[aria-pressed='true'] svg {
  display: none;
}
.outside.compact .stage {
  top: 55px;
}
.roof-view.compact .stage {
  bottom: 43px;
}
.roof-view.tiny .exterior-tools button {
  padding: 0 6px;
  gap: 3px;
}
.roof-view.tiny .bearing span {
  display: none;
}
.roof-view.tiny .exterior-tools svg {
  display: none;
}
.outside.narrow:not(.compact) .motion {
  max-width: calc(100% - 248px);
}
.has-exterior.narrow:not(.compact) .solar {
  display: none;
}
.has-exterior.narrow:not(.compact) nav button {
  padding: 0 8px;
}

/* A switch is blue when on, distinct from room lights and their amber glow. */
.device[data-pump][aria-checked='true'],
footer button[data-pump][aria-checked='true'] svg {
  background: #b4ecfb;
  color: #074e68;
}
.device[data-pump][aria-checked='true'] {
  border-color: #2786a6;
  box-shadow:
    0 0 0 3px #4fb9df50,
    0 3px 10px #10335833;
}
footer button[data-pump][aria-checked='true'] {
  background: var(--panel);
  box-shadow: var(--float);
}
.device[data-pump][aria-checked='true'] .reading {
  color: #074e68;
}
.device[data-pump] .reading {
  font-weight: 650;
}
.device[data-pump][aria-busy='true'] {
  opacity: 0.88;
}

.device[data-air][aria-checked='true'],
footer button[data-air][aria-checked='true'] svg {
  background: #acedd9;
  color: #124f45;
  box-shadow: 0 0 0 3px #6ccdad4a;
}
.device[data-air] .reading {
  font-weight: 650;
}
.device[data-air][aria-checked='true'] .reading {
  color: #14483d;
}
.device[data-air][aria-busy='true'] {
  opacity: 0.9;
}
.room-dock .room[data-air-group] {
  display: grid;
  grid-template-columns: repeat(var(--count), 1fr);
  width: min(100%, calc(var(--count) * 92px));
  min-width: calc(var(--count) * 52px);
  justify-items: center;
}
.room-dock .room[data-air-group] .device {
  margin-inline: 0;
}
.compact .room-dock .room[data-air-group] .device {
  width: 46px;
  height: 46px;
}
.compact .room-dock .room[data-air-group] .caption {
  padding: 2px;
  font-size: 10px;
  max-width: 58px;
  background: transparent;
  box-shadow: none;
}
.compact .room-dock .room[data-air-group] .device:has(.reading:not(:empty)) svg {
  width: 19px;
  height: 19px;
  margin-bottom: 10px;
}
/* Follow the appliance even when its controls need to move clear of the lights. */
.focused .rooms .room[data-fixture]::before {
  content: '';
  position: absolute;
  left: 50%;
  top: 36px;
  width: var(--distance, 0);
  height: 2px;
  background: var(--panel);
  box-shadow: 0 1px 3px #0005;
  transform-origin: left;
  transform: rotate(var(--angle, 0rad));
}

.vehicle-readings {
  position: absolute;
  bottom: 32px;
  left: 50%;
  transform: translateX(-50%);
  width: min(calc(100% - 28px), calc(var(--count) * 147px));
  display: grid;
  grid-template-columns: repeat(var(--count), minmax(0, 1fr));
  padding: 6px;
  gap: 4px;
  background: var(--panel);
  border: 1px solid var(--line);
  box-shadow: var(--float);
  border-radius: 18px;
  pointer-events: auto;
}
.vehicle-readings button {
  padding: 8px 3px;
  border-radius: 13px;
  display: grid;
  gap: 3px;
  text-align: center;
  justify-items: center;
  font-variant-numeric: tabular-nums;
}
.vehicle-readings b {
  font-weight: 620;
  letter-spacing: -0.02em;
  font-size: 17px;
  white-space: nowrap;
}
.vehicle-readings small {
  font-size: 12px;
  white-space: nowrap;
}
.vehicle-readings [data-metric='battery'],
.vehicle-readings [data-metric='speed'] {
  background: color-mix(in srgb, var(--zen) 14%, transparent);
}
.compact .vehicle-readings {
  grid-template-columns: repeat(auto-fit, minmax(min(98px, 100%), 1fr));
  width: min(calc(100% - 18px), calc(var(--count) * 136px));
}
.compact .vehicle-readings b {
  font-size: 15px;
}
.compact .vehicle-readings small {
  font-size: 11px;
}
.compact .vehicle-readings button {
  padding: 5px 1px;
}
@container showroom (max-height:480px) {
  .vehicle-readings {
    display: flex;
    overflow-x: auto;
    overscroll-behavior: contain;
  }
  .vehicle-readings button {
    min-width: 98px;
    flex: 1;
  }
}
.inspecting .exterior-tools {
  display: none;
}

@container showroom (max-width: 559px) and (min-height: 481px) {
  .vehicle-readings {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    width: min(calc(100% - 18px), calc(var(--count) * 136px));
  }
  .vehicle-readings button {
    flex: 1 1 28%;
    padding: 6px 0;
    gap: 2px;
  }
  .vehicle-readings small {
    font-size: 11px;
  }
  .vehicle-readings b {
    font-size: 14px;
  }
}

.bike-view main {
  --ink: #f0f4f0;
  --dim: #c3ccc9;
  --paper: #222729;
  --panel: #242b2c;
  --line: #fcfffa26;
  --zen: #78d963;
  background: radial-gradient(ellipse at center, #3a4142 0, #252b2c 50%, #171b1c 95%);
  border-radius: 18px;
  margin: 0 6px 6px;
}
.bike-view .inspection-top button,
.bike-view .vehicle-select,
.bike-view .orbit-hint {
  color: var(--ink);
}
.bike-view .inspection-top small {
  color: var(--dim);
}
.bike-view .inspection .vehicle-select b {
  font-size: clamp(13px, 2.5cqw, 17px);
}
.bike-view .wheel-points > svg path {
  stroke: #effbf0ad;
  stroke-width: 1;
  filter: none;
}
.bike-view .wheel-points > svg circle {
  stroke: #d3ead8;
  stroke-width: 1.1px;
  fill: #191e1e9e;
}
.bike-group {
  position: absolute;
  transform: translateX(-50%);
  display: grid;
  width: min(31%, 170px);
  padding: 4px;
  background: #1a1f20ee;
  border: 1px solid #f7fff51c;
  border-radius: 14px;
  box-shadow: 0 6px 16px #0002;
}
.bike-group.lower {
  transform: translate(-50%, -100%);
  width: min(40%, 160px);
}
.bike-group .wheel-plan {
  pointer-events: none;
}
.bike-view .bike-group button,
.bike-view .bike-group button:active:not(:disabled) {
  min-height: 0;
  position: static;
  width: 100%;
  transform: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  height: 32px;
  color: var(--ink);
  background: transparent;
  text-align: left;
  border-radius: 10px;
  padding: 1px 7px;
  border: 0;
  box-shadow: none;
}
.bike-view .bike-group button:hover:not(:disabled) {
  background: #ffffff13;
}
.bike-view .bike-group b {
  font-size: 15px;
  white-space: nowrap;
  font-weight: 570;
}
.bike-group button small {
  font-size: 12px;
  color: var(--dim);
}
.bike-group [data-tyre] small,
.bike-group [data-metric='speed'] small {
  color: #a4e998;
  font-weight: 630;
}
@container showroom (max-width:540px) {
  .bike-group:not(.lower) {
    padding: 3px;
  }
  .bike-view .bike-group:not(.lower) button {
    display: grid;
    justify-items: center;
    justify-content: center;
    gap: 0;
    height: 38px;
    line-height: 1.12;
    padding: 1px;
  }
  .bike-group button small {
    font-size: 10px;
  }
  .bike-view .bike-group b {
    font-size: 14px;
  }
  .bike-view .bike-group.lower button {
    height: 30px;
    padding: 0 5px;
  }
}
@container showroom (max-height:560px) {
  .bike-view .bike-group button,
  .bike-view .bike-group:not(.lower) button {
    height: 25px;
    display: flex;
    justify-content: space-between;
    font-size: 11px;
    padding: 1px 3px;
  }
  .bike-group button small {
    font-size: 10px;
  }
  .bike-view .bike-group b {
    font-size: 12px;
  }
}
@container showroom (max-height:420px) {
  .bike-group {
    max-height: 28%;
    overflow-y: auto;
    pointer-events: auto;
    scrollbar-width: thin;
  }
}

@container showroom (max-width:380px) and (max-height:560px) {
  .bike-view .bike-group:not(.lower) button {
    padding: 0 1px;
    gap: 1px;
  }
  .bike-view .bike-group:not(.lower) button small {
    font-size: 9px;
  }
  .bike-view .bike-group:not(.lower) button b {
    font-size: 11px;
  }
}
`;function F(m,e,t){return{name:m,label:e,selector:{entity:{domain:t}}}}var De=["binary_sensor","sensor","switch","input_boolean"],Lt=[F("stove","Electric stove \xB7 power status",De),F("tv","TV \xB7 power status",[...De,"media_player"]),F("media_player","TV \xB7 hold for details (optional)","media_player")],zt=Lt.filter(m=>m.name!=="stove"),Te=class{constructor(e,t){this.root=e,this.save=t,e.innerHTML=`<div class="device-settings">
    <label>Room<select id="device-room"></select></label>
    <fieldset id="room-light"><legend>Turn on from overview</legend></fieldset>
    <small>When the room is dark, the bulb turns on only checked lights. Leave all unchecked to focus the room. When any are on, the bulb turns off all controllable lights in this room.</small>
    <ha-form id="camera-list"></ha-form>
    <small>Select one or more cameras for this room or outdoor area. Only the camera you open will load.</small>
    <div id="pump-row" hidden>
      <ha-form id="pump-switch"></ha-form>
      <small id="pump-help">Assign a separate switch to this room. Room lights never change the pump.</small>
      <small id="pump-error" role="alert" hidden>Choose a different switch. This one is already assigned.</small>
    </div>
    <div id="strip-options" hidden>
      <ha-form id="strip-loop"></ha-form>
      <small>Choose the RGB light under Home. Active effects cycle through the rainbow. Select a separate mode entity only if the light has no effect attribute.</small>
    </div>
    <ha-form id="appliances"></ha-form>
    <small id="air-error" hidden role="alert">Use different entities for fan power, swing and purifier. Check that they are not assigned elsewhere.</small>
    <small id="air-help" hidden>Swing follows the tower fan\u2019s oscillation setting by default. If it has its own switch, select that switch too.</small>
    <small id="machine-help" hidden>Choose a switch to control power with confirmation, or a sensor for display only. Use a separate cycle phase and remaining minutes if available. Power does not start a program.</small>
    <small id="stove-help" hidden>The stove shows whole-appliance power. Use an on/off sensor or a power sensor that reads zero when off. Tap the stove in room view for details.</small>
    <small>Hold the TV to open its controls.</small>
  </div>
  <div class="device-settings">
    <label>Vehicle<select id="device-car"></select></label>
    <label>Vehicle name<input id="vehicle-name" type="text" maxlength="64"></label>
    <b>Tyre pressure</b>
    <ha-form id="tyres"></ha-form>
    <b>Vehicle details</b>
    <ha-form id="vehicle-sensors"></ha-form>
    <small>Choose any sensors to enable the vehicle view. Only assigned readings appear. Battery, range and engine readings are shown inside the vehicle view.</small>
  </div>`,this.el=i=>e.querySelector(i),this.room=this.el("#device-room"),this.car=this.el("#device-car"),this.light=this.el("#room-light"),this.room.onchange=this.car.onchange=()=>this.update(this.raw),this.light.onchange=i=>{let s=[...this.light.querySelectorAll("input:checked")].map(n=>n.value),o=i.target.value;this.change("room_lights",this.room.value,s.length>1?s:s[0]),Array.from(this.light.querySelectorAll("input")).find(n=>n.value===o)?.focus({preventScroll:!0})},this.name=this.el("#vehicle-name"),this.name.onchange=()=>this.change("vehicle_names",this.car.value,this.name.value.trim()),this.name.onkeydown=i=>{i.key==="Enter"&&(i.preventDefault(),this.name.blur())},this.cameras=this.el("#camera-list"),this.cameras.schema=[{name:"feeds",label:"Cameras",selector:{entity:{domain:"camera",multiple:!0}}}],this.cameras.computeLabel=i=>i.label,this.cameras.addEventListener("value-changed",i=>{i.stopPropagation();let s=[...new Set(i.detail.value.feeds||[])];this.change("cameras",this.room.value,s.length?s:null)}),this.loop=this.el("#strip-loop"),this.loop.schema=[],this.loop.computeLabel=i=>i.label,this.loop.addEventListener("value-changed",i=>{if(i.stopPropagation(),this.el("#strip-options").hidden)return;let s={...this.raw.light_modes};for(let[n,a]of this.rgbZones.entries()){let r=this.loop.schema[n].name,c=i.detail.value[r];c?s[a.id]=c:delete s[a.id]}let o={...this.raw,light_modes:s};if(Object.entries(o.devices||{}).some(([n,a])=>Oe(o,n,a))){this.update(this.raw),this.el("#air-error").hidden=!1;return}Object.keys(s).length||delete o.light_modes,this.save(o)}),this.pump=this.el("#pump-switch"),this.pump.schema=[F("water_pump","Water pump \xB7 switch","switch")],this.pump.computeLabel=i=>i.label,this.pump.addEventListener("value-changed",i=>{if(i.stopPropagation(),this.el("#pump-row").hidden)return;let s=this.room.value,o=i.detail.value?.water_pump,n={...this.raw.devices?.[s]};if(Ye(this.raw,s,o)){this.el("#pump-error").hidden=!1,this.pump.data={water_pump:n.water_pump};return}this.el("#pump-error").hidden=!0,o?n.water_pump=o:delete n.water_pump,this.change("devices",s,Object.keys(n).length?n:null)}),this.el("#appliances").schema=zt,this.el("#tyres").schema=[],this.el("#vehicle-sensors").schema=[];for(let[i,s,o]of[["appliances","devices",this.room],["tyres","tyres",this.car],["vehicle-sensors","vehicle_sensors",this.car]]){let n=this.el("#"+i);n.computeLabel=a=>a.label,n.addEventListener("value-changed",a=>{a.stopPropagation();let r=Object.fromEntries(n.schema.map(({name:c})=>[c,a.detail.value[c]]).filter(([,c])=>c));if(s==="devices")for(let[c,l]of Object.entries(this.raw.devices?.[o.value]||{}))n.schema.some(h=>h.name===c)||(r[c]=l);if(s==="devices"&&Oe(this.raw,o.value,r)){this.update(this.raw),this.el("#air-error").hidden=!1;return}this.change(s,o.value,Object.keys(r).length?r:null)})}}change(e,t,i){if(!t)return;let s={...this.raw},o={...s[e]};i?o[t]=i:delete o[t],Object.keys(o).length?s[e]=o:delete s[e],this.save(s)}set hass(e){for(let t of this.root.querySelectorAll("ha-form"))t.hass=e}open(e,t){this.home=e,this.stoveRooms=me(e),this.fleet=e.floors.flatMap(B);let i=this.room.value,s=this.car.value;this.room.replaceChildren(),this.car.replaceChildren();for(let o of e.floors){for(let n of o.rooms)this.room.add(new Option((o.name||o.id)+" \xB7 "+(n.name||n.id),n.id,!1,i===n.id));for(let n of B(o))this.car.add(new Option(ie(n),n.node,!1,s===n.node))}for(let o of[this.car,this.room])o.closest(".device-settings").hidden=!o.options.length;this.update(t)}update(e){this.raw=e;let t=this.room.value;this.cameras.data={feeds:[...e.cameras?.[t]||[]]};let i=this.stoveRooms.has(t),s=this.el("#appliances"),o=this.home.floors.flatMap(d=>d.rooms).find(d=>d.id===t);this.el("#pump-row").hidden=o?.water_pump!==!0,this.el("#pump-error").hidden=!0,this.pump.data={water_pump:e.devices?.[t]?.water_pump};let n=["washer","dishwasher"].filter(d=>o?.fixtures?.[d]);this.el("#air-help").hidden=!o?.air_devices,this.el("#air-error").hidden=!0,this.rgbZones=this.home.floors.flatMap(d=>H(d).filter(p=>p.room===t&&p.rgb)),this.el("#strip-options").hidden=!this.rgbZones.length,this.loop.schema=this.rgbZones.map((d,p)=>F(p?"mode_"+p:"mode",(d.name||d.id)+" \xB7 rainbow mode (optional)",["switch","binary_sensor","input_boolean"])),this.loop.data=Object.fromEntries(this.rgbZones.map((d,p)=>[this.loop.schema[p].name,e.light_modes?.[d.id]])),s.schema=[...o?.air_devices?[F("tower_fan","Tower fan \xB7 power",["fan","switch"]),F("tower_swing","Swing \xB7 separate switch (optional)","switch"),F("purifier","Air purifier \xB7 power",["fan","switch"])]:[],...n.flatMap(d=>{let p=d==="washer"?"Washing machine":"Dishwasher";return[F(d,p+" \xB7 power switch or status",De),F(d+"_cycle",p+" \xB7 cycle phase (optional)","sensor"),F(d+"_remaining",p+" \xB7 remaining duration (optional)","sensor")]}),...(i?Lt:zt).map(d=>d.name==="stove"&&o?.hob_layout==="induction_3"?{...d,label:"Induction hob \xB7 power status"}:d)],this.el("#machine-help").hidden=!n.length,this.el("#stove-help").hidden=!i;let a={...e.devices?.[t]};delete a.water_pump,i||delete a.stove,s.data=a;let r=this.fleet.find(d=>d.node===this.car.value);if(r){for(let[g,v]of this.fleet.entries()){let x=ie(v),C=ie(v,e);this.car.options[g].textContent=C===x?x:C+" \xB7 "+x}this.name.placeholder=ie(r),this.name.value=e.vehicle_names?.[r.node]||"";let d=V(r),p=this.el("#tyres");this.slots!==d&&(p.schema=Object.entries(d).map(([g,v])=>F(g,d===Y?v+" tyre":g.toUpperCase()+" \xB7 "+v,"sensor")),this.el("#vehicle-sensors").schema=Object.entries(d===Y?ue:pe).map(([g,v])=>F(g,{coolant:"Water temperature",intake:"Intake air temperature",rpm:"Engine speed (rpm)",speed:"Current speed (km/h)",battery:"Battery (%)",range:"Remaining range (km)",throttle:"Throttle (%)"}[g]||v,"sensor")),this.slots=d),this.el("#vehicle-sensors").data={...e.vehicle_sensors?.[r.node]},p.data={...e.tyres?.[r.node]}}let c=this.home.floors.flatMap(d=>H(d).filter(p=>p.room===t)),l=new Set(c.map(d=>e.entities?.[d.id]).filter(Boolean)),h=(e.controls||[]).filter(d=>d.rooms.includes(t)),f=[e.room_lights?.[t]].flat();this.light.querySelectorAll("label").forEach(d=>d.remove());let u=(d,p)=>{let g=document.createElement("label"),v=document.createElement("input");v.type="checkbox",v.value=d,v.checked=f.includes(d),g.append(v,p),this.light.append(g)};for(let d of c){let p=e.entities?.[d.id],g=h.find(v=>v.entity===p)?.action;(!g||g==="toggle")&&u(d.id,(d.name||d.id)+(p?"":" (preview)"))}for(let d of h)d.entity.startsWith("light.")&&!l.has(d.entity)&&(!d.action||d.action==="toggle")&&u(d.entity,d.name||d.entity);this.light.hidden=!this.light.querySelector("input"),this.light.nextElementSibling.hidden=this.light.hidden}};var qe=class{constructor(e){this.send=e,this.root=document.createElement("details"),this.root.id="opening",this.root.hidden=!0,this.root.innerHTML=`
      <summary>Opening view <span></span></summary>
      <label>Default for everyone<select id="default-floor"></select></label>
      <strong>By user</strong>
      <small>Pick a starting view for each account. Everyone can still switch views.</small>
      <div id="user-floors"></div>
      <small class="account-status" role="status"></small>`,this.shared=this.root.querySelector("#default-floor"),this.list=this.root.querySelector("#user-floors"),this.status=this.root.querySelector(".account-status"),this.root.ontoggle=()=>{this.root.open&&this.loadUsers()},this.root.onchange=({target:t})=>{let i={...this.raw},s=t.dataset.user;if(s){let o={...i.user_floors};t.value?o[s]=t.value:delete o[s],Object.keys(o).length?i.user_floors=o:delete i.user_floors}else t.value?i.default_floor=t.value:delete i.default_floor;this.send(i)}}reset(){this.root.hidden=!0,this.root.open=!1,this.views=this.users=null,this.list.replaceChildren(),this.status.textContent=""}set hass(e){let t=this.ha?.user?.id!==e.user?.id||this.ha?.user?.is_admin!==e.user?.is_admin;this.ha=e,t&&(this.users=null,this.list.replaceChildren(),this.root.open&&this.loadUsers())}open(e){this.views=ve(e),this.first=e.floors[0],this.root.hidden=!1,this.render()}setConfig(e){this.raw=e,this.views&&this.render()}async loadUsers(){if(this.users||!this.views)return;let e=this.users=new Map,t=this.ha.user;if(t?.id&&e.set(t.id,(t.name||"Current user")+" (you)"),this.status.textContent="",t?.is_admin&&this.ha.callWS){this.status.textContent="Loading accounts\u2026";try{let i=await this.ha.callWS({type:"config/auth/list"});if(this.users!==e)return;this.status.textContent="";let s=i.filter(o=>o.is_active&&!o.system_generated);for(let o of s){if(o.id===t.id)continue;let n=o.name||o.username||o.id,a=s.some(r=>r.id!==o.id&&r.name===n);e.set(o.id,a?n+" \xB7 "+(o.username||o.id.slice(0,8)):n)}}catch{if(this.users!==e)return;this.status.textContent="Could not load other accounts. You can still edit the saved choices."}}else this.status.textContent="Open the editor as an administrator to list all accounts.";this.render()}render(){let e=this.raw.default_floor,t=this.raw.user_floors||{},i=this.views.find(c=>c.id===e)||this.first,s=i.name||i.id,o=Object.keys(t).length;this.root.querySelector("summary span").textContent=s+(o?" \xB7 "+o+(o===1?" override":" overrides"):"");let n=(c,l,h)=>{c.replaceChildren(new Option(h,""));for(let f of this.views)c.add(new Option(f.name||f.id,f.id));l&&!this.views.some(f=>f.id===l)&&c.add(new Option("Unavailable \xB7 "+l,l)),c.value=l||""};if(n(this.shared,e,"Automatic \xB7 "+(this.first.name||this.first.id)),!this.users)return;let a=new Map(this.users);for(let c of Object.keys(t))a.has(c)||a.set(c,"Saved ID \xB7 "+c);let r=new Map([...this.list.querySelectorAll("select")].map(c=>[c.dataset.user,c]));for(let[c,l]of r)a.has(c)||l.parentElement.remove();for(let[c,l]of a){let h=r.get(c);if(h)h.parentElement.firstChild.textContent=l;else{let f=document.createElement("label");h=document.createElement("select"),h.dataset.user=c,f.append(l,h),this.list.append(f)}n(h,t[c],"Use default \xB7 "+s)}}};var $t={toggle:"Toggle",climate:"Climate controls","more-info":"Home Assistant details",press:"Press",activate:"Activate scene",none:"Display only"},Ee=class{constructor(e,t){this.root=e,this.save=t,e.innerHTML=`<p>Choose an entity and the rooms where it should appear. Select multiple rooms for a shared air conditioner. Light circuits linked on Home already have a button.</p>
      <div class="assignments"></div>
      <div class="room-edit">
      <ha-form></ha-form>
      <label>Tap action<select disabled></select></label>
      <label>Button name<input placeholder="Entity name"></label>
      <fieldset><legend>Show in</legend></fieldset>
      <div class="actions"><button class="add-device" disabled>Add button</button><button class="clear-device">Clear</button></div>
      </div>`,this.el=i=>e.querySelector(i),this.form=this.el("ha-form"),this.form.schema=[{name:"entity",required:!0,selector:{entity:{}}}],this.form.computeLabel=()=>"Entity",this.form.addEventListener("value-changed",i=>{i.stopPropagation(),this.choose(i.detail.value.entity)}),this.add=this.el(".add-device"),this.add.onclick=()=>{let i=this.el("select").value,s=this.el("input").value.trim(),o=[...this.controls],n={entity:this.entity,rooms:this.selected(),action:i,...s?{name:s}:{}};o.splice(this.index??o.length,this.index==null?0:1,n),this.save(o),this.edit()},this.el(".clear-device").onclick=()=>this.edit(),this.el("fieldset").onchange=()=>this.check()}set hass(e){this.form.hass=e}choose(e,t){this.entity=e;let i=this.el("select");if(i.replaceChildren(),i.disabled=!e,e){for(let s of xe(e))i.add(new Option($t[s],s));t&&(i.value=t)}this.check()}selected(){return[...this.root.querySelectorAll("input:checked")].map(e=>e.value)}check(){let e=this.selected(),t=this.controls?.some((i,s)=>s!==this.index&&i.entity===this.entity&&i.rooms.some(o=>e.includes(o)));this.add.disabled=!this.entity||!e.length||t,this.add.textContent=t?"Already in room":this.index==null?"Add button":"Save button"}edit(e){this.index=e;let t=this.controls[e];this.form.data=t?{entity:t.entity}:{},this.el("input").value=t?.name||"";for(let i of this.root.querySelectorAll("input[type=checkbox]"))i.checked=t?.rooms.includes(i.value)||!1;this.choose(t?.entity,t?.action)}open(e,t){let i=this.el("fieldset");i.querySelectorAll("label").forEach(s=>s.remove()),this.names=new Map;for(let s of e.floors)for(let o of s.rooms){let n=document.createElement("label"),a=document.createElement("input");a.type="checkbox",a.value=o.id,this.names.set(o.id,o.name||o.id),n.append(a,(s.name||s.id)+" \xB7 "+(o.name||o.id)),i.append(n)}this.update(t),this.edit()}update(e){this.controls=e.controls||[];let t=this.el(".assignments");t.replaceChildren(),this.controls.forEach((i,s)=>{let o=document.createElement("div"),n=document.createElement("button");n.textContent=(i.name||i.entity)+" \xB7 "+i.rooms.map(r=>this.names.get(r)||r).join(", "),n.onclick=()=>this.edit(s);let a=document.createElement("button");a.textContent="Remove",a.onclick=()=>{this.save(this.controls.filter((r,c)=>c!==s)),this.edit()},o.append(n,a),t.append(o)})}};var Zt=`
  <div class="line">
    <label>Floor<select id="floor"></select></label>
    <label>Mapping<select id="mapping"></select></label>
    <button id="add" title="New mapping" aria-label="New mapping">${O("plus")}</button>
  </div>
  <p id="summary" role="status"></p>
  <div id="fields" hidden>
    <div class="line">
      <label>Name<input id="label" type="text" maxlength="64" placeholder="Front gate"></label>
      <label>Use as<select id="role"><option value="custom">Object</option><option value="gate">Gate</option><option value="vehicle">Vehicle</option></select></label>
    </div>
    <div class="player">
      <div id="canvas" hidden></div>
      <div class="player-head">
        <button id="load">${O("house")}<span>Show model</span></button>
        <select id="direction" aria-label="Preview direction"><option value="forward">Forward</option><option value="return">Return</option></select>
      </div>
      <div class="timeline">
        <button id="play" aria-label="Play preview">${O("play")}</button>
        <input type="range" id="position" min="0" max="1000" value="0" aria-label="Scrub animation">
        <output id="time"></output>
      </div>
      <small id="hint"></small>
    </div>
    <div class="line clips">
      <label>Forward clip<select id="clip"></select></label>
      <label>Return clip<select id="reverse"></select></label>
    </div>
    <div class="line">
      <label>Trigger<select id="mode"></select></label>
      <label>Speed<select id="speed"></select></label>
    </div>
    <div id="gate-travel" hidden>
      <div class="line">
        <label>Opening time (s)<input type="number" min="0.5" max="120" step="0.1" inputmode="decimal" id="gate-open" placeholder="Clip speed"></label>
        <label>Closing time (s)<input type="number" min="0.5" max="120" step="0.1" inputmode="decimal" id="gate-close" placeholder="Same as opening"></label>
      </div>
      <small>Enter the seconds for a full trip. These times override clip speed in 3D. Leave both blank to use the model\u2019s timing.</small>
      <label hidden><input type="checkbox" id="gate-smooth">Smooth position updates</label>
      <small id="gate-smooth-help" hidden>The 3D gate follows measured positions at the sensor\u2019s reporting pace. The badge shows the latest reading.</small>
    </div>
    <label id="match" hidden>Active state<input id="state" type="text" placeholder="e.g. cleaning"></label>
    <div id="entity"></div>
    <div id="gate-command" hidden>
      <ha-form></ha-form>
      <label>Sensor timeout (seconds)<input type="number" min="3" max="180" step="1" placeholder="15" id="gate-timeout"></label>
      <small id="timeout-help" hidden></small>
      <label><input type="checkbox" id="gate-invert">100% means closed</label>
      <small>Choose a binary sensor (on means open) or a position sensor (0\u2013100%, normally 100% open). Confirm to send one toggle. With a percentage sensor, movement starts only when the reading changes. Leave the switch empty for read-only status.</small>
    </div>
    <small id="presence-help" hidden>Choose a presence sensor or tracker. On or home means parked. Off or away means the vehicle has left.</small>
    <div class="checks">
      <label><input type="checkbox" id="sync">Synchronize with entity state</label>
      <label><input type="checkbox" id="control">Allow device control</label>
    </div>
    <small id="explain"></small>
    <p id="warning" role="alert" hidden></p>
    <label id="confirm" hidden><input type="checkbox" id="replace">Replace conflicting mappings</label>
    <div class="actions">
      <button id="delete">Remove</button>
      <button id="discard">Cancel</button>
      <button id="save">Apply mapping</button>
    </div>
  </div>
  <p id="feedback" role="status"></p>`;function le(m,e,t){m.replaceChildren(...e.map(([i,s])=>new Option(s,i))),m.value=t}function Xt(m){let e=1;for(;m.some(t=>t.id==="motion"+e);)e++;return"motion"+e}var je=class{constructor(e,t){this.root=e,this.commit=t,e.innerHTML=Zt;let i=this.el=s=>e.querySelector("#"+s);le(i("mode"),Object.entries(ot),"binary"),le(i("speed"),at.map(s=>[s,s+"\xD7"]),1),i("floor").onchange=()=>this.changeFloor(i("floor").value),i("mapping").onchange=()=>this.edit(i("mapping").value),i("add").onclick=()=>this.edit(""),i("save").onclick=()=>this.save(),i("delete").onclick=()=>this.remove(),i("discard").onclick=()=>this.edit(this.original?.id||this.onFloor()[0]?.id),i("clip").onchange=()=>{i("reverse").value="",this.resetPreview(),this.changed()},i("reverse").onchange=()=>{i("direction").value=i("reverse").value?"return":"forward",this.resetPreview(!1),this.changed()},i("direction").onchange=()=>this.resetPreview(!1),i("role").onchange=()=>{!this.original&&!this.triggerChosen&&(i("mode").value={gate:"position",vehicle:"presence",custom:"binary"}[i("role").value]),this.changed()},i("mode").onchange=()=>{this.triggerChosen=!0,i("mode").value==="loop"&&this.resetPreview(),this.changed()};for(let s of["speed","sync","control","gate-invert","gate-smooth"])i(s).onchange=()=>this.changed();for(let s of["label","state"])i(s).oninput=()=>this.changed();i("replace").onchange=()=>this.validate(),i("load").onclick=()=>this.view?this.closeModel():this.loadModel(),i("play").onclick=()=>this.play(),i("position").oninput=()=>{this.pause(),this.view||this.loadModel(),this.seek()},this.makePicker()}makePicker(){this.picker=document.createElement("ha-form"),this.picker.schema=[{name:"entity",selector:{entity:{}}}],this.picker.computeLabel=()=>"Home Assistant entity",this.picker.addEventListener("value-changed",e=>{e.stopPropagation(),this.setEntity(e.detail.value.entity)}),this.el("entity").append(this.picker),this.command=this.el("gate-command").querySelector("ha-form"),this.command.schema=[{name:"gate_switch",selector:{entity:{domain:"switch"}}}],this.command.computeLabel=()=>"Gate toggle switch (optional)",this.command.addEventListener("value-changed",e=>{e.stopPropagation(),this.switchID=e.detail.value.gate_switch||"",this.command.data=this.switchID?{gate_switch:this.switchID}:{},this.changed()});for(let e of["gate-timeout","gate-open","gate-close"])this.el(e).oninput=()=>this.changed()}set hass(e){this.ha=e,this.picker.hass=e,this.command.hass=e,this.opened&&!this.el("fields").hidden&&this.liveLabel()}setEntity(e){this.entity=e||"",this.picker.data=this.entity?{entity:this.entity}:{},this.el("control").checked=!1,this.changed()}open(e,t){this.close(),this.opened=!0,this.home=e,this.cfg=t,this.el("feedback").textContent="",this.el("floor").disabled=this.el("add").disabled=this.el("mapping").disabled=!0;try{if(this.rules=ct(e,t),t.animations===void 0&&t.gate_timeout==null)for(let s of this.rules)delete s.gate_timeout}catch(s){this.el("summary").textContent=s.message+" Check the animations list in the card YAML.";return}this.el("floor").disabled=!1;let i=e.floors.find(s=>s.id===t.default_floor)?.id||e.floors[0].id;le(this.el("floor"),e.floors.map(s=>[s.id,s.name||s.id]),i),this.changeFloor(i)}close(){this.opened=!1,this.request?.abort(),this.closeModel(),this.el("fields").hidden=!0}onFloor(){return this.rules.filter(e=>e.floor===this.floor.id)}async changeFloor(e){let t=this.el;this.request?.abort(),this.closeModel();let i=this.request=new AbortController;if(this.floor=this.home.floors.find(s=>s.id===e),this.clips=[],t("feedback").textContent="",t("mapping").replaceChildren(),t("fields").hidden=!0,t("add").disabled=t("mapping").disabled=!0,t("summary").textContent="Reading animation names\u2026",!this.floor.model){t("summary").textContent="This floor only has an image. Choose a floor with a GLB.";return}try{let s=await this.ha.callApiRaw("GET",`zen_baan/${this.cfg.house}/${this.floor.model}/clips`,void 0,void 0,i.signal);if(!s.ok)throw Error("Clip discovery failed");let o=await s.json();if(i.signal.aborted)return;if(this.clips=o,!o.length){t("summary").textContent="No animation clips in this floor\u2019s model.";return}t("summary").textContent=o.length+" clip"+(o.length===1?"":"s")+" in "+this.floor.model,t("add").disabled=!1,this.edit(this.onFloor()[0]?.id)}catch{i.signal.aborted||(t("summary").textContent="Could not read clips. Check the model and restart Home Assistant after upgrading Zen Baan.")}}edit(e){let t=this.el,i=this.onFloor(),s=this.original=i.find(r=>r.id===e),o=s||{name:"",clip:this.clips[0].name,mode:"binary",speed:1,sync:!0};this.customId=s&&!["gate","vehicle"].includes(e)?e:Xt(this.rules),t("fields").hidden=!1,t("feedback").textContent="";let n=i.map(r=>[r.id,ge(this.floor,r,this.cfg)||r.name||r.id]);s||n.push(["","New mapping"]),le(t("mapping"),n,s?.id||""),t("mapping").disabled=!i.length,t("label").value=o.name||"",t("role").value=["gate","vehicle"].includes(e)?e:"custom",this.triggerChosen=!1,t("mode").value=o.mode,t("state").value=o.on_state||"",t("speed").value=o.speed,t("sync").checked=o.sync,t("control").checked=!!o.control;let a=this.clips.map(r=>[r.name,r.name+" \xB7 "+Number(r.duration.toFixed(2))+"s"]);le(t("clip"),a,o.clip),le(t("reverse"),[["","Play backward"],...a],o.reverse_clip||""),this.switchID=o.gate_switch||"",this.command.data=this.switchID?{gate_switch:this.switchID}:{},t("gate-invert").checked=!!o.invert_position,t("gate-timeout").value=o.gate_timeout??"",t("gate-open").value=o.gate_open_seconds??"",t("gate-close").value=o.gate_close_seconds??"",t("gate-smooth").checked=o.gate_smoothing!==!1,this.entity=o.entity||"",this.picker.data=this.entity?{entity:this.entity}:{},t("delete").hidden=!s,this.deleting=!1,t("delete").textContent="Remove",t("replace").checked=!1,this.resetPreview(),this.validate(),this.refreshControls()}travelSettings(){let e=this.el;if(e("role").value!=="gate"||!["position","binary"].includes(e("mode").value))return{};let t={};return e("gate-open").value&&(t.gate_open_seconds=Number(e("gate-open").value)),e("gate-close").value&&(t.gate_close_seconds=Number(e("gate-close").value)),e("gate-smooth").checked||(t.gate_smoothing=!1),t}smoothGate(){let e=this.el;return ye({id:e("role").value,mode:e("mode").value,sync:e("sync").checked,entity:this.entity})}draft(){let e=this.el,t=e("role").value,i=e("mode").value;return lt({id:t==="custom"?this.customId:t,floor:this.floor.id,name:e("label").value.trim()||e("clip").value,clip:e("clip").value,...e("reverse").value&&i!=="loop"?{reverse_clip:e("reverse").value}:{},...i==="match"?{on_state:e("state").value.trim()}:{},...this.entity?{entity:this.entity}:{},mode:i,speed:Number(e("speed").value),sync:e("sync").checked,control:e("control").checked,...this.travelSettings(),...t==="gate"&&this.entity.startsWith("sensor.")&&e("gate-invert").checked?{invert_position:!0}:{},...t==="gate"&&this.switchID&&e("sync").checked?{gate_switch:this.switchID,...e("gate-timeout").value?{gate_timeout:Number(e("gate-timeout").value)}:{}}:{}})}changed(){this.deleting=!1,this.el("delete").textContent="Remove",this.el("replace").checked=!1,this.el("feedback").textContent="Apply this mapping before switching or saving the card.",this.refreshControls(),this.validate()}refreshControls(){let e=this.el,t=e("role").value==="gate",i=t?"Gate position sensor":e("mode").value==="presence"?"Presence entity":"Home Assistant entity";this.pickerLabel!==i&&(this.pickerLabel=i,this.picker.computeLabel=()=>i),e("control").parentElement.hidden=t&&/^(binary_sensor|sensor)\./.test(this.entity),e("gate-invert").parentElement.hidden=!this.entity.startsWith("sensor.")||!["binary","position"].includes(e("mode").value),t&&this.entity.startsWith("sensor.")&&e("mode").value==="binary"&&(e("mode").value="position"),e("gate-travel").hidden=!t||!["binary","position"].includes(e("mode").value);let s=this.travelSettings();e("speed").disabled=!!s.gate_open_seconds,e("gate-close").placeholder=s.gate_open_seconds?"Same as opening":"Clip speed";let o=this.smoothGate();e("gate-smooth").parentElement.hidden=!o,e("gate-smooth-help").hidden=!o||!e("gate-smooth").checked;let n=we(s);e("gate-timeout").placeholder=String(n);let a=Number(e("gate-timeout").value)||n;e("gate-timeout").parentElement.hidden=o,e("timeout-help").hidden=o||!this.switchID,e("timeout-help").textContent=a<=Math.max(s.gate_open_seconds||0,s.gate_close_seconds||0)?"This timeout may expire before the gate arrives. Allow at least "+n+" seconds.":"Leave blank for automatic timing ("+n+" s).",e("gate-command").hidden=!t||!e("sync").checked,e("gate-timeout").disabled=o||!this.switchID,e("presence-help").hidden=e("mode").value!=="presence",e("match").hidden=e("mode").value!=="match",e("reverse").disabled=e("mode").value==="loop",e("direction").disabled=e("mode").value==="loop",e("direction").disabled&&(e("direction").value="forward"),e("control").disabled=!e("sync").checked||!rt(this.entity),e("control").disabled&&(e("control").checked=!1);let r=this.cfg.quality==="lite"||!window.WebGL2RenderingContext;for(let c of["play","load","position"])e(c).disabled=r;r&&(e("hint").textContent="3D preview needs a WebGL 2 device and a non-Lite quality setting. Mappings still work here."),this.liveLabel()}liveLabel(){let e=this.el,t="Preview only. Link an entity to follow its state.";if(this.entity&&!e("sync").checked&&(t="Preview only. Synchronization is off."),this.entity&&e("sync").checked){let i=null;try{i=K(this.draft(),this.ha.states[this.entity])}catch{}t=(i==null?"No position available":"Current position "+Math.round(i*100)+"%")+" \xB7 "+(e("control").checked?"Tap the dashboard status to open Home Assistant controls.":"Read only")}e("role").value==="gate"&&this.switchID&&e("sync").checked&&(t=this.smoothGate()?"Confirm to send one toggle. The gate follows the position sensor, including partial stops.":"Confirm to send one toggle. The sensor confirms the position."),e("explain").textContent!==t&&(e("explain").textContent=t)}validate(){let e=this.el,t="",i=!1,s;try{let o=this.draft();pt(this.clips,o);let n=this.rules.filter(c=>c!==this.original),a=dt(this.clips,o,n),r=n.find(c=>c.id===o.id);if(r&&a.push(r),i=a.length>0,i&&(t="Shared animation or role with "+a.map(c=>c.name||c.id).join(", ")+"."),!i||e("replace").checked){let c=this.rules.filter(l=>!a.includes(l)).map(l=>l===this.original?o:l);this.original||c.push(o),s={rule:o,rules:c}}}catch(o){t=o.message}return e("warning").hidden=!t,e("warning").textContent=t,e("confirm").hidden=!i,e("save").disabled=!s,s}save(){let e=this.validate();e&&(this.rules=e.rules,this.commit(this.rules),this.edit(e.rule.id),this.el("feedback").textContent="Applied. Save the dashboard card to keep this mapping.")}remove(){if(!this.deleting){this.deleting=!0,this.el("delete").textContent="Confirm removal";return}this.rules=this.rules.filter(e=>e!==this.original),this.commit(this.rules),this.edit(this.onFloor()[0]?.id),this.el("feedback").textContent="Mapping removed. Save the card to keep this change."}closeModel(){this.pause(),this.job?.abort(),this.job=null,this.view?.dispose(),this.view=null,this.el("canvas").replaceChildren(),this.el("canvas").hidden=!0,this.el("load").querySelector("span").textContent="Show model",this.el("hint").textContent="Preview is local. No device commands are sent."}async loadModel(){if(this.el("load").disabled)return;if(this.job)return this.pending;let e=this.job=new AbortController,t=this.el;return t("canvas").hidden=!1,t("hint").textContent="Loading local model\u2026",this.pending=(async()=>{try{let{scene:i}=await import("./scene-37CAUSGX.js");if(e.signal.aborted)return;let s=new Set(this.clips.flatMap(n=>n.nodes.map(a=>a.index))),o=await i(t("canvas"),{...this.floor,bindings:[],pickable:s},null,n=>$(this.ha,this.cfg.house,n,e.signal),"balanced",0,()=>{e.signal.aborted||this.closeModel()},null,n=>this.pick(n));if(e.signal.aborted){o.dispose();return}this.view=o,t("load").querySelector("span").textContent="Hide model",t("hint").textContent="Tap an animated object to select its clip. Drag to orbit.",this.seek()}catch{if(e.signal.aborted)return;this.closeModel(),t("hint").textContent="3D preview unavailable. Try a WebGL 2 browser."}})(),this.pending}pick(e){let t=this.clips.filter(o=>o.nodes.some(n=>n.index===e)).sort((o,n)=>o.nodes.length-n.nodes.length);if(!t.length){this.el("hint").textContent="No animated object at that point.";return}let i=this.onFloor().find(o=>t.some(n=>n.name===o.clip));i&&i===this.original?this.resetPreview():i?this.edit(i.id):(this.edit(""),this.el("clip").value=t[0].name,this.el("clip").onchange());let s=t[0].nodes.find(o=>o.index===e).name;this.el("hint").textContent=s+" \xB7 "+t.map(o=>o.name).join(", ")}sample(){let e=this.el,t=e("direction").value==="return",i=t&&e("reverse").value,s=this.clips?.find(n=>n.name===(i||e("clip").value)),o=Number(e("position").value)/1e3;return{clip:s,t:o,fraction:t&&!i?1-o:o}}seek(){let{clip:e,t,fraction:i}=this.sample();if(!e)return;this.el("time").textContent=Math.round(t*100)+"%";let s=e.nodes.some(n=>n.name===this.floor.vehicle?.node||this.floor.vehicles?.some(a=>a.node===n.name)),o=!!ne(this.travelSettings(),!0)||this.smoothGate();this.view?.sample(e.name,i,s,s?this.floor.gate?.clip:null,o)}resetPreview(e=!0){this.pause(),this.el("position").value=0,e&&(this.el("direction").value="forward"),this.seek()}pause(){cancelAnimationFrame(this.frame),this.frame=0,this.el("play").innerHTML=O("play"),this.el("play").setAttribute("aria-label","Play preview")}async play(){if(this.frame){this.pause();return}this.view||await this.loadModel();let{clip:e,t}=this.sample();if(!e||!this.view||this.frame)return;let i=this.el,s=performance.now(),o=t===1?0:t;i("play").innerHTML=O("pause"),i("play").setAttribute("aria-label","Pause preview");let n=a=>{let r=ne(this.travelSettings(),i("direction").value==="return")??e.duration/Number(i("speed").value);o+=Math.max(0,a-s)/Math.max(1,r*1e3),s=a,i("position").value=Math.round(Math.min(1,o)*1e3),this.seek(),o>=1?this.pause():this.frame=requestAnimationFrame(n)};this.frame=requestAnimationFrame(n)}};var St=`:host {
  display: block;
  --ink: var(--primary-text-color, #263933);
  --subtle: var(--secondary-text-color, #5b706b);
  --line: var(--divider-color, #dbe1dd);
  --green: #245f52;
  --card: var(--card-background-color, #fff);
  --wash: var(--secondary-background-color, #f0f3f1);
  color: var(--ink);
  font: 400 14px/1.45 var(--ha-font-family-body, Arial, sans-serif);
}
* {
  box-sizing: border-box;
}
[hidden] {
  display: none !important;
}
nav,
.line,
.actions,
.timeline,
.player-head,
.checks label,
#confirm,
button {
  display: flex;
  align-items: center;
  gap: 10px;
}
nav {
  border-radius: 14px;
  padding: 4px;
  background: var(--wash);
  margin: 0 0 16px;
  gap: 4px;
}
button,
select,
input {
  font: inherit;
  color: inherit;
  background: var(--card);
  border: 1px solid var(--line);
  border-radius: 10px;
  min-height: 40px;
  min-width: 0;
  padding: 0 10px;
  cursor: pointer;
}
button {
  justify-content: center;
  font-weight: 550;
}
button:hover:not(:disabled) {
  filter: brightness(0.95);
}
button:disabled,
input:disabled,
select:disabled {
  opacity: 0.5;
  cursor: default;
}
button:focus-visible,
select:focus-visible,
input:focus-visible {
  outline: 2px solid #4eaf96;
}
nav button {
  background: transparent;
  border: 0;
  flex: 1;
  color: var(--subtle);
}
nav button[aria-pressed='true'] {
  color: var(--ink);
  background: var(--card);
  box-shadow: 0 1px 4px #10282018;
}
svg {
  width: 18px;
  height: 18px;
  stroke: currentColor;
  fill: none;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.line {
  align-items: end;
}
label {
  font-size: 13px;
  color: var(--subtle);
  flex: 1;
  min-width: 0;
  display: block;
}
select,
input[type='text'] {
  display: block;
  width: 100%;
  color: var(--ink);
  font-size: 14px;
  margin-top: 5px;
}
input[type='text'] {
  cursor: text;
}
#opening {
  padding: 12px 14px;
  border: 1px solid var(--line);
  border-radius: 14px;
  margin-bottom: 14px;
}
#opening summary {
  cursor: pointer;
  font-weight: 600;
}
#opening summary span {
  font-size: 13px;
  font-weight: 400;
  color: var(--subtle);
  margin-left: 6px;
}
#opening > label,
#opening strong {
  display: block;
  margin-top: 12px;
}
#opening strong {
  border-top: 1px solid var(--line);
  padding-top: 10px;
}
#user-floors label {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
  align-items: center;
  gap: 10px;
  color: var(--ink);
  overflow-wrap: anywhere;
  margin-top: 8px;
}
#user-floors select {
  margin: 0;
}
#opening .account-status:not(:empty) {
  margin-top: 10px;
}
#fields {
  display: grid;
  gap: 13px;
}
#add,
#save,
#play {
  background: var(--green);
  color: white;
  border: 0;
}
#add,
#play {
  width: 40px;
  padding: 0;
  flex-shrink: 0;
}
p,
small {
  color: var(--subtle);
  font-size: 13px;
  margin: 9px 0;
}
small {
  display: block;
  margin: 0;
}
p:empty {
  display: none;
}
.player {
  padding: 10px 12px 11px;
  border-radius: 15px;
  background: var(--wash);
}
.player-head {
  justify-content: space-between;
}
.player-head button,
.player-head select {
  font-size: 13px;
  min-height: 34px;
}
#direction {
  width: auto;
  max-width: 48%;
  margin: 0;
}
#canvas {
  height: clamp(160px, 27vh, 290px);
  position: relative;
  overflow: hidden;
  background: #f8f7f1;
  border-radius: 10px;
  margin-bottom: 9px;
}
canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  cursor: pointer;
}
.timeline {
  margin: 8px 0;
}
#play {
  border-radius: 50%;
  min-height: 36px;
  width: 36px;
}
#position {
  flex: 1;
  padding: 0;
  border: 0;
  min-height: 25px;
  accent-color: var(--green);
  background: none;
}
#time {
  width: 3.4em;
  text-align: right;
  font-variant-numeric: tabular-nums;
}
.checks label,
#confirm {
  font-size: 14px;
  color: var(--ink);
  margin: 4px 0;
}
input[type='checkbox'] {
  width: 18px;
  height: 18px;
  min-height: 0;
  accent-color: var(--green);
  margin: 0;
}
#warning {
  background: #fff1d2;
  color: #734717;
  border-radius: 10px;
  padding: 9px;
  margin: 0;
}
#delete {
  color: var(--error-color, #a33e32);
  border: none;
}
#discard {
  margin-left: auto;
}
.actions {
  gap: 5px;
  flex-wrap: wrap;
  border-top: 1px solid var(--line);
  padding-top: 12px;
}
#feedback {
  font-weight: 500;
}
#hint,
#feedback,
#summary,
#warning {
  overflow-wrap: anywhere;
}
@media (max-width: 420px) {
  .line,
  .timeline,
  .player-head {
    gap: 6px;
  }
  .actions button {
    padding: 0 7px;
    font-size: 13px;
  }
}
.room-edit {
  display: grid;
  gap: 12px;
}
.room-edit label {
  display: flex;
  gap: 8px;
  align-items: center;
  justify-content: space-between;
}
.room-edit select,
.room-edit input:not([type='checkbox']) {
  width: 60%;
  max-width: 70%;
}
.room-edit fieldset {
  border: 1px solid var(--line);
  border-radius: 12px;
  padding: 10px;
  max-height: 226px;
  overflow: auto;
}
.room-edit fieldset label {
  justify-content: flex-start;
  min-height: 35px;
  cursor: pointer;
}
.room-edit fieldset input[type='checkbox'] {
  min-height: 0;
  width: 18px;
  height: 18px;
}
.assignments > div {
  display: flex;
  gap: 8px;
  margin-bottom: 8px;
}
.assignments button:first-child {
  flex: 1;
  overflow-wrap: anywhere;
}
.add-device {
  background: var(--green);
  color: white;
}
#gate-travel,
#gate-command {
  display: grid;
  gap: 10px;
}
#gate-travel input[type='number'] {
  display: block;
  width: 100%;
  margin-top: 5px;
  cursor: text;
}
#gate-command input[type='number'] {
  margin-left: 8px;
  width: 75px;
  cursor: text;
}
#gate-command small,
#presence-help {
  display: block;
  color: var(--subtle);
  line-height: 1.45;
}
.device-settings {
  display: grid;
  gap: 12px;
  margin-bottom: 18px;
  min-width: 0;
}
.device-settings + .device-settings {
  border-top: 1px solid var(--line);
  padding-top: 14px;
}
.device-settings > * {
  min-width: 0;
}
nav button {
  padding-inline: 4px;
  font-size: clamp(12px, 3vw, 14px);
}
#gate-travel label:has(input[type='checkbox']),
#gate-command label:has(input[type='checkbox']) {
  display: flex;
  align-items: center;
  gap: 6px;
}
#room-light {
  border: 1px solid var(--line);
  padding: 6px 12px;
  border-radius: 12px;
  margin: 0;
  min-width: 0;
}
#room-light label {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  min-height: 36px;
  color: var(--ink);
}
#room-light input {
  min-height: 18px;
  width: 18px;
  accent-color: var(--green);
}

#pump-row:not([hidden]) {
  display: grid;
  gap: 5px;
  padding: 6px 0 12px;
}
#pump-error:not([hidden]) {
  color: var(--error-color, #be3926);
  font-weight: 600;
}
#air-error {
  color: var(--error-color, #a2301d);
  font-weight: 600;
}
#strip-options {
  margin-top: 12px;
  padding: 10px 12px;
  background: var(--wash);
  border-radius: 12px;
}
`;var Tt=m=>m[0].toUpperCase()+m.slice(1),Ue=m=>({select:{mode:"dropdown",options:m.map(e=>({value:e,label:Tt(e)}))}}),At=[{name:"house",required:!0,selector:{text:{}}},{name:"title",selector:{text:{}}},{name:"quality",selector:Ue($e)},{name:"lighting",selector:Ue(Ze)},{name:"sun_transition",label:"Sunrise and sunset lead time (0 for horizon only)",selector:{number:{min:0,max:180,step:1,mode:"box",unit_of_measurement:"min"}}},{name:"sunrise_entity",label:"Next sunrise \xB7 optional override",selector:{entity:{domain:"sensor",device_class:"timestamp"}}},{name:"sunset_entity",label:"Next sunset \xB7 optional override",selector:{entity:{domain:"sensor",device_class:"timestamp"}}},{name:"markers",label:"Room buttons",selector:{select:{mode:"dropdown",options:[{value:"show",label:"Show"},{value:"focus",label:"On focus"}]}}},{name:"sizing",label:"Height",selector:Ue(["auto","fullscreen","fixed"])},{name:"height",label:"Fixed height",selector:{number:{min:320,max:1600,step:10,unit_of_measurement:"px"}}},{name:"blur",selector:{number:{min:0,max:24,step:1,unit_of_measurement:"px"}}},{name:"accent",selector:{text:{}}}],Ie=class extends HTMLElement{constructor(){super();let e=this.attachShadow({mode:"open"});e.innerHTML="<style>"+St+'</style><nav><button aria-pressed="true">Home</button><button disabled aria-pressed="false">Animations</button><button disabled aria-pressed="false">Rooms</button><button disabled aria-pressed="false">Devices</button></nav><div id="devices" hidden></div><div id="rooms" hidden></div><div id="animations" hidden></div>',this.devices=new Te(e.querySelector("#devices"),t=>this.send(t)),this.panel=e.querySelector("#animations"),this.tabs=[...e.querySelectorAll("nav button")],this.tabs.forEach((t,i)=>t.onclick=()=>this.tab(i)),this.rooms=new Ee(e.querySelector("#rooms"),t=>this.send({...this.raw,controls:t})),this.animations=new je(this.panel,t=>{let i={...this.raw.entities};delete i.gate,delete i.gate_switch,delete i.vehicle;let s={...this.raw,entities:i,animations:t};delete s.gate_timeout;for(let o of Fe)delete s[o];delete s.invert_position,this.send(s)}),this.opening=new qe(t=>this.send(t)),this.form=document.createElement("ha-form"),this.form.computeLabel=t=>t.label||{house:"House folder",accent:"Accent color (#rrggbb)",blur:"Lower floor blur"}[t.name]||Tt(t.name),this.note=document.createElement("p"),this.form.addEventListener("value-changed",t=>{t.stopPropagation();let i={...this.raw,...t.detail.value},s={...this.raw.entities};for(let o of["sunrise_entity","sunset_entity"])t.detail.value[o]||delete i[o];for(let o of Object.keys(i))o.startsWith("device:")?(i[o]?s[o.slice(7)]=i[o]:delete s[o.slice(7)],delete i[o]):(i[o]==null||i[o]==="")&&delete i[o];if(i.entities=s,i.sizing==="fixed"?i.height=Number.isFinite(i.height)?i.height:540:i.sizing==="fullscreen"?i.height="fullscreen":delete i.height,delete i.sizing,i.house!==this.raw.house){delete i.default_floor,delete i.user_floors,i.entities={},delete i.animations,delete i.controls,delete i.light_modes,delete i.gate_timeout;for(let o of Fe)delete i[o];delete i.invert_position,delete i.room_lights,delete i.devices,delete i.cameras,delete i.tyres,delete i.vehicle_sensors,delete i.vehicle_names}this.send(i)}),e.append(this.opening.root,this.form,this.note)}send(e){this.setConfig(e),this.dispatchEvent(new CustomEvent("config-changed",{detail:{config:e},bubbles:!0,composed:!0}))}tab(e){e=Number(e);let t=e===1;this.tabs.forEach((i,s)=>i.setAttribute("aria-pressed",e===s)),this.devices.root.hidden=e!==3,e===3&&this.devices.open(this.home,this.raw),this.rooms.root.hidden=e!==2,e===2&&this.rooms.open(this.home,this.raw),this.panel.hidden=!t,this.form.hidden=this.note.hidden=e!==0,this.opening.root.hidden=e!==0||!this.home,t?this.home&&!this.animations.opened&&this.animations.open(this.home,this.raw):this.animations.close()}set hass(e){this.opening.hass=e,this.devices.hass=e,this.rooms.hass=e,this.animations.hass=e,this.form.hass=e,this.refresh()}setConfig(e){this.raw=e,this.opening.setConfig(e),this.rooms.root.hidden||this.rooms.update(e),this.devices.root.hidden||this.devices.update(e);let t={sun_transition:60,...e,sizing:Number.isFinite(e.height)?"fixed":e.height||"auto"};t.sizing!=="fixed"&&delete t.height,this.schema&&this.sizeFields();for(let[i,s]of Object.entries(e.entities||{}))t["device:"+i]=s;this.form.data=t,this.refresh()}sizeFields(){this.form.schema=this.schema.filter(e=>e.name!=="height"||Number.isFinite(this.raw.height))}disconnectedCallback(){this.request?.abort(),this.opening.reset(),this.tab(!1),this.house=void 0}connectedCallback(){this.refresh()}refresh(){let e=this.raw?.house;if(!this.form.hass||!this.isConnected||!this.raw||e===this.house&&this.form.schema)return;this.request?.abort();let t=this.request=new AbortController;this.tab(!1),this.home=null,this.opening.reset(),this.tabs[1].disabled=!0,this.house=e,this.tabs[2].disabled=!0,this.tabs[3].disabled=!0,this.schema=At,this.sizeFields(),this.note.textContent="Enter only the folder name, e.g. home for /config/zen_baan/home/house.json.",e&&$(this.form.hass,e,"house.json",t.signal).then(i=>i.json()).then(be).then(i=>{if(t.signal.aborted)return;let s=[...At],o=(n,a,r)=>s.push({name:"device:"+n,label:a,selector:{entity:{domain:r}}});for(let n of i.floors)for(let a of n.zones)o(a.id,(n.name||n.id)+" \xB7 "+(a.name||a.id),["light","switch","input_boolean"]);this.home=i,this.opening.open(i),this.tabs[1].disabled=!1,this.tabs[2].disabled=!i.floors.some(n=>n.rooms.length),this.tabs[3].disabled=!i.floors.some(n=>n.rooms.length||B(n).length),this.schema=s,this.sizeFields(),this.note.textContent="Unassigned lights are local previews. Changing the house folder clears entity bindings."}).catch(()=>{t.signal.aborted||(this.note.textContent="Check /config/zen_baan/"+e+"/house.json and enter only the folder name.")})}};customElements.get("zen-baan-editor")||customElements.define("zen-baan-editor",Ie);var Ve;function qt(){if(!Ve){let m=document.createElement("canvas").getContext("webgl2");Ve={webgl:!!m,saveData:navigator.connection?.saveData,mobile:/Android|iPad|iPhone/i.test(navigator.userAgent),memory:navigator.deviceMemory??4,cores:navigator.hardwareConcurrency??4},m?.getExtension("WEBGL_lose_context")?.loseContext()}return Ve}var Be=class extends HTMLElement{static getStubConfig(){return{house:"home",quality:"auto"}}static getConfigElement(){return document.createElement("zen-baan-editor")}getCardSize(){return Math.ceil((Number.isFinite(this.cfg?.height)?this.cfg.height:540)/50)}constructor(){super(),this.attachShadow({mode:"open"}).innerHTML="<style>"+_t+Mt+"</style>"+bt,this.el=e=>this.shadowRoot.querySelector(e),this.ui=this.el("ha-card"),this.ui.addEventListener("animationstart",e=>{if(e.animationName!=="colorloop")return;let t=e.target.getAnimations?.().find(i=>i.animationName==="colorloop");t&&(t.currentTime=(document.timeline?.currentTime??performance.now())%9e3)}),this.stage=this.el(".stage"),this.message=this.el(".message"),this.commands=new Me(this),this.air=new ke(this),this.pumps=new Ce(this),this.prompt=this.el(".gate-prompt"),this.el(".gate-cancel").onclick=()=>this.dismissGate(),this.el(".gate-confirm").onclick=()=>this.confirmGate(),this.prompt.oncancel=e=>{e.preventDefault(),this.dismissGate()},this.prompt.onclick=e=>{e.target===this.prompt&&this.dismissGate()},this.selectedViews=new Map,this.blobs=new Map,this.pool={},this.scheme=matchMedia("(prefers-color-scheme: dark)"),this.sizeToView=()=>{if(!this.cfg||!this.isConnected)return;let e=this.cfg.height==="fullscreen";if(this.cfg.height==="auto"){e=this.layout==="panel";for(let o=this;o;o=o.parentElement||o.getRootNode()?.host){if(o.localName==="hui-panel-view"){e=!0;break}if(["hui-masonry-view","hui-sections-view","hui-dialog-edit-card","hui-card-preview"].includes(o.localName))break}}this.toggleAttribute("data-panel",e);let t=window.visualViewport,s=(t&&t.scale===1?t.height:innerHeight)-Math.max(0,this.getBoundingClientRect().top);this.ui.style.height=(e?Math.max(1,Math.floor(s)):Number.isFinite(this.cfg.height)?this.cfg.height:540)+"px",this.theme()},this.resize=new ResizeObserver(([e])=>{this.sizeToView(),this.ui.classList.toggle("narrow",e.contentRect.width<810),this.ui.classList.toggle("compact",e.contentRect.width<610),this.ui.classList.toggle("tiny",e.contentRect.width<346)}),this.intersection=new IntersectionObserver(([e])=>{this.offscreen=!e.isIntersecting,this.visibility()}),this.visibility=()=>{(document.hidden||this.offscreen)&&(this.dismissGate(),this.rooms?.cameras.close()),this.view?.pause?.(document.hidden||this.offscreen||!!this.rooms?.cameras.dialog?.open),this.clock()},this.sun=y("sun","Change lighting",()=>{let e=["day","dusk","night"];this.selectSky(e[(e.indexOf(this.state.sky)+1)%3])}),this.settings=y("settings","Display settings",()=>this.showSettings(!0)),this.el("aside").append(this.sun,this.settings),this.appliances=new ze(this),this.el("section div").append(y("close","Close settings",()=>this.showSettings(!1))),this.el(".shade").onclick=()=>this.showSettings(!1),this.el("#markers").onchange=e=>this.ui.classList.toggle("focus-only",e.target.value==="focus"),this.el("#hide-unlinked").onchange=e=>{this.hideUnlinked=e.target.checked,this.ui.classList.toggle("hide-unlinked",this.hideUnlinked),this.rooms?this.rooms.filter():this.filterFooter();try{if(this.hideUnlinked){let t=this.previewLights.filter(i=>this.local[i]);localStorage.setItem(this.previewKey,JSON.stringify(t))}else localStorage.removeItem(this.previewKey)}catch{}},this.el("#lighting").onchange=e=>this.selectSky(e.target.value),this.el("#quality").onchange=e=>{this.cfg.quality=e.target.value,this.loadFloor()},this.el("#blur").onchange=e=>{this.cfg.blur=Number(e.target.value),this.loadFloor()},this.ui.onkeydown=e=>{if(e.key==="Escape"){if(this.appliances.dialog.open)return;this.rooms?.cameras.dialog?.open?(e.preventDefault(),e.stopPropagation(),this.rooms.cameras.close()):this.gateRequest?(e.stopPropagation(),e.preventDefault(),this.dismissGate()):this.el("section").hidden?this.rooms?.fleet?.selected?this.rooms.fleet.exit():this.rooms?.fleet?.open?this.rooms.fleet.close():this.rooms?.ac?this.rooms.climate(null):this.rooms?.focus(null):this.showSettings(!1)}}}setConfig(e){let t=Xe(e);this.stop(),this.cfg=t,this.sizeToView(),this.ui.style.setProperty("--zen",t.accent),this.el("#markers").value=t.markers,this.ui.classList.toggle("focus-only",t.markers==="focus"),this.el("strong").textContent=t.title||"Zen Baan",this.begin()}theme(){let e=this.ha?.themes?.darkMode??this.ha?.selectedTheme?.dark??this.scheme.matches;this.toggleAttribute("data-dark",!!e)}clock(){clearTimeout(this.clockTimer);let e=this.el(".solar"),t=this.cfg&&Re(this.cfg,this.ha?.states);if(this.floor&&this.state&&this.cfg?.lighting==="auto"&&!document.hidden&&!this.offscreen&&this.isConnected){let s=Pe("auto",t,this.cfg.sun_transition);if(s.sky!==this.state.sky||s[":solar"]!==this.state[":solar"]){let o={...this.state};delete o[":solar"],this.state=Object.assign(o,s),this.showSky(s.sky),this.view?.update(this.state,!!this.motion)}}let i=this.cfg?.lighting==="auto"&&st(t);e.hidden=!i,!(!i||document.hidden||this.offscreen||!this.isConnected)&&(e.firstElementChild.textContent=i.label+"  "+i.clock,e.title="Follow sun \xB7 "+i.label+" in "+i.clock,e.style.setProperty("--progress",i.progress),this.clockTimer=setTimeout(()=>this.clock(),1020-Date.now()%1e3))}set hass(e){let t=e.user?.id;if(this.home&&t!==this.viewerId&&this.stop(),this.viewerId=t,this.ha=e,this.theme(),!this.home){this.begin();return}this.rooms?.cameras.refresh(),this.watch.some(([i,s])=>e.states[i]!==s)&&this.sync()}connectedCallback(){window.addEventListener("resize",this.sizeToView),window.visualViewport?.addEventListener("resize",this.sizeToView),this.scheme.addEventListener?.("change",this.sizeToView),this.sizeToView(),this.resize.observe(this),this.intersection.observe(this),document.addEventListener("visibilitychange",this.visibility),this.begin()}disconnectedCallback(){window.removeEventListener("resize",this.sizeToView),window.visualViewport?.removeEventListener("resize",this.sizeToView),this.scheme.removeEventListener?.("change",this.sizeToView),this.resize.disconnect(),this.intersection.disconnect(),document.removeEventListener("visibilitychange",this.visibility),this.stop()}stop(){this.run?.abort(),this.run=null,this.appliances.clear(),this.home=null,this.clearFloor(),this.pool.idle?.dispose(),this.pool={},clearTimeout(this.clockTimer),this.el(".solar").hidden=!0,this.commands.clear(),this.air.clear(),this.pumps.clear(),this.selectedViews.clear(),this.blobs.clear(),clearTimeout(this.noticeTimer),this.el(".notice").hidden=!0,this.el("nav").replaceChildren(),this.el("small").textContent="",this.showSettings(!1)}clearFloor(e=!1){this.dismissGate(),this.job?.abort(),this.rooms?.dispose(),this.rooms=null,e||(this.still?.remove(),this.still=null),this.view?.pose&&this.selectedViews.set(this.index,this.view.pose()),this.view?.dispose(e),this.view=null,delete this.ui.dataset.quality,this.stage.replaceChildren(),cancelAnimationFrame(this.anim),this.motion&&(this.local.gate=0,this.local.vehicle=this.local.vehicle>=.5?1:0),this.motion=null,this.buttons=new Map,this.el(".bearing").hidden=!0,this.resetRoof=null;for(let t of["footer",".motion",".camera",".exterior-tools"])this.el(t).replaceChildren()}async begin(){if(!this.isConnected||!this.ha||!this.cfg||this.run)return;let e=this.run=new AbortController;this.message.textContent="Opening home\u2026",this.sun.disabled=this.settings.disabled=!0;try{let t=await $(this.ha,this.cfg.house,"house.json",e.signal),i=be(await t.json());if(e.signal.aborted)return;this.rules=ht(i,this.cfg),this.views=ve(i);let s=Qe(i,this.views,this.cfg,this.viewerId);if(this.home=i,this.appliances.bind(i),this.panels=!1,this.ui.classList.toggle("has-exterior",!!i.exterior),this.local=Object.create(null),this.local.gate=0,this.local.vehicle=0,this.restorePreviews(),this.state={},this.el("strong").textContent=this.cfg.title||i.name||"Zen Baan",this.views.length>1)for(let o of this.views){let n=y(o.exterior?o.roofView?"roof":"house":"",o.name||o.id,()=>{this.index!==o.id&&this.loadFloor(o.id)},i.exterior?o.short_name||o.name||o.id:o.name||o.id);n.dataset.floor=o.id,this.el("nav").append(n)}this.index=s,this.settings.disabled=this.sun.disabled=!1,this.loadFloor()}catch(t){e.signal.aborted||this.fail(t,()=>{this.stop(),this.begin()})}}restorePreviews(){this.previewLights=this.home.floors.flatMap(o=>o.zones.map(n=>n.id).filter(n=>!this.cfg.entities[n])),this.previewKey=`zen-baan:${this.ha.user?.id||""}:${this.cfg.house}:hidden-previews`;let e;try{e=JSON.parse(localStorage.getItem(this.previewKey))}catch{}if(this.hideUnlinked=Array.isArray(e),this.hideUnlinked){let o=new Set(e);for(let n of this.previewLights)o.has(n)&&(this.local[n]=1)}this.el("#hide-unlinked").checked=this.hideUnlinked,this.ui.classList.toggle("hide-unlinked",this.hideUnlinked);let t=this.home.floors.some(o=>o.rooms.some(n=>n.air_devices&&(!this.cfg.devices[n.id]?.tower_fan||!this.cfg.devices[n.id]?.purifier))),i=this.home.floors.some(o=>o.rooms.some(n=>n.water_pump&&!this.cfg.devices[n.id]?.water_pump)),s=this.home.floors.some(o=>o.rooms.some(n=>n.fixtures?.tv&&!this.cfg.devices[n.id]?.tv&&!this.cfg.devices[n.id]?.media_player));this.el(".preview-switch").hidden=this.el(".preview-key").hidden=!this.previewLights.length&&!i&&!t&&!s}fail(e,t){this.message.textContent=e.message||"Could not load this home.",this.message.append(y("","Retry",t,"Retry"))}notice(e,t=4500){let i=this.el(".notice");i.textContent=e,i.hidden=!1,clearTimeout(this.noticeTimer),this.noticeTimer=setTimeout(()=>i.hidden=!0,t)}selectSky(e){this.cfg.lighting=e,this.el("#lighting").value=e,this.sync()}showSettings(e){e&&this.rooms?.climate(null),this.el("section").hidden=this.el(".shade").hidden=!e,this.settings.setAttribute("aria-expanded",e),e&&(this.el("#quality").value=this.floor.model?this.cfg.quality:"lite",this.el("#lighting").value=this.cfg.lighting,this.el("#blur").value=this.cfg.blur,this.el("section button").focus())}async loadFloor(e=this.index,t=!1){let i=e!==this.index,s=i&&!matchMedia("(prefers-reduced-motion: reduce)").matches,o=this.views.findIndex(d=>d.id===e)>this.views.findIndex(d=>d.id===this.index)?1:-1;if(s&&this.view){let d=this.view.capture?.();d&&(this.still?.remove(),this.still=d,d.className="still",d.style.top=this.stage.offsetTop+"px",d.style.height=this.stage.offsetHeight+"px",this.stage.after(d))}this.clearFloor(i),this.index=e;let n=this.job=new AbortController,a=this.cfg.house,r=async d=>{if(n.signal.aborted)throw new DOMException("Cancelled","AbortError");let p=this.blobs.get(d);if(p||(p=await(await $(this.ha,a,d,n.signal)).blob()),n.signal.aborted)throw new DOMException("Cancelled","AbortError");let g=u==="lite"?4*1024*1024:24*1024*1024;if(p.size<=g){this.blobs.delete(d),this.blobs.set(d,p);let v=0;for(let[x,C]of[...this.blobs].reverse())v+=C.size,v>g&&this.blobs.delete(x)}return new Response(p)},c=this.floor=this.views.find(d=>d.id===e);this.ui.classList.toggle("outside",!!c.exterior),this.ui.classList.toggle("roof-view",!!c.roofView);let l=this.home.floors.indexOf(c),h=this.home.floors[l-1];for(let d of this.el("nav").children)d.setAttribute("aria-pressed",d.dataset.floor===e);let f=this.cfg.quality,u=t||f==="lite"||!c.model?"lite":Je(f,qt());u==="lite"&&!c.image&&!t&&f==="auto"&&qt().webgl&&(u="balanced"),this.pool.idle&&this.pool.idle.quality!==u&&(this.pool.idle.dispose(),this.pool.idle=null),this.message.textContent=this.still?"":"Loading floor\u2026",this.el("section p").textContent="Loading\u2026",this.el("#blur").disabled=u==="lite"||!h?.model,this.el("#quality").disabled=!c.model,this.el("#quality").querySelector("[value=lite]").disabled=!c.image,this.createControls(c),this.sync();try{let d;if(u==="lite")d=await Ct(this.stage,c,r,p=>this.toggle(p),this.state);else{let{scene:p}=await import("./scene-37CAUSGX.js");if(n.signal.aborted)return;d=await p(this.stage,c,h,r,u,this.cfg.blur,()=>{n.signal.aborted||this.loadFloor(e,!0)},this.selectedViews.get(e),void 0,this.pool)}if(n.signal.aborted){d.dispose();return}this.view=d,this.message.textContent="",this.ui.dataset.quality=u,this.drive&&(this.drive.disabled=!1),u==="lite"&&this.drive&&(this.drive.title="Preview parked or away"),this.el("section p").textContent=u==="lite"?"Lite \xB7 Fixed camera, no WebGL":(u==="ultra"?"Ultra":"Balanced")+(c.roofView?" \xB7 Drag to pan, pinch to zoom":" \xB7 Drag to orbit, pinch to zoom"),d.zoom&&this.el(".camera").append(y("plus","Zoom in",()=>d.zoom(1.25)),y("minus","Zoom out",()=>d.zoom(.8)),y("reset","Reset camera",()=>{this.rooms?.focus(null),d.reset(),this.resetRoof?.()}));for(let p of this.stage.querySelectorAll(".pin[data-zone]")){let g=this.buttons.get(p.dataset.zone);g?.dataset.preview&&(p.dataset.preview="true",p.title=g.getAttribute("aria-label"),p.setAttribute("aria-label",p.title))}c.exterior&&this.exteriorTools(c,u),(!c.exterior||c.vehicles?.length)&&(this.rooms=new Ae(this)),this.visibility(),this.sync(),d.listen(()=>this.rooms?.place(),()=>{let p=this.still;if(!p)return;this.still=null;let g={duration:285,easing:"cubic-bezier(.22,.65,.32,1)"};if(!p.animate){p.remove();return}let v=p.animate([{opacity:1},{opacity:0,transform:"translateY("+o*14+"px)"}],g);v.onfinish=v.oncancel=()=>p.remove()})}catch(d){if(n.signal.aborted)return;if(u!=="lite"&&c.image){console.warn("Zen Baan: 3D failed",d),this.notice("3D unavailable. Showing Lite view."),this.loadFloor(e,!0);return}this.still?.remove(),this.still=null,this.fail(d,()=>this.loadFloor())}}exteriorTools(e,t){let i=this.el(".exterior-tools"),{solar:s,front_bearing:o}=e.exterior;if(e.roofView){this.el(".bearing").hidden=!1,this.el(".bearing span").textContent="Gate "+o+"\xB0";let n=e.exterior.roof;if(n.focus){let a=y("fit","Focus roof",()=>{a.getAttribute("aria-pressed")==="true"?(this.view.focus(null),this.resetRoof()):(this.view.focus(n.focus,n.width),a.setAttribute("aria-pressed","true"),a.title=a.lastChild.textContent="Full plot",a.setAttribute("aria-label",a.title))},"Focus roof");this.resetRoof=()=>{a.setAttribute("aria-pressed","false"),a.title=a.lastChild.textContent="Focus roof",a.setAttribute("aria-label",a.title)},this.resetRoof(),i.append(a)}}if(s&&(t!=="lite"||e.panels)){let n=y("panels","Preview solar panels",()=>{this.panels=!this.panels,r(),this.sync()},"Preview solar"),a=s.watt_peak&&+(s.watt_peak*s.count/1e3).toFixed(3);a&&(n.title="Preview \xB7 "+s.count+" \xD7 "+s.watt_peak+" W \xB7 "+a+" kWp");let r=()=>{n.setAttribute("aria-pressed",this.panels),n.lastChild.textContent=this.panels?s.count+" panels \xB7 "+(a?a+" kWp":"Preview"):"Preview solar"};r(),i.append(n)}}filterFooter(){let e=this.rooms?.current;for(let t of H(this.floor)){let i=this.buttons.get(t.id);i.hidden=!!e&&t.room!==e.id||this.hideUnlinked&&!this.cfg.entities[t.id]}this.el("footer").hidden=!this.el("footer button:not([hidden])")}createControls(e){for(let s of H(e)){let o=s.name||s.id,n=this.cfg.controls.find(c=>c.entity===this.cfg.entities[s.id]&&c.rooms.includes(s.room)),a=y("bulb",o,()=>n&&this.rooms?this.rooms.act({...n,key:s.id}):this.toggle(s.id),o);this.cfg.entities[s.id]||(a.dataset.preview="true",a.setAttribute("aria-label",o+" \xB7 Unlinked light \xB7 Preview only"));let r=this.cfg.entities[s.id];s.rgb&&r?.startsWith("light.")&&J(a,()=>W(this,r)),a.dataset.zone=s.id,this.buttons.set(s.id,a),this.el(e.exterior?".exterior-tools":"footer").append(a)}this.filterFooter(),this.status=new Map,this.drive=null;let t=e.bindings.some(s=>s.id==="vehicle"),i=e.bindings.some(s=>["gate","vehicle"].includes(s.id)&&s.sync&&s.entity);for(let s of e.bindings){let o=s.key,n=ge(e.base||e,s,this.cfg),a=n||s.name||s.id,r=(!s.sync||!s.entity)&&(o.startsWith("@")||o==="gate"),c=document.createElement(s.gate_switch||s.control||r?"button":"div");c.dataset.binding=s.id,o==="gate"&&(r||s.gate_switch)&&(c.className="gate-command"),c.innerHTML=O(o==="vehicle"?"car":o==="gate"?"gate":"play")+"<span></span>",c.title=a+(s.sync&&s.entity?" \xB7 "+s.entity:" \xB7 Preview"),s.gate_switch||r&&o==="gate"?(c.setAttribute("aria-haspopup","dialog"),c.onclick=()=>this.askGate(s)):s.control?(c.title="Open controls for "+a,c.onclick=()=>this.dispatchEvent(new CustomEvent("hass-more-info",{bubbles:!0,composed:!0,detail:{entityId:s.entity}}))):r&&(c.onclick=()=>{this.motion||(this.local[o]=this.local[o]?0:1,this.sync())}),this.status.set(s,{badge:c,label:a,displayName:n}),this.el(".motion").append(c)}t&&!i&&(this.drive=y("play","Preview drive",()=>this.preview(),"Drive out"),this.drive.disabled=!0,this.el(".motion").append(this.drive))}askGate(e){if(this.gateRequest||this.motion||this.commands.gate||!this.status.has(e))return;let t=this.state.gate;if(t==null||e.gate_switch&&!this.commands.gateReady(e))return;let i=t===0?"Open":t===1?"Close":"Toggle",s=!e.gate_switch;this.el("#gate-question").textContent=i+" the gate"+(s?" in preview":"")+"?";let o=t===0?"The gate is closed.":t===1?"The gate is open.":"The gate is "+He(e,t)+" open. The switch may open, close or stop it.";this.el("#gate-detail").textContent=s?"This only changes the illustration.":o,this.el(".gate-confirm").textContent=i+" gate",this.gateRequest={rule:e,position:t,relay:this.ha.states[e.gate_switch]?.state,timer:setTimeout(()=>this.dismissGate(),3e4)},this.prompt.showModal(),this.el(".gate-cancel").focus({preventScroll:!0})}dismissGate(){this.gateRequest&&(clearTimeout(this.gateRequest.timer),this.gateRequest=null,this.prompt.close())}gateUnchanged(){let{rule:e,position:t,relay:i}=this.gateRequest;return!this.motion&&this.status.has(e)&&(e.gate_switch?this.commands.gateReady(e)&&K(e,this.ha.states[e.entity])===t&&this.ha.states[e.gate_switch]?.state===i:this.local.gate===t)}confirmGate(){if(!this.gateRequest||!this.prompt.open)return;let{rule:e,position:t}=this.gateRequest,i=this.gateUnchanged()&&this.isConnected&&!document.hidden&&!this.offscreen;if(this.dismissGate(),!i)return this.notice("Gate status changed. Check the gate and try again.");if(e.gate_switch)return this.commands.commandGate(e);this.local.gate=t===0?1:0,this.sync()}preview(){if(!this.drive||this.motion)return;let e=this.local.vehicle===1,t=(h,f,u)=>{let d=this.floor.bindings.find(g=>g.key===h);if(h==="gate"&&d&&ne(d,u))return ne(d,u);let p=this.view?.duration?.(h,u)||this.floor[h]?.seconds||f;return(d?.seconds??p)/(d?.speed||1)},i=this.floor.bindings.some(h=>h.key==="gate"),s=i?t("gate",2.4,!1):.001,o=i?t("gate",2.4,!0):.001,n=t("vehicle",6.2,e),a=s+n+o,r=performance.now();this.drive.disabled=!0,this.motion=!0;let c=-100,l=h=>{if(h-c<30){this.anim=requestAnimationFrame(l);return}c=h;let f=this.ui.dataset.quality==="lite"||matchMedia("(prefers-reduced-motion: reduce)").matches?a:Math.max(0,(h-r)/1e3),u=f>=a,d=tt(Math.min(a,f),s,n,o);e&&(d.vehicle=1-d.vehicle),Object.assign(this.local,d),u?(this.local.gate=0,this.local.vehicle=e?0:1,this.motion=!1,this.drive.disabled=!1):this.anim=requestAnimationFrame(l);let p={...this.state,gate:this.local.gate,vehicle:this.local.vehicle};this.state=p,this.updateMotion(p),this.view?.update(p,!0)};l(r)}toggle(e,t){if(!this.buttons.has(e))return;let i=this.cfg.entities[e];if(i)return this.commands.changeLight(i,t);this.local[e]=t??(this.local[e]?0:1),t==null&&this.notice("Preview only \xB7 This light isn\u2019t linked to Home Assistant.",2200),this.sync()}sync(){let e=this.cfg.entities,t=e.sun||"sun.sun",i=this.rules.filter(l=>l.sync&&l.entity).map(l=>l.entity);this.watch=[...Object.values(e),t,...i,...this.rules.map(l=>l.gate_switch).filter(Boolean),...Object.values(this.cfg.light_modes),...[this.cfg.sunrise_entity,this.cfg.sunset_entity].filter(Boolean),...[...Object.values(this.cfg.devices),...Object.values(this.cfg.tyres),...Object.values(this.cfg.vehicle_sensors)].flatMap(Object.values),...this.cfg.controls.map(l=>l.entity)].map(l=>[l,this.ha.states[l]]);let s=Pe(this.cfg.lighting,Re(this.cfg,this.ha.states),this.cfg.sun_transition),o=this.home.floors.flatMap(l=>l.zones);this.floor.exterior&&(s[":panels"]=this.panels);for(let l of this.floor.rooms){let h=":device:"+l.id+":tv";l.fixtures?.tv&&(s[h]=!!this.local[h])}for(let[l,h]of Object.entries(this.cfg.devices))for(let f of["stove","tv","washer","dishwasher"]){let u=h[f]||f==="tv"&&h.media_player;u&&(s[":device:"+l+":"+f]=Q(this.ha.states[u]))}for(let l of this.rules){let h=nt(l.id);s[h]=l.entity&&l.sync?K(l,this.ha.states[l.entity]):this.local[h]??0}this.commands.gate&&(s.gate=this.commands.gatePosition(s.gate));for(let l of o){let h=l.id;if(s[h]=e[h]?this.commands.level(e[h]):this.local[h]??0,l.rgb){let f=this.cfg.light_modes[h],u=f&&this.commands.level(f)>0;s[":rgb:"+h]=mt(l,this.ha.states[e[h]],u)}}this.air.refresh(),this.air.setVisuals(s),this.state=s,this.showSky(s.sky);let n=0,a=!1;for(let[l,h]of this.buttons)h.disabled=s[l]==null||this.commands.lights.has(e[l]),h.setAttribute("aria-busy",this.commands.lights.has(e[l])),h.title=h.getAttribute("aria-label")+" \xB7 "+(s[l]==null?"Unavailable":e[l]||"Preview"),h.setAttribute("aria-pressed",s[l]>0),s[l]>0&&n++,e[l]||(a=!0);let r=H(this.floor).filter(l=>e[l.id]).length,c=a?r?" \xB7 "+r+" linked":" \xB7 Preview":"";this.el("small").textContent=this.buttons.size&&!this.floor.exterior?n+" light"+(n===1?"":"s")+" on"+c:this.floor.roofView?"Roof \xB7 North up":this.floor.exterior?"Whole house":this.floor.name||this.floor.id,this.updateMotion(s),this.clock(),this.pumps.refresh(),this.appliances.sync(),this.rooms?.sync(),this.view?.update(s,!!this.motion)}showSky(e){this.ui.dataset.sky=e,this.sun.dataset.sky!==e&&(this.sun.innerHTML=O(e==="day"?"sun":e),this.sun.dataset.sky=e),this.sun.title="Lighting \xB7 "+e}updateMotion(e){this.gateRequest&&!this.gateUnchanged()&&(this.dismissGate(),this.notice("Gate status changed. Check the gate and try again."));for(let[t,{badge:i,label:s,displayName:o}]of this.status){let n=e[t.key],a=(o||t.key.startsWith("@")?s+" \xB7 ":"")+He(t,n);if(t.key==="gate"&&i.tagName==="BUTTON"&&!t.control){let r=this.commands.gate;i.disabled=t.gate_switch?!this.commands.gateReady(t):!!this.motion,i.setAttribute("aria-busy",!!r),r&&!r.sensorOnly&&(a=r.target?"Opening\u2026":"Closing\u2026");let c=n>0&&n<1?"Toggle gate":n===1?"Close gate":"Open gate";i.title=r?r.sensorOnly?"Sending gate command":"Waiting for the gate sensor":t.gate_switch?i.disabled?"Gate sensor or switch unavailable":c:"Preview \xB7 "+c,i.setAttribute("aria-label",r?a:i.title)}i.lastChild.textContent!==a&&(i.lastChild.textContent=a),t.control&&(i.disabled=n==null)}this.drive&&(this.drive.lastChild.textContent=this.motion?"Preview\u2026":e.vehicle===1?"Return":"Drive out")}};customElements.get("zen-baan-card")||(customElements.define("zen-baan-card",Be),window.customCards||(window.customCards=[]),window.customCards.push({type:"zen-baan-card",name:"Zen Baan",preview:!1,description:"Interactive home, room lights and a lightweight wall tablet view."}));
