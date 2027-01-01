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
import{$ as jt,A as ee,B as G,C as $,D as Te,E as U,F as Ee,G as qe,H as _t,I as Z,J as St,K as At,L as Mt,M as zt,N as je,O as et,P as tt,Q as Lt,R as Tt,S as Et,T as it,U as fe,V as Ne,W as Oe,X as me,Y as oe,Z as ae,_ as qt,a as P,aa as Nt,b as y,ba as Ot,c as ut,ca as Rt,d as Ke,da as K,e as Ce,ea as Dt,f as _e,fa as Pt,ga as ve,h as ft,i as mt,j as Se,k as ue,l as Ae,m as Me,n as gt,o as Je,p as bt,q as vt,r as Q,s as xt,t as wt,u as Qe,v as yt,w as kt,x as ze,y as Ct,z as Le}from"./chunk-SI3YHEVL.js";async function hi(p,e,i,t){t.throwIfAborted();let s=i.getChannelData(0),o,n,a=new Promise((h,m)=>{o=h,n=m}),r=()=>n(t.reason),l=({type:h,data:m})=>{if(!t.aborted)if(h==="run-start"){let u=m.runner_data?.stt_binary_handler_id;if(!Number.isInteger(u))return n(new Error("No audio handler"));try{for(let g=0;g<s.length;g+=8192){let f=s.subarray(g,g+8192),b=new Uint8Array(1+f.length*2);b[0]=u;let w=new DataView(b.buffer);f.forEach((x,C)=>w.setInt16(1+2*C,Math.min(32767,Math.max(-32768,x*32768)),!0)),p.socket.send(b)}p.socket.send(Uint8Array.of(u))}catch(g){n(g)}}else h==="stt-end"&&m.stt_output?.text?.trim()?o(m.stt_output.text.trim()):(h==="error"||h==="run-end")&&n(new Error("No speech recognized"))},c=p.subscribeMessage(l,{type:"assist_pipeline/run",pipeline:e,start_stage:"stt",end_stage:"stt",input:{sample_rate:i.sampleRate},timeout:25},{resubscribe:!1});c.catch(n),t.addEventListener("abort",r,{once:!0});let d=setTimeout(()=>n(new Error("Transcription timed out")),3e4);try{return await a}finally{clearTimeout(d),t.removeEventListener("abort",r),c.then(h=>h()).catch(()=>{})}}async function Re(p,e,i,t,s){let o=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1}}),n;try{i.throwIfAborted();let l=new MediaRecorder(o),c=[],d=()=>{l.state==="recording"&&l.stop()};i.addEventListener("abort",d,{once:!0});let h=setTimeout(d,12e3);try{n=await new Promise((m,u)=>{l.ondataavailable=g=>c.push(g.data),l.onerror=u,l.onstop=()=>m(new Blob(c,{type:l.mimeType})),l.start(),t(d)})}finally{clearTimeout(h),i.removeEventListener("abort",d)}}finally{o.getTracks().forEach(l=>l.stop())}i.throwIfAborted(),t(null);let r=await new OfflineAudioContext(1,1,16e3).decodeAudioData(await n.arrayBuffer());if(i.throwIfAborted(),s&&!await s())throw new Error("Speech provider changed");return hi(p,e,r,i)}function st(p=window,e=navigator){let i=e.userAgent||"",t=e.userAgentData;return p.externalApp||p.externalAuth||/Home ?Assistant|\bwv\b|WebView/i.test(i)||t?.brands?.some(({brand:s})=>/WebView/i.test(s))?!0:/Android/i.test(i)||t?.platform==="Android"?!t?.brands?.some(({brand:s})=>s==="Google Chrome"):!1}async function ot(p,e){let i=st(),t=!i&&(window.SpeechRecognition||window.webkitSpeechRecognition),s=(e?.stt_language||e?.language||p.language||navigator.language).replace("_","-"),o;try{let l=new Intl.Locale(s).maximize();o=l.language+"-"+l.region}catch{o=navigator.language}let n={langs:[o],processLocally:!0},a;if(t?.available&&"processLocally"in t.prototype)try{if(a=await t.available(n),a==="available")return{label:"on-device navigation",listen:(l,c)=>pi(t,o,l,c)}}catch{}let r=e?.stt_engine;return r&&p.entities?.[r]?.platform==="wyoming"&&navigator.mediaDevices?.getUserMedia&&window.MediaRecorder&&window.OfflineAudioContext?{label:"navigation via Wyoming",listen:(l,c)=>Re(p.connection,e.id,l,c,async()=>{let{pipelines:d}=await p.callWS({type:"assist_pipeline/pipeline/list"});return d.some(h=>h.id===e.id&&h.stt_engine===r)})}:a==="downloadable"&&t.install?{label:o,install:()=>t.install(n)}:{problem:window.isSecureContext?a==="downloading"?"The local speech pack is downloading. Try again shortly.":i?"For local voice in the app, choose an assistant with Wyoming speech-to-text, such as Whisper. You can still type in chat.":"For local voice, select an assistant with Wyoming speech-to-text or use a browser with on-device speech.":"Open Home Assistant over HTTPS to use the microphone."}}function pi(p,e,i,t){return new Promise((s,o)=>{i.throwIfAborted();let n=new p;if(n.processLocally=!0,n.processLocally!==!0)throw new Error("Local speech is unavailable");n.lang=e,n.continuous=!1,n.interimResults=!1;let a="",r=()=>{o(i.reason),n.abort()};i.addEventListener("abort",r,{once:!0}),n.onstart=()=>{i.aborted||t(()=>n.stop())},n.onresult=l=>{let c=l.results[l.resultIndex];c?.isFinal&&(a=c[0].transcript.trim())},n.onerror=({error:l})=>o(new DOMException(l,l==="not-allowed"?"NotAllowedError":"SpeechError")),n.onend=()=>{i.removeEventListener("abort",r),a?s(a):o(new Error("No speech"))},n.start()})}function It(p,e,i,t,s=()=>!0){let o,n=!1,a=()=>{clearTimeout(o?.timer),o=null},r=(d,h,m)=>{o||p.disabled||(n=!1,o={id:d,x:h,y:m,timer:setTimeout(()=>{n=!0,p.isConnected&&!p.hidden&&!p.disabled&&e()},350)})},l=(d,h)=>{d===o?.id&&(a(),h?(n=!0,t()):n?i():d==="space"&&p.click())},c=p.onclick;return p.onclick=d=>{(!n||d.detail===0)&&c(),n=!1},p.oncontextmenu=d=>d.preventDefault(),p.onpointerdown=d=>{!s()||!d.isPrimary||d.button!==0||o||(p.setPointerCapture(d.pointerId),r(d.pointerId,d.clientX,d.clientY))},p.onpointermove=d=>{d.pointerId===o?.id&&Math.hypot(d.clientX-o.x,d.clientY-o.y)>(n?68:18)&&l(d.pointerId,!0)},p.onpointerup=d=>l(d.pointerId,!1),p.onlostpointercapture=p.onpointercancel=d=>l(d.pointerId,!0),p.onkeydown=d=>{s()&&d.key===" "&&(d.preventDefault(),d.repeat||r("space"))},p.onkeyup=d=>{o?.id==="space"&&d.key===" "&&(d.preventDefault(),l("space",!1))},p.onblur=()=>l("space",!0),()=>{o&&(n=!0),a()}}var De=class{constructor(e){this.card=e,this.button=y("","Assist",()=>this.open()),this.resetPress=It(this.button,()=>this.hold(),()=>this.release(),()=>this.cancelVoice(),()=>this.voiceEnabled),this.hud=document.createElement("div"),this.hud.className="voice-status",this.hud.setAttribute("role","status"),this.hud.hidden=!0,this.hud.innerHTML="<i></i><div><b></b><span></span></div>",e.ui.append(this.hud),this.button.className="assist-launch",this.button.setAttribute("aria-haspopup","dialog"),this.button.hidden=!0;let i=this.dialog=document.createElement("dialog");i.className="assist-dialog",i.setAttribute("aria-label","Home Assistant Assist"),i.innerHTML='<div class="assist-heading">'+P("assist")+'<h2>Assist</h2></div><p></p><select aria-label="Assistant"></select><div class="assist-ideas"></div><div role="status" aria-live="polite"></div><form><input aria-label="Ask Assist" placeholder="Ask Assist\u2026" maxlength="1024" autocomplete="off"></form><div class="voice-help">'+P("mic")+"<span></span></div>",e.ui.append(i);let t=s=>i.querySelector(s);t(".assist-heading").append(y("close","Close Assist",()=>this.close())),this.subtitle=t("p"),this.help=t(".voice-help span"),this.install=y("","Install speech pack",()=>this.installPack(),"Install"),this.install.hidden=!0,t(".voice-help").append(this.install),this.picker=t("select"),this.picker.onchange=()=>{this.selected=this.picker.value,this.showHelp(),this.status.textContent="",this.update()},this.status=t("[role=status]"),this.ideas=t(".assist-ideas"),this.input=t("input"),this.input.oninput=()=>this.update(),this.mic=y("mic","Speak",()=>this.speak()),this.send=y("send","Send",null),this.send.type="submit",t("form").append(this.mic,this.send),t("form").onsubmit=s=>{s.preventDefault(),this.ask(this.input.value)},i.onkeydown=s=>{s.key==="Escape"&&(s.preventDefault(),s.stopPropagation(),this.close())},i.onclose=()=>{!i.open&&this.session&&this.close()},i.oncancel=s=>{s.preventDefault(),this.close()},i.onclick=s=>{if(s.target===i){let o=i.getBoundingClientRect();(s.clientX<o.left||s.clientX>o.right||s.clientY<o.top||s.clientY>o.bottom)&&this.close()}}}sync(){let{cfg:e,ha:i,home:t}=this.card,s=!!(e?.show_assist&&t&&i?.callWS&&i.config?.components?.includes("assist_pipeline"));this.button.hidden=!s,this.button.disabled=!s||i?.connected===!1;let o=s&&e.assist_voice;this.voiceEnabled!==o&&(this.voiceEnabled=o,this.button.innerHTML=P(o?"mic":"assist"),this.button.title=o?"Tap for Assist \xB7 Hold to navigate by voice":"Open Assist chat",this.button.setAttribute("aria-description",this.button.title),o?this.button.setAttribute("aria-keyshortcuts","Space"):this.button.removeAttribute("aria-keyshortcuts")),this.button.disabled&&this.close()}close(){this.resetPress(),this.cancelVoice(),this.session?.abort(),this.session=null,this.stopRecording=null,this.dialog.open&&this.dialog.close()}async open(){if(this.button.disabled)return;if(this.voice){this.cancelVoice();return}if(this.dialog.open)return;let{card:e}=this,i=this.session=new AbortController;this.pipelines=[],this.help.textContent="",this.install.hidden=!0,this.picker.replaceChildren(),this.input.value="",this.subtitle.textContent=(e.cfg.title||e.home.name||e.cfg.house)+" \xB7 Navigation stays on this card",this.ideas.replaceChildren();let t=a=>this.ideas.append(y("",a,()=>this.ask(a),a)),s=e.home.floors;if(s.length>1){let a=e.index===s[1].id?s[0]:s[1],r=a===s[1]?"second":"first",l=a.short_name;t(l&&/^\d+f$/i.test(l)&&parseInt(l)!==s.indexOf(a)+1?"Show "+l:"Show me the "+r+" floor")}let o=s.flatMap(a=>(a.rooms||[]).map(r=>r.name)),n=o.find(a=>a&&o.indexOf(a)===o.lastIndexOf(a)&&!s.some(r=>r.name===a));n?t("Show "+n):e.home.exterior&&t("Show the whole house"),this.status.textContent="Loading assistants\u2026",this.update(),this.dialog.showModal();try{let{pipelines:a,selected:r}=await this.assistants();if(i.signal.aborted)return;if(this.pipelines=a,!this.pipelines.length)throw new Error;this.picker.replaceChildren(...this.pipelines.map(l=>new Option(l.name,l.id))),this.picker.value=r.id,this.showHelp(),this.status.textContent="",this.update(),st()||this.input.focus({preventScroll:!0})}catch{i.signal.aborted||(this.status.textContent="Could not load Assist. Check your Home Assistant voice assistants.")}}async assistants(){let e=await this.card.ha.callWS({type:"assist_pipeline/pipeline/list"}),i=e.pipelines.filter(s=>s.conversation_engine),t=i.find(s=>s.id===this.selected)||i.find(s=>s.id===e.preferred_pipeline)||i[0];return{pipelines:i,selected:t}}async showHelp(){if(!this.voiceEnabled)return;let{signal:e}=this.session,i=this.pipelines.find(s=>s.id===this.picker.value);this.install.hidden=!0;let t=await ot(this.card.ha,i);e.aborted||i.id!==this.picker.value||(this.installSpeech=t.install,this.help.textContent=t.listen?"Hold the toolbar mic for "+t.label+".":t.install?"Get the "+t.label+" speech pack to navigate on this device.":t.problem,this.install.hidden=!t.install,this.install.disabled=!1)}async installPack(){let{signal:e}=this.session,i=this.installSpeech;this.install.disabled=!0,this.help.textContent="Installing speech pack\u2026";try{if(!await i())throw new Error;!e.aborted&&i===this.installSpeech&&this.showHelp()}catch{if(e.aborted||i!==this.installSpeech)return;this.help.textContent="Could not install the speech pack. You can still type.",this.install.disabled=!1}}voiceStatus(e,i,t){this.button.dataset.voice=e,this.hud.dataset.voice=e,this.hud.querySelector("b").textContent=i,this.hud.querySelector("span").textContent=t,this.hud.hidden=!1}cancelVoice(){this.voice?.abort(),this.voice=null,this.endSpeech=null,this.hud.hidden=!0,this.hud.querySelector("span").textContent="",delete this.button.dataset.voice}release(){if(this.voice){if(!this.endSpeech){this.cancelVoice(),this.card.notice("Hold until you see \u201CListening\u201D, then speak.",3e3);return}this.voiceStatus("working","Transcribing\u2026","Tap the mic to cancel"),this.endSpeech()}}async hold(){if(!this.voiceEnabled||this.button.disabled)return;this.cancelVoice();let{card:e}=this,i=this.voice=new AbortController,{signal:t}=i;this.voiceStatus("working","Opening microphone\u2026","Keep holding");let s=()=>this.cancelVoice();window.addEventListener("blur",s,{signal:t}),window.addEventListener("keydown",a=>{a.key==="Escape"&&(a.preventDefault(),a.stopPropagation(),s())},{signal:t,capture:!0});let o=()=>{s(),e.notice("Voice navigation timed out. Hold the mic to try again.")},n=setTimeout(o,12e3);t.addEventListener("abort",()=>clearTimeout(n),{once:!0});try{let{selected:a}=await this.assistants();if(t.aborted)return;let r=await ot(e.ha,a);if(t.aborted)return;if(!r.listen){this.cancelVoice(),e.notice(r.install?"Tap the mic to install the local speech pack.":r.problem);return}let l,c=new Promise(m=>{l=m});t.addEventListener("abort",l,{once:!0});let d=await r.listen(t,m=>{!m||t.aborted||(this.voiceStatus("listening","Listening\u2026","Release to go \xB7 Slide away to cancel"),this.endSpeech=()=>{clearTimeout(n),n=setTimeout(o,32e3),m(),l()})});if(t.aborted||(this.endSpeech=l,await c,t.aborted))return;this.voiceStatus("working","Finding view\u2026",d);let h=await e.ha.callWS({type:"zen_baan/assist",house:e.cfg.house,current:e.index,navigation_only:!0,text:d});if(t.aborted)return;this.cancelVoice(),h.destination?this.navigate(h.destination):e.notice(h.speech||"Try a floor number or room name.")}catch(a){if(t.aborted)return;this.cancelVoice(),e.notice(a.name==="NotAllowedError"?"Allow microphone access, then hold the mic again.":"Could not recognize a destination. Try again or tap to type.")}}update(e=!1){let i=this.pipelines.find(s=>s.id===this.picker.value);this.busy=e||!i,this.picker.disabled=this.busy,this.picker.hidden=!i,this.input.disabled=!i,this.input.readOnly=this.busy,this.send.disabled=this.busy||!this.input.value.trim();for(let s of this.ideas.children)s.disabled=this.busy;this.mic.hidden=!(this.voiceEnabled&&i?.stt_engine&&navigator.mediaDevices?.getUserMedia&&window.MediaRecorder&&window.OfflineAudioContext),this.mic.disabled=this.busy&&!this.stopRecording;let t=this.stopRecording?"Stop recording":"Speak";this.mic.title=t,this.mic.setAttribute("aria-label",t),this.mic.innerHTML=P(this.stopRecording?"stop":"mic")}async speak(){if(!this.voiceEnabled||!this.session)return;if(this.stopRecording)return this.stopRecording();if(this.busy)return;let{signal:e}=this.session;this.status.textContent="Opening microphone\u2026",this.update(!0);try{let i=await Re(this.card.ha.connection,this.picker.value,e,t=>{this.stopRecording=t,this.status.textContent=t?"Listening\u2026 Tap stop when finished.":"Transcribing\u2026",this.update(!0)});if(e.aborted)return;this.update(),this.ask(i)}catch(i){if(e.aborted)return;this.stopRecording=null,this.status.textContent=i.name==="NotAllowedError"?"Allow microphone access or type your request.":"Could not hear you. Try again or type your request.",this.update()}}async ask(e){if(this.busy||!e.trim())return;let{card:i,session:t}=this;this.input.value=e,this.update(!0),this.status.textContent="Asking Assist\u2026";try{let{destination:s,speech:o}=await i.ha.callWS({type:"zen_baan/assist",house:i.cfg.house,current:i.index,pipeline:this.picker.value,text:e.trim()});if(t.signal.aborted)return;if(!s){this.status.textContent=o||"No destination returned. Try a floor number or room name.",this.update(),this.input.select();return}this.navigate(s)}catch(s){if(t.signal.aborted)return;this.status.textContent=s.message||"Could not reach Assist. Try again.",this.update()}}navigate(e){let{card:i}=this,t=i.views.find(a=>a.id===e.floor),s=t?.rooms?.find(a=>a.id===e.room);if(!t||e.room&&!s)return i.notice("Reload the floor plan to update the available views.");this.close(),i.index!==t.id||!i.view||i.rooms?.fleet?.selected?i.loadFloor(t.id,!1,s):i.rooms?.focus(s||null);let o=i.el("nav"),n=o.querySelector("[aria-pressed=true]");if(n&&o.scrollWidth>o.clientWidth){let a=n.getBoundingClientRect().left-o.getBoundingClientRect().left;o.scrollLeft+=a-(o.clientWidth-n.clientWidth)/2}}};var Ft=`aside .assist-launch {
  background: var(--zen);
  color: white;
  border-radius: 13px;
  width: 44px;
  min-height: 44px;
  touch-action: none;
  user-select: none;
  -webkit-touch-callout: none;
  -webkit-user-select: none;
}
ha-card aside button.assist-launch:hover:not(:disabled, [data-voice]):not([hidden]),
ha-card .assist-dialog button[type='submit']:hover:not(:disabled) {
  background: color-mix(in srgb, var(--zen) 88%, black);
}
ha-card:not(.compact):has(.assist-launch:not([hidden])) header {
  grid-template-columns: minmax(90px, 1fr) minmax(0, auto) auto;
}
ha-card.narrow:not(.compact):has(.assist-launch:not([hidden])) .appliance-menu span {
  display: none;
}
.assist-heading,
.assist-dialog form,
.assist-ideas {
  display: flex;
  align-items: center;
  gap: 8px;
}
.assist-heading > svg {
  color: var(--accent);
  width: 26px;
  height: 26px;
}
.assist-heading h2 {
  margin: 0 auto 0 0;
  font-size: 22px;
  letter-spacing: -0.03em;
}
.assist-dialog p {
  color: var(--muted);
  font-size: 13px;
  margin: 2px 0 16px;
  overflow-wrap: anywhere;
}
.assist-dialog select,
.assist-dialog form,
.assist-dialog button {
  background: var(--flat);
  border-radius: 14px;
}
.assist-dialog select,
.assist-dialog form {
  width: 100%;
  border: 1px solid var(--line);
}
.assist-dialog select {
  padding: 12px;
}
.assist-ideas {
  margin: 14px 0;
  flex-wrap: wrap;
}
.assist-ideas button {
  border-radius: 22px;
  font-size: 13px;
  color: var(--accent);
  border: 1px solid var(--line);
  padding: 8px 12px;
  overflow-wrap: anywhere;
  max-width: 100%;
}
.assist-dialog [role='status']:not(:empty) {
  white-space: pre-line;
  max-height: 30dvh;
  overflow: auto;
  overflow-wrap: anywhere;
  margin: 12px 2px;
}
.assist-dialog form {
  padding: 6px;
  gap: 4px;
}
.assist-dialog form:focus-within {
  border-color: var(--accent);
}
.assist-dialog input {
  cursor: text;
  flex: 1;
  min-width: 0;
  padding: 8px;
  font-size: 16px;
  background: none;
  border: none;
  outline: none;
}
.assist-dialog button[type='submit'] {
  background: var(--zen);
  color: white;
}
.assist-dialog button[aria-label='Stop recording'] {
  background: #be2636;
  color: white;
}
aside .assist-launch svg {
  width: 21px;
  height: 21px;
  pointer-events: none;
}
ha-card aside button.assist-launch[data-voice='listening']:not(:disabled):not([hidden]) {
  background: #ba2841;
  box-shadow: 0 0 0 4px #e75e782c;
}
.voice-help {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  margin: 14px 2px 0;
  color: var(--muted);
}
.voice-help:has(span:empty) {
  display: none;
}
.voice-help svg {
  width: 16px;
  height: 16px;
}
.voice-help button {
  color: var(--accent);
  padding: 0 12px;
}
.voice-status {
  pointer-events: none;
  position: absolute;
  bottom: 76px;
  left: 50%;
  transform: translateX(-50%);
  width: max-content;
  max-width: calc(100% - 28px);
  padding: 13px 20px;
  display: flex;
  align-items: center;
  gap: 15px;
  z-index: 8;
  border: 1px solid #fff2;
  border-radius: 20px;
  box-shadow: 0 8px 35px #001c2440;
  background: #162c2a;
  color: #fff;
}
.voice-status i {
  flex: none;
  width: 15px;
  height: 15px;
  border-radius: 50%;
  border: 2px solid #ffffff55;
  border-top-color: white;
  animation: voice-spin 0.8s linear infinite;
}
.voice-status[data-voice='listening'] i {
  background: #ff6a77;
  border: none;
  width: 11px;
  height: 11px;
  animation: voice-pulse 1.3s infinite;
}
.voice-status b {
  font-size: 15px;
}
.voice-status span {
  display: block;
  font-size: 12px;
  color: #d0e3df;
  overflow-wrap: anywhere;
}
@keyframes voice-spin {
  to {
    transform: rotate(360deg);
  }
}
@keyframes voice-pulse {
  0% {
    box-shadow: 0 0 0 0 #ff6a7766;
  }
  100% {
    box-shadow: 0 0 0 8px #ff6a7700;
  }
}
@media (prefers-reduced-motion: reduce) {
  .voice-status i,
  .voice-status[data-voice='listening'] i {
    animation: none;
  }
}
`;var ge={tower_fan:"Tower fan",tower_speed:"Speed",tower_swing:"Swing",purifier:"Purifier"},at=(p,e)=>!!p.air_devices?.[e==="purifier"?"purifier":"tower"],fi=(p,e)=>p+"."+e,Wt=p=>p==="on"?!0:p==="off"?!1:null,Pe=class{constructor(e){this.card=e,this.local=new Map,this.pending=new Map}clear(){for(let e of this.pending.values())clearTimeout(e.timer);this.pending.clear(),this.local.clear()}read(e,i){let t=this.card,s=t.cfg.devices[e]||{},o=fi(e,i),n=this.pending.has(o);if(i==="tower_speed"){let x=this.read(e,"tower_fan"),C=t.ha.states[x.id],{speeds:L,value:S,next:A}=ue(C?.attributes,t.cfg.fan_speeds?.[e]),j=C?.entity_id===x.id&&Se(C)&&L.length>1,T=x.busy||x.on===!1,N=j&&x.on!==null&&t.ha.connected!==!1,O=!N||n||T,E=N?x.on===!1?"Idle":S==null?"\u2014":Math.round(S)+"%":"N/A";return{id:x.id,key:o,busy:n,blocked:T,disabled:O,supported:j,available:N,value:S,next:A,label:E,on:null}}let a=i==="tower_swing",r=s[i]||(a?s.tower_fan:null),l=a&&!s.tower_swing&&!!r,c=r?t.ha.states[r]:null,d=!!c&&c.entity_id===r&&Wt(c.state)!==null,h=!r,m=h?this.local.get(o)===!0:d?l?r.startsWith("fan.")&&typeof c.attributes?.oscillating=="boolean"?c.attributes.oscillating:null:Wt(c.state):null,u=a?this.read(e,"tower_fan"):null,g=a&&(u.busy||u.on!==!0||!s.tower_fan&&s.tower_swing),f=l&&d&&m===null;return{id:r,key:o,native:l,local:h,on:m,disabled:!!(n||g||m===null),busy:n,label:n?"Waiting":f?"Link":m===null?"N/A":g?"Idle":m?"On":"Off",missing:f,blocked:g}}refresh(){for(let[e,i]of this.pending){let t=this.read(i.room,i.kind),s=i.kind==="tower_speed"?!t.available||t.blocked||t.value!=null&&t.value!==i.before:t.on===i.target||t.on===null;(t.id!==i.id||s)&&(clearTimeout(i.timer),this.pending.delete(e))}}setVisuals(e){for(let i of this.card.home.floors)for(let t of i.rooms)if(t.air_devices){let s=this.read(t.id,"tower_fan").on===!0,o=(a,r)=>{e[":device:"+t.id+":"+a]=r};o("tower_fan",s);let n=this.read(t.id,"tower_swing");o("tower_swing",s&&!n.blocked&&n.on===!0),o("purifier",this.read(t.id,"purifier").on===!0)}}async toggle(e,i){let t=this.card;if(!Object.hasOwn(ge,i)||!t.floor?.rooms.some(f=>f.id===e&&at(f,i)))return;let{id:s,key:o,native:n,on:a,disabled:r,local:l,next:c,value:d}=this.read(e,i);if(r)return;let h=i==="tower_speed",m=h?c:!a;if(l){this.local.set(o,m),t.sync(),t.notice(ge[i]+" preview only. Link it in Devices.",1800);return}if(!/^(fan|switch)\.[a-z0-9_]+$/.test(s))return;let u={id:s,room:e,kind:i,target:m,before:d},g=f=>{this.pending.get(o)===u&&(clearTimeout(u.timer),this.pending.delete(o),t.sync(),t.notice(ge[i]+f))};this.pending.set(o,u),u.timer=setTimeout(()=>g(" did not report a change."),7e3),t.sync();try{h?await t.ha.callService("fan","set_percentage",{entity_id:s,percentage:m}):n?await t.ha.callService("fan","oscillate",{entity_id:s,oscillating:m}):await t.ha.callService(s.split(".")[0],m?"turn_on":"turn_off",{entity_id:s})}catch{g(" could not be changed.")}}paint(e){let{roomId:i,air:t}=e.item,s=this.read(i,t),o=ge[t],n=s.missing?"Link the swing switch in Devices":s.blocked?"Turn on the tower fan first":s.label==="N/A"?"Unavailable":s.label,a=t==="tower_speed"&&!s.disabled?" \xB7 Next "+s.next+"% \xB7 Hold for details":"",r=o+" \xB7 "+n+(t==="tower_speed"&&s.busy?" \xB7 Waiting":a)+(s.local?" \xB7 Preview only":"");for(let l of[e.btn,e.docked?.btn,e.footer])l&&(l.dataset.air=t,s.local&&(l.dataset.preview="true"),l.disabled=s.disabled,l.setAttribute("aria-label",r),l.setAttribute("aria-busy",String(s.busy)),l.title=r,s.on===null?(l.removeAttribute("role"),l.removeAttribute("aria-checked")):(l.setAttribute("role","switch"),l.setAttribute("aria-checked",String(s.on&&!s.blocked))),l===e.footer?l.lastChild.textContent=o+" \xB7 "+s.label:l.querySelector(".reading").textContent=s.label)}};var Ie=class{constructor(e){this.card=e,this.pending=new Map,this.preview=new Map}clear(){for(let{timer:e}of this.pending.values())clearTimeout(e);this.pending.clear(),this.preview.clear()}refresh(){for(let[e,i]of this.pending){let t=this.card.ha.states[e]?.state;(t===i.target||!["on","off"].includes(t))&&(clearTimeout(i.timer),this.pending.delete(e))}}async toggle(e){let i=this.card;if(!i.floor?.rooms.some(c=>c.id===e&&c.water_pump===!0))return;let t=i.cfg.devices[e]?.water_pump;if(!t){this.preview.set(e,!this.preview.get(e)),i.sync(),i.notice("Pump preview only. Link a switch or toggle helper in Devices.",2e3);return}let s=yt(t),o=i.ha.states[t];if(!s||o?.entity_id!==t||!["on","off"].includes(o.state)||this.pending.has(t))return;let n=o.state==="on"?"off":"on",a=(i.floor.short_name||i.floor.name)+" pump",r={target:n},l=c=>{this.pending.get(t)===r&&(clearTimeout(r.timer),this.pending.delete(t),i.sync(),i.notice(a+c))};this.pending.set(t,r),r.timer=setTimeout(()=>l(" did not report a change."),7e3),i.sync();try{await i.ha.callService(s,"turn_"+n,{entity_id:t})}catch{l(" could not be switched.")}}paint(e){let{pump:i,entity:t,location:s}=e.item,o=t?this.card.ha.states[t]:null,n=t?o?.entity_id===t?o.state:null:this.preview.get(i)?"on":"off",a=this.pending.has(t),r=n==="on"||n==="off",l=a?"Waiting":r?n==="on"?"On":"Off":"Unavailable",c=s+" \xB7 Water pump \xB7 "+l+(t?"":" \xB7 Preview only");for(let d of[e.btn,e.docked?.btn,e.footer])d&&(d.dataset.pump=i,t||(d.dataset.preview="true"),d.disabled=a||!r,d.setAttribute("aria-busy",String(a)),d.setAttribute("aria-label",c),d.title=c,r?(d.setAttribute("role","switch"),d.setAttribute("aria-checked",String(n==="on"))):(d.removeAttribute("role"),d.removeAttribute("aria-checked")),d===e.footer?d.lastChild.textContent="Water pump \xB7 "+l:d.querySelector(".reading").textContent=r?l:"N/A")}};var Fe=class{constructor(e){this.card=e,this.lights=new Map}clear(){clearTimeout(this.gate?.timer),this.gate=null;for(let e of this.lights.values())clearTimeout(e.timer);this.lights.clear()}gateReady(e){let i=this.card.ha.states;return this.gate?!1:e.gate_lock!=null?this.card.ha.connected!==!1&&!e.gate_switch&&i[e.gate_lock]?.state==="locked"&&K(e,i[e.entity])===0:!!e.gate_switch&&K(e,i[e.entity])!=null&&["on","off"].includes(i[e.gate_switch]?.state)}gatePosition(e){return!this.gate||this.gate.sensorOnly?e:(this.gate.target===e&&(clearTimeout(this.gate.timer),this.gate=null),this.gate?.unlock?e:this.gate?.target??e)}async commandGate(e){if(!this.gateReady(e))return;let i=this.card,t=K(e,i.ha.states[e.entity]),s=e.gate_lock?{unlock:!0,target:1}:Oe(e)?{sensorOnly:!0}:{target:1-t},o=n=>{this.gate===s&&(clearTimeout(s.timer),this.gate=null,i.sync(),i.notice(n))};this.gate=s,s.sensorOnly||(s.timer=setTimeout(()=>o(s.unlock?"Opening unconfirmed. Check the door sensor.":"Gate position unconfirmed. Check the gate sensor."),Ne(e)*1e3)),i.sync();try{if(s.unlock){await i.ha.callService("lock","unlock",{entity_id:e.gate_lock});return}await i.ha.callService("switch","toggle",{entity_id:e.gate_switch}),s.sensorOnly&&this.gate===s&&(this.gate=null,i.sync())}catch{o(s.unlock?"Unlock failed. Check the lock.":"Gate command failed. Check the switch.")}}level(e,i=!1){let t=At("light",this.card.ha.states[e]),s=this.lights.get(e);return s&&(t==null||+(t>0)===s.target)&&(clearTimeout(s.timer),this.lights.delete(e)),i&&s?.target===1?t:this.lights.get(e)?.target??t}async changeLight(e,i){if(this.lights.has(e))return;let t=this.card,s=zt(t.ha.states[e]);if(!s||s[2].entity_id!==e)return;let o=s[1]==="turn_on"?1:0;if(i!=null&&o!==i)return;let n={target:o},a=r=>{this.lights.get(e)===n&&(clearTimeout(n.timer),this.lights.delete(e),t.sync(),t.notice(r+" "+e))};this.lights.set(e,n),n.timer=setTimeout(()=>a("Waiting for state timed out for"),6e3),t.sync();try{await t.ha.callService(...s)}catch{a("Unable to change")}}};function Ht(p){let e=[[1800,255,126,0],[2700,255,169,87],[4e3,255,206,157],[5e3,255,228,206],[6500,255,254,250],[9e3,210,223,255]],i=Math.max(1800,Math.min(9e3,p)),t=e.findIndex(([a],r)=>r>0&&a>=i),s=e[t-1],o=e[t],n=(i-s[0])/(o[0]-s[0]);return[1,2,3].reduce((a,r)=>a*256+Math.round(s[r]+n*(o[r]-s[r])),0)}function Ut(p,e,i){let t=e?.attributes||{},s=String(t.effect??"").trim().toLowerCase().replace(/[\s_-]+/g,""),o=["","off","none","static","staticcolor","staticcolour","fixed","solid","solidcolor","solidcolour","default","normal","noeffect","disabled","steady","0"];if(!p.color_temp&&("effect"in t?!o.includes(s):i))return-1;let n=Number.isFinite(t.color_temp_kelvin)&&t.color_temp_kelvin>0?t.color_temp_kelvin:Number.isFinite(t.color_temp)&&t.color_temp>0?1e6/t.color_temp:null;if(n&&(p.color_temp||t.color_mode==="color_temp"))return Ht(n);if(Array.isArray(t.rgb_color)&&t.rgb_color.length===3&&t.rgb_color.every(a=>Number.isFinite(a)&&a>=0&&a<=255))return t.rgb_color.reduce((a,r)=>a*256+Math.round(r),0);if(Array.isArray(t.hs_color)&&t.hs_color.length===2&&t.hs_color.every(Number.isFinite)){let[a,r]=t.hs_color;if(a>=0&&a<=360&&r>=0&&r<=100)return[5,3,1].reduce((l,c)=>{let d=(c+a/60)%6,h=1-r/100*Math.max(0,Math.min(d,4-d,1));return l*256+Math.round(255*h)},0)}if(!t.color_mode&&n)return Ht(n);if(e?.entity_id?.startsWith("light.")){if(p.color_temp&&(!t.color_mode||t.color_mode==="color_temp"))return null;let a=["white","color_temp","brightness","onoff"],r=t.supported_color_modes;return a.includes(t.color_mode)||Array.isArray(r)&&r.length&&r.every(l=>a.includes(l))?16777215:null}return/^#[a-f0-9]{6}$/i.test(p.color)?parseInt(p.color.slice(1),16):16742336}var mi={power:["voltage","rpm","fuel_rate"],controls:["gear","throttle","speed"],air:["intake","coolant"],rear:["rear_temp","rear_battery"],front:["front_temp","front_battery"]},Vt={voltage:"12 V",rpm:"Engine",fuel_rate:"Fuel rate",intake:"Intake",coolant:"Water",front_temp:"Tyre",rear_temp:"Tyre",front_battery:"TPMS",rear_battery:"TPMS"};function Bt(p,e,i,t){let s=[];for(let[a,r]of Object.entries(mi)){let l=t[a],c=r.map(m=>i.find(u=>u.key===m)).filter(Boolean);if(!l&&!c.length)continue;let d=document.createElement("div");d.className="bike-group",d.dataset.part=a;let h=l?.wire;h||(h=document.createElementNS("http://www.w3.org/2000/svg","g"),h.innerHTML='<path/><circle r="3.6"/>',e.append(h)),l&&d.append(l.tag);for(let{key:m,button:u}of c)Vt[m]&&(u.firstChild.textContent=Vt[m]),d.append(u);p.append(d),s.push({key:a,block:d,wire:h,buttons:c,wheel:l})}function o(){for(let{block:a,wire:r,buttons:l,wheel:c}of s)a.hidden=!c&&l.every(d=>d.button.hidden),r.style.display=a.hidden?"none":""}function n(a,r,l,c){let{front:d,rear:h}=a;if(!d||!h)return;let m=Le(r,l),u=r/2,g=Math.min(r*.32,Math.max(146,l*.36)),f=l/2-m*.32,b=Math.max(4,(f-(l<460?85:r<541?124:106))*.48),w=l-b,x=d[0]<h[0]?-1:1,C=Math.min(r*.283,Math.max(72,m*.301)),L={power:-g,controls:0,air:g,front:x*C,rear:-x*C};for(let{key:S,block:A,wire:j}of s){let T=S==="front"||S==="rear",N=u+L[S],O=T?w:b;A.style.left=N+"px",A.style.top=O+"px",A.classList.toggle("lower",T);let E=S==="power"?.5:S==="air"?.68:.64,[X,Y]=a[S]||c?.[S]||[h[0]+(d[0]-h[0])*E,h[1]+(d[1]-h[1])*E-m*(S==="controls"?.29:S==="power"?.025:.155)];j.firstChild.setAttribute("d","M"+N+" "+(O+(T?-10:10))+" L"+X+" "+Y),j.lastChild.setAttribute("cx",X),j.lastChild.setAttribute("cy",Y)}}return{place:n,sync:o}}function ne(p,e){return e?.vehicle_names?.[p.node]?.trim()||p.name||p.node.replace(/([a-z])([A-Z])/g,"$1 $2").replaceAll("_"," ")}function te(p){let e=String(p?.state??"").trim().toLowerCase();return e==="idle"?!!p.entity_id?.startsWith("media_player."):["on","active","running","playing","paused","buffering","heat","heating","cooking","true"].includes(e)?!0:["off","standby","inactive","false"].includes(e)?!1:e&&Number.isFinite(Number(e))&&Number(e)>=0?Number(e)>0:null}function gi(p,e=1){if(!String(p?.state??"").trim()||!Number.isFinite(Number(p.state)))return"\u2014";let i=10**e,t=Math.round((Number(p.state)+Number.EPSILON)*i)/i;return[String(t),p.attributes?.unit_of_measurement].filter(Boolean).join(" ")}function W(p,e){p.dispatchEvent(new CustomEvent("hass-more-info",{bubbles:!0,composed:!0,detail:{entityId:e}}))}function xe(p,e,i){i?.startsWith("light.")&&(p.setAttribute("aria-keyshortcuts","Shift+Enter"),re(p,()=>W(e,i)))}function re(p,e){let i=p.onclick,t,s,o=!1;function n(){clearTimeout(s),t=null}p.onpointerdown=a=>{n(),!(!a.isPrimary||a.button!==0)&&(o=!1,t=[a.clientX,a.clientY],s=setTimeout(()=>{p.isConnected&&!p.disabled&&p.getClientRects().length&&(o=!0,e()),n()},500))},p.onpointermove=a=>{t&&Math.hypot(a.clientX-t[0],a.clientY-t[1])>8&&(o=!0,n())},p.onpointercancel=p.onpointerleave=p.onpointerup=n,p.oncontextmenu=a=>a.preventDefault(),p.onclick=a=>{(!o||a.detail===0)&&i?.(a),o=!1},p.onkeydown=a=>{a.key==="Enter"&&a.shiftKey&&(a.preventDefault(),a.repeat||e())}}function Gt(p){return G(p)===ee?Me:Ae}var We=class{constructor(e){let i=this.root=e.el(".fleet");this.card=e,this.rows=[];let t=$(e.floor).filter(a=>Object.keys(G(a)).some(r=>e.cfg.tyres[a.node]?.[r])||Object.keys(Gt(a)).some(r=>e.cfg.vehicle_sensors[a.node]?.[r]));if(this.vehicles=t,this.mapped=new Set(t.map(a=>a.node)),!t.length)return;let s=t.every(a=>Object.keys(G(a)).some(r=>e.cfg.tyres[a.node]?.[r])),o=s?"Tyre pressure":"Vehicles";this.listTitle=s?"All tyre pressures":"All vehicles",this.button=y("tyre",o,()=>this.open?this.close():this.show(),s?"Tyres":"Vehicles"),this.button.setAttribute("aria-expanded","false");let n=this.panel=document.createElement("div");if(n.className="pressures",n.hidden=!0,n.setAttribute("role","dialog"),n.setAttribute("aria-label",o),n.innerHTML='<div class="ac-title"><b>Tyre pressure</b></div>',n.querySelector("b").textContent=o,t.length>1){let a=document.createElement("small");a.textContent=t.length+" vehicles",n.firstChild.append(a)}this.dismiss=y("close",s?"Close tyre pressure":"Close vehicles",()=>this.close()),n.firstChild.append(this.dismiss);for(let a of t){let r=ne(a,e.cfg),l=G(a),c=document.createElement("div");c.className="vehicle-block",c.dataset.car=a.node,c.innerHTML=`<strong></strong><div class="axles">
      <svg aria-hidden="true" viewBox="0 0 54 96"><path d="M7 80V18Q7 4 18 4h18q11 0 11 14v62q0 11-10 11H17Q7 91 7 80Z" fill="currentColor" fill-opacity=".09"/>
      <path d="M11 26q16-6 32 0l-4 12H15zM14 64h26l3 9q-16 6-32 0zM11 38v24m32-24v24"/>
      <path d="m22 14 5-4 5 4"/></svg></div>`,l===ee&&(c.classList.add("bike"),c.querySelector("svg").innerHTML=`<rect x="23" y="3" width="8" height="19" rx="4"/>
          <rect x="22" y="72" width="10" height="21" rx="4"/>
          <path d="M27 17v7M8 25l12-4h14l12 4M16 26l-6 4m28-4 6 4M14 56h26M16 70h22"/>
          <path d="M17 35q0-11 10-11t10 11l-3 16 2 18q0 8-9 8t-9-8l2-18Z" fill="currentColor" fill-opacity=".14"/>
          <path d="M19 47q8 5 16 0M20 62h14M7 24l6-2m34 2-6-2"/>`);let d=y("chevron","Inspect "+r,()=>this.inspect(a.node,!0));d.className="inspect",c.firstChild.textContent=r,d.prepend(c.firstChild),c.prepend(d),c.querySelector('svg[viewBox="0 0 54 96"]').onclick=d.onclick;for(let[h,m]of Object.entries(l)){let u=e.cfg.tyres[a.node]?.[h];if(!u)continue;let g=y("",r+" \xB7 "+m,()=>W(e,u));g.dataset.wheel=h,g.innerHTML="<small></small><b></b>",g.firstChild.textContent=l===ee?m:h.toUpperCase(),c.lastChild.append(g),this.rows.push({btn:g,id:u,node:a.node,wheel:h,label:r+" \xB7 "+m})}n.append(c)}i.append(this.button,n),this.sync()}sync(){if(this.selected){let e=0;for(let{key:i,id:t,button:s}of this.metrics){let o=gt(i,this.card.ha.states[t]);s.hidden=!o,o&&(e++,s.lastChild.textContent!==o&&(s.lastChild.textContent=o))}this.readings.hidden=!e||!!this.bike,this.bike?.sync(),this.readings.style.setProperty("--count",e)}for(let{btn:e,id:i,label:t,tag:s,wheel:o}of this.rows){let n=gi(this.card.ha.states[i],o==="front"||o==="rear"?2:1);e.lastChild.textContent=n,e.title=t+" \xB7 "+(n==="\u2014"?"Unavailable":n),e.setAttribute("aria-label",e.title),s&&(s.lastChild.textContent=n,s.title=e.title,s.setAttribute("aria-label",e.title))}}show(){this.card.rooms.climate(null),this.open=!0,this.panel.hidden=!1,this.button.setAttribute("aria-expanded","true"),this.dismiss.focus({preventScroll:!0})}close(){this.open&&(this.open=!1,this.panel.hidden=!0,this.button.setAttribute("aria-expanded","false"),this.panel.contains(this.card.shadowRoot.activeElement)&&this.button.focus({preventScroll:!0}))}pick(e){if(this.selected||!this.button)return!1;let i=this.card.view?.pickVehicle?.(e,this.mapped);return i?(this.inspect(i,!1),!0):!1}inspect(e,i=this.fromList){let t=this.vehicles.find(c=>c.node===e);if(!t)return;let s=this.card;if(this.fromList=i,this.close(),s.rooms.climate(null),this.selected=t,s.ui.classList.add("inspecting"),!this.viewer){let c=this.viewer=document.createElement("div");c.className="inspection",c.innerHTML='<div class="inspection-top"><div class="vehicle-select"><div aria-live="polite"><small>Tyre pressure</small><b></b></div></div></div><div class="wheel-points"><svg aria-hidden="true"></svg></div><small class="orbit-hint"></small>';let d=c.firstChild,h=d.firstChild,m=y("back","Back to house",()=>this.exit(!1));if(m.className="go-house",d.prepend(m),d.append(y("tyre",this.listTitle,()=>this.exit(!0))),this.readings=document.createElement("div"),this.readings.className="vehicle-readings",c.insertBefore(this.readings,c.lastChild),this.footprint=new ResizeObserver(()=>this.fitReadings()),this.footprint.observe(this.readings),this.vehicles.length>1){let u=g=>this.inspect(this.vehicles[(this.vehicles.indexOf(this.selected)+g+this.vehicles.length)%this.vehicles.length].node);h.prepend(y("chevron","Previous vehicle",()=>u(-1))),h.append(y("chevron","Next vehicle",()=>u(1)))}s.el("main").append(c),m.focus({preventScroll:!0})}this.viewer.querySelector(".vehicle-select b").textContent=ne(t,s.cfg),this.viewer.dataset.vehicle=e,this.readings.replaceChildren(),this.metrics=[];for(let[c,d]of Object.entries(Gt(t))){let h=s.cfg.vehicle_sensors[e]?.[c];if(!h)continue;let m=y("",d,()=>W(s,h));m.dataset.metric=c,m.innerHTML="<small></small><b></b>",m.firstChild.textContent=d,m.removeAttribute("aria-label"),this.readings.append(m),this.metrics.push({key:c,id:h,button:m})}this.viewer.querySelector(".vehicle-select small").textContent=this.metrics.length?"Vehicle details":"Tyre pressure";let o=this.viewer.querySelector(".wheel-points"),n=o.querySelector("svg");n.replaceChildren(),o.replaceChildren(n);let a={};for(let c of this.rows){if(c.tag=null,c.node!==e)continue;let d=c.tag=y("",c.label,()=>W(s,c.id)),h=document.createElementNS("http://www.w3.org/2000/svg","g");h.innerHTML='<path/><circle r="4.2"/>',n.append(h),d.dataset.tyre=c.wheel,d.innerHTML="<small></small><b></b>",d.firstChild.textContent=G(t)[c.wheel],o.append(d),a[c.wheel]={tag:d,wire:h}}this.bike=G(t)===ee?Bt(o,n,this.metrics,a):null,s.ui.classList.toggle("bike-view",!!this.bike),this.sync(),this.fitReadings(),this.resize?.disconnect();let r=()=>{if(this.selected!==t||!o.isConnected)return;let d=[...this.panel.querySelectorAll(".vehicle-block")].find(m=>m.dataset.car===e).querySelector(".axles svg").cloneNode(!0);d.classList.add("wheel-plan"),o.prepend(d);let h=()=>{let m=o.clientWidth,u=o.clientHeight,g=Math.min(m*.46,u*.79),f={};for(let b of Object.keys(G(t))){let w=b.length>2?0:b.endsWith("l")?-.218:.218;f[b]=[m/2+g*w,u/2+(b.startsWith("f")?-.32:.32)*g]}d.style.height=g+"px",d.style.width=g*54/96+"px",this.bike?this.bike.place(f,m,u):$t(f,m,u,a)};this.resize=new ResizeObserver(h),this.resize.observe(o),h()},l=s.view.inspect?.(e,this.bike?.place||((c,d,h)=>$t(c,d,h,a)),r);this.viewer.lastChild.textContent=l===!0?"Drag to rotate  \xB7  Tap a reading for details":"Tap a reading for details",l||r()}fitReadings(){if(!this.selected)return;let e=this.readings.offsetHeight;this.card.ui.style.setProperty("--metrics-height",e?e+10+"px":"0px")}exit(e=this.fromList){if(this.selected){this.selected=null,this.footprint?.disconnect(),this.card.ui.style.removeProperty("--metrics-height"),this.metrics=[],this.readings=null,this.resize?.disconnect(),this.viewer?.remove(),this.viewer=null;for(let i of this.rows)i.tag=null;this.bike=null,this.card.ui.classList.remove("inspecting","bike-view"),this.card.view?.inspect?.(null),e?this.show():this.button.focus({preventScroll:!0})}}dispose(){this.selected&&this.exit(!1),this.root.replaceChildren()}};function $t(p,e,i,t){let s=e<580,o=i<300,n=Math.min(e*(s?.32:.35),i*.62+66,e/2-(s?56:72)),a=Math.min(i/2-(o?27:43),Math.max(i*.31,Math.min(e*.32,i*.36))),r=Object.entries(p).sort((c,d)=>c[1][1]-d[1][1]),l=r.length/2;for(let c of[0,1]){let d=r.slice(c*l,(c+1)*l).sort((h,m)=>h[1][0]-m[1][0]);for(let[h,[m,[u,g,f]]]of d.entries()){if(!t[m])continue;let{tag:b,wire:w}=t[m];w.classList.toggle("opposite",!!f);let x=l===1?u>=e/2:h===1,C=e/2+(x?n:-n),L=i/2+(c?a:-a);b.style.left=C+"px",b.style.top=L+"px",w.firstChild.setAttribute("d","M"+C+" "+L+" L"+u+" "+g),w.lastChild.setAttribute("cx",u),w.lastChild.setAttribute("cy",g)}}}var le=p=>p.connected===!1?{}:p.states,bi=["stove","dishwasher","washer"],ye=(p,e)=>({washer:"Washing machine",dishwasher:"Dishwasher",stove:e.hob_layout==="induction_3"?"Induction hob":"Stove",tv:"TV"})[p],we=p=>p?.state!=null&&!["unknown","unavailable","none",""].includes(String(p.state).trim().toLowerCase()),Xt=p=>String(p||"").trim().replace(/[_-]+/g," ").replace(/^./,e=>e.toUpperCase()).slice(0,56);function vi(p){if(!we(p))return"";let e=String(p.state).trim(),i=(p.attributes?.unit_of_measurement||"min").toLowerCase(),t=/^(\d{1,3}):([0-5]\d)(?::([0-5]\d))?$/.exec(e),s=t?Number(t[1])*60+Number(t[2])+Number(t[3]||0)/60:Number(e)*({s:1/60,sec:1/60,min:1,minutes:1,h:60,hr:60}[i]??NaN);if(!Number.isFinite(s)||s<=0||s>10080)return"";let o=Math.ceil(s),n=Math.floor(o/60),a=o%60;return(n?n+" h ":"")+(a?a+" min ":"")+"left"}function nt(p,e={},i){let t=e[i],s=p[t],o=p[e[i+"_cycle"]],n=p[e[i+"_remaining"]],a=te(s),r=t?we(s)?a===null?Xt(s.state):a?"On":"Off":"Unavailable":"Unlinked",l=i!=="stove"&&a!==!1&&we(s)&&we(o)?Xt(o.state):"",c=/^(idle|standby|off|finished|complete|completed|done|end|error|fault|cancelled)$/i.test(l),d=i!=="stove"&&a!==!1&&we(s)&&!c?vi(n):"",h=s?.attributes?.unit_of_measurement,m=a&&["W","kW"].includes(h)&&Number.isFinite(Number(s.state))?Number(Number(s.state).toFixed(h==="W"?0:2))+" "+h:"";return{id:t,power:a,status:r,stage:l,left:d,reading:m,summary:[l||r,d||m].filter(Boolean).join(" \xB7 ")}}var xi={stove:'<rect x="6" y="6" width="52" height="52" rx="6" fill="#283331"/><g fill="none" stroke="#bdcecb" stroke-width="1.7"><circle cx="20" cy="19" r="7"/><circle cx="20" cy="40" r="9"/><circle cx="43" cy="30" r="12"/></g><path d="M15 53h9m4 0h9m4 0h8" stroke="#abb8b6"/><rect class="a-glow" x="6" y="6" width="52" height="52" rx="6" stroke="#ff874b" stroke-width="3" fill="none"/>',dishwasher:'<rect x="10" y="4" width="44" height="56" rx="4" fill="#9da9a8"/><rect x="11" y="5" width="42" height="50" rx="3" fill="#fffefa"/><path d="M11 17h42M15 56h34" stroke="#bac6c3"/><rect x="21" y="20" width="22" height="4" rx="2" fill="#7c8987"/><rect x="37" y="9" width="12" height="5" rx="1" fill="#263434"/><path d="M39 11.5h8" stroke="#5de1dc" stroke-width="2" class="a-glow"/><circle cx="17" cy="11" r="2" fill="#627372"/><circle cx="24" cy="11" r="2" fill="#9da9a8"/>',washer:'<rect x="10" y="4" width="44" height="56" rx="4" fill="#505c65"/><path d="M11 17h42M14 55h36" stroke="#98a7af"/><rect x="14" y="8" width="10" height="5" rx="1" fill="#9da9a8"/><circle cx="31" cy="11" r="4" fill="#efefea"/><rect x="38" y="8" width="12" height="6" rx="1" fill="#29353c"/><path d="M40 11h8" stroke="#65f2ea" stroke-width="2" class="a-glow"/><circle cx="32" cy="36" r="15" stroke="#aebbbc" stroke-width="3" fill="#26353e"/><path class="a-glow" d="M20 37q6-4 12 0t12 0a12 12 0 0 1-24 0" fill="#62babc"/><path d="M25 35q0-5 5-7" fill="none" stroke="#bdcfda" stroke-width="2" stroke-linecap="round"/>'};function V(p,e,i){let t=document.createElement(p);return t.className=e,i&&(t.textContent=i),t}var He=class{constructor(e){this.card=e,this.rows=[],this.waiting=new Map,this.button=y("appliances","Appliances",()=>this.show(),"Appliances"),this.button.className="appliance-menu",this.button.hidden=!0,this.button.setAttribute("aria-haspopup","dialog"),this.count=V("b","appliance-count"),this.button.append(this.count),e.el("aside").insertBefore(this.button,e.sun);let i=this.dialog=V("dialog","appliances");i.setAttribute("aria-labelledby","appliance-heading"),i.innerHTML='<div class="a-head"><div><h2 id="appliance-heading">Appliances</h2><p></p></div></div><div class="a-list"></div><div class="a-request" hidden><h3></h3><p></p><div></div></div><p class="a-message" role="status"></p>',e.ui.append(i),this.header=i.querySelector(".a-head"),this.header.append(y("close","Close appliances",()=>i.close())),this.list=i.querySelector(".a-list"),this.tabs=V("div","a-tabs"),this.tabs.setAttribute("role","group"),this.tabs.setAttribute("aria-label","Choose appliance"),this.list.before(this.tabs),this.summary=this.header.querySelector("p"),this.message=i.querySelector(".a-message"),this.request=i.querySelector(".a-request"),this.cancel=y("","Cancel",()=>this.reset(!0),"Cancel"),this.confirm=y("","Confirm",()=>this.send(),"Confirm"),this.request.querySelector("div").append(this.cancel,this.confirm),i.onclick=t=>{t.target===i&&i.close()},i.oncancel=t=>{this.target&&(t.preventDefault(),this.reset(!0))},i.onclose=()=>this.reset(!1)}clear(){this.dialog.close(),this.reset(!1);for(let e of this.rows)e.request?.abort(),e.url&&URL.revokeObjectURL(e.url);this.rows=[],this.selected=null,this.tabs.replaceChildren(),this.list.replaceChildren();for(let e of this.waiting.values())clearTimeout(e.timer);this.waiting.clear(),this.button.hidden=!0,this.card.ui.classList.remove("has-appliances")}bind(e){this.clear();for(let i of bi)for(let t of e.floors)for(let s of t.rooms){if(!s.fixtures?.[i]||i==="stove"&&s.hob_layout!=="induction_3")continue;let o=this.card.cfg.devices[s.id]||{},n=ye(i,s),a={k:i,floor:t,room:s,fields:o,label:n,id:o[i]};this.rows.push(a);let r=a.tab=y("",n+" \xB7 "+s.name,()=>this.select(a),{stove:"Hob",dishwasher:"Dishwasher",washer:"Washer"}[i]);r.dataset.selectMachine=i,this.tabs.append(r);let l=a.item=V("article","a-item");l.dataset.machine=i;let c=V("div","a-top"),d=V("div","a-art"),h=V("div","a-copy");d.innerHTML='<svg viewBox="0 0 64 64" aria-hidden="true">'+xi[i]+"</svg>",a.status=V("b","a-status"),a.text=V("div","a-meta"),h.append(V("div","a-room",(t.short_name||t.name)+" \xB7 "+s.name),a.text),a.art=d,a.art.setAttribute("aria-hidden","true"),c.append(h,a.status);let m=V("div","a-actions"),u=y("locate","View "+n+" in 3D",()=>this.locate(a),"Locate");a.details=y("","Details for "+n,()=>{this.dialog.close(),W(this.card,a.id)},"Details"),a.power=y("power","Power",()=>this.change(a),"Power"),a.power.className="a-power",m.append(u,a.details,a.power),l.append(d,c,m),this.list.append(l)}if(this.rows.length>1)for(let i of this.rows)this.rows.some(t=>t!==i&&t.k===i.k)&&(i.tab.textContent=i.label+" \xB7 "+(i.floor.short_name||i.floor.name)+" "+i.room.name);this.tabs.hidden=this.rows.length<2,this.button.hidden=!this.rows.length,this.card.ui.classList.toggle("has-appliances",!!this.rows.length),this.sync()}at(e,i,t,s,o){let n,a=1/0;for(let r of this.rows){if(r.floor.id!==e.id||o&&o.id!==r.room.id||!r.id&&this.card.hideUnlinked)continue;let[l,c,d]=r.room.fixtures[r.k],[h,m]=i.project([l,c+e.elevation,d]),[u,g]=i.project([l+.38,c+e.elevation,d]),f=Math.hypot(h-t,m-s);f<a&&f<Math.max(12,Math.min(68,Math.hypot(u-h,g-m)))&&(n=r,a=f)}return n}find(e,i,t){return this.rows.find(s=>s.k===e&&s.id===i&&(!t||s.room.id===t))}has(e,i,t){return!!this.find(e,i,t)}show(e,i,t){let s=this.find(e,i,t)||this.rows.find(o=>o.room.id===this.card.rooms?.current?.id)||this.rows.find(o=>o.floor.id===this.card.index)||this.rows[0];s&&(this.card.showSettings(!1),this.reset(!1),this.select(s),this.dialog.open||this.dialog.showModal(),this.dialog.scrollTop=0)}select(e){if(!this.target){this.selected=e,this.header.querySelector("h2").textContent=e.label,this.message.textContent="";for(let i of this.rows)i.item.hidden=i!==e,i.tab.setAttribute("aria-pressed",i===e);this.sync(),this.picture(e)}}async picture(e){let i=e.room.appliance_images?.[e.k];if(!i||e.request||e.url)return;let t=e.request=new AbortController;try{let o=await(await Z(this.card.ha,this.card.cfg.house,i,t.signal)).blob();if(t.signal.aborted)return;e.url=URL.createObjectURL(o);let n=new Image;n.alt="",n.src=e.url,await n.decode(),t.signal.aborted||e.art.replaceChildren(n)}catch{e.url&&URL.revokeObjectURL(e.url),e.url=null}finally{e.request=null}}async locate(e){let i=this.card;this.dialog.close(),i.index!==e.floor.id&&await i.loadFloor(e.floor.id),!(i.index!==e.floor.id||!i.rooms)&&i.rooms.focus(e.room,e.k)}reset(e){let i=this.target?.row;this.target=null,this.tabs.hidden=this.rows.length<2,this.list.hidden=!1,this.request.hidden=!0,e&&i?.power.focus()}updateRow(e){let{fields:i,k:t,id:s,label:o}=e,n=this.card,{power:a,reading:r,status:l,stage:c,left:d}=nt(le(n.ha),i,t),h=this.waiting.get(s);h&&a===h.desired&&(clearTimeout(h.timer),this.waiting.delete(s));let m=this.waiting.has(s);e.item.dataset.state=a===!0?"on":a===!1?"off":"unknown",e.tab.dataset.state=e.item.dataset.state,e.status.textContent=m?"Waiting\u2026":l,e.text.textContent=s?l==="Unavailable"?"Check connection":[c,d,r].filter(Boolean).join(" \xB7 ")||(t==="stove"?"Whole hob power":"Power status"):"Link in Devices";let u=t!=="stove"&&/^(switch|input_boolean)\./.test(s||"");e.power.hidden=!n.appliancePreview&&!u,e.details.hidden=!s||!!n.appliancePreview,e.power.disabled=m||a==null;let g=a==null?"Power":a?"Turn off":"Turn on";return e.power.lastElementChild.textContent=g,e.power.setAttribute("aria-label",g+" "+o),e.power.setAttribute("aria-busy",m),a===!0}sync(){if(!this.rows.length)return;let e=0;for(let i of this.rows)this.updateRow(i)&&e++;this.count.textContent=e,this.count.hidden=!e,this.button.title="Appliances \xB7 "+e+" on",this.summary.textContent=(this.card.appliancePreview?"Preview \xB7 ":"")+e+" of "+this.rows.length+" on",this.target&&!this.valid(this.target)&&(this.reset(!1),this.message.textContent="Status changed. Check the appliance and try again.")}change(e){let i=this.card,t=le(i.ha)[e.id];if(!this.dialog.open||!this.rows.includes(e)||this.waiting.has(e.id))return;let s=te(t);if(s==null)return;if(i.appliancePreview){i.appliancePreview(e.k,!s);return}if(this.target={row:e,original:t.state,id:e.id},!this.valid(this.target)){this.reset(!1);return}let o=s?"Turn off":"Turn on";this.request.querySelector("h3").textContent=o+" the "+e.label.toLowerCase()+"?",this.request.querySelector("p").textContent=(t.attributes?.friendly_name||e.id)+" \xB7 "+e.floor.short_name+" \xB7 "+e.room.name+". "+(s?"This may interrupt an active cycle.":"This changes power only. No program is selected."),this.confirm.textContent=o,this.confirm.setAttribute("aria-label",o),this.tabs.hidden=!0,this.list.hidden=!0,this.request.hidden=!1,this.message.textContent="",this.cancel.focus()}valid({row:e,id:i,original:t}){let s=this.card;return this.rows.includes(e)&&e.k!=="stove"&&/^(switch|input_boolean)\.[a-z0-9_]+$/.test(i)&&(t==="on"||t==="off")&&s.cfg.devices[e.room.id]?.[e.k]===i&&le(s.ha)[i]?.state===t}async send(){let e=this.target,i=this.card;if(!e||!this.dialog.open)return;if(this.reset(!1),!this.valid(e)||!i.isConnected||document.hidden||this.waiting.has(e.id)){this.message.textContent="Status changed. Check the appliance and try again.";return}let t=e.original==="off",s=n=>{this.waiting.get(e.id)===o&&(clearTimeout(o.timer),this.waiting.delete(e.id),this.message.textContent=n,this.sync())},o={desired:t,timer:setTimeout(()=>s("No updated power state received. Check the machine."),15e3)};this.waiting.set(e.id,o),this.sync();try{await i.ha.callService(e.id.split(".")[0],t?"turn_on":"turn_off",{entity_id:e.id})}catch{s("Power command failed. Check the connection and try again.")}}};var Ue=class{constructor(e){if(this.card=e,this.groups=e.home.floors.flatMap(n=>n.rooms.flatMap(a=>{let r=[...new Set(e.cfg.cameras[a.id]||[])];return r.length?[{floor:n.id,room:a.id,name:a.name||a.id,label:(n.name||n.id)+" \xB7 "+(a.name||a.id),feeds:r}]:[]})),!this.groups.length)return;this.trigger=y("cctv","Cameras",()=>this.open(),"Cameras"),this.trigger.className="show-feeds",this.trigger.setAttribute("aria-haspopup","dialog"),this.count=document.createElement("b"),this.trigger.append(this.count),e.el(".view-tools").prepend(this.trigger);let i=this.dialog=document.createElement("dialog");i.className="feeds",i.setAttribute("aria-label","Room cameras"),i.innerHTML=`<div class="feeds-head"><select aria-label="Camera area"></select></div>
   <div class="monitor"></div>
   <div class="transport"><div class="feed-caption" aria-live="polite"><b></b><small></small></div></div>
   <div class="feed-list" aria-label="Cameras in this area"></div>`,e.ui.append(i),this.area=i.querySelector("select");for(let n of this.groups)this.area.add(new Option(n.label,n.room));this.area.onchange=()=>this.choose(this.groups.find(n=>n.room===this.area.value),0),this.area.disabled=this.groups.length===1,this.monitor=i.querySelector(".monitor"),this.list=i.querySelector(".feed-list"),this.caption=i.querySelector(".feed-caption b"),this.subtitle=i.querySelector(".feed-caption small"),this.prev=y("chevron","Previous camera",()=>this.move(-1)),this.next=y("chevron","Next camera",()=>this.move(1));let t=i.querySelector(".transport");t.prepend(this.prev),t.append(this.next);let s=i.firstChild;this.mode=y("","Camera mode",()=>{this.still=!this.still,this.refresh(!0)},"Live"),this.mode.className="feed-mode",this.exit=y("close","Close cameras",()=>this.close()),s.append(this.mode,y("sensor","Camera details",()=>{let n=this.id;this.close(),W(e,n)}),this.exit),i.onclick=n=>{n.target===i&&this.close()},i.oncancel=n=>{n.preventDefault(),this.close()},i.onkeydown=n=>{n.target!==this.area&&["ArrowLeft","ArrowRight"].includes(n.key)&&(n.preventDefault(),this.move(n.key==="ArrowLeft"?-1:1))};let o;this.monitor.ontouchstart=n=>{o=n.touches.length===1?n.touches[0]:null},this.monitor.ontouchend=n=>{if(!o||n.touches.length)return;let a=n.changedTouches[0],r=a.clientX-o.clientX,l=a.clientY-o.clientY;o=null,Math.abs(r)>52&&Math.abs(r)>Math.abs(l)*2&&this.move(r<0?1:-1)},this.focus(null)}focus(e){if(!this.trigger||(this.group=this.groups.find(t=>e?t.room===e.id:t.floor===this.card.floor.id)||(e?null:this.groups[0]),this.trigger.hidden=!this.group,!this.group))return;let i=e?this.group.feeds.length:new Set(this.groups.flatMap(t=>t.feeds)).size;this.count.textContent=i,this.trigger.title="Cameras \xB7 "+(e?this.group.name+" \xB7 ":"")+i,this.trigger.setAttribute("aria-label",this.trigger.title)}open(){!this.group||this.dialog.open||(this.card.rooms.fleet.close(),this.card.rooms.climate(null),this.still=!1,this.dialog.showModal(),this.card.view?.pause?.(!0),this.choose(this.group,0),this.exit.focus({preventScroll:!0}))}choose(e,i){this.active=e,this.area.value=e.room,this.index=i,this.id=e.feeds[i],this.prev.hidden=this.next.hidden=this.list.hidden=e.feeds.length<2,this.list.dataset.room!==e.room&&(this.list.dataset.room=e.room,this.list.replaceChildren(...e.feeds.map((s,o)=>y("",s,()=>this.choose(e,o),s)))),this.refresh(!0);let t=this.list.children[i];this.list.scrollLeft=t.offsetLeft-(this.list.clientWidth-t.offsetWidth)/2}move(e){let i=this.active;i.feeds.length>1&&this.choose(i,(this.index+e+i.feeds.length)%i.feeds.length)}release(){this.request?.abort(),this.request=null,this.url&&URL.revokeObjectURL(this.url),this.url=null,this.child=null,this.monitor.replaceChildren()}refresh(e=!1){if(!this.dialog?.open)return;let i=this.card.ha,t=this.id,s=i.states[t],o=r=>i.states[r]?.attributes?.friendly_name||r.slice(7).replaceAll("_"," "),n=!!s&&!["unavailable","unknown","off"].includes(s.state),a=typeof window.loadCardHelpers!="function";if(!e&&this.available===n&&this.child&&(this.child.hass=i),!(!e&&this.available===n&&this.active.feeds.every((r,l)=>this.states[l]===i.states[r]))&&(this.states=this.active.feeds.map(r=>i.states[r]),this.caption.textContent=o(t),this.subtitle.textContent="Camera "+(this.index+1)+" of "+this.active.feeds.length+(n?this.still||a?" \xB7 Snapshot":"":s?.state==="off"?" \xB7 Camera off":" \xB7 Unavailable"),this.mode.lastChild.textContent=a?"Refresh":this.still?"Go live":"Snapshot",this.mode.title=a?"Refresh snapshot":this.still?"Request live view":"Use snapshot",this.mode.setAttribute("aria-label",this.mode.title),this.mode.disabled=!n,this.active.feeds.forEach((r,l)=>{let c=this.list.children[l];c.lastChild.textContent=c.title=o(r),c.setAttribute("aria-label",o(r)),c.setAttribute("aria-pressed",l===this.index)}),!(!e&&this.available===n&&n))){if(this.available=n,this.release(),!n){this.monitor.textContent=s?.state==="off"?"Camera is off":"Camera unavailable";return}this.mount()}}async mount(){let e=this.request=new AbortController;this.monitor.textContent="Opening camera\u2026";try{if(typeof window.loadCardHelpers!="function"){let s=await this.card.ha.callApiRaw("GET","camera_proxy/"+this.id,void 0,void 0,e.signal);if(!s.ok)throw Error();let o=await s.blob();if(e.signal.aborted)return;let n=document.createElement("img");if(n.className="feed-snapshot",n.alt=this.caption.textContent,n.src=this.url=URL.createObjectURL(o),await n.decode(),e.signal.aborted)return;this.monitor.replaceChildren(n);return}let i=await window.loadCardHelpers();if(e!==this.request)return;let t=i.createCardElement({type:"picture-entity",entity:this.id,camera_view:this.still?"auto":"live",show_name:!1,show_state:!1,aspect_ratio:"16:9",fit_mode:"contain",tap_action:{action:"none"},hold_action:{action:"none"}});if(t.localName==="hui-error-card")throw Error();t.hass=this.card.ha,this.child=t,this.monitor.replaceChildren(t)}catch{if(e!==this.request)return;this.monitor.textContent="Could not load this view. ",this.monitor.append(y("","Retry camera",()=>this.refresh(!0),"Retry"))}}close(){this.dialog?.open&&(this.release(),this.states=[],this.dialog.close(),this.card.view?.pause?.(document.hidden||this.card.offscreen))}dispose(){this.close(),this.dialog?.remove(),this.trigger?.remove()}};function F(p,e,i){let t=document.createElement(p);return t.className=e,i!=null&&(t.textContent=i),t}function Ve(p){let[e,i,t,s]=p.bounds;return[(e+t)/2,.19,(i+s)/2]}function Yt(p,{bounds:[e,i,t,s]}){let[o]=p([0,0,0]),n=Math.abs(p([1,0,0])[0]-o),a=Math.abs(p([0,0,1])[0]-o),r=Math.hypot(n,a),l=r?Math.min((t-e)*r/n,(s-i)*r/a):0;return{units:l,pixels:l*r}}function Zt(p,e,i,t,s,o){if(p<0||p>t||e<0||e>s||t<i+8||s<88)return;let a=f=>Q(f,i/2+4,t-i/2-4),r=f=>Q(f,80/2+4,s-80/2-4),l=a(p),c=r(e+11),d=(f,b)=>o.every(([w,x,C,L])=>Math.abs(f-w)>=(C+i)/2+4||Math.abs(b-x)>=(L+80)/2+4);if(d(l,c))return[l,c,i,80];let h=new Set([l]),m=new Set([c]);for(let[f,b,w,x]of o)for(let C of[-1,1])h.add(a(f+C*((w+i)/2+5))),m.add(r(b+C*((x+80)/2+5)));let u,g=106;for(let f of h)for(let b of m){let w=Math.hypot(f-p,b-e-11);w<g&&d(f,b)&&(u=[f,b,i,80],g=w)}return u}function ke(p){return p&&!["unavailable","unknown"].includes(p.state)}function Kt(p){let e=p?.split(".")[0];return e==="climate"?"climate":!e||e==="light"?"bulb":["button","input_button","scene"].includes(e)?"play":["switch","input_boolean","fan"].includes(e)?"power":"sensor"}function wi(p,e,i,t,s){let o=i+.15,[n,a]=p([0,o,0]),[r,l]=p([1,o,0]),[c,d]=p([0,o,1]),h=r-n,m=c-n,u=l-a,g=d-a,f=h*g-m*u;if(Math.abs(f)<1e-5)return;let b=((t-n)*g-(s-a)*m)/f,w=((s-a)*h-(t-n)*u)/f;return e.find(({bounds:[x,C,L,S]})=>b>=x&&b<L&&w>=C&&w<S)}var Be=class{constructor(e){this.card=e,this.layer=e.el(".rooms"),this.dock=e.el(".room-dock"),this.bar=e.el(".focusbar"),this.panel=e.el(".climate"),this.groups=[],this.pending=new Set;let{stage:i,view:t,floor:s,cfg:o}=e;this.fleet=new We(e),this.cameras=new Ue(e),this.stoves=[];let n=ze(e.home);if(this.pins=[],this.gateRoom=s.gate?.room||"gate",this.pressOrigin=a=>{a.isPrimary&&(this.pressedButton=a.target.closest("button"))},this.guardClick=a=>{if(!a.detail&&!a.pointerType)return;let r=this.pressedButton;this.pressedButton=void 0;let l=a.target.closest("button");r!==void 0&&l&&l!==r&&(a.preventDefault(),a.stopImmediatePropagation())},e.ui.addEventListener("pointerdown",this.pressOrigin,!0),e.ui.addEventListener("click",this.guardClick,!0),this.dismiss=a=>{this.ac&&!a.composedPath().includes(this.panel)&&this.climate(null),this.fleet.open&&!a.composedPath().includes(this.fleet.root)&&this.fleet.close()},e.ui.addEventListener("pointerdown",this.dismiss),!(!s.rooms.length&&!this.fleet.button)){this.selector=F("select","room-picker"),this.selector.setAttribute("aria-label","Focus room"),this.selector.add(new Option("Rooms",""));for(let a of s.rooms){let r=[];for(let f of U(s).filter(b=>b.room===a.id)){let b=o.entities[f.id],w=b&&o.controls.find(x=>x.entity===b&&x.rooms.includes(a.id));r.push({...w,entity:b,key:f.id,name:w?.name||f.name||f.id})}let l=o.devices[a.id];if(a.air_devices)for(let[f,b]of Object.entries(ge)){if(!at(a,f))continue;let w=f==="tower_speed"?l?.tower_fan:l?.[f]||(f==="tower_swing"?l?.tower_fan:null);f==="tower_speed"&&!w?.startsWith("fan.")||r.push({air:f,name:b,symbol:f,entity:w,roomId:a.id})}a.fixtures?.desk&&r.push({desk:a,symbol:"desk",name:"Desk",entity:Ce(l)}),a.water_pump===!0&&r.push({pump:a.id,symbol:"pump",name:"Pump",entity:l?.water_pump,location:(s.short_name||s.name)+" \xB7 "+(a.name||a.id)});for(let f of["stove","tv","soundbar","washer","dishwasher"]){let b=l?.[f]||(f==="tv"?l?.media_player:void 0);if(f==="soundbar"&&!a.fixtures?.soundbar||!b&&!(["tv","soundbar"].includes(f)&&a.fixtures?.[f])||(f==="washer"||f==="dishwasher")&&!a.fixtures?.[f])continue;let w=f==="stove"&&a.hob_layout==="induction_3"?"induction":f;if(f==="stove"){if(!n.has(a.id))continue;let x=y(w,ye(f,a),()=>this.current===a||e.appliances.has(f,b,a.id)?this.act({kind:f,entity:b,roomId:a.id}):this.focus(a,f),"Stove");x.dataset.stove=a.id,x.hidden=!0,e.el(".stove-status").append(x),this.stoves.push({entity:b,room:a,badge:x})}r.push({kind:f,roomId:a.id,entity:b,name:f==="soundbar"?"Soundbar":ye(f,a),symbol:w,details:f==="tv"&&l?.media_player||b})}for(let f of o.controls)f.rooms.includes(a.id)&&!r.some(b=>b.entity===f.entity)&&r.push(f);let c=F("div","room");c.dataset.room=a.id,this.selector.add(new Option(a.name||a.id,a.id));let d=new Map,h=r.map(f=>{let{entity:b}=f,w=e.ha.states[b],x=f.name||w?.attributes?.friendly_name||b,C,L;if(f.kind){b&&f.kind!=="soundbar"&&(C=y(f.symbol,x,()=>e.appliances.has(f.kind,b,a.id)?this.act(f):this.focus(a,f.kind)),C.className="appliance-pin",C.dataset.appliance=f.kind,re(C,()=>this.info(f.details)),this.layer.append(C)),a.surfaces?.[f.kind]&&e.ui.dataset.quality==="lite"&&(L=F("div","surface "+f.kind),this.layer.prepend(L));let T=f.kind==="stove"&&a.fixtures?.stove?F("div","heat"):null;T&&(T.innerHTML=P("heat"),T.hidden=!0,this.layer.append(T)),this.pins.push({kind:f.kind,pin:C,room:a,heat:T,surface:L,point:a.fixtures?.[f.kind]||Ve(a)})}let S=this.device(f,x),A=f.air||f.kind;if(f.desk&&(A="desk"),f.pump&&(A="water_pump"),(A==="tower_swing"||A==="tower_speed")&&(A="tower_fan"),A&&!d.has(A)){let T=A==="tower_fan"?"tower":"purifier",N=a.fixtures?.[A]||f.air&&t.deviceCenter?.(a.air_devices[T]);if(N){let O=F("div","room");O.dataset.room=a.id,O.dataset.fixture=A,this.layer.append(O),d.set(A,{point:N,anchor:O})}}let j=d.get(A);return(j?.anchor||c).append(S.btn),{item:f,...S,label:x,pin:C,surface:L,fixture:j}}),m=y("",a.name||a.id,()=>this.roomTap(g));m.className="device summary",m.dataset.summary=a.id,c.append(m);let u=h.find(f=>f.item.air==="tower_speed"),g={room:a,group:c,nodes:h,summary:m,fixtures:d,speed:u};this.layer.append(c),this.groups.push(g)}this.back=y("back","All rooms",()=>this.focus(null)),this.back.hidden=!0,this.selector.onchange=()=>this.focus(s.rooms.find(a=>a.id===this.selector.value)),this.roomButton=y("bulb","Room lights",()=>this.roomTap(this.groups.find(a=>a.room===this.current))),this.roomButton.className="room-switch",s.rooms.length&&this.bar.append(this.back,this.selector,this.roomButton),this.down=a=>{this.start=!this.fleet.selected&&a.isPrimary&&a.button===0&&!a.target.closest("button")?[a.clientX,a.clientY]:null},this.move=a=>{this.start&&Math.hypot(a.clientX-this.start[0],a.clientY-this.start[1])>6&&(this.start=null)},this.up=a=>{if(this.move(a),!this.start||!t.project||(this.start=null,this.fleet.pick(a))||!s.rooms.length)return;let r=i.getBoundingClientRect(),l=this.card.appliances.at(s,t,a.clientX-r.left,a.clientY-r.top,this.current);if(l)return this.card.appliances.show(l.k,l.id,l.room.id);let c=t.pickRoom?.(a)||wi(t.project,s.rooms,s.elevation,a.clientX-r.left,a.clientY-r.top);c&&c!==this.current?this.focus(c):!c&&this.current&&this.focus(null)},i.addEventListener("pointerdown",this.down),i.addEventListener("pointermove",this.move),i.addEventListener("pointerup",this.up),this.cancel=()=>{this.start=null},i.addEventListener("pointercancel",this.cancel),this.filter()}}device(e,i){let{entity:t,key:s}=e,o=y(e.symbol||e.kind||(s?"bulb":Kt(t)),i,()=>this.act(e));o.className="device",(e.pump||e.air)&&t&&re(o,()=>this.info(t)),e.desk&&(o.dataset.desk=e.desk.id,o.setAttribute("aria-haspopup","dialog"),t||(o.dataset.preview="true")),s&&(o.dataset.circuit=s),s&&!t&&(o.dataset.preview="true",o.setAttribute("aria-label",i+" \xB7 Unlinked light \xB7 Preview only")),e.kind&&(o.dataset.appliance=e.kind,t?re(o,()=>this.info(e.details)):o.dataset.preview="true"),!e.kind&&e.action!=="none"&&xe(o,this.card,t),t&&(o.dataset.entity=t);let n=e.key==="front_panels"&&i==="Front panels"?"Panels":String(i).split(" \xB7 ").pop(),a=F("span","caption",n.toLowerCase()==="air conditioning"?"AC":n),r=F("span","reading");return o.append(r,a),{btn:o,caption:a,value:r}}preferred({room:e,lights:i}){let t=[this.card.cfg.room_lights[e.id]].flat();return i.filter(({item:s,btn:o})=>!o.disabled&&t.includes(s.key||s.entity)&&(!s.action||s.action==="toggle"))}roomTap(e){if(!e)return;let{room:i,lights:t}=e;if(this.current&&this.current!==i)return this.focus(i);if(t.some(a=>a.btn.getAttribute("aria-busy")==="true"))return;let s=t.filter(a=>a.btn.getAttribute("aria-pressed")==="true"),o=s.length?0:1,n=new Set;for(let{item:a,btn:r}of o?this.preferred(e):s){let l=a.entity||a.key;n.has(l)||r.disabled||a.action&&a.action!=="toggle"||(n.add(l),a.entity?this.card.commands.changeLight(a.entity,o):this.card.toggle(a.key,o))}!n.size&&i!==this.current&&this.focus(i)}dispose(){let{stage:e,ui:i}=this.card;this.down&&(e.removeEventListener("pointerdown",this.down),e.removeEventListener("pointermove",this.move),e.removeEventListener("pointerup",this.up),e.removeEventListener("pointercancel",this.cancel)),i.removeEventListener("pointerdown",this.pressOrigin,!0),i.removeEventListener("click",this.guardClick,!0),i.removeEventListener("pointerdown",this.dismiss),this.desk?.dialog.close(),this.cameras.dispose(),this.card.el(".stove-status").replaceChildren(),this.fleet.dispose(),this.climate(null),this.layer.replaceChildren(),this.dock.replaceChildren(),this.bar.replaceChildren(),i.classList.remove("focused","gate-focus","fixture-focus")}focus(e,i){if(!this.selector)return;this.climate(null),this.fleet.close(),this.desk?.dialog.close(),this.current=e,this.cameras.focus(e),this.selector.value=e?.id||"",this.back.hidden=!e;let{view:t,floor:s,ui:o}=this.card;o.classList.toggle("focused",!!e),o.classList.toggle("gate-focus",e?.id===this.gateRoom);let n=e?.fixtures?.[i]&&(["washer","dishwasher"].includes(i)||i==="stove"&&e.hob_layout==="induction_3")&&t.fixture;if(o.classList.toggle("fixture-focus",!!n),n){let a=[...e.fixtures[i]];a[1]+=s.elevation,t.fixture(a,i,e.fixture_hide?.[i])}else if(e?.focus&&t.project){let{target:a,span:r,direction:l}=e.focus,[c,d,h]=a;t.focus([c,d+s.elevation,h],r,t.fixture?l:void 0)}else if(e&&t.project){let[a,r,l,c]=e.bounds,d=Ve(e);d[1]+=s.elevation;let h=Math.max(2.7,1.46*Math.hypot(l-a,c-r)),m=this.groups.find(b=>b.room===e).controls.filter(b=>!b.fixture).length,{stage:u}=this.card,f=Math.min(u.clientWidth,u.clientHeight/.8)*Yt(t.project,e).units/(m*64+24);e.air_devices?.tower&&t.fixture?t.focus([d[0],s.elevation+.77,d[2]],6.45,[.91,1.49,-.46]):t.focus(d,m>1&&f?Q(f,h*.48,h):h)}else t.focus(null);this.filter()}filter(){let{el:e,hideUnlinked:i}=this.card;if(!this.roomButton)return this.card.filterFooter();let t=this.current;this.roomButton.hidden=!0;let s=e("footer");s.querySelectorAll(".extra").forEach(n=>n.remove()),this.dock.replaceChildren();let o=new Set;for(let n of this.groups){let a=!t||n.room===t,r=n.nodes.filter(c=>(!i||c.item.entity)&&(c!==n.speed||this.card.air.read(n.room.id,"tower_speed").supported));n.controls=r,n.lights=r.filter(c=>c.item.key||c.item.entity?.startsWith("light.")),n.summary.innerHTML=P(n.lights.length?"bulb":"sensor"),n.lights.some(c=>c.btn.dataset.preview)?n.summary.dataset.preview="true":delete n.summary.dataset.preview;let l=a&&t&&r.length?F("div","room"):null;l&&(n.group.scrollLeft=0,l.dataset.room=n.room.id,n.room.air_devices&&(l.dataset.airGroup="true",r.length>7&&(l.dataset.many="true"),l.style.setProperty("--count",r.length)),this.dock.append(l)),n.visible=a&&r.length?t?r.filter(c=>!c.fixture):[n.summary]:[];for(let c of n.fixtures.values())c.count=l?r.filter(d=>d.fixture===c).length:0,c.anchor.hidden=!0;n.group.hidden=!n.visible.length||!this.card.view.project,n.summary.hidden=!!t||!r.length;for(let c of n.nodes){c.btn.hidden=!l||!r.includes(c),c.docked=c.btn.hidden?null:this.device(c.item,c.label),c.docked&&l.append(c.docked.btn),c.footer=null;let d=c.item.air?n.room.id+"."+c.item.air:c.item.entity||c.item.pump;if(!t&&!c.item.key&&d&&r.includes(c)&&!o.has(d)){let h=y(c.item.symbol||c.item.kind||Kt(c.item.entity),c.label,()=>this.act(c.item),c.label);c.item.kind&&(h.dataset.appliance=c.item.kind,re(h,()=>this.info(c.item.details))),!c.item.kind&&c.item.action!=="none"&&xe(h,this.card,c.item.entity),c.item.air==="tower_speed"&&re(h,()=>this.info(c.item.entity)),h.className="extra",c.footer=h,o.add(d),s.append(h)}}}this.card.filterFooter(),s.scrollLeft=this.dock.scrollLeft=0,this.sync(),this.place()}place(){let{view:e,stage:i,floor:t}=this.card;if(!e?.project)return;let s=i.clientWidth,o=i.clientHeight;this.fleet.button&&this.fleet.height!==o&&(this.fleet.height=o,this.fleet.root.style.setProperty("--available-height",Math.max(88,o-75)+"px"));let n=[];for(let a of this.groups){let{room:r,group:l,visible:c}=a;if(!c.length)continue;if(this.current){let S=Ve(r);S[1]+=t.elevation;let[A,j]=e.project(S);l.hidden=A<0||A>s||j<0||j>o;let T=Math.min(s-12,Yt(e.project,r).pixels-16),N=Q(Math.floor(T/c.length),58,s<380&&a.fixtures.size?68:80),O=Math.max(1,Math.floor(T/N));l.classList.toggle("overflow",O<c.length);let E=Math.min(O,c.length)*N;l.hidden||n.push([A,j+11,E,80]),l.style.width=E+"px",l.style.setProperty("--step",N+"px"),l.style.transform=`translate3d(${Math.round(A)}px,${Math.round(j)}px,0) translate(-50%, calc(-50% + 11px))`;continue}let d=[...r.anchor||Ve(r)];d[1]+=t.elevation;let[h,m]=e.project(d),u=s<610?34:40,g=Math.max(1,Math.floor((s-26)/u)),b=Math.min(g,c.length)*u,w=Math.ceil(c.length/g)*u,x=Q(h,b/2+4,s-b/2-4),C=Q(m,w/2+4,o-w/2-4),L=()=>n.some(([S,A,j,T])=>Math.abs(x-S)<(j+b)/2&&Math.abs(C-A)<(T+w)/2);l.hidden=L()||h<0||h>s||m<0||m>o,!l.hidden&&(n.push([x,C,b,w]),l.style.width=b+"px",l.style.setProperty("--step",u+"px"),l.style.transform=`translate3d(${Math.round(x)}px,${Math.round(C)}px,0) translate(-50%,-50%)`)}if(this.current){let{fixtures:a}=this.groups.find(r=>r.room===this.current);a.size&&this.placeFixtures(a,n,s,o)}for(let{pin:a,room:r,point:l,surface:c,heat:d,kind:h}of this.pins){a&&(a.hidden=!0);let[m,u]=e.project([l[0],l[1]+t.elevation,l[2]]);if(d&&(d.style.left=Math.round(m)+"px",d.style.top=Math.round(u)+"px"),c){let[g,f,b]=r.surfaces[h],w=b*Math.PI/180,x=Math.cos(w),C=Math.sin(w),[L,S,A]=[l[0],l[1]+t.elevation,l[2]],[j,T]=e.project([L+g*x,S,A-g*C]),[N,O]=e.project(h==="tv"?[L,S-f,A]:[L+f*C,S,A+f*x]),E=j-m,X=T-u,Y=N-m,ce=O-u;c.style.transform=`matrix(${E/100},${X/100},${Y/100},${ce/100},${m-(E+Y)/2},${u-(X+ce)/2})`,c.style.visibility=E*ce>Y*X?"visible":"hidden"}if(!(this.current||!a))for(let[g,f]of[[0,0],[0,-40],[40,0],[-40,0],[0,40]]){let b=m+g,w=u+f;if(!(b<19||b>s-19||w<19||w>o-19||n.some(([x,C,L,S])=>Math.abs(b-x)<(L+36)/2&&Math.abs(w-C)<(S+36)/2))){n.push([b,w,36,36]),a.hidden=!1,a.style.left=Math.round(b)+"px",a.style.top=Math.round(w)+"px";break}}}}placeFixtures(e,i,t,s){let{stage:o,view:n,floor:a}=this.card,r=o.getBoundingClientRect();for(let c of this.card.ui.querySelectorAll(".focusbar, .stove-status button:not([hidden]), .camera, .view-tools > button, .fleet > button")){let d=c.getBoundingClientRect();d.width&&d.height&&i.push([d.x-r.x+d.width/2,d.y-r.y+d.height/2,d.width,d.height])}let l=this.current?.fixtures?.desk||this.current?.fixtures?.soundbar?Array.from(e.values(),({point:c})=>{let[d,h]=n.project([c[0],c[1]+a.elevation,c[2]]);return[d,h,42,40]}):[];for(let{anchor:c,point:d,count:h}of e.values()){if(!h)continue;let[m,u]=n.project([d[0],d[1]+a.elevation,d[2]]),g=t<380?66:72,f=l.length&&Zt(m,u,g*h,t,s,i.concat(l))||Zt(m,u,g*h,t,s,i);if(c.hidden=!f,!f)continue;i.push(f);let[b,w]=f;c.style.setProperty("--step",g+"px"),c.style.transform=`translate3d(${Math.round(b)}px,${Math.round(w)}px,0) translate(-50%, -50%)`;let x=m-b,C=u-w+11;c.style.setProperty("--distance",Math.hypot(x,C)+"px"),c.style.setProperty("--angle",Math.atan2(C,x)+"rad")}}sync(){if(this.groups.some(({speed:o,controls:n,room:a})=>o&&n.includes(o)!==this.card.air.read(a.id,"tower_speed").supported))return this.filter();this.desk?.dialog.open&&this.desk.paint();let{state:e,ha:i,buttons:t}=this.card,s=le(i);this.fleet.sync();for(let{entity:o,room:n,badge:a}of this.stoves){let r=s[o],l=te(r),c=r?.attributes?.unit_of_measurement,d=l&&["W","kW"].includes(c)&&Number.isFinite(Number(r.state))?" \xB7 "+Number(Number(r.state).toFixed(c==="W"?0:2))+" "+c:"",h=(this.current?"":(n.name||n.id)+" \xB7 ")+ye("stove",n)+(l==null?" unknown":" on")+d;a.hidden=l===!1||!!this.current&&this.current!==n,a.dataset.power=l==null?"unknown":l?"on":"off",a.lastChild.textContent!==h&&(a.lastChild.textContent=h),a.title=h+" \xB7 "+(this.current===n?"View details":"Go to "+(n.name||n.id)),a.setAttribute("aria-label",a.title)}for(let{heat:o,room:n}of this.pins)o&&(o.hidden=this.current!==n||!e[":device:"+n.id+":stove"]);for(let{nodes:o}of this.groups)for(let n of o){let{item:{key:a,entity:r},label:l,btn:c,value:d,docked:h,footer:m}=n;if(n.item.desk){let{reading:x,local:C}=_e(this.card,n.item.desk),L=["Desk",x,C?"Preview only":"Adjust height"].filter(Boolean).join(" \xB7 ");for(let S of[c,h?.btn,m])S&&(S.title=L,S.setAttribute("aria-label",L),S===m?S.lastChild.textContent="Desk"+(x?" \xB7 "+x:""):S.querySelector(".reading").textContent=x);continue}if(n.item.air){this.card.air.paint(n);continue}if(n.item.pump){this.card.pumps.paint(n);continue}let u=(n.item.kind?s:i.states)[r];if(n.item.kind){let x=r?te(u):!!e[":device:"+n.item.roomId+":"+n.item.kind];n.surface&&(n.surface.hidden=!x);let C=x==null?"Unavailable":x?"On":"Off",S=["washer","dishwasher"].includes(n.item.kind)?nt(s,this.card.cfg.devices[n.item.roomId],n.item.kind):null,A=u?.attributes?.volume_level,j=n.item.kind==="soundbar"&&x&&(u?.attributes?.is_volume_muted?"Muted":Number.isFinite(A)?Math.round(A*100)+"%":""),T=l+" \xB7 "+(j||S?.summary||C);(n.item.kind==="soundbar"||n.item.kind==="tv")&&(d.textContent=x==null?"N/A":n.item.kind==="soundbar"?j||C:"",h&&(h.value.textContent=d.textContent));let N={soundbar:"Soundbar",washer:"Washer",dishwasher:"Dishwasher",induction:"Hob",stove:"Stove"},O=d.textContent?l:T;n.caption.textContent=n.fixture&&N[n.item.symbol]||O,h&&(h.caption.textContent=O);for(let E of[c,h?.btn,m,n.pin])E&&(E.dataset.power=x==null?"unknown":x?"on":"off",E.title=T+(r?" \xB7 Hold for details":" \xB7 Preview only"),E.setAttribute("aria-label",E.title),E===m&&(E.lastChild.textContent=T));continue}let g=(a?t.get(a).disabled:r&&!ke(u))||this.pending.has(r)||this.card.commands.lights.has(r),f=a?e[a]>0:r?.startsWith("light.")?this.card.commands.level(r)>0:u?.state==="on"||r?.startsWith("climate.")&&u?.state!=="off"&&!g;if(a&&":rgb:"+a in e){let x=e[":rgb:"+a];for(let C of[c,h?.btn,t.get(a)])if(C){if(C.classList.toggle("rainbow",f&&x===-1),C.classList.toggle("rgb-lamp",f&&x!=null),x==null){C.style.removeProperty("--lamp");continue}C.style.setProperty("--lamp",x===-1?"#f599c3":"#"+x.toString(16).padStart(6,"0"))}}let b=u?.attributes||{},w=r?.startsWith("climate.")?b.current_temperature!=null?b.current_temperature+"\xB0":"":r?.startsWith("sensor.")&&ke(u)?u.state+(b.unit_of_measurement||""):"";d.textContent=w,h&&(h.value.textContent=w);for(let x of[c,h?.btn,m])x&&(x.disabled=g,x.setAttribute("aria-pressed",!!f),x.setAttribute("aria-busy",this.card.commands.lights.has(r)),x.title=l+" \xB7 "+(g?"Unavailable":r?w||u?.state:"Unlinked light \xB7 Preview only")+(x.hasAttribute("aria-keyshortcuts")?" \xB7 Hold for details":""))}for(let o of this.groups){let{summary:n,room:a,lights:r}=o,l=r.filter(h=>h.btn.getAttribute("aria-pressed")==="true").length,c=a.name||a.id;n.setAttribute("aria-pressed",l>0);let d=this.preferred(o);if(n.title=l?c+" \xB7 "+l+" on \xB7 Turn off room lights":d.length?c+" \xB7 Turn on "+d.map(h=>h.label).join(", "):"Focus "+c,n.dataset.preview){let h=r.filter(m=>m.btn.dataset.preview).length;n.title+=" \xB7 "+h+" unlinked "+(h===1?"light":"lights")+" (preview only)"}a===this.current&&(n.dataset.preview?this.roomButton.dataset.preview="true":delete this.roomButton.dataset.preview,this.roomButton.hidden=!r.length||!l&&!d.length,this.roomButton.title=n.title,this.roomButton.setAttribute("aria-label",n.title),this.roomButton.setAttribute("aria-pressed",l>0)),n.setAttribute("aria-label",n.title)}this.ac&&this.paintClimate()}info(e){W(this.card,e)}act({entity:e,key:i,action:t,kind:s,pump:o,air:n,roomId:a,desk:r}){if(r){this.desk?.dialog.open||(this.desk=new ft(this.card,r));return}if(n)return this.card.air.toggle(a,n);if(o)return this.card.pumps.toggle(o);if((s==="tv"||s==="soundbar")&&!e){let l=":device:"+a+":"+s;return this.card.local[l]=!this.card.local[l],this.card.notice((s==="tv"?"TV":"Soundbar")+" preview only. Link it in Devices.",1800),this.card.sync()}if(s&&this.card.appliances.has(s,e,a))return this.card.appliances.show(s,e,a);if(s)return this.info(e);if(!e)return this.card.toggle(i);if(t||(t=je(e)[0]),t!=="none"){if(t==="more-info")return this.info(e);if(t==="climate")return this.climate(e);if(t==="toggle"&&i)return this.card.toggle(i);if(t==="toggle"&&e.startsWith("light."))return this.card.commands.changeLight(e);this.call(e,t==="activate"?"turn_on":t)}}async call(e,i,t={}){if(!(this.pending.has(e)||!ke(this.card.ha.states[e]))){this.pending.add(e),this.sync();try{await this.card.ha.callService(e.split(".")[0],i,{entity_id:e,...t})}catch{this.card.rooms===this&&this.card.notice("Unable to change "+e+". Check device availability and permissions.")}finally{this.pending.delete(e),this.card.rooms===this&&this.sync()}}}climate(e){if(this.ac=e,this.panel.hidden=!e,this.panel.replaceChildren(),!e)return;let{cfg:i,home:t}=this.card,s=new Set(i.controls.filter(l=>l.entity===e).flatMap(l=>l.rooms)),o=t.floors.flatMap(l=>l.rooms.filter(c=>s.has(c.id)).map(c=>c.name||c.id)),n=F("div","ac-title"),a=i.controls.find(l=>l.entity===e)?.name||this.card.ha.states[e]?.attributes?.friendly_name||e;n.append(F("strong","",a),y("close","Close climate",()=>this.climate(null)));let r=F("div","ac-adjust");this.temp=F("b","target"),this.currentTemp=F("div","ac-current"),this.dec=y("minus","Lower target",()=>this.adjust(-1)),this.inc=y("plus","Raise target",()=>this.adjust(1)),r.append(this.dec,this.temp,this.inc),this.modes=F("div","ac-modes"),this.panel.append(n,F("div","ac-rooms",o.join(" \xB7 ")),r,this.currentTemp,this.modes,y("chevron","Climate details",()=>this.info(e),"More details")),this.paintClimate()}adjust(e){let i=this.card.ha.states[this.ac]?.attributes;if(!Number.isFinite(i?.temperature))return;let t=i.target_temp_step>0?i.target_temp_step:1,s=Q(+(i.temperature+t*e).toFixed(3),i.min_temp??-1/0,i.max_temp??1/0);this.call(this.ac,"set_temperature",{temperature:s})}paintClimate(){let e=this.card.ha.states[this.ac],i=e?.attributes||{},t=this.card.ha.config?.unit_system?.temperature||"\xB0C",s=!ke(e)||this.pending.has(this.ac),o=Number.isFinite(i.temperature)&&(i.supported_features==null||i.supported_features&1);this.temp.textContent=o?i.temperature+t:"\u2014",this.dec.disabled=s||!o||i.temperature<=i.min_temp,this.inc.disabled=s||!o||i.temperature>=i.max_temp,this.currentTemp.textContent=ke(e)?[i.current_temperature!=null?"Room "+i.current_temperature+t:"",i.hvac_action||e.state].filter(Boolean).join("  \xB7  "):"Unavailable";let n=Array.isArray(i.hvac_modes)?i.hvac_modes:[];this.modes.dataset.keys!==n.join(",")&&(this.modes.dataset.keys=n.join(","),this.modes.replaceChildren(...n.map(a=>{let r=a.replaceAll("_"," ");return y("",r,()=>this.call(this.ac,"set_hvac_mode",{hvac_mode:a}),r)})));for(let[a,r]of[...this.modes.children].entries())r.disabled=s,r.setAttribute("aria-pressed",e?.state===n[a])}};async function Jt(p,e,i,t,s={}){if(!e.image)throw new Error("Add an image for this floor to enable Lite mode.");let o=document.createElement("div");o.className="poster";let n=new Map,a=[],r=[],l,c=!1,d=v=>(n.has(v)||n.set(v,i(v).then(k=>k.blob()).then(k=>{if(c)throw new DOMException("Disposed","AbortError");return URL.createObjectURL(k)})),n.get(v)),h=()=>{let v=document.createElement("img");return v.alt="",v.draggable=!1,o.append(v),v},m=h(),u=e.base||e,g=e.bindings?.some(v=>v.gate_latch_problem)&&u.gate?.latch,f=g&&new Set([...Object.values(e.gate?.open||{}),...Object.values(e.gate?.open_away||{}),...[...Object.entries(e.variants||{}),...Object.entries(e.panels||{})].filter(([v])=>v.endsWith("-open")).map(([,v])=>v)]),b;function w(v,k){g&&(m.onload=()=>{c||(b=v,C?.())}),m.src=k}function x({sky:v,vehicle:k,gate:_,":panels":z}){let M=k>=.5;if(e.exterior){let R=v+(M?"-away":"")+(_>=.5?"-open":"");if(z&&e.panels?.[v])return e.panels[R]||e.panels[v];if(e.variants?.[R])return e.variants[R]}return _>=.5&&e.gate?.[M?"open_away":"open"]?.[v]||M&&e.vehicle?.away?.[v]||["night","dusk"].includes(v)&&e[v]||e.image}let C,L,S,A,j=s;function T(){if(!A)return;let{info:v,photo:k,position:_}=A,z=p.clientWidth,M=p.clientHeight,q=v.wheels.front?Le(z,M):Ct(z,M);k.style.width=k.style.height=q+"px";let R={};for(let[D,[H,B]]of Object.entries(v.wheels))R[D]=[z/2+(H-.5)*q,M/2+(B-.5)*q,D==="fr"||D==="rr"];if(v.engine){let[D,H]=v.engine;R.power=[z/2+(D-.5)*q,M/2+(H-.5)*q]}_(R,z,M)}function N([v,k,_]){let{target:z,azimuth:M=45,elevation:q=35.264,span:R}=e.camera,D=M*Math.PI/180,H=q*Math.PI/180,B=Math.min(o.offsetWidth/R[0],o.offsetHeight/R[1]);v-=z[0],k-=z[1],_-=z[2];let ie=(Math.cos(D)*v-Math.sin(D)*_)*B,de=(Math.sin(H)*(Math.sin(D)*v+Math.cos(D)*_)-Math.cos(H)*k)*B,{zoom:J,cx:he,cy:se}=E;return[p.clientWidth/2+(ie-he)*J,p.clientHeight/2+(de-se)*J]}let O={zoom:1,cx:0,cy:0},E=O;function X(v,k,_=!1){L=v?[v,k]:null;let z=E;E=O;let M=p.clientWidth,q=p.clientHeight,[R,D]=v?N(v):[M/2,q/2],H=e.camera&&Math.min(o.offsetWidth/e.camera.span[0],o.offsetHeight/e.camera.span[1]),B={zoom:v?Math.max(1,Math.min(8,Math.min(M,q/(e.roofView?1.08:.8))/(k*H))):1,cx:R-M/2,cy:D-q/2},ie=performance.now(),de=!_&&!matchMedia("(prefers-reduced-motion: reduce)").matches;cancelAnimationFrame(S);let J=he=>{let se=de?1-Math.pow(1-Math.min(1,Math.max(0,(he-ie)/320)),3):1;E={};for(let pe of Object.keys(B))E[pe]=z[pe]+se*(B[pe]-z[pe]);o.style.transform=`scale(${E.zoom}) translate(${-E.cx}px,${-E.cy}px)`,C?.(),se<1&&(S=requestAnimationFrame(J))};J(ie)}function Y(){T();let v=Math.min(p.clientWidth/m.naturalWidth,p.clientHeight/m.naturalHeight);Number.isFinite(v)&&(o.style.width=v*m.naturalWidth+"px",o.style.height=v*m.naturalHeight+"px",L?X(...L,!0):C?.())}let ce=new ResizeObserver(Y);function pt(){c=!0,cancelAnimationFrame(S),ce.disconnect(),o.remove();for(let v of n.values())v.then(k=>URL.revokeObjectURL(k),()=>{});n.clear()}try{l=x(s);try{w(l,await d(l)),await m.decode()}catch(v){if(l===e.image||c)throw v;l=e.image,w(l,await d(l)),await m.decode()}for(let v of[...U(e),...Object.entries(e.overlays||{}).map(([k,_])=>({id:k,overlay:_})),{...e.gate,id:"gate"},{...e.vehicle,id:"vehicle"}]){if(v.overlay){let k=v.rgb?document.createElement("div"):h();v.rgb&&(k.className="lite-rgb",o.append(k)),k.style.opacity="0",k.classList.toggle("add",!["gate","vehicle"].includes(v.id)),a.push({overlay:k,id:v.id,name:v.overlay,rgb:v.rgb})}if(v.pin&&!e.rooms?.some(k=>k.id===v.room)){let k=document.createElement("button");k.className="pin",k.dataset.zone=v.id,k.style.left=v.pin[0]+"%",k.style.top=v.pin[1]+"%",k.title=v.name||v.id,k.setAttribute("aria-label",k.title),k.onclick=()=>t(v.id),o.append(k),r.push([k,v.id])}}Y(),p.append(o),ce.observe(p)}catch(v){throw pt(),v}return{dispose:pt,project:e.camera?N:null,latchPoint(){if(!g||!b)return;let[v,k,_]=f.has(b)?g.open:g.closed;return[v,k+u.elevation,_]},pickVehicle(v,k){if(!e.camera)return;let _=p.getBoundingClientRect(),z=v.clientX-_.left,M=v.clientY-_.top,q=1/0,R;for(let D of $(e)){let H=D.inspection?.bounds;if(!k.has(D.node)||!H||D.node===(e.base||e).vehicle?.node&&j.vehicle>=.5)continue;let[B,ie,de,J,he,se]=H,[pe,ri]=N([(B+J)/2,(ie+he)/2,(de+se)/2]),li=N([B,ie,se]),ci=N([J,he,de]),di=Math.max(6,Math.abs(li[0]-ci[0])*.48),Ze=Math.hypot(z-pe,1.35*(M-ri))/di;Ze<1&&Ze<q&&(q=Ze,R=D.node)}return R},inspect(v,k,_){A?.photo.remove(),A=null;let z=$(e).find(R=>R.node===v)?.inspection;if(!z)return!1;let M=document.createElement("img");M.className="vehicle-photo",M.draggable=!1,M.alt="",p.append(M),A={info:z,photo:M,position:k},T();let q=()=>{c||A?.photo!==M||(M.remove(),A=null,_?.())};return M.onerror=q,d(z.image).then(R=>{A?.photo===M&&(M.src=R)}).catch(q),"lite"},focus:X,listen(v,k){C=v,v(),k()},capture(){let v=document.createElement("canvas"),k=p.getBoundingClientRect(),_=o.getBoundingClientRect(),z=Math.min(1,Math.sqrt(85e4/(k.width*k.height)));v.width=k.width*z,v.height=k.height*z;let M=v.getContext("2d");M.scale(z,z);for(let q of o.querySelectorAll("img"))q.naturalWidth&&(M.globalCompositeOperation=q.classList.contains("add")?"screen":"source-over",M.globalAlpha=Number(q.style.opacity||1),M.drawImage(q,_.left-k.left,_.top-k.top,_.width,_.height));return v},update(v){j=v;let k=x(v);k!==l&&(l=k,d(k).then(_=>{!c&&k===l&&w(k,_)},()=>{!c&&l===k&&(l=e.image)})),m.style.filter=k===e.image&&v.sky!=="day"?v.sky==="night"?"brightness(.52) saturate(.74)":"sepia(.18) brightness(.82)":"none";for(let _ of a){let z=v[":rgb:"+_.id],M=_.rgb&&z===null?0:v[_.id]??0;M>0&&!_.loaded&&(_.loaded=!0,d(_.name).then(q=>{c||(_.rgb?_.overlay.style.setProperty("--mask",'url("'+q+'")'):_.overlay.src=q)},()=>{_.loaded=!1})),_.rgb&&(_.overlay.classList.toggle("rainbow",z===-1&&M>0),M>0&&z!=null&&(_.overlay.style.backgroundColor=z===-1?"#ff74b4":"#"+z.toString(16).padStart(6,"0"))),_.overlay.style.opacity=M}for(let[_,z]of r)_.disabled=v[z]==null,_.setAttribute("aria-pressed",v[z]>0)}}}var Qt=`/* Appliance overview and device close-ups. */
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
/* The dialog belongs to the HA dashboard. Only the scene follows the sun. */
.appliances,
.assist-dialog {
  color-scheme: light;
  --paper: var(--primary-background-color, #fafafa);
  --flat: var(--card-background-color, #fff);
  --pale: var(--secondary-background-color, #e5e5e5);
  --ink: var(--primary-text-color, #141414);
  --muted: var(--secondary-text-color, #5e5e5e);
  --line: var(--divider-color, #0000001f);
  --accent: var(--ha-color-primary-30, #006787);
  --on: var(--ha-color-fill-success-normal-resting, #d7eee5);
  --running: var(--ha-color-on-success-normal, #175d3a);
  --hot: var(--ha-color-fill-warning-normal-resting, #ffddbf);
  --heat: var(--ha-color-on-warning-normal, #8d3516);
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
.appliances::backdrop,
.assist-dialog::backdrop {
  background: #17252161;
  backdrop-filter: blur(3px);
}
:host([data-dark]) .appliances,
:host([data-dark]) .assist-dialog {
  color-scheme: dark;
  --paper: var(--primary-background-color, #111);
  --flat: var(--card-background-color, #1c1c1c);
  --pale: var(--secondary-background-color, #282828);
  --ink: var(--primary-text-color, #e1e1e1);
  --muted: var(--secondary-text-color, #aaa);
  --line: var(--divider-color, #e1e1e11f);
  --accent: var(--ha-color-text-link, #5ed2fa);
  --on: var(--ha-color-fill-success-normal-resting, #163d30);
  --running: var(--ha-color-on-success-normal, #a2ebc5);
  --hot: var(--ha-color-fill-warning-normal-resting, #492511);
  --heat: var(--ha-color-on-warning-normal, #ffba80);
}
@supports (color: color-mix(in srgb, black, white)) {
  /* Keep small accent labels readable even with a bright primary color. */
  :host([data-dark]) .appliances,
  :host([data-dark]) .assist-dialog,
  .assist-dialog,
  .appliances {
    --accent: color-mix(in srgb, var(--primary-color, #009ac7) 55%, var(--ink));
  }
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
.appliances button:focus-visible {
  outline-color: var(--accent);
  outline-offset: 1px;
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
@supports (color: color-mix(in srgb, black, white)) {
  .a-tabs button[aria-pressed='true'] {
    background: color-mix(in srgb, var(--accent) 14%, var(--flat));
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--accent) 32%, transparent);
  }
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
.a-item[data-machine='stove'] {
  --on: var(--hot);
  --running: var(--heat);
}
@supports (color: color-mix(in srgb, black, white)) {
  .a-item[data-state='on'] .a-art {
    background: color-mix(in srgb, var(--on) 42%, var(--pale));
  }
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
  color: var(--running);
  background: var(--on);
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
  padding: 0 13px;
}
.a-actions .a-power,
.a-request button:last-child {
  background: var(--accent);
  color: var(--paper);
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
.appliances button.a-power:hover:not(:disabled),
.appliances .a-request button:last-child:hover:not(:disabled) {
  color: var(--paper);
  background: var(--ink);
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
.has-appliances.focused
  .room-dock
  [data-appliance]:not([data-appliance='tv'], [data-appliance='soundbar'])
  .caption {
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
.has-appliances.focused
  .room-dock
  .room:has([data-appliance]:not([data-appliance='tv'], [data-appliance='soundbar'])) {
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
`;var ei=`:host {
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
  --unavailable-bg: #e5e5e5;
  --unavailable-ink: #555;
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
:host([data-dark]) ha-card,
ha-card[data-sky='night'] {
  --unavailable-bg: #484848;
  --unavailable-ink: #ddd;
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
  button:hover:not(:disabled, .latch-alert, .latch-marker, [data-power='unknown']):not(
      [aria-pressed='true']
    ):not([aria-checked='true']) {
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
.device:hover:not(:disabled, [data-power='unknown']):not([aria-pressed='true']):not(
    [aria-checked='true']
  ) {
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
.compact.focused .rooms .device[data-circuit] .caption {
  padding-inline: 3px;
  font-size: 10px;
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
.latch-marker {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 1;
  border-radius: 50%;
}
.latch-marker svg {
  width: 32px;
  height: 32px;
  fill: #e0192b;
  stroke: white;
  stroke-width: 1.7;
  filter: drop-shadow(0 2px 2px #21060b85);
}
.compact .latch-marker svg {
  width: 27px;
  height: 27px;
}
.latch-marker:is(:hover, :focus-visible) svg {
  fill: #be0017;
  transform: scale(1.1);
}
.latch-alert {
  margin: 9px auto 0;
  max-width: calc(100% - 24px);
  padding: 6px 13px;
  font-size: 13px;
  font-weight: 600;
  background: #ffeadb;
  color: #93380f;
  border: 1px solid #d062302f;
  border-radius: 12px;
  display: flex;
}
:host([data-dark]) .latch-alert[data-state='on'],
ha-card[data-sky='night'] .latch-alert[data-state='on'] {
  color: #ffe3c3;
  background: #562f21;
}
.latch-alert[data-state='on'] svg:nth-child(2),
.latch-alert[data-state='unavailable'] svg:first-child {
  display: none;
}
.latch-alert[data-state='unavailable'] {
  opacity: 1;
}
.latch-alert:not(:disabled)::after {
  content: '';
  width: 6px;
  height: 6px;
  margin: 0 3px;
  border: solid currentColor;
  border-width: 1.5px 1.5px 0 0;
  transform: rotate(45deg);
}
.latch-alert:hover:not(:disabled) {
  text-decoration: underline;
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
.latch-alert[data-state='unavailable'],
[data-appliance][data-power='unknown'],
[data-appliance][data-power='unknown'] .caption,
footer [data-appliance][data-power='unknown'] svg,
.stove-status button[data-power='unknown'] {
  background: var(--unavailable-bg);
  color: var(--unavailable-ink);
  border-color: var(--line);
  box-shadow: none;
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
.inspecting .latch-marker,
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
.room-dock {
  container-type: inline-size;
}
@container (max-width: 413px) {
  .compact .room-dock .room[data-air-group][data-many] {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    min-width: 0;
    height: auto;
    row-gap: 6px;
  }
  .compact .room-dock .room[data-air-group][data-many] .device {
    margin-inline: calc(10% - 23px);
    margin-bottom: 28px;
  }
  /* Keep power, speed and swing together on the second row. */
  .compact .room-dock .room[data-air-group][data-many] [data-air] {
    order: 1;
  }
}
.room-dock .room[data-air-group] .device {
  margin-inline: 0;
}
.compact .room-dock .room[data-air-group] {
  min-width: calc(var(--count) * 46px);
}
.compact .room-dock .room[data-air-group] .device {
  width: 46px;
  height: 46px;
}
.compact .room-dock .room[data-air-group] .caption {
  padding: 2px;
  font-size: 10px;
  max-width: 46px;
  white-space: normal;
  line-height: 1.1;
  background: transparent;
  box-shadow: none;
}
.compact .room-dock .room[data-air-group][data-many] .caption {
  max-width: 60px;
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

.desk-panel {
  width: min(324px, calc(100% - 32px));
  margin: auto;
  padding: 20px;
  border: 1px solid var(--line);
  border-radius: 22px;
  color: var(--ink);
  background: var(--paper);
  box-shadow: 0 14px 60px #0003;
}
.desk-panel::backdrop {
  background: #0c1e2866;
}
.desk-panel > button {
  float: right;
  margin: -6px -6px 0 0;
}
.desk-panel strong {
  display: block;
  font-size: 17px;
}
.desk-panel small,
.desk-panel output {
  display: block;
  color: var(--dim);
}
.desk-panel output {
  font-variant-numeric: tabular-nums;
  margin-top: 4px;
}
.desk-panel > div {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin: 16px 0;
}
.desk-panel > div button {
  min-height: 56px;
  border: 1px solid var(--line);
  border-radius: 14px;
  background: var(--panel);
  font-weight: 600;
}
.desk-panel > div button:active {
  background: var(--zen);
  color: white;
}
.device[data-appliance='soundbar'][data-power='on'] {
  background: var(--zen);
  color: white;
}

/* Keep a long row of outdoor circuits clear of the gate controls. */
.outside:not(.roof-view) .exterior-tools:has(button:nth-child(4)) {
  flex-wrap: nowrap;
  padding: 6px 5px 9px;
  overflow-x: auto;
  scrollbar-width: thin;
  overscroll-behavior-inline: contain;
}
.outside.compact:not(.roof-view) .exterior-tools:has(button:nth-child(4)) {
  max-width: calc(100% - 24px);
  left: 12px;
  right: auto;
}
.focused .device:is([data-desk], [data-appliance='soundbar']) svg {
  width: 19px;
  height: 19px;
  margin-bottom: 11px;
}
.desk-panel > div:has(+ small[hidden]) {
  margin-bottom: 0;
}
`;function I(p,e,i){return{name:p,label:e,selector:{entity:{domain:i}}}}var rt=["binary_sensor","sensor","switch","input_boolean"],ii=[I("stove","Electric stove \xB7 power status",rt),I("tv","TV \xB7 power status",[...rt,"media_player"]),I("media_player","TV \xB7 hold for details (optional)","media_player")],ti=ii.filter(p=>p.name!=="stove"),Ge=class{constructor(e,i){this.root=e,this.save=i,e.innerHTML=`<div class="device-settings">
    <label>Room<select id="device-room"></select></label>
    <fieldset id="room-light"><legend>Turn on from overview</legend></fieldset>
    <small>When the room is dark, the bulb turns on only checked lights. Leave all unchecked to focus the room. When any are on, the bulb turns off all controllable lights in this room.</small>
    <ha-form id="camera-list"></ha-form>
    <small>Select one or more cameras for this room or outdoor area. Only the camera you open will load.</small>
    <div id="pump-row" hidden>
      <ha-form id="pump-switch"></ha-form>
      <small id="pump-help">Choose a dedicated switch or input_boolean helper for this room. Room lights never change the pump.</small>
      <small id="pump-error" role="alert" hidden>Choose a different entity. This one is already assigned.</small>
    </div>
    <div id="strip-options" hidden>
      <ha-form id="strip-loop"></ha-form>
      <small>Choose the RGB light under Home. Active effects cycle through the rainbow. Select a separate mode entity only if the light has no effect attribute.</small>
    </div>
    <ha-form id="appliances"></ha-form>
    <small id="desk-error" hidden role="alert">Choose a distinct button for each desk action.</small>
    <small id="air-error" hidden role="alert">Use different entities for fan power, swing and purifier. Check that they are not assigned elsewhere.</small>
    <small id="air-help" hidden>Swing follows the tower fan\u2019s oscillation setting by default. If it has its own switch, select that switch too.</small>
    <div id="fan-speed-row" hidden>
      <label>Fan speed cycle (%)
        <input id="fan-speeds" type="text" autocomplete="off" aria-describedby="fan-speed-help fan-speed-error">
      </label>
      <small>Enter at least two percentages separated by commas, in tap order. Clear to use the default speeds.</small>
      <small id="fan-speed-help"></small>
      <small id="fan-speed-error" role="alert" hidden></small>
    </div>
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
  </div>`,this.el=t=>e.querySelector(t),this.room=this.el("#device-room"),this.car=this.el("#device-car"),this.light=this.el("#room-light"),this.room.onchange=this.car.onchange=()=>this.update(this.raw),this.light.onchange=t=>{let s=[...this.light.querySelectorAll("input:checked")].map(n=>n.value),o=t.target.value;this.change("room_lights",this.room.value,s.length>1?s:s[0]),Array.from(this.light.querySelectorAll("input")).find(n=>n.value===o)?.focus({preventScroll:!0})},this.name=this.el("#vehicle-name"),this.speeds=this.el("#fan-speeds"),this.speeds.onchange=()=>{let t=this.speeds.value.trim(),s=t.split(",").map(n=>/^\d+%?$/.test(n.trim())?parseInt(n,10):NaN),o=this.el("#fan-speed-error");if(t&&(!mt(s)||ue(this.fanState()?.attributes,s).speeds.length<2)){this.speeds.setAttribute("aria-invalid","true"),o.textContent="Use distinct whole numbers from 1 to 100 that give at least two fan speeds. The previous cycle is unchanged.",o.hidden=!1;return}this.change("fan_speeds",this.room.value,t?s:null)},this.speeds.onkeydown=t=>{t.key==="Enter"&&(t.preventDefault(),this.speeds.blur())},this.name.onchange=()=>this.change("vehicle_names",this.car.value,this.name.value.trim()),this.name.onkeydown=t=>{t.key==="Enter"&&(t.preventDefault(),this.name.blur())},this.cameras=this.el("#camera-list"),this.cameras.schema=[{name:"feeds",label:"Cameras",selector:{entity:{domain:"camera",multiple:!0}}}],this.cameras.computeLabel=t=>t.label,this.cameras.addEventListener("value-changed",t=>{t.stopPropagation();let s=[...new Set(t.detail.value.feeds||[])];this.change("cameras",this.room.value,s.length?s:null)}),this.loop=this.el("#strip-loop"),this.loop.schema=[],this.loop.computeLabel=t=>t.label,this.loop.addEventListener("value-changed",t=>{if(t.stopPropagation(),this.el("#strip-options").hidden)return;let s={...this.raw.light_modes};for(let[n,a]of this.rgbZones.entries()){let r=this.loop.schema[n].name,l=t.detail.value[r];l?s[a.id]=l:delete s[a.id]}let o={...this.raw,light_modes:s};if(Object.entries(o.devices||{}).some(([n,a])=>Qe(o,n,a))){this.update(this.raw),this.el("#air-error").hidden=!1;return}Object.keys(s).length||delete o.light_modes,this.save(o)}),this.pump=this.el("#pump-switch"),this.pump.schema=[I("water_pump","Water pump \xB7 switch or toggle helper",xt)],this.pump.computeLabel=t=>t.label,this.pump.addEventListener("value-changed",t=>{if(t.stopPropagation(),this.el("#pump-row").hidden)return;let s=this.room.value,o=t.detail.value?.water_pump,n={...this.raw.devices?.[s]};if(kt(this.raw,s,o)){this.el("#pump-error").hidden=!1,this.pump.data={water_pump:n.water_pump};return}this.el("#pump-error").hidden=!0,o?n.water_pump=o:delete n.water_pump,this.change("devices",s,Object.keys(n).length?n:null)}),this.el("#appliances").schema=ti,this.el("#tyres").schema=[],this.el("#vehicle-sensors").schema=[];for(let[t,s,o]of[["appliances","devices",this.room],["tyres","tyres",this.car],["vehicle-sensors","vehicle_sensors",this.car]]){let n=this.el("#"+t);n.computeLabel=a=>a.label,n.addEventListener("value-changed",a=>{a.stopPropagation();let r=Object.fromEntries(n.schema.map(({name:l})=>[l,a.detail.value[l]]).filter(([,l])=>l));if(s==="devices")for(let[l,c]of Object.entries(this.raw.devices?.[o.value]||{}))n.schema.some(d=>d.name===l)||(r[l]=c);if(s==="devices"){let l=Object.keys(Ke).map(c=>r[c]).filter(Boolean);if(new Set(l).size!==l.length){this.update(this.raw),this.el("#desk-error").hidden=!1;return}}if(s==="devices"&&Qe(this.raw,o.value,r)){this.update(this.raw),this.el("#air-error").hidden=!1;return}this.change(s,o.value,Object.keys(r).length?r:null)})}}change(e,i,t){if(!i)return;let s={...this.raw},o={...s[e]};t?o[i]=t:delete o[i],Object.keys(o).length?s[e]=o:delete s[e],this.save(s)}set hass(e){this.ha=e;for(let i of this.root.querySelectorAll("ha-form"))i.hass=e;this.speedHelp()}fanState(){let e=this.raw?.devices?.[this.room.value]?.tower_fan;return this.ha?.states?.[e]}speedHelp(){if(this.el("#fan-speed-row").hidden)return;let e=this.room.value,i=this.fanState(),t=this.raw.fan_speeds?.[e],{speeds:s}=ue(i?.attributes,t);this.speeds.placeholder=ue(i?.attributes).speeds.join(", "),this.el("#fan-speed-help").textContent=i&&!Se(i)?"This fan is not reporting percentage control.":s.length<2?"These values resolve to one speed. Choose a wider range.":"Tap Speed to cycle through "+s.map(o=>o+"%").join(" \u2192 ")+" and repeat."}open(e,i){this.home=e,this.stoveRooms=ze(e),this.fleet=e.floors.flatMap($);let t=this.room.value,s=this.car.value;this.room.replaceChildren(),this.car.replaceChildren();for(let o of e.floors){for(let n of o.rooms)this.room.add(new Option((o.name||o.id)+" \xB7 "+(n.name||n.id),n.id,!1,t===n.id));for(let n of $(o))this.car.add(new Option(ne(n),n.node,!1,s===n.node))}for(let o of[this.car,this.room])o.closest(".device-settings").hidden=!o.options.length;this.update(i)}update(e){this.raw=e;let i=this.room.value;this.cameras.data={feeds:[...e.cameras?.[i]||[]]};let t=this.stoveRooms.has(i),s=this.el("#appliances"),o=this.home.floors.flatMap(u=>u.rooms).find(u=>u.id===i);this.el("#pump-row").hidden=o?.water_pump!==!0,this.el("#pump-error").hidden=!0,this.pump.data={water_pump:e.devices?.[i]?.water_pump};let n=["washer","dishwasher"].filter(u=>o?.fixtures?.[u]);this.el("#desk-error").hidden=!0,this.el("#air-help").hidden=!o?.air_devices?.tower,this.el("#fan-speed-row").hidden=!o?.air_devices?.tower||!e.devices?.[i]?.tower_fan?.startsWith("fan."),this.speeds.value=e.fan_speeds?.[i]?.join(", ")||"",this.speeds.removeAttribute("aria-invalid"),this.el("#fan-speed-error").hidden=!0,this.speedHelp(),this.el("#air-error").hidden=!0,this.rgbZones=this.home.floors.flatMap(u=>U(u).filter(g=>g.room===i&&g.rgb&&!g.color_temp)),this.el("#strip-options").hidden=!this.rgbZones.length,this.loop.schema=this.rgbZones.map((u,g)=>I(g?"mode_"+g:"mode",(u.name||u.id)+" \xB7 rainbow mode (optional)",["switch","binary_sensor","input_boolean"])),this.loop.data=Object.fromEntries(this.rgbZones.map((u,g)=>[this.loop.schema[g].name,e.light_modes?.[u.id]])),s.schema=[...o?.air_devices?.tower?[I("tower_fan","Tower fan \xB7 power and speed",["fan","switch"]),I("tower_swing","Swing \xB7 separate switch (optional)","switch")]:[],...o?.air_devices?.purifier?[I("purifier","Air purifier \xB7 power",["fan","switch"])]:[],...o?.fixtures?.soundbar?[I("soundbar","Soundbar \xB7 media controls","media_player")]:[],...o?.fixtures?.desk?[...Object.entries(Ke).map(([u,g])=>I(u,"Desk \xB7 "+g+(["desk_sit","desk_stand"].includes(u)?" preset":""),["button","input_button"])),I("desk_height","Desk \xB7 height feedback (optional)","sensor")]:[],...n.flatMap(u=>{let g=u==="washer"?"Washing machine":"Dishwasher";return[I(u,g+" \xB7 power switch or status",rt),I(u+"_cycle",g+" \xB7 cycle phase (optional)","sensor"),I(u+"_remaining",g+" \xB7 remaining duration (optional)","sensor")]}),...(t?ii:ti).map(u=>u.name==="stove"&&o?.hob_layout==="induction_3"?{...u,label:"Induction hob \xB7 power status"}:u)],this.el("#machine-help").hidden=!n.length,this.el("#stove-help").hidden=!t;let a={...e.devices?.[i]};delete a.water_pump,t||delete a.stove,s.data=a;let r=this.fleet.find(u=>u.node===this.car.value);if(r){for(let[f,b]of this.fleet.entries()){let w=ne(b),x=ne(b,e);this.car.options[f].textContent=x===w?w:x+" \xB7 "+w}this.name.placeholder=ne(r),this.name.value=e.vehicle_names?.[r.node]||"";let u=G(r),g=this.el("#tyres");this.slots!==u&&(g.schema=Object.entries(u).map(([f,b])=>I(f,u===ee?b+" tyre":f.toUpperCase()+" \xB7 "+b,"sensor")),this.el("#vehicle-sensors").schema=Object.entries(u===ee?Me:Ae).map(([f,b])=>I(f,{coolant:"Water temperature",intake:"Intake air temperature",rpm:"Engine speed (rpm)",speed:"Current speed (km/h)",battery:"Battery (%)",range:"Remaining range (km)",throttle:"Throttle (%)"}[f]||b,"sensor")),this.slots=u),this.el("#vehicle-sensors").data={...e.vehicle_sensors?.[r.node]},g.data={...e.tyres?.[r.node]}}let l=this.home.floors.flatMap(u=>U(u).filter(g=>g.room===i)),c=new Set(l.map(u=>e.entities?.[u.id]).filter(Boolean)),d=(e.controls||[]).filter(u=>u.rooms.includes(i)),h=[e.room_lights?.[i]].flat();this.light.querySelectorAll("label").forEach(u=>u.remove());let m=(u,g)=>{let f=document.createElement("label"),b=document.createElement("input");b.type="checkbox",b.value=u,b.checked=h.includes(u),f.append(b,g),this.light.append(f)};for(let u of l){let g=e.entities?.[u.id],f=d.find(b=>b.entity===g)?.action;(!f||f==="toggle")&&m(u.id,(u.name||u.id)+(g?"":" (preview)"))}for(let u of d)u.entity.startsWith("light.")&&!c.has(u.entity)&&(!u.action||u.action==="toggle")&&m(u.entity,u.name||u.entity);this.light.hidden=!this.light.querySelector("input"),this.light.nextElementSibling.hidden=this.light.hidden}};var $e=class{constructor(e){this.send=e,this.root=document.createElement("details"),this.root.id="opening",this.root.hidden=!0,this.root.innerHTML=`
      <summary>Opening view <span></span></summary>
      <label>Default for everyone<select id="default-floor"></select></label>
      <strong>By user</strong>
      <small>Pick a starting view for each account. Everyone can still switch views.</small>
      <div id="user-floors"></div>
      <small class="account-status" role="status"></small>`,this.shared=this.root.querySelector("#default-floor"),this.list=this.root.querySelector("#user-floors"),this.status=this.root.querySelector(".account-status"),this.root.ontoggle=()=>{this.root.open&&this.loadUsers()},this.root.onchange=({target:i})=>{let t={...this.raw},s=i.dataset.user;if(s){let o={...t.user_floors};i.value?o[s]=i.value:delete o[s],Object.keys(o).length?t.user_floors=o:delete t.user_floors}else i.value?t.default_floor=i.value:delete t.default_floor;this.send(t)}}reset(){this.root.hidden=!0,this.root.open=!1,this.views=this.users=null,this.list.replaceChildren(),this.status.textContent=""}set hass(e){let i=this.ha?.user?.id!==e.user?.id||this.ha?.user?.is_admin!==e.user?.is_admin;this.ha=e,i&&(this.users=null,this.list.replaceChildren(),this.root.open&&this.loadUsers())}open(e){this.views=qe(e),this.first=e.floors[0],this.root.hidden=!1,this.render()}setConfig(e){this.raw=e,this.views&&this.render()}async loadUsers(){if(this.users||!this.views)return;let e=this.users=new Map,i=this.ha.user;if(i?.id&&e.set(i.id,(i.name||"Current user")+" (you)"),this.status.textContent="",i?.is_admin&&this.ha.callWS){this.status.textContent="Loading accounts\u2026";try{let t=await this.ha.callWS({type:"config/auth/list"});if(this.users!==e)return;this.status.textContent="";let s=t.filter(o=>o.is_active&&!o.system_generated);for(let o of s){if(o.id===i.id)continue;let n=o.name||o.username||o.id,a=s.some(r=>r.id!==o.id&&r.name===n);e.set(o.id,a?n+" \xB7 "+(o.username||o.id.slice(0,8)):n)}}catch{if(this.users!==e)return;this.status.textContent="Could not load other accounts. You can still edit the saved choices."}}else this.status.textContent="Open the editor as an administrator to list all accounts.";this.render()}render(){let e=this.raw.default_floor,i=this.raw.user_floors||{},t=this.views.find(l=>l.id===e)||this.first,s=t.name||t.id,o=Object.keys(i).length;this.root.querySelector("summary span").textContent=s+(o?" \xB7 "+o+(o===1?" override":" overrides"):"");let n=(l,c,d)=>{l.replaceChildren(new Option(d,""));for(let h of this.views)l.add(new Option(h.name||h.id,h.id));c&&!this.views.some(h=>h.id===c)&&l.add(new Option("Unavailable \xB7 "+c,c)),l.value=c||""};if(n(this.shared,e,"Automatic \xB7 "+(this.first.name||this.first.id)),!this.users)return;let a=new Map(this.users);for(let l of Object.keys(i))a.has(l)||a.set(l,"Saved ID \xB7 "+l);let r=new Map([...this.list.querySelectorAll("select")].map(l=>[l.dataset.user,l]));for(let[l,c]of r)a.has(l)||c.parentElement.remove();for(let[l,c]of a){let d=r.get(l);if(d)d.parentElement.firstChild.textContent=c;else{let h=document.createElement("label");d=document.createElement("select"),d.dataset.user=l,h.append(c,d),this.list.append(h)}n(d,i[l],"Use default \xB7 "+s)}}};var Ci={toggle:"Toggle",climate:"Climate controls","more-info":"Home Assistant details",press:"Press",activate:"Activate scene",none:"Display only"},Xe=class{constructor(e,i){this.root=e,this.save=i,e.innerHTML=`<p>Choose an entity and the rooms where it should appear. Select multiple rooms for a shared air conditioner. Light circuits linked on Home already have a button.</p>
      <div class="assignments"></div>
      <div class="room-edit">
      <ha-form></ha-form>
      <label>Tap action<select disabled></select></label>
      <label>Button name<input placeholder="Entity name"></label>
      <fieldset><legend>Show in</legend></fieldset>
      <div class="actions"><button class="add-device" disabled>Add button</button><button class="clear-device">Clear</button></div>
      </div>`,this.el=t=>e.querySelector(t),this.form=this.el("ha-form"),this.form.schema=[{name:"entity",required:!0,selector:{entity:{}}}],this.form.computeLabel=()=>"Entity",this.form.addEventListener("value-changed",t=>{t.stopPropagation(),this.choose(t.detail.value.entity)}),this.add=this.el(".add-device"),this.add.onclick=()=>{let t=this.el("select").value,s=this.el("input").value.trim(),o=[...this.controls],n={entity:this.entity,rooms:this.selected(),action:t,...s?{name:s}:{}};o.splice(this.index??o.length,this.index==null?0:1,n),this.save(o),this.edit()},this.el(".clear-device").onclick=()=>this.edit(),this.el("fieldset").onchange=()=>this.check()}set hass(e){this.form.hass=e}choose(e,i){this.entity=e;let t=this.el("select");if(t.replaceChildren(),t.disabled=!e,e){for(let s of je(e))t.add(new Option(Ci[s],s));i&&(t.value=i)}this.check()}selected(){return[...this.root.querySelectorAll("input:checked")].map(e=>e.value)}check(){let e=this.selected(),i=this.controls?.some((t,s)=>s!==this.index&&t.entity===this.entity&&t.rooms.some(o=>e.includes(o)));this.add.disabled=!this.entity||!e.length||i,this.add.textContent=i?"Already in room":this.index==null?"Add button":"Save button"}edit(e){this.index=e;let i=this.controls[e];this.form.data=i?{entity:i.entity}:{},this.el("input").value=i?.name||"";for(let t of this.root.querySelectorAll("input[type=checkbox]"))t.checked=i?.rooms.includes(t.value)||!1;this.choose(i?.entity,i?.action)}open(e,i){let t=this.el("fieldset");t.querySelectorAll("label").forEach(s=>s.remove()),this.names=new Map;for(let s of e.floors)for(let o of s.rooms){let n=document.createElement("label"),a=document.createElement("input");a.type="checkbox",a.value=o.id,this.names.set(o.id,o.name||o.id),n.append(a,(s.name||s.id)+" \xB7 "+(o.name||o.id)),t.append(n)}this.update(i),this.edit()}update(e){this.controls=e.controls||[];let i=this.el(".assignments");i.replaceChildren(),this.controls.forEach((t,s)=>{let o=document.createElement("div"),n=document.createElement("button");n.textContent=(t.name||t.entity)+" \xB7 "+t.rooms.map(r=>this.names.get(r)||r).join(", "),n.onclick=()=>this.edit(s);let a=document.createElement("button");a.textContent="Remove",a.onclick=()=>{this.save(this.controls.filter((r,l)=>l!==s)),this.edit()},o.append(n,a),i.append(o)})}};var _i=`
  <div class="line">
    <label>Floor<select id="floor"></select></label>
    <label>Mapping<select id="mapping"></select></label>
    <button id="add" title="New mapping" aria-label="New mapping">${P("plus")}</button>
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
        <button id="load">${P("house")}<span>Show model</span></button>
        <select id="direction" aria-label="Preview direction"><option value="forward">Forward</option><option value="return">Return</option></select>
      </div>
      <div class="timeline">
        <button id="play" aria-label="Play preview">${P("play")}</button>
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
      <label hidden><input type="checkbox" id="gate-contact-invert">On means closed</label>
      <ha-form id="gate-relay"></ha-form>
      <ha-form id="gate-unlock" hidden></ha-form>
      <small id="gate-help"></small>
      <ha-form id="gate-latch" hidden></ha-form>
      <small id="latch-help" hidden></small>
      <label>Sensor timeout (seconds)<input type="number" min="3" max="180" step="1" placeholder="15" id="gate-timeout"></label>
      <small id="timeout-help" hidden></small>
      <label><input type="checkbox" id="gate-invert">100% means closed</label>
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
  <p id="feedback" role="status"></p>`;function be(p,e,i){p.replaceChildren(...e.map(([t,s])=>new Option(s,t))),p.value=i}function Si(p){let e=1;for(;p.some(i=>i.id==="motion"+e);)e++;return"motion"+e}var Ye=class{constructor(e,i){this.root=e,this.commit=i,e.innerHTML=_i;let t=this.el=s=>e.querySelector("#"+s);be(t("mode"),Object.entries(Tt),"binary"),be(t("speed"),Et.map(s=>[s,s+"\xD7"]),1),t("floor").onchange=()=>this.changeFloor(t("floor").value),t("mapping").onchange=()=>this.edit(t("mapping").value),t("add").onclick=()=>this.edit(""),t("save").onclick=()=>this.save(),t("delete").onclick=()=>this.remove(),t("discard").onclick=()=>this.edit(this.original?.id||this.onFloor()[0]?.id),t("clip").onchange=()=>{t("reverse").value="",this.resetPreview(),this.changed()},t("reverse").onchange=()=>{t("direction").value=t("reverse").value?"return":"forward",this.resetPreview(!1),this.changed()},t("direction").onchange=()=>this.resetPreview(!1),t("role").onchange=()=>{!this.original&&!this.triggerChosen&&(t("mode").value={gate:"position",vehicle:"presence",custom:"binary"}[t("role").value]),this.changed()},t("mode").onchange=()=>{this.triggerChosen=!0,t("mode").value==="loop"&&this.resetPreview(),this.changed()};for(let s of["speed","sync","control","gate-invert","gate-contact-invert","gate-smooth"])t(s).onchange=()=>this.changed();for(let s of["label","state"])t(s).oninput=()=>this.changed();t("replace").onchange=()=>this.validate(),t("load").onclick=()=>this.view?this.closeModel():this.loadModel(),t("play").onclick=()=>this.play(),t("position").oninput=()=>{this.pause(),this.view||this.loadModel(),this.seek()},this.makePicker()}makePicker(){this.picker=document.createElement("ha-form"),this.picker.schema=[{name:"entity",selector:{entity:{}}}],this.picker.computeLabel=()=>"Home Assistant entity",this.picker.addEventListener("value-changed",e=>{e.stopPropagation(),this.setEntity(e.detail.value.entity)}),this.el("entity").append(this.picker),this.command=this.el("gate-relay"),this.command.schema=[{name:"gate_switch",selector:{entity:{domain:"switch"}}}],this.command.computeLabel=()=>"Gate toggle switch (optional)",this.command.addEventListener("value-changed",e=>{e.stopPropagation(),this.switchID=e.detail.value.gate_switch||"",this.command.data=this.switchID?{gate_switch:this.switchID}:{},this.changed()}),this.unlock=this.el("gate-unlock"),this.unlock.schema=[{name:"gate_lock",selector:{entity:{domain:"lock"}}}],this.unlock.computeLabel=()=>"Door lock \xB7 unlock only (optional)",this.unlock.addEventListener("value-changed",e=>{e.stopPropagation(),this.lockID=e.detail.value.gate_lock||"",this.unlock.data=this.lockID?{gate_lock:this.lockID}:{},this.changed()}),this.latch=this.el("gate-latch"),this.latch.schema=[{name:"gate_latch_problem",selector:{entity:{domain:"binary_sensor"}}}],this.latch.computeLabel=()=>"Gate latch problem (optional)",this.latch.addEventListener("value-changed",e=>{e.stopPropagation(),this.setLatch(e.detail.value.gate_latch_problem),this.changed()});for(let e of["gate-timeout","gate-open","gate-close"])this.el(e).oninput=()=>this.changed()}set hass(e){this.ha=e,this.picker.hass=e,this.command.hass=e,this.unlock.hass=e,this.latch.hass=e,this.opened&&!this.el("fields").hidden&&this.liveLabel()}setLatch(e){this.latchID=e||"",this.latch.data=e?{gate_latch_problem:e}:{}}setEntity(e){this.entity=e||"",this.picker.data=this.entity?{entity:this.entity}:{},this.el("control").checked=!1,this.changed()}open(e,i){this.close(),this.opened=!0,this.home=e,this.cfg=i,this.el("feedback").textContent="",this.el("floor").disabled=this.el("add").disabled=this.el("mapping").disabled=!0;try{if(this.rules=Ot(e,i),i.animations===void 0&&i.gate_timeout==null)for(let s of this.rules)delete s.gate_timeout}catch(s){this.el("summary").textContent=s.message+" Check the animations list in the card YAML.";return}this.el("floor").disabled=!1;let t=e.floors.find(s=>s.id===i.default_floor)?.id||e.floors[0].id;be(this.el("floor"),e.floors.map(s=>[s.id,s.name||s.id]),t),this.changeFloor(t)}close(){this.opened=!1,this.request?.abort(),this.closeModel(),this.el("fields").hidden=!0}onFloor(){return this.rules.filter(e=>e.floor===this.floor.id)}async changeFloor(e){let i=this.el;this.request?.abort(),this.closeModel();let t=this.request=new AbortController;if(this.floor=this.home.floors.find(s=>s.id===e),this.clips=[],i("feedback").textContent="",i("mapping").replaceChildren(),i("fields").hidden=!0,i("add").disabled=i("mapping").disabled=!0,i("summary").textContent="Reading animation names\u2026",!this.floor.model){i("summary").textContent="This floor only has an image. Choose a floor with a GLB.";return}try{let s=await this.ha.callApiRaw("GET",`zen_baan/${this.cfg.house}/${this.floor.model}/clips`,void 0,void 0,t.signal);if(!s.ok)throw Error("Clip discovery failed");let o=await s.json();if(t.signal.aborted)return;if(this.clips=o,!o.length){i("summary").textContent="No animation clips in this floor\u2019s model.";return}i("summary").textContent=o.length+" clip"+(o.length===1?"":"s")+" in "+this.floor.model,i("add").disabled=!1,this.edit(this.onFloor()[0]?.id)}catch{t.signal.aborted||(i("summary").textContent="Could not read clips. Check the model and restart Home Assistant after upgrading Zen Baan.")}}edit(e){let i=this.el,t=this.onFloor(),s=this.original=t.find(r=>r.id===e),o=s||{name:"",clip:this.clips[0].name,mode:"binary",speed:1,sync:!0};this.customId=s&&!["gate","vehicle"].includes(e)?e:Si(this.rules),i("fields").hidden=!1,i("feedback").textContent="";let n=t.map(r=>[r.id,Te(this.floor,r,this.cfg)||r.name||r.id]);s||n.push(["","New mapping"]),be(i("mapping"),n,s?.id||""),i("mapping").disabled=!t.length,i("label").value=o.name||"",i("role").value=["gate","vehicle"].includes(e)?e:"custom",this.triggerChosen=!1,i("mode").value=o.mode,i("state").value=o.on_state||"",i("speed").value=o.speed,i("sync").checked=o.sync,i("control").checked=!!o.control;let a=this.clips.map(r=>[r.name,r.name+" \xB7 "+Number(r.duration.toFixed(2))+"s"]);be(i("clip"),a,o.clip),be(i("reverse"),[["","Play backward"],...a],o.reverse_clip||""),this.switchID=o.gate_switch||"",this.command.data=this.switchID?{gate_switch:this.switchID}:{},this.lockID=o.gate_lock||"",this.unlock.data=this.lockID?{gate_lock:this.lockID}:{},this.setLatch(o.gate_latch_problem),i("gate-contact-invert").checked=!!o.on_means_closed,i("gate-invert").checked=!!o.invert_position,i("gate-timeout").value=o.gate_timeout??"",i("gate-open").value=o.gate_open_seconds??"",i("gate-close").value=o.gate_close_seconds??"",i("gate-smooth").checked=o.gate_smoothing!==!1,this.entity=o.entity||"",this.picker.data=this.entity?{entity:this.entity}:{},i("delete").hidden=!s,this.deleting=!1,i("delete").textContent="Remove",i("replace").checked=!1,this.resetPreview(),this.validate(),this.refreshControls()}travelSettings(){let e=this.el;if(e("role").value!=="gate"||!["position","binary"].includes(e("mode").value))return{};let i={};return e("gate-open").value&&(i.gate_open_seconds=Number(e("gate-open").value)),e("gate-close").value&&(i.gate_close_seconds=Number(e("gate-close").value)),e("gate-smooth").checked||(i.gate_smoothing=!1),i}smoothGate(){let e=this.el;return Oe({id:e("role").value,mode:e("mode").value,sync:e("sync").checked,entity:this.entity})}draft(){let e=this.el,i=e("role").value,t=e("mode").value;return Nt({id:i==="custom"?this.customId:i,floor:this.floor.id,name:e("label").value.trim()||e("clip").value,clip:e("clip").value,...e("reverse").value&&t!=="loop"?{reverse_clip:e("reverse").value}:{},...t==="match"?{on_state:e("state").value.trim()}:{},...this.entity?{entity:this.entity}:{},mode:t,speed:Number(e("speed").value),sync:e("sync").checked,control:e("control").checked,...this.travelSettings(),...i==="gate"&&this.entity.startsWith("sensor.")&&e("gate-invert").checked?{invert_position:!0}:{},...i==="gate"&&this.entity.startsWith("binary_sensor.")&&["binary","position"].includes(t)&&e("gate-contact-invert").checked?{on_means_closed:!0}:{},...i==="gate"&&this.latchID&&e("sync").checked?{gate_latch_problem:this.latchID}:{},...i==="gate"&&(this.switchID||this.lockID)&&e("sync").checked?{...this.switchID?{gate_switch:this.switchID}:{},...this.lockID?{gate_lock:this.lockID}:{},...e("gate-timeout").value?{gate_timeout:Number(e("gate-timeout").value)}:{}}:{}})}changed(){this.deleting=!1,this.el("delete").textContent="Remove",this.el("replace").checked=!1,this.el("feedback").textContent="Apply this mapping before switching or saving the card.",this.refreshControls(),this.validate()}refreshControls(){let e=this.el,i=e("role").value==="gate",t=i?"Gate position sensor":e("mode").value==="presence"?"Presence entity":"Home Assistant entity";this.pickerLabel!==t&&(this.pickerLabel=t,this.picker.computeLabel=()=>t),e("control").parentElement.hidden=i&&/^(binary_sensor|sensor)\./.test(this.entity),e("gate-invert").parentElement.hidden=!this.entity.startsWith("sensor.")||!["binary","position"].includes(e("mode").value),i&&this.entity.startsWith("sensor.")&&e("mode").value==="binary"&&(e("mode").value="position"),e("gate-travel").hidden=!i||!["binary","position"].includes(e("mode").value);let s=this.entity.startsWith("binary_sensor.")&&!e("gate-travel").hidden;e("gate-contact-invert").parentElement.hidden=!s,this.command.hidden=!!this.lockID,this.unlock.hidden=!this.lockID&&(!s||!!this.switchID),this.latch.hidden=e("latch-help").hidden=!this.latchID&&(!this.entity||e("gate-travel").hidden),e("gate-help").textContent=this.lockID?"Only the sensor moves the door. Confirm to unlock once. Close and lock by hand.":this.switchID?"Confirm to send one toggle. Clear the switch to change the action.":s?"On normally means open. Choose a switch or an unlock-only lock. Leave both empty for read-only status.":"Use a 0\u2013100% sensor for position or a binary sensor for open and closed. Unlock only requires a binary sensor.";let o=this.travelSettings();e("speed").disabled=!!o.gate_open_seconds,e("gate-close").placeholder=o.gate_open_seconds?"Same as opening":"Clip speed";let n=this.smoothGate();e("gate-smooth").parentElement.hidden=!n,e("gate-smooth-help").hidden=!n||!e("gate-smooth").checked;let a=Ne(o);e("gate-timeout").placeholder=String(a);let r=Number(e("gate-timeout").value)||a;e("gate-timeout").parentElement.hidden=n,e("timeout-help").hidden=n||!(this.switchID||this.lockID),e("timeout-help").textContent=r<=Math.max(o.gate_open_seconds||0,o.gate_close_seconds||0)?"This timeout may expire before the gate arrives. Allow at least "+a+" seconds.":"Leave blank for automatic timing ("+a+" s).",e("gate-command").hidden=!i||!e("sync").checked,e("gate-timeout").disabled=n||!(this.switchID||this.lockID),e("presence-help").hidden=e("mode").value!=="presence",e("match").hidden=e("mode").value!=="match",e("reverse").disabled=e("mode").value==="loop",e("direction").disabled=e("mode").value==="loop",e("direction").disabled&&(e("direction").value="forward"),e("control").disabled=!e("sync").checked||!jt(this.entity),e("control").disabled&&(e("control").checked=!1);let l=this.cfg.quality==="lite"||!window.WebGL2RenderingContext;for(let c of["play","load","position"])e(c).disabled=l;l&&(e("hint").textContent="3D preview needs a WebGL 2 device and a non-Lite quality setting. Mappings still work here."),this.liveLabel()}liveLabel(){let e=this.el,i=oe(this.ha,this.latchID),t=i?ae[i]||"No latch problem reported":"Use a separate sensor that turns on when the latch fails to engage. The alert appears on every floor.";e("latch-help").textContent!==t&&(e("latch-help").textContent=t);let s="Preview only. Link an entity to follow its state.";if(this.entity&&!e("sync").checked&&(s="Preview only. Synchronization is off."),this.entity&&e("sync").checked){let o=null;try{o=K(this.draft(),this.ha.states[this.entity])}catch{}e("role").value==="gate"&&this.lockID?s="Door \xB7 "+ve({id:"gate"},o)+" \xB7 Lock \xB7 "+(this.ha.states[this.lockID]?.state||"unknown"):s=(o==null?"No position available":"Current position "+Math.round(o*100)+"%")+" \xB7 "+(e("control").checked?"Tap the dashboard status to open Home Assistant controls.":"Read only")}e("role").value==="gate"&&this.switchID&&e("sync").checked&&(s=this.smoothGate()?"Confirm to send one toggle. The gate follows the position sensor, including partial stops.":"Confirm to send one toggle. The sensor confirms the position."),e("explain").textContent!==s&&(e("explain").textContent=s)}validate(){let e=this.el,i="",t=!1,s;try{let o=this.draft();Pt(this.clips,o);let n=this.rules.filter(l=>l!==this.original),a=Dt(this.clips,o,n),r=n.find(l=>l.id===o.id);if(r&&a.push(r),t=a.length>0,t&&(i="Shared animation or role with "+a.map(l=>l.name||l.id).join(", ")+"."),!t||e("replace").checked){let l=this.rules.filter(c=>!a.includes(c)).map(c=>c===this.original?o:c);this.original||l.push(o),s={rule:o,rules:l}}}catch(o){i=o.message}return e("warning").hidden=!i,e("warning").textContent=i,e("confirm").hidden=!t,e("save").disabled=!s,s}save(){let e=this.validate();e&&(this.rules=e.rules,this.commit(this.rules),this.edit(e.rule.id),this.el("feedback").textContent="Applied. Save the dashboard card to keep this mapping.")}remove(){if(!this.deleting){this.deleting=!0,this.el("delete").textContent="Confirm removal";return}this.rules=this.rules.filter(e=>e!==this.original),this.commit(this.rules),this.edit(this.onFloor()[0]?.id),this.el("feedback").textContent="Mapping removed. Save the card to keep this change."}closeModel(){this.pause(),this.job?.abort(),this.job=null,this.view?.dispose(),this.view=null,this.el("canvas").replaceChildren(),this.el("canvas").hidden=!0,this.el("load").querySelector("span").textContent="Show model",this.el("hint").textContent="Preview is local. No device commands are sent."}async loadModel(){if(this.el("load").disabled)return;if(this.job)return this.pending;let e=this.job=new AbortController,i=this.el;return i("canvas").hidden=!1,i("hint").textContent="Loading local model\u2026",this.pending=(async()=>{try{let{scene:t}=await import("./scene-37P4WJOY.js");if(e.signal.aborted)return;let s=new Set(this.clips.flatMap(n=>n.nodes.map(a=>a.index))),o=await t(i("canvas"),{...this.floor,bindings:[],pickable:s},null,n=>Z(this.ha,this.cfg.house,n,e.signal),"balanced",0,()=>{e.signal.aborted||this.closeModel()},null,n=>this.pick(n));if(e.signal.aborted){o.dispose();return}this.view=o,i("load").querySelector("span").textContent="Hide model",i("hint").textContent="Tap an animated object to select its clip. Drag to orbit.",this.seek()}catch{if(e.signal.aborted)return;this.closeModel(),i("hint").textContent="3D preview unavailable. Try a WebGL 2 browser."}})(),this.pending}pick(e){let i=this.clips.filter(o=>o.nodes.some(n=>n.index===e)).sort((o,n)=>o.nodes.length-n.nodes.length);if(!i.length){this.el("hint").textContent="No animated object at that point.";return}let t=this.onFloor().find(o=>i.some(n=>n.name===o.clip));t&&t===this.original?this.resetPreview():t?this.edit(t.id):(this.edit(""),this.el("clip").value=i[0].name,this.el("clip").onchange());let s=i[0].nodes.find(o=>o.index===e).name;this.el("hint").textContent=s+" \xB7 "+i.map(o=>o.name).join(", ")}sample(){let e=this.el,i=e("direction").value==="return",t=i&&e("reverse").value,s=this.clips?.find(n=>n.name===(t||e("clip").value)),o=Number(e("position").value)/1e3;return{clip:s,t:o,fraction:i&&!t?1-o:o}}seek(){let{clip:e,t:i,fraction:t}=this.sample();if(!e)return;this.el("time").textContent=Math.round(i*100)+"%";let s=e.nodes.some(n=>n.name===this.floor.vehicle?.node||this.floor.vehicles?.some(a=>a.node===n.name)),o=!!fe(this.travelSettings(),!0)||this.smoothGate();this.view?.sample(e.name,t,s,s?this.floor.gate?.clip:null,o)}resetPreview(e=!0){this.pause(),this.el("position").value=0,e&&(this.el("direction").value="forward"),this.seek()}pause(){cancelAnimationFrame(this.frame),this.frame=0,this.el("play").innerHTML=P("play"),this.el("play").setAttribute("aria-label","Play preview")}async play(){if(this.frame){this.pause();return}this.view||await this.loadModel();let{clip:e,t:i}=this.sample();if(!e||!this.view||this.frame)return;let t=this.el,s=performance.now(),o=i===1?0:i;t("play").innerHTML=P("pause"),t("play").setAttribute("aria-label","Pause preview");let n=a=>{let r=fe(this.travelSettings(),t("direction").value==="return")??e.duration/Number(t("speed").value);o+=Math.max(0,a-s)/Math.max(1,r*1e3),s=a,t("position").value=Math.round(Math.min(1,o)*1e3),this.seek(),o>=1?this.pause():this.frame=requestAnimationFrame(n)};this.frame=requestAnimationFrame(n)}};var si=`:host {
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
#fan-speed-row small {
  display: block;
  margin-top: 6px;
}
#fan-speed-row #fan-speed-error {
  color: var(--error-color, #cf4545);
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
`;var ai=p=>p[0].toUpperCase()+p.slice(1),lt=p=>({select:{mode:"dropdown",options:p.map(e=>({value:e,label:ai(e)}))}}),oi=[{name:"house",required:!0,selector:{text:{}}},{name:"title",selector:{text:{}}},{name:"show_assist",label:"Show Assist button",selector:{boolean:{}}},{name:"assist_voice",label:"Allow voice input",helper:"Hold to navigate or speak in Assist chat. Turn off for text only.",selector:{boolean:{}}},{name:"quality",selector:lt(bt)},{name:"lighting",selector:lt(vt)},{name:"sun_transition",label:"Sunrise and sunset lead time (0 for horizon only)",selector:{number:{min:0,max:180,step:1,mode:"box",unit_of_measurement:"min"}}},{name:"sunrise_entity",label:"Next sunrise \xB7 optional override",selector:{entity:{domain:"sensor",device_class:"timestamp"}}},{name:"sunset_entity",label:"Next sunset \xB7 optional override",selector:{entity:{domain:"sensor",device_class:"timestamp"}}},{name:"markers",label:"Room buttons",selector:{select:{mode:"dropdown",options:[{value:"show",label:"Show"},{value:"focus",label:"On focus"}]}}},{name:"sizing",label:"Height",selector:lt(["auto","fullscreen","fixed"])},{name:"height",label:"Fixed height",selector:{number:{min:320,max:1600,step:10,unit_of_measurement:"px"}}},{name:"blur",selector:{number:{min:0,max:24,step:1,unit_of_measurement:"px"}}},{name:"accent",selector:{text:{}}}],ct=class extends HTMLElement{constructor(){super();let e=this.attachShadow({mode:"open"});e.innerHTML="<style>"+si+'</style><nav><button aria-pressed="true">Home</button><button disabled aria-pressed="false">Animations</button><button disabled aria-pressed="false">Rooms</button><button disabled aria-pressed="false">Devices</button></nav><div id="devices" hidden></div><div id="rooms" hidden></div><div id="animations" hidden></div>',this.devices=new Ge(e.querySelector("#devices"),i=>this.send(i)),this.panel=e.querySelector("#animations"),this.tabs=[...e.querySelectorAll("nav button")],this.tabs.forEach((i,t)=>i.onclick=()=>this.tab(t)),this.rooms=new Xe(e.querySelector("#rooms"),i=>this.send({...this.raw,controls:i})),this.animations=new Ye(this.panel,i=>{let t={...this.raw.entities};delete t.gate,delete t.gate_switch,delete t.gate_lock,delete t.gate_latch_problem,delete t.vehicle;let s={...this.raw,entities:t,animations:i};delete s.gate_timeout;for(let o of it)delete s[o];delete s.invert_position,delete s.on_means_closed,this.send(s)}),this.opening=new $e(i=>this.send(i)),this.form=document.createElement("ha-form"),this.form.computeHelper=i=>i.helper,this.form.computeLabel=i=>i.label||{house:"House folder",accent:"Accent color (#rrggbb)",blur:"Lower floor blur"}[i.name]||ai(i.name),this.note=document.createElement("p"),this.form.addEventListener("value-changed",i=>{i.stopPropagation();let t={...this.raw,...i.detail.value};this.raw.show_assist===!1&&(t.assist_voice=this.raw.assist_voice);for(let[o,n]of Object.entries(Je))t[o]===n&&delete t[o];let s={...this.raw.entities};for(let o of["sunrise_entity","sunset_entity"])i.detail.value[o]||delete t[o];for(let o of Object.keys(t))o.startsWith("device:")?(t[o]?s[o.slice(7)]=t[o]:delete s[o.slice(7)],delete t[o]):(t[o]==null||t[o]==="")&&delete t[o];if(t.entities=s,t.sizing==="fixed"?t.height=Number.isFinite(t.height)?t.height:540:t.sizing==="fullscreen"?t.height="fullscreen":delete t.height,delete t.sizing,t.house!==this.raw.house){delete t.default_floor,delete t.user_floors,t.entities={},delete t.animations,delete t.controls,delete t.light_modes,delete t.gate_timeout;for(let o of it)delete t[o];delete t.invert_position,delete t.on_means_closed,delete t.room_lights,delete t.fan_speeds,delete t.devices,delete t.cameras,delete t.tyres,delete t.vehicle_sensors,delete t.vehicle_names}this.send(t)}),e.append(this.opening.root,this.form,this.note)}send(e){this.setConfig(e),this.dispatchEvent(new CustomEvent("config-changed",{detail:{config:e},bubbles:!0,composed:!0}))}tab(e){e=Number(e);let i=e===1;this.tabs.forEach((t,s)=>t.setAttribute("aria-pressed",e===s)),this.devices.root.hidden=e!==3,e===3&&this.devices.open(this.home,this.raw),this.rooms.root.hidden=e!==2,e===2&&this.rooms.open(this.home,this.raw),this.panel.hidden=!i,this.form.hidden=this.note.hidden=e!==0,this.opening.root.hidden=e!==0||!this.home,i?this.home&&!this.animations.opened&&this.animations.open(this.home,this.raw):this.animations.close()}set hass(e){this.opening.hass=e,this.devices.hass=e,this.rooms.hass=e,this.animations.hass=e,this.form.hass=e,this.refresh()}setConfig(e){this.raw=e,this.opening.setConfig(e),this.rooms.root.hidden||this.rooms.update(e),this.devices.root.hidden||this.devices.update(e);let i={...Je,sun_transition:60,...e,sizing:Number.isFinite(e.height)?"fixed":e.height||"auto"};i.sizing!=="fixed"&&delete i.height,this.schema&&this.sizeFields();for(let[t,s]of Object.entries(e.entities||{}))i["device:"+t]=s;this.form.data=i,this.refresh()}sizeFields(){this.form.schema=this.schema.filter(e=>(e.name!=="height"||Number.isFinite(this.raw.height))&&(e.name!=="assist_voice"||this.raw.show_assist!==!1))}disconnectedCallback(){this.request?.abort(),this.opening.reset(),this.tab(!1),this.house=void 0}connectedCallback(){this.refresh()}refresh(){let e=this.raw?.house;if(!this.form.hass||!this.isConnected||!this.raw||e===this.house&&this.form.schema)return;this.request?.abort();let i=this.request=new AbortController;this.tab(!1),this.home=null,this.opening.reset(),this.tabs[1].disabled=!0,this.house=e,this.tabs[2].disabled=!0,this.tabs[3].disabled=!0,this.schema=oi,this.sizeFields(),this.note.textContent="Enter only the folder name, e.g. home for /config/zen_baan/home/house.json.",e&&Z(this.form.hass,e,"house.json",i.signal).then(t=>t.json()).then(Ee).then(t=>{if(i.signal.aborted)return;let s=[...oi],o=(n,a,r)=>s.push({name:"device:"+n,label:a,selector:{entity:{domain:r}}});for(let n of t.floors)for(let a of n.zones)o(a.id,(n.name||n.id)+" \xB7 "+(a.name||a.id),["light","switch","input_boolean"]);this.home=t,this.opening.open(t),this.tabs[1].disabled=!1,this.tabs[2].disabled=!t.floors.some(n=>n.rooms.length),this.tabs[3].disabled=!t.floors.some(n=>n.rooms.length||$(n).length),this.schema=s,this.sizeFields(),this.note.textContent="Unassigned lights are local previews. Changing the house folder clears entity bindings."}).catch(()=>{i.signal.aborted||(this.note.textContent="Check /config/zen_baan/"+e+"/house.json and enter only the folder name.")})}};customElements.get("zen-baan-editor")||customElements.define("zen-baan-editor",ct);var dt;function ni(){if(!dt){let p=document.createElement("canvas").getContext("webgl2");dt={webgl:!!p,saveData:navigator.connection?.saveData,mobile:/Android|iPad|iPhone/i.test(navigator.userAgent),memory:navigator.deviceMemory??4,cores:navigator.hardwareConcurrency??4},p?.getExtension("WEBGL_lose_context")?.loseContext()}return dt}var ht=class extends HTMLElement{static getStubConfig(){return{house:"home",quality:"auto"}}static getConfigElement(){return document.createElement("zen-baan-editor")}getCardSize(){return Math.ceil((Number.isFinite(this.cfg?.height)?this.cfg.height:540)/50)}constructor(){super(),this.attachShadow({mode:"open"}).innerHTML="<style>"+ei+Qt+Ft+"</style>"+ut,this.el=e=>this.shadowRoot.querySelector(e),this.ui=this.el("ha-card"),this.ui.addEventListener("animationstart",e=>{if(e.animationName!=="colorloop")return;let i=e.target.getAnimations?.().find(t=>t.animationName==="colorloop");i&&(i.currentTime=(document.timeline?.currentTime??performance.now())%9e3)}),this.stage=this.el(".stage"),this.message=this.el(".message"),this.commands=new Fe(this),this.air=new Pe(this),this.pumps=new Ie(this),this.latchAlert=this.el(".latch-alert"),this.latchAlert.onclick=()=>{this.latchID&&this.ha.states[this.latchID]&&W(this,this.latchID)},this.prompt=this.el(".gate-prompt"),this.el(".gate-cancel").onclick=()=>this.dismissGate(),this.el(".gate-confirm").onclick=()=>this.confirmGate(),this.prompt.oncancel=e=>{e.preventDefault(),this.dismissGate()},this.prompt.onclick=e=>{e.target===this.prompt&&this.dismissGate()},this.selectedViews=new Map,this.blobs=new Map,this.pool={},this.scheme=matchMedia("(prefers-color-scheme: dark)"),this.sizeToView=()=>{if(!this.cfg||!this.isConnected)return;let e=this.cfg.height==="fullscreen";if(this.cfg.height==="auto"){e=this.layout==="panel";for(let o=this;o;o=o.parentElement||o.getRootNode()?.host){if(o.localName==="hui-panel-view"){e=!0;break}if(["hui-masonry-view","hui-sections-view","hui-dialog-edit-card","hui-card-preview"].includes(o.localName))break}}this.toggleAttribute("data-panel",e);let i=window.visualViewport,s=(i&&i.scale===1?i.height:innerHeight)-Math.max(0,this.getBoundingClientRect().top);this.ui.style.height=(e?Math.max(1,Math.floor(s)):Number.isFinite(this.cfg.height)?this.cfg.height:540)+"px",this.theme()},this.resize=new ResizeObserver(([e])=>{this.sizeToView(),this.ui.classList.toggle("narrow",e.contentRect.width<810),this.ui.classList.toggle("compact",e.contentRect.width<610),this.ui.classList.toggle("tiny",e.contentRect.width<346)}),this.intersection=new IntersectionObserver(([e])=>{this.offscreen=!e.isIntersecting,this.visibility()}),this.visibility=()=>{(document.hidden||this.offscreen)&&(this.assist.close(),this.dismissGate(),this.rooms?.cameras.close()),this.view?.pause?.(document.hidden||this.offscreen||!!this.rooms?.cameras.dialog?.open),this.clock()},this.sun=y("sun","Change lighting",()=>{let e=["day","dusk","night"];this.selectSky(e[(e.indexOf(this.state.sky)+1)%3])}),this.settings=y("settings","Display settings",()=>this.showSettings(!0)),this.assist=new De(this),this.el("aside").append(this.sun,this.assist.button,this.settings),this.appliances=new He(this),this.el("section div").append(y("close","Close settings",()=>this.showSettings(!1))),this.el(".shade").onclick=()=>this.showSettings(!1),this.el("#markers").onchange=e=>this.ui.classList.toggle("focus-only",e.target.value==="focus"),this.el("#hide-unlinked").onchange=e=>{this.hideUnlinked=e.target.checked,this.ui.classList.toggle("hide-unlinked",this.hideUnlinked),this.rooms?this.rooms.filter():this.filterFooter();try{if(this.hideUnlinked){let i=this.previewLights.filter(t=>this.local[t]);localStorage.setItem(this.previewKey,JSON.stringify(i))}else localStorage.removeItem(this.previewKey)}catch{}},this.el("#lighting").onchange=e=>this.selectSky(e.target.value),this.el("#quality").onchange=e=>{this.cfg.quality=e.target.value,this.loadFloor()},this.el("#blur").onchange=e=>{this.cfg.blur=Number(e.target.value),this.loadFloor()},this.ui.onkeydown=e=>{if(e.key==="Escape"){if(this.assist.dialog.open||this.appliances.dialog.open||this.rooms?.desk?.dialog.open)return;this.rooms?.cameras.dialog?.open?(e.preventDefault(),e.stopPropagation(),this.rooms.cameras.close()):this.gateRequest?(e.stopPropagation(),e.preventDefault(),this.dismissGate()):this.el("section").hidden?this.rooms?.fleet?.selected?this.rooms.fleet.exit():this.rooms?.fleet?.open?this.rooms.fleet.close():this.rooms?.ac?this.rooms.climate(null):this.rooms?.focus(null):this.showSettings(!1)}}}setConfig(e){let i=wt(e);this.stop(),this.cfg=i,this.sizeToView(),this.ui.style.setProperty("--zen",i.accent),this.el("#markers").value=i.markers,this.ui.classList.toggle("focus-only",i.markers==="focus"),this.el("strong").textContent=i.title||"Zen Baan",this.begin()}theme(){let e=this.ha?.themes?.darkMode??this.ha?.selectedTheme?.dark??this.scheme.matches;this.toggleAttribute("data-dark",!!e)}clock(){clearTimeout(this.clockTimer);let e=this.el(".solar"),i=this.cfg&&et(this.cfg,this.ha?.states);if(this.floor&&this.state&&this.cfg?.lighting==="auto"&&!document.hidden&&!this.offscreen&&this.isConnected){let s=tt("auto",i,this.cfg.sun_transition);if(s.sky!==this.state.sky||s[":solar"]!==this.state[":solar"]){let o={...this.state};delete o[":solar"],this.state=Object.assign(o,s),this.showSky(s.sky),this.view?.update(this.state,!!this.motion)}}let t=this.cfg?.lighting==="auto"&&Lt(i);e.hidden=!t,!(!t||document.hidden||this.offscreen||!this.isConnected)&&(e.firstElementChild.textContent=t.label+"  "+t.clock,e.title="Follow sun \xB7 "+t.label+" in "+t.clock,e.style.setProperty("--progress",t.progress),this.clockTimer=setTimeout(()=>this.clock(),1020-Date.now()%1e3))}set hass(e){let i=e.user?.id;if(this.home&&i!==this.viewerId&&this.stop(),this.viewerId=i,this.ha=e,this.assist.sync(),this.theme(),!this.home){this.begin();return}this.rooms?.cameras.refresh(),(this.watchedConnection!==e.connected||this.watch.some(([t,s,o])=>e.states[t]!==s||s?.state!==o))&&this.sync()}connectedCallback(){window.addEventListener("resize",this.sizeToView),window.visualViewport?.addEventListener("resize",this.sizeToView),this.scheme.addEventListener?.("change",this.sizeToView),this.sizeToView(),this.resize.observe(this),this.intersection.observe(this),document.addEventListener("visibilitychange",this.visibility),this.begin()}disconnectedCallback(){window.removeEventListener("resize",this.sizeToView),window.visualViewport?.removeEventListener("resize",this.sizeToView),this.scheme.removeEventListener?.("change",this.sizeToView),this.resize.disconnect(),this.intersection.disconnect(),document.removeEventListener("visibilitychange",this.visibility),this.stop()}stop(){this.run?.abort(),this.run=null,this.appliances.clear(),this.home=null,this.assist.selected=null,this.assist.sync(),this.clearFloor(),this.pool.idle?.dispose(),this.pool={},clearTimeout(this.clockTimer),this.el(".solar").hidden=!0,this.commands.clear(),this.air.clear(),this.pumps.clear(),this.selectedViews.clear(),this.blobs.clear(),clearTimeout(this.noticeTimer),this.el(".notice").hidden=!0,this.latchID=null,this.latchAlert.hidden=!0,this.el("nav").replaceChildren(),this.el("small").textContent="",this.showSettings(!1)}clearFloor(e=!1){this.dismissGate(),this.job?.abort(),this.rooms?.dispose(),this.rooms=null,e||(this.still?.remove(),this.still=null),this.view?.pose&&this.selectedViews.set(this.index,this.view.pose()),this.view?.dispose(e),this.view=null,delete this.ui.dataset.quality,this.stage.replaceChildren(),this.latchMarker=null,cancelAnimationFrame(this.anim),this.motion&&(this.local.gate=0,this.local.vehicle=this.local.vehicle>=.5?1:0),this.motion=null,this.buttons=new Map,this.el(".bearing").hidden=!0,this.resetRoof=null;for(let i of["footer",".motion",".camera",".exterior-tools"])this.el(i).replaceChildren()}async begin(){if(!this.isConnected||!this.ha||!this.cfg||this.run)return;let e=this.run=new AbortController;this.message.textContent="Opening home\u2026",this.sun.disabled=this.settings.disabled=!0;try{let i=await Z(this.ha,this.cfg.house,"house.json",e.signal),t=Ee(await i.json());if(e.signal.aborted)return;this.rules=Rt(t,this.cfg),this.latchID=this.rules.find(o=>o.id==="gate")?.gate_latch_problem,this.views=qe(t);let s=_t(t,this.views,this.cfg,this.viewerId);if(this.home=t,this.assist.sync(),this.appliances.bind(t),this.panels=!1,this.ui.classList.toggle("has-exterior",!!t.exterior),this.local=Object.create(null),this.local.gate=0,this.local.vehicle=0,this.restorePreviews(),this.state={},this.el("strong").textContent=this.cfg.title||t.name||"Zen Baan",this.views.length>1)for(let o of this.views){let n=y(o.exterior?o.roofView?"roof":"house":"",o.name||o.id,()=>{this.index!==o.id&&this.loadFloor(o.id)},t.exterior?o.short_name||o.name||o.id:o.name||o.id);n.dataset.floor=o.id,this.el("nav").append(n)}this.index=s,this.settings.disabled=this.sun.disabled=!1,this.loadFloor()}catch(i){e.signal.aborted||this.fail(i,()=>{this.stop(),this.begin()})}}restorePreviews(){this.previewLights=this.home.floors.flatMap(o=>o.zones.map(n=>n.id).filter(n=>!this.cfg.entities[n])),this.previewKey=`zen-baan:${this.ha.user?.id||""}:${this.cfg.house}:hidden-previews`;let e;try{e=JSON.parse(localStorage.getItem(this.previewKey))}catch{}if(this.hideUnlinked=Array.isArray(e),this.hideUnlinked){let o=new Set(e);for(let n of this.previewLights)o.has(n)&&(this.local[n]=1)}this.el("#hide-unlinked").checked=this.hideUnlinked,this.ui.classList.toggle("hide-unlinked",this.hideUnlinked);let i=this.home.floors.some(o=>o.rooms.some(n=>n.air_devices?.tower&&!this.cfg.devices[n.id]?.tower_fan||n.air_devices?.purifier&&!this.cfg.devices[n.id]?.purifier)),t=this.home.floors.some(o=>o.rooms.some(n=>n.water_pump&&!this.cfg.devices[n.id]?.water_pump)),s=this.home.floors.some(o=>o.rooms.some(n=>n.fixtures?.tv&&!this.cfg.devices[n.id]?.tv&&!this.cfg.devices[n.id]?.media_player||n.fixtures?.soundbar&&!this.cfg.devices[n.id]?.soundbar||n.fixtures?.desk&&!Ce(this.cfg.devices[n.id])));this.el(".preview-switch").hidden=this.el(".preview-key").hidden=!this.previewLights.length&&!t&&!i&&!s}fail(e,i){this.message.textContent=e.message||"Could not load this home.",this.message.append(y("","Retry",i,"Retry"))}notice(e,i=4500){let t=this.el(".notice");t.textContent=e,t.hidden=!1,clearTimeout(this.noticeTimer),this.noticeTimer=setTimeout(()=>t.hidden=!0,i)}selectSky(e){this.cfg.lighting=e,this.el("#lighting").value=e,this.sync()}showSettings(e){e&&this.rooms?.climate(null),this.el("section").hidden=this.el(".shade").hidden=!e,this.settings.setAttribute("aria-expanded",e),e&&(this.el("#quality").value=this.floor.model?this.cfg.quality:"lite",this.el("#lighting").value=this.cfg.lighting,this.el("#blur").value=this.cfg.blur,this.el("section button").focus())}async loadFloor(e=this.index,i=!1,t=null){this.assist.close();let s=e!==this.index,o=s&&!matchMedia("(prefers-reduced-motion: reduce)").matches,n=this.views.findIndex(g=>g.id===e)>this.views.findIndex(g=>g.id===this.index)?1:-1;if(o&&this.view){let g=this.view.capture?.();g&&(this.still?.remove(),this.still=g,g.className="still",g.style.top=this.stage.offsetTop+"px",g.style.height=this.stage.offsetHeight+"px",this.stage.after(g))}this.clearFloor(s),this.index=e;let a=this.job=new AbortController,r=this.cfg.house,l=async g=>{if(a.signal.aborted)throw new DOMException("Cancelled","AbortError");let f=this.blobs.get(g);if(f||(f=await(await Z(this.ha,r,g,a.signal)).blob()),a.signal.aborted)throw new DOMException("Cancelled","AbortError");let b=u==="lite"?4*1024*1024:24*1024*1024;if(f.size<=b){this.blobs.delete(g),this.blobs.set(g,f);let w=0;for(let[x,C]of[...this.blobs].reverse())w+=C.size,w>b&&this.blobs.delete(x)}return new Response(f)},c=this.floor=this.views.find(g=>g.id===e);this.ui.classList.toggle("outside",!!c.exterior),this.ui.classList.toggle("roof-view",!!c.roofView);let d=this.home.floors.indexOf(c),h=this.home.floors[d-1];for(let g of this.el("nav").children)g.setAttribute("aria-pressed",g.dataset.floor===e);let m=this.cfg.quality,u=i||m==="lite"||!c.model?"lite":St(m,ni());u==="lite"&&!c.image&&!i&&m==="auto"&&ni().webgl&&(u="balanced"),this.pool.idle&&this.pool.idle.quality!==u&&(this.pool.idle.dispose(),this.pool.idle=null),this.message.textContent=this.still?"":"Loading floor\u2026",this.el("section p").textContent="Loading\u2026",this.el("#blur").disabled=u==="lite"||!h?.model,this.el("#quality").disabled=!c.model,this.el("#quality").querySelector("[value=lite]").disabled=!c.image,this.createControls(c),this.sync();try{let g;if(u==="lite")g=await Jt(this.stage,c,l,f=>this.toggle(f),this.state);else{let{scene:f}=await import("./scene-37P4WJOY.js");if(a.signal.aborted)return;g=await f(this.stage,c,h,l,u,this.cfg.blur,()=>{a.signal.aborted||this.loadFloor(e,!0)},this.selectedViews.get(e),void 0,this.pool)}if(a.signal.aborted){g.dispose();return}this.view=g,this.message.textContent="",this.ui.dataset.quality=u,this.drive&&(this.drive.disabled=!1),u==="lite"&&this.drive&&(this.drive.title="Preview parked or away"),this.el("section p").textContent=u==="lite"?"Lite \xB7 Fixed camera, no WebGL":(u==="ultra"?"Ultra":"Balanced")+(c.roofView?" \xB7 Drag to pan, pinch to zoom":" \xB7 Drag to orbit, pinch to zoom"),g.zoom&&this.el(".camera").append(y("plus","Zoom in",()=>g.zoom(1.25)),y("minus","Zoom out",()=>g.zoom(.8)),y("reset","Reset camera",()=>{this.rooms?.focus(null),g.reset(),this.resetRoof?.()}));for(let f of this.stage.querySelectorAll(".pin[data-zone]")){let b=this.buttons.get(f.dataset.zone);b?.dataset.preview&&(f.dataset.preview="true",f.title=b.getAttribute("aria-label"),f.setAttribute("aria-label",f.title))}c.exterior&&this.exteriorTools(c,u),g.project&&(c.base||c).gate?.latch&&c.bindings.some(f=>f.gate_latch_problem)&&(this.latchMarker=y("warning",ae.on,this.latchAlert.onclick),this.latchMarker.className="latch-marker",this.latchMarker.hidden=!0,this.stage.append(this.latchMarker)),(!c.exterior||c.vehicles?.length)&&(this.rooms=new Be(this)),t&&this.rooms?.focus(t),this.visibility(),this.sync(),g.listen(()=>{this.placeLatch(),this.rooms?.place()},()=>{let f=this.still;if(!f)return;this.still=null;let b={duration:285,easing:"cubic-bezier(.22,.65,.32,1)"};if(!f.animate){f.remove();return}let w=f.animate([{opacity:1},{opacity:0,transform:"translateY("+n*14+"px)"}],b);w.onfinish=w.oncancel=()=>f.remove()})}catch(g){if(a.signal.aborted)return;if(u!=="lite"&&c.image)return console.warn("Zen Baan: 3D failed",g),this.notice("3D unavailable. Showing Lite view."),this.loadFloor(e,!0,t);this.still?.remove(),this.still=null,this.fail(g,()=>this.loadFloor())}}exteriorTools(e,i){let t=this.el(".exterior-tools"),{solar:s,front_bearing:o}=e.exterior;if(e.roofView){this.el(".bearing").hidden=!1,this.el(".bearing span").textContent="Gate "+o+"\xB0";let n=e.exterior.roof;if(n.focus){let a=y("fit","Focus roof",()=>{a.getAttribute("aria-pressed")==="true"?(this.view.focus(null),this.resetRoof()):(this.view.focus(n.focus,n.width),a.setAttribute("aria-pressed","true"),a.title=a.lastChild.textContent="Full plot",a.setAttribute("aria-label",a.title))},"Focus roof");this.resetRoof=()=>{a.setAttribute("aria-pressed","false"),a.title=a.lastChild.textContent="Focus roof",a.setAttribute("aria-label",a.title)},this.resetRoof(),t.append(a)}}if(s&&(i!=="lite"||e.panels)){let n=y("panels","Preview solar panels",()=>{this.panels=!this.panels,r(),this.sync()},"Preview solar"),a=s.watt_peak&&+(s.watt_peak*s.count/1e3).toFixed(3);a&&(n.title="Preview \xB7 "+s.count+" \xD7 "+s.watt_peak+" W \xB7 "+a+" kWp");let r=()=>{n.setAttribute("aria-pressed",this.panels),n.lastChild.textContent=this.panels?s.count+" panels \xB7 "+(a?a+" kWp":"Preview"):"Preview solar"};r(),t.append(n)}}filterFooter(){let e=this.rooms?.current;for(let i of U(this.floor)){let t=this.buttons.get(i.id);t.hidden=!!e&&i.room!==e.id||this.hideUnlinked&&!this.cfg.entities[i.id]}this.el("footer").hidden=!this.el("footer button:not([hidden])")}createControls(e){for(let s of U(e)){let o=s.name||s.id,n=this.cfg.controls.find(r=>r.entity===this.cfg.entities[s.id]&&r.rooms.includes(s.room)),a=y("bulb",o,()=>n&&this.rooms?this.rooms.act({...n,key:s.id}):this.toggle(s.id),o);this.cfg.entities[s.id]||(a.dataset.preview="true",a.setAttribute("aria-label",o+" \xB7 Unlinked light \xB7 Preview only")),xe(a,this,this.cfg.entities[s.id]),a.dataset.zone=s.id,this.buttons.set(s.id,a),this.el(e.exterior?".exterior-tools":"footer").append(a)}this.filterFooter(),this.status=new Map,this.drive=null;let i=e.bindings.some(s=>s.id==="vehicle"),t=e.bindings.some(s=>["gate","vehicle"].includes(s.id)&&s.sync&&s.entity);for(let s of e.bindings){let o=s.key,n=Te(e.base||e,s,this.cfg),a=n||s.name||s.id,r=(!s.sync||!s.entity)&&(o.startsWith("@")||o==="gate"),l=me(s),c=document.createElement(l||s.control||r?"button":"div");c.dataset.binding=s.id,o==="gate"&&(r||l)&&(c.className="gate-command"),c.innerHTML=P(o==="vehicle"?"car":o==="gate"?"gate":"play")+"<span></span>",c.title=a+(s.sync&&s.entity?" \xB7 "+s.entity:" \xB7 Preview"),l||r&&o==="gate"?(c.setAttribute("aria-haspopup","dialog"),c.onclick=()=>this.askGate(s)):s.control?(c.title="Open controls for "+a,c.onclick=()=>this.dispatchEvent(new CustomEvent("hass-more-info",{bubbles:!0,composed:!0,detail:{entityId:s.entity}}))):r&&(c.onclick=()=>{this.motion||(this.local[o]=this.local[o]?0:1,this.sync())}),this.status.set(s,{badge:c,label:a,displayName:n}),this.el(".motion").append(c)}i&&!t&&(this.drive=y("play","Preview drive",()=>this.preview(),"Drive out"),this.drive.disabled=!0,this.el(".motion").append(this.drive))}askGate(e){if(this.gateRequest||this.motion||this.commands.gate||!this.status.has(e))return;let i=this.state.gate,t=me(e);if(i==null||t&&!this.commands.gateReady(e))return;if(e.gate_lock){let o=this.ha.states[t].attributes?.friendly_name||t;this.el("#gate-question").textContent="Unlock the door?",this.el("#gate-detail").textContent=o+" \xB7 The door is closed. Close and lock it manually after entry.",this.el(".gate-confirm").textContent="Unlock door"}else{let o=i===0?"Open":i===1?"Close":"Toggle";this.el("#gate-question").textContent=o+" the gate"+(t?"":" in preview")+"?",this.el("#gate-detail").textContent=t?i===0?"The gate is closed.":i===1?"The gate is open.":"The gate is "+ve(e,i)+" open. The switch may open, close or stop it.":"This only changes the illustration.",this.el(".gate-confirm").textContent=o+" gate"}let s=oe(this.ha,e.gate_latch_problem);ae[s]&&(this.el("#gate-detail").textContent+=" "+ae[s]+"."),this.gateRequest={rule:e,position:i,latch:s,actuatorState:this.ha.states[t]?.state,timer:setTimeout(()=>this.dismissGate(),3e4)},this.prompt.showModal(),this.el(".gate-cancel").focus({preventScroll:!0})}dismissGate(){this.gateRequest&&(clearTimeout(this.gateRequest.timer),this.gateRequest=null,this.prompt.close())}gateUnchanged(){let{rule:e,position:i,actuatorState:t,latch:s}=this.gateRequest,o=me(e);return!this.motion&&this.status.has(e)&&oe(this.ha,e.gate_latch_problem)===s&&(o?this.commands.gateReady(e)&&K(e,this.ha.states[e.entity])===i&&this.ha.states[o]?.state===t:this.local.gate===i)}confirmGate(){if(!this.gateRequest||!this.prompt.open)return;let{rule:e,position:i}=this.gateRequest,t=this.gateUnchanged()&&this.isConnected&&!document.hidden&&!this.offscreen;if(this.dismissGate(),!t)return this.notice("Gate status changed. Check the gate and try again.");if(me(e))return this.commands.commandGate(e);this.local.gate=i===0?1:0,this.sync()}preview(){if(!this.drive||this.motion)return;let e=this.local.vehicle===1,i=(d,h,m)=>{let u=this.floor.bindings.find(f=>f.key===d);if(d==="gate"&&u&&fe(u,m))return fe(u,m);let g=this.view?.duration?.(d,m)||this.floor[d]?.seconds||h;return(u?.seconds??g)/(u?.speed||1)},t=this.floor.bindings.some(d=>d.key==="gate"),s=t?i("gate",2.4,!1):.001,o=t?i("gate",2.4,!0):.001,n=i("vehicle",6.2,e),a=s+n+o,r=performance.now();this.drive.disabled=!0,this.motion=!0;let l=-100,c=d=>{if(d-l<30){this.anim=requestAnimationFrame(c);return}l=d;let h=this.ui.dataset.quality==="lite"||matchMedia("(prefers-reduced-motion: reduce)").matches?a:Math.max(0,(d-r)/1e3),m=h>=a,u=Mt(Math.min(a,h),s,n,o);e&&(u.vehicle=1-u.vehicle),Object.assign(this.local,u),m?(this.local.gate=0,this.local.vehicle=e?0:1,this.motion=!1,this.drive.disabled=!1):this.anim=requestAnimationFrame(c);let g={...this.state,gate:this.local.gate,vehicle:this.local.vehicle};this.state=g,this.updateMotion(g),this.view?.update(g,!0)};c(r)}toggle(e,i){if(!this.buttons.has(e))return;let t=this.cfg.entities[e];if(t)return this.commands.changeLight(t,i);this.local[e]=i??(this.local[e]?0:1),i==null&&this.notice("Preview only \xB7 This light isn\u2019t linked to Home Assistant.",2200),this.sync()}sync(){let e=this.cfg.entities,i=e.sun||"sun.sun",t=this.rules.filter(d=>d.sync&&d.entity).map(d=>d.entity);this.watchedConnection=this.ha.connected,this.watch=[...Object.values(e),i,...t,...[...this.rules.map(me),this.latchID].filter(Boolean),...Object.values(this.cfg.light_modes),...[this.cfg.sunrise_entity,this.cfg.sunset_entity].filter(Boolean),...[...Object.values(this.cfg.devices),...Object.values(this.cfg.tyres),...Object.values(this.cfg.vehicle_sensors)].flatMap(Object.values),...this.cfg.controls.map(d=>d.entity)].map(d=>[d,this.ha.states[d],this.ha.states[d]?.state]);let s=tt(this.cfg.lighting,et(this.cfg,this.ha.states),this.cfg.sun_transition),o=this.home.floors.flatMap(d=>d.zones);this.floor.exterior&&(s[":panels"]=this.panels);for(let d of this.floor.rooms){for(let h of["tv","soundbar"]){let m=":device:"+d.id+":"+h;d.fixtures?.[h]&&(s[m]=!!this.local[m])}if(d.fixtures?.desk){let{key:h,height:m}=_e(this,d);s[h]=m}}let n=le(this.ha);for(let[d,h]of Object.entries(this.cfg.devices))for(let m of["stove","tv","soundbar","washer","dishwasher"]){let u=h[m]||m==="tv"&&h.media_player;u&&(s[":device:"+d+":"+m]=te(n[u]))}for(let d of this.rules){let h=qt(d.id);s[h]=d.entity&&d.sync?K(d,this.ha.states[d.entity]):this.local[h]??0}this.commands.gate&&(s.gate=this.commands.gatePosition(s.gate));for(let d of o){let h=d.id;if(s[h]=e[h]?this.commands.level(e[h],d.rgb):this.local[h]??0,d.rgb){let m=this.cfg.light_modes[h],u=m&&this.commands.level(m)>0;s[":rgb:"+h]=Ut(d,this.ha.states[e[h]],u)}}this.air.refresh(),this.air.setVisuals(s),this.state=s,this.showSky(s.sky);let a=0,r=!1;for(let[d,h]of this.buttons)h.disabled=s[d]==null||this.commands.lights.has(e[d]),h.setAttribute("aria-busy",this.commands.lights.has(e[d])),h.title=h.getAttribute("aria-label")+" \xB7 "+(s[d]==null?"Unavailable":e[d]||"Preview")+(h.hasAttribute("aria-keyshortcuts")?" \xB7 Hold for details":""),h.setAttribute("aria-pressed",s[d]>0),s[d]>0&&a++,e[d]||(r=!0);let l=U(this.floor).filter(d=>e[d.id]).length,c=r?l?" \xB7 "+l+" linked":" \xB7 Preview":"";this.el("small").textContent=this.buttons.size&&!this.floor.exterior?a+" light"+(a===1?"":"s")+" on"+c:this.floor.roofView?"Roof \xB7 North up":this.floor.exterior?"Whole house":this.floor.name||this.floor.id,this.updateLatch(),this.updateMotion(s),this.clock(),this.pumps.refresh(),this.appliances.sync(),this.rooms?.sync(),this.view?.update(s,!!this.motion)}showSky(e){this.ui.dataset.sky=e,this.sun.dataset.sky!==e&&(this.sun.innerHTML=P(e==="day"?"sun":e),this.sun.dataset.sky=e),this.sun.title="Lighting \xB7 "+e}updateLatch(){let e=oe(this.ha,this.latchID),i=ae[e],t=this.latchAlert;i&&(t.dataset.state=e,t.disabled=!this.ha.states[this.latchID]||this.ha.connected===!1,t.title=t.disabled?i:"View latch sensor details",t.lastChild.textContent!==i&&(t.lastChild.textContent=i)),t.hidden=!i,this.placeLatch()}placeLatch(){let e=this.latchMarker;if(!e)return;let i=oe(this.ha,this.latchID)==="on"&&this.view.latchPoint();if(!i){e.hidden=!0;return}let[t,s]=this.view.project(i);e.hidden=t<0||s<0||t>this.stage.clientWidth||s>this.stage.clientHeight,e.hidden||(e.style.transform=`translate3d(${t}px,${s}px,0) translate(-50%,-50%)`)}updateMotion(e){this.gateRequest&&!this.gateUnchanged()&&(this.dismissGate(),this.notice("Gate status changed. Check the gate and try again."));for(let[i,{badge:t,label:s,displayName:o}]of this.status){let n=e[i.key],a=(o||i.key.startsWith("@")?s+" \xB7 ":"")+ve(i,n);if(i.gate_lock){let r=!!this.commands.gate,l=this.ha.states[i.gate_lock]?.state;t.disabled=!this.commands.gateReady(i),t.setAttribute("aria-busy",r),t.disabled?r?a+=" \xB7 Waiting\u2026":n===0&&l==="unlocked"&&(a+=" \xB7 Unlocked"):a+=" \xB7 Unlock",t.title=r?"Waiting for the door sensor":n===1?"Door open \xB7 Close and lock manually":n==null?"Door sensor unavailable":t.disabled?l==="unlocked"?"Door closed \xB7 Lock manually":"Unlock unavailable":"Unlock door",t.setAttribute("aria-label",t.title)}else if(i.key==="gate"&&t.tagName==="BUTTON"&&!i.control){let r=this.commands.gate;t.disabled=i.gate_switch?!this.commands.gateReady(i):!!this.motion,t.setAttribute("aria-busy",!!r),r&&!r.sensorOnly&&(a=r.target?"Opening\u2026":"Closing\u2026");let l=n>0&&n<1?"Toggle gate":n===1?"Close gate":"Open gate";t.title=r?r.sensorOnly?"Sending gate command":"Waiting for the gate sensor":i.gate_switch?t.disabled?"Gate sensor or switch unavailable":l:"Preview \xB7 "+l,t.setAttribute("aria-label",r?a:t.title)}t.lastChild.textContent!==a&&(t.lastChild.textContent=a),i.control&&(t.disabled=n==null)}this.drive&&(this.drive.lastChild.textContent=this.motion?"Preview\u2026":e.vehicle===1?"Return":"Drive out")}};customElements.get("zen-baan-card")||(customElements.define("zen-baan-card",ht),window.customCards||(window.customCards=[]),window.customCards.push({type:"zen-baan-card",name:"Zen Baan",preview:!1,description:"Interactive home, room lights and a lightweight wall tablet view."}));
