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
import{$ as ne,A as Lt,B as qe,C as ee,D as G,E as $,F as Ne,G as U,H as je,I as Oe,J as zt,K as Z,L as Tt,M as Et,N as qt,O as Nt,P as Re,Q as at,R as nt,S as jt,T as Ot,U as Rt,V as rt,W as fe,X as De,Y as Pe,Z as ge,_ as ae,a as O,aa as Dt,b as w,ba as Pt,c as vt,ca as It,d as tt,da as Ft,e as Se,ea as Ht,f as Ae,fa as K,ga as Wt,h as xt,ha as Ut,i as wt,ia as xe,j as Me,k as me,l as Le,m as ze,n as yt,o as Te,p as kt,q as _t,r as Q,s as Ct,t as it,u as st,v as St,w as ot,x as At,y as Mt,z as Ee}from"./chunk-R6OPXKYB.js";async function xi(h,e,t,i){i.throwIfAborted();let s=t.getChannelData(0),o,a,n=new Promise((p,f)=>{o=p,a=f}),r=()=>a(i.reason),l=({type:p,data:f})=>{if(!i.aborted)if(p==="run-start"){let u=f.runner_data?.stt_binary_handler_id;if(!Number.isInteger(u))return a(new Error("No audio handler"));try{for(let g=0;g<s.length;g+=8192){let m=s.subarray(g,g+8192),b=new Uint8Array(1+m.length*2);b[0]=u;let y=new DataView(b.buffer);m.forEach((x,_)=>y.setInt16(1+2*_,Math.min(32767,Math.max(-32768,x*32768)),!0)),h.socket.send(b)}h.socket.send(Uint8Array.of(u))}catch(g){a(g)}}else p==="stt-end"&&f.stt_output?.text?.trim()?o(f.stt_output.text.trim()):(p==="error"||p==="run-end")&&a(new Error("No speech recognized"))},c=h.subscribeMessage(l,{type:"assist_pipeline/run",pipeline:e,start_stage:"stt",end_stage:"stt",input:{sample_rate:t.sampleRate},timeout:25},{resubscribe:!1});c.catch(a),i.addEventListener("abort",r,{once:!0});let d=setTimeout(()=>a(new Error("Transcription timed out")),3e4);try{return await n}finally{clearTimeout(d),i.removeEventListener("abort",r),c.then(p=>p()).catch(()=>{})}}async function Ie(h,e,t,i,s){let o=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1}}),a;try{t.throwIfAborted();let l=new MediaRecorder(o),c=[],d=()=>{l.state==="recording"&&l.stop()};t.addEventListener("abort",d,{once:!0});let p=setTimeout(d,12e3);try{a=await new Promise((f,u)=>{l.ondataavailable=g=>c.push(g.data),l.onerror=u,l.onstop=()=>f(new Blob(c,{type:l.mimeType})),l.start(),i(d)})}finally{clearTimeout(p),t.removeEventListener("abort",d)}}finally{o.getTracks().forEach(l=>l.stop())}t.throwIfAborted(),i(null);let r=await new OfflineAudioContext(1,1,16e3).decodeAudioData(await a.arrayBuffer());if(t.throwIfAborted(),s&&!await s())throw new Error("Speech provider changed");return xi(h,e,r,t)}function lt(h=window,e=navigator){let t=e.userAgent||"",i=e.userAgentData;return h.externalApp||h.externalAuth||/Home ?Assistant|\bwv\b|WebView/i.test(t)||i?.brands?.some(({brand:s})=>/WebView/i.test(s))?!0:/Android/i.test(t)||i?.platform==="Android"?!i?.brands?.some(({brand:s})=>s==="Google Chrome"):!1}async function ct(h,e){let t=lt(),i=!t&&(window.SpeechRecognition||window.webkitSpeechRecognition),s=(e?.stt_language||e?.language||h.language||navigator.language).replace("_","-"),o;try{let l=new Intl.Locale(s).maximize();o=l.language+"-"+l.region}catch{o=navigator.language}let a={langs:[o],processLocally:!0},n;if(i?.available&&"processLocally"in i.prototype)try{if(n=await i.available(a),n==="available")return{label:"on-device navigation",listen:(l,c)=>wi(i,o,l,c)}}catch{}let r=e?.stt_engine;return r&&h.entities?.[r]?.platform==="wyoming"&&navigator.mediaDevices?.getUserMedia&&window.MediaRecorder&&window.OfflineAudioContext?{label:"navigation via Wyoming",listen:(l,c)=>Ie(h.connection,e.id,l,c,async()=>{let{pipelines:d}=await h.callWS({type:"assist_pipeline/pipeline/list"});return d.some(p=>p.id===e.id&&p.stt_engine===r)})}:n==="downloadable"&&i.install?{label:o,install:()=>i.install(a)}:{problem:window.isSecureContext?n==="downloading"?"The local speech pack is downloading. Try again shortly.":t?"For local voice in the app, choose an assistant with Wyoming speech-to-text, such as Whisper. You can still type in chat.":"For local voice, select an assistant with Wyoming speech-to-text or use a browser with on-device speech.":"Open Home Assistant over HTTPS to use the microphone."}}function wi(h,e,t,i){return new Promise((s,o)=>{t.throwIfAborted();let a=new h;if(a.processLocally=!0,a.processLocally!==!0)throw new Error("Local speech is unavailable");a.lang=e,a.continuous=!1,a.interimResults=!1;let n="",r=()=>{o(t.reason),a.abort()};t.addEventListener("abort",r,{once:!0}),a.onstart=()=>{t.aborted||i(()=>a.stop())},a.onresult=l=>{let c=l.results[l.resultIndex];c?.isFinal&&(n=c[0].transcript.trim())},a.onerror=({error:l})=>o(new DOMException(l,l==="not-allowed"?"NotAllowedError":"SpeechError")),a.onend=()=>{t.removeEventListener("abort",r),n?s(n):o(new Error("No speech"))},a.start()})}function Vt(h,e,t,i,s=()=>!0){let o,a=!1,n=()=>{clearTimeout(o?.timer),o=null},r=(d,p,f)=>{o||h.disabled||(a=!1,o={id:d,x:p,y:f,timer:setTimeout(()=>{a=!0,h.isConnected&&!h.hidden&&!h.disabled&&e()},350)})},l=(d,p)=>{d===o?.id&&(n(),p?(a=!0,i()):a?t():d==="space"&&h.click())},c=h.onclick;return h.onclick=d=>{(!a||d.detail===0)&&c(),a=!1},h.oncontextmenu=d=>d.preventDefault(),h.onpointerdown=d=>{!s()||!d.isPrimary||d.button!==0||o||(h.setPointerCapture(d.pointerId),r(d.pointerId,d.clientX,d.clientY))},h.onpointermove=d=>{d.pointerId===o?.id&&Math.hypot(d.clientX-o.x,d.clientY-o.y)>(a?68:18)&&l(d.pointerId,!0)},h.onpointerup=d=>l(d.pointerId,!1),h.onlostpointercapture=h.onpointercancel=d=>l(d.pointerId,!0),h.onkeydown=d=>{s()&&d.key===" "&&(d.preventDefault(),d.repeat||r("space"))},h.onkeyup=d=>{o?.id==="space"&&d.key===" "&&(d.preventDefault(),l("space",!1))},h.onblur=()=>l("space",!0),()=>{o&&(a=!0),n()}}function Bt(h,e=!1){let t=h.rooms?.current,i=t&&h.rooms.groups?.find(n=>n.room===t);if(!i)return[];let s=e&&h.cfg.room_lights?.[t.id],o=s&&new Set([s].flat()),a=new Set;for(let{item:n}of i.lights){let r=n.entity;!r||n.action&&n.action!=="toggle"||!n.key&&!r.startsWith("light.")||/^(light|switch|input_boolean)\.[a-z0-9_]+$/.test(r)&&(o&&!o.has(n.key||r)||Array.isArray(h.ha.states[r]?.attributes?.entity_id)||a.add(r))}return[...a]}async function yi(h,e){let t=h.rooms?.current;if(!t||t.id!==e.room||h.index!==e.floor)return"Room changed. Please repeat the request.";let i=e.on?"on":"off",s=Bt(h,e.on).filter(c=>e.entities.includes(c)),o=s.filter(c=>["on","off"].includes(h.ha.states[c]?.state));if(!o.length)return"No available room lights. Check the bindings and Assist exposure.";let a=o.filter(c=>h.ha.states[c].state!==i),n=await Promise.all(a.map(c=>h.commands.changeLight(c,Number(e.on)))),r=t.name||t.id;if(n.some(c=>!c))return r+" \xB7 Some lights could not be changed.";let l=a.length?"Turning lights "+i:"Lights already "+i;return r+" \xB7 "+l+(o.length<s.length?" \xB7 Some unavailable":"")}var Fe=class{constructor(e){this.card=e,this.button=w("","Assist",()=>this.open()),this.resetPress=Vt(this.button,()=>this.hold(),()=>this.release(),()=>this.cancelVoice(),()=>this.voiceEnabled),this.hud=document.createElement("div"),this.hud.className="voice-status",this.hud.setAttribute("role","status"),this.hud.hidden=!0,this.hud.innerHTML="<i></i><div><b></b><span></span></div>",e.el(".feedback").append(this.hud),this.button.className="assist-launch",this.button.setAttribute("aria-haspopup","dialog"),this.button.hidden=!0;let t=this.dialog=document.createElement("dialog");t.className="assist-dialog",t.setAttribute("aria-label","Home Assistant Assist"),t.innerHTML='<div class="assist-heading">'+O("assist")+'<h2>Assist</h2></div><p></p><select aria-label="Assistant"></select><div class="assist-ideas"></div><div role="status" aria-live="polite"></div><form><input aria-label="Ask Assist" placeholder="Ask Assist\u2026" maxlength="1024" autocomplete="off"></form><div class="voice-help">'+O("mic")+"<span></span></div>",e.ui.append(t);let i=s=>t.querySelector(s);i(".assist-heading").append(w("close","Close Assist",()=>this.close())),this.subtitle=i("p"),this.help=i(".voice-help span"),this.install=w("","Install speech pack",()=>this.installPack(),"Install"),this.install.hidden=!0,i(".voice-help").append(this.install),this.picker=i("select"),this.picker.onchange=()=>{this.selected=this.picker.value,this.showHelp(),this.status.textContent="",this.update()},this.status=i("[role=status]"),this.ideas=i(".assist-ideas"),this.input=i("input"),this.input.oninput=()=>this.update(),this.mic=w("mic","Speak",()=>this.speak()),this.send=w("send","Send",null),this.send.type="submit",i("form").append(this.mic,this.send),i("form").onsubmit=s=>{s.preventDefault(),this.ask(this.input.value)},t.onkeydown=s=>{s.key==="Escape"&&(s.preventDefault(),s.stopPropagation(),this.close())},t.onclose=()=>{!t.open&&this.session&&this.close()},t.oncancel=s=>{s.preventDefault(),this.close()},t.onclick=s=>{if(s.target===t){let o=t.getBoundingClientRect();(s.clientX<o.left||s.clientX>o.right||s.clientY<o.top||s.clientY>o.bottom)&&this.close()}}}sync(){let{cfg:e,ha:t,home:i}=this.card,s=!!(e?.show_assist&&i&&t?.callWS&&t.config?.components?.includes("assist_pipeline"));this.button.hidden=!s,this.button.disabled=!s||t?.connected===!1;let o=s&&e.assist_voice;(this.voiceEnabled!==o||this.fallback!==e?.assist_fallback)&&(this.fallback=e?.assist_fallback,this.voiceEnabled=o,this.button.innerHTML=O(o?"mic":"assist"),this.button.title=o?e.assist_fallback?"Tap for chat \xB7 Hold to ask Assist":"Tap for Assist \xB7 Hold to navigate by voice":"Open Assist chat",this.button.setAttribute("aria-description",this.button.title),o?this.button.setAttribute("aria-keyshortcuts","Space"):this.button.removeAttribute("aria-keyshortcuts")),this.button.disabled&&this.close()}close(){this.resetPress(),this.cancelVoice(),this.session?.abort(),this.session=null,this.stopRecording=null,this.dialog.open&&this.dialog.close()}async open(){if(this.button.disabled)return;if(this.voice){this.cancelVoice();return}if(this.dialog.open)return;let{card:e}=this,t=this.session=new AbortController;this.pipelines=[],this.help.textContent="",this.install.hidden=!0,this.picker.replaceChildren(),this.input.value="";let i=e.rooms?.current;this.subtitle.textContent=i?"Focused room \xB7 "+(i.name||i.id):(e.cfg.title||e.home.name||e.cfg.house)+" \xB7 Focus a room for light commands",this.ideas.replaceChildren();let s=r=>this.ideas.append(w("",r,()=>this.ask(r),r)),o=e.home.floors;if(o.length>1){let r=e.index===o[1].id?o[0]:o[1],l=r===o[1]?"second":"first",c=r.short_name;s(c&&/^\d+f$/i.test(c)&&parseInt(c)!==o.indexOf(r)+1?"Show "+c:"Show me the "+l+" floor")}let a=o.flatMap(r=>(r.rooms||[]).map(l=>l.name)),n=a.find(r=>r&&a.indexOf(r)===a.lastIndexOf(r)&&!o.some(l=>l.name===r));n?s("Show "+n):e.home.exterior&&s("Show the whole house"),this.status.textContent="Loading assistants\u2026",this.update(),this.dialog.showModal();try{let{pipelines:r,selected:l}=await this.assistants();if(t.signal.aborted)return;if(this.pipelines=r,!this.pipelines.length)throw new Error;this.picker.replaceChildren(...this.pipelines.map(c=>new Option(c.name,c.id))),this.picker.value=l.id,this.showHelp(),this.status.textContent="",this.update(),lt()||this.input.focus({preventScroll:!0})}catch{t.signal.aborted||(this.status.textContent="Could not load Assist. Check your Home Assistant voice assistants.")}}async assistants(){let e=await this.card.ha.callWS({type:"assist_pipeline/pipeline/list"}),t=e.pipelines.filter(s=>s.conversation_engine),i=t.find(s=>s.id===this.selected)||t.find(s=>s.id===e.preferred_pipeline)||t[0];return{pipelines:t,selected:i}}async showHelp(){if(!this.voiceEnabled)return;let{signal:e}=this.session,t=this.pipelines.find(s=>s.id===this.picker.value);this.install.hidden=!0;let i=await ct(this.card.ha,t);e.aborted||t.id!==this.picker.value||(this.installSpeech=i.install,this.help.textContent=i.listen?this.card.cfg.assist_fallback?"Hold for "+i.label+". Other requests can go to "+t.name+" and control devices.":"Hold the toolbar mic for "+i.label+".":i.install?"Get the "+i.label+" speech pack to navigate on this device.":i.problem,this.install.hidden=!i.install,this.install.disabled=!1)}async installPack(){let{signal:e}=this.session,t=this.installSpeech;this.install.disabled=!0,this.help.textContent="Installing speech pack\u2026";try{if(!await t())throw new Error;!e.aborted&&t===this.installSpeech&&this.showHelp()}catch{if(e.aborted||t!==this.installSpeech)return;this.help.textContent="Could not install the speech pack. You can still type.",this.install.disabled=!1}}voiceStatus(e,t,i){this.button.dataset.voice=e,this.hud.dataset.voice=e,this.hud.querySelector("b").textContent=t,this.hud.querySelector("span").textContent=i,this.hud.hidden=!1}cancelVoice(){this.voice?.abort(),this.voice=null,this.endSpeech=null,this.hud.hidden=!0,this.hud.querySelector("span").textContent="",delete this.button.dataset.voice}release(){if(this.voice){if(!this.endSpeech){this.cancelVoice(),this.card.notice("Hold until you see \u201CListening\u201D, then speak.",3e3);return}this.voiceStatus("working","Transcribing\u2026","Tap the mic to cancel"),this.endSpeech()}}async hold(){if(!this.voiceEnabled||this.button.disabled)return;this.cancelVoice();let{card:e}=this,t=e.rooms?.current,i=!e.cfg.assist_fallback,s=this.voice=new AbortController,{signal:o}=s;this.voiceStatus("working","Opening microphone\u2026","Keep holding");let a=()=>this.cancelVoice();window.addEventListener("blur",a,{signal:o}),window.addEventListener("keydown",l=>{l.key==="Escape"&&(l.preventDefault(),l.stopPropagation(),a())},{signal:o,capture:!0});let n=()=>{a(),e.notice("Voice request timed out. Check device state before retrying.")},r=setTimeout(n,12e3);o.addEventListener("abort",()=>clearTimeout(r),{once:!0});try{let{selected:l}=await this.assistants();if(o.aborted)return;if(!l)throw new Error("Set up a voice assistant in Home Assistant first.");let c=await ct(e.ha,l);if(o.aborted)return;if(!c.listen){this.cancelVoice(),e.notice(c.install?"Tap the mic to install the local speech pack.":c.problem);return}let d,p=new Promise(g=>{d=g});o.addEventListener("abort",d,{once:!0});let f=await c.listen(o,g=>{!g||o.aborted||(this.voiceStatus("listening",t&&!i?"Listening \xB7 "+(t.name||t.id):"Listening\u2026",(i?"Navigation only":l.name)+" \xB7 Slide away to cancel"),this.endSpeech=()=>{clearTimeout(r),r=setTimeout(n,32e3),g(),d()})});if(o.aborted||(this.endSpeech=d,await p,o.aborted))return;clearTimeout(r),r=setTimeout(n,65e3),this.voiceStatus("working",i?"Finding view\u2026":"Asking Assist\u2026",f);let u=await this.submit({...i?{navigation_only:!0}:{pipeline:l.id},text:f},o,t);if(o.aborted)return;this.cancelVoice(),u.destination?this.navigate(u.destination):e.notice(u.speech||"Assist returned no response.",6e3)}catch(l){if(o.aborted)return;this.cancelVoice(),e.notice(l.name==="NotAllowedError"?"Allow microphone access, then hold the mic again.":l.message||"Could not complete your request. Tap to type.")}}update(e=!1){let t=this.pipelines.find(s=>s.id===this.picker.value);this.busy=e||!t,this.picker.disabled=this.busy,this.picker.hidden=!t,this.input.disabled=!t,this.input.readOnly=this.busy,this.send.disabled=this.busy||!this.input.value.trim();for(let s of this.ideas.children)s.disabled=this.busy;this.mic.hidden=!(this.voiceEnabled&&t?.stt_engine&&navigator.mediaDevices?.getUserMedia&&window.MediaRecorder&&window.OfflineAudioContext),this.mic.disabled=this.busy&&!this.stopRecording;let i=this.stopRecording?"Stop recording":"Speak";this.mic.title=i,this.mic.setAttribute("aria-label",i),this.mic.innerHTML=O(this.stopRecording?"stop":"mic")}async speak(){if(!this.voiceEnabled||!this.session)return;if(this.stopRecording)return this.stopRecording();if(this.busy)return;let{signal:e}=this.session;this.status.textContent="Opening microphone\u2026",this.update(!0);try{let t=await Ie(this.card.ha.connection,this.picker.value,e,i=>{this.stopRecording=i,this.status.textContent=i?"Listening\u2026 Tap stop when finished.":"Transcribing\u2026",this.update(!0)});if(e.aborted)return;this.update(),this.ask(t)}catch(t){if(e.aborted)return;this.stopRecording=null,this.status.textContent=t.name==="NotAllowedError"?"Allow microphone access or type your request.":"Could not hear you. Try again or type your request.",this.update()}}async submit(e,t,i){t.throwIfAborted();let{ha:s,cfg:o,index:a}=this.card;if(i!==this.card.rooms?.current)throw new Error("Room changed. Please repeat the request.");let n=o.room_aliases||{},r=await s.callWS({type:"zen_baan/assist",...!e.navigation_only&&i?{focus:{room:i.id,lights:Bt(this.card)}}:{},house:o.house,current:a,...Object.keys(n).length?{room_aliases:n}:{},...e});if(t.throwIfAborted(),i!==this.card.rooms?.current||a!==this.card.index)throw new Error("The view changed during the request.");return r.room_lights&&!e.navigation_only?{speech:await yi(this.card,r.room_lights)}:r}async ask(e){if(this.busy||!e.trim())return;let{session:t}=this;this.input.value=e,this.update(!0),this.status.textContent="Asking Assist\u2026";try{let{destination:i,speech:s}=await this.submit({pipeline:this.picker.value,text:e.trim()},t.signal,this.card.rooms?.current);if(t.signal.aborted)return;if(!i){this.status.textContent=s||"Assist returned no response.",this.update(),this.input.select();return}this.navigate(i)}catch(i){if(t.signal.aborted)return;this.status.textContent=i.message||"Could not reach Assist. Try again.",this.update()}}navigate(e){let{card:t}=this,i=t.views.find(n=>n.id===e.floor),s=i?.rooms?.find(n=>n.id===e.room);if(!i||e.room&&!s)return t.notice("Reload the floor plan to update the available views.");this.close(),t.index!==i.id||!t.view||t.rooms?.fleet?.selected?t.loadFloor(i.id,!1,s):t.rooms?.focus(s||null);let o=t.el("nav"),a=o.querySelector("[aria-pressed=true]");if(a&&o.scrollWidth>o.clientWidth){let n=a.getBoundingClientRect().left-o.getBoundingClientRect().left;o.scrollLeft+=n-(o.clientWidth-a.clientWidth)/2}}};var Gt=`aside .assist-launch {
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
  overflow-wrap: anywhere;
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
`;var be={tower_fan:"Tower fan",tower_speed:"Speed",tower_swing:"Swing",purifier:"Purifier"},dt=(h,e)=>!!h.air_devices?.[e==="purifier"?"purifier":"tower"],_i=(h,e)=>h+"."+e,$t=h=>h==="on"?!0:h==="off"?!1:null,He=class{constructor(e){this.card=e,this.local=new Map,this.pending=new Map}clear(){for(let e of this.pending.values())clearTimeout(e.timer);this.pending.clear(),this.local.clear()}read(e,t){let i=this.card,s=i.cfg.devices[e]||{},o=_i(e,t),a=this.pending.has(o);if(t==="tower_speed"){let x=this.read(e,"tower_fan"),_=i.ha.states[x.id],{speeds:z,value:S,next:A}=me(_?.attributes,i.cfg.fan_speeds?.[e]),N=_?.entity_id===x.id&&Me(_)&&z.length>1,T=x.busy||x.on===!1,j=N&&x.on!==null&&i.ha.connected!==!1,R=!j||a||T,E=j?x.on===!1?"Idle":S==null?"\u2014":Math.round(S)+"%":"N/A";return{id:x.id,key:o,busy:a,blocked:T,disabled:R,supported:N,available:j,value:S,next:A,label:E,on:null}}let n=t==="tower_swing",r=s[t]||(n?s.tower_fan:null),l=n&&!s.tower_swing&&!!r,c=r?i.ha.states[r]:null,d=!!c&&c.entity_id===r&&$t(c.state)!==null,p=!r,f=p?this.local.get(o)===!0:d?l?r.startsWith("fan.")&&typeof c.attributes?.oscillating=="boolean"?c.attributes.oscillating:null:$t(c.state):null,u=n?this.read(e,"tower_fan"):null,g=n&&(u.busy||u.on!==!0||!s.tower_fan&&s.tower_swing),m=l&&d&&f===null;return{id:r,key:o,native:l,local:p,on:f,disabled:!!(a||g||f===null),busy:a,label:a?"Waiting":m?"Link":f===null?"N/A":g?"Idle":f?"On":"Off",missing:m,blocked:g}}refresh(){for(let[e,t]of this.pending){let i=this.read(t.room,t.kind),s=t.kind==="tower_speed"?!i.available||i.blocked||i.value!=null&&i.value!==t.before:i.on===t.target||i.on===null;(i.id!==t.id||s)&&(clearTimeout(t.timer),this.pending.delete(e))}}setVisuals(e){for(let t of this.card.home.floors)for(let i of t.rooms)if(i.air_devices){let s=this.read(i.id,"tower_fan").on===!0,o=(n,r)=>{e[":device:"+i.id+":"+n]=r};o("tower_fan",s);let a=this.read(i.id,"tower_swing");o("tower_swing",s&&!a.blocked&&a.on===!0),o("purifier",this.read(i.id,"purifier").on===!0)}}async toggle(e,t){let i=this.card;if(!Object.hasOwn(be,t)||!i.floor?.rooms.some(m=>m.id===e&&dt(m,t)))return;let{id:s,key:o,native:a,on:n,disabled:r,local:l,next:c,value:d}=this.read(e,t);if(r)return;let p=t==="tower_speed",f=p?c:!n;if(l){this.local.set(o,f),i.sync(),i.notice(be[t]+" preview only. Link it in Devices.",1800);return}if(!/^(fan|switch)\.[a-z0-9_]+$/.test(s))return;let u={id:s,room:e,kind:t,target:f,before:d},g=m=>{this.pending.get(o)===u&&(clearTimeout(u.timer),this.pending.delete(o),i.sync(),i.notice(be[t]+m))};this.pending.set(o,u),u.timer=setTimeout(()=>g(" did not report a change."),7e3),i.sync();try{p?await i.ha.callService("fan","set_percentage",{entity_id:s,percentage:f}):a?await i.ha.callService("fan","oscillate",{entity_id:s,oscillating:f}):await i.ha.callService(s.split(".")[0],f?"turn_on":"turn_off",{entity_id:s})}catch{g(" could not be changed.")}}paint(e){let{roomId:t,air:i}=e.item,s=this.read(t,i),o=be[i],a=s.missing?"Link the swing switch in Devices":s.blocked?"Turn on the tower fan first":s.label==="N/A"?"Unavailable":s.label,n=i==="tower_speed"&&!s.disabled?" \xB7 Next "+s.next+"% \xB7 Hold for details":"",r=o+" \xB7 "+a+(i==="tower_speed"&&s.busy?" \xB7 Waiting":n)+(s.local?" \xB7 Preview only":"");for(let l of[e.btn,e.docked?.btn,e.footer])l&&(l.dataset.air=i,s.local&&(l.dataset.preview="true"),l.disabled=s.disabled,l.setAttribute("aria-label",r),l.setAttribute("aria-busy",String(s.busy)),l.title=r,s.on===null?(l.removeAttribute("role"),l.removeAttribute("aria-checked")):(l.setAttribute("role","switch"),l.setAttribute("aria-checked",String(s.on&&!s.blocked))),l===e.footer?l.lastChild.textContent=o+" \xB7 "+s.label:l.querySelector(".reading").textContent=s.label)}};var We=class{constructor(e){this.card=e,this.pending=new Map,this.preview=new Map}clear(){for(let{timer:e}of this.pending.values())clearTimeout(e);this.pending.clear(),this.preview.clear()}refresh(){for(let[e,t]of this.pending){let i=this.card.ha.states[e]?.state;(i===t.target||!["on","off"].includes(i))&&(clearTimeout(t.timer),this.pending.delete(e))}}async toggle(e){let t=this.card;if(!t.floor?.rooms.some(c=>c.id===e&&c.water_pump===!0))return;let i=t.cfg.devices[e]?.water_pump;if(!i){this.preview.set(e,!this.preview.get(e)),t.sync(),t.notice("Pump preview only. Link a switch or toggle helper in Devices.",2e3);return}let s=At(i),o=t.ha.states[i];if(!s||o?.entity_id!==i||!["on","off"].includes(o.state)||this.pending.has(i))return;let a=o.state==="on"?"off":"on",n=(t.floor.short_name||t.floor.name)+" pump",r={target:a},l=c=>{this.pending.get(i)===r&&(clearTimeout(r.timer),this.pending.delete(i),t.sync(),t.notice(n+c))};this.pending.set(i,r),r.timer=setTimeout(()=>l(" did not report a change."),7e3),t.sync();try{await t.ha.callService(s,"turn_"+a,{entity_id:i})}catch{l(" could not be switched.")}}paint(e){let{pump:t,entity:i,location:s}=e.item,o=i?this.card.ha.states[i]:null,a=i?o?.entity_id===i?o.state:null:this.preview.get(t)?"on":"off",n=this.pending.has(i),r=a==="on"||a==="off",l=n?"Waiting":r?a==="on"?"On":"Off":"Unavailable",c=s+" \xB7 Water pump \xB7 "+l+(i?"":" \xB7 Preview only");for(let d of[e.btn,e.docked?.btn,e.footer])d&&(d.dataset.pump=t,i||(d.dataset.preview="true"),d.disabled=n||!r,d.setAttribute("aria-busy",String(n)),d.setAttribute("aria-label",c),d.title=c,r?(d.setAttribute("role","switch"),d.setAttribute("aria-checked",String(a==="on"))):(d.removeAttribute("role"),d.removeAttribute("aria-checked")),d===e.footer?d.lastChild.textContent="Water pump \xB7 "+l:d.querySelector(".reading").textContent=r?l:"N/A")}};var Ue=class{constructor(e){this.card=e,this.lights=new Map}clear(){clearTimeout(this.gate?.timer),this.gate=null;for(let e of this.lights.values())clearTimeout(e.timer);this.lights.clear()}gateReady(e){let t=this.card.ha.states;return this.gate?!1:e.gate_lock!=null?this.card.ha.connected!==!1&&!e.gate_switch&&t[e.gate_lock]?.state==="locked"&&K(e,t[e.entity])===0:!!e.gate_switch&&K(e,t[e.entity])!=null&&["on","off"].includes(t[e.gate_switch]?.state)}gatePosition(e){return!this.gate||this.gate.sensorOnly?e:(this.gate.target===e&&(clearTimeout(this.gate.timer),this.gate=null),this.gate?.unlock?e:this.gate?.target??e)}async commandGate(e){if(!this.gateReady(e))return;let t=this.card,i=K(e,t.ha.states[e.entity]),s=e.gate_lock?{unlock:!0,target:1}:Pe(e)?{sensorOnly:!0}:{target:1-i},o=a=>{this.gate===s&&(clearTimeout(s.timer),this.gate=null,t.sync(),t.notice(a))};this.gate=s,s.sensorOnly||(s.timer=setTimeout(()=>o(s.unlock?"Opening unconfirmed. Check the door sensor.":"Gate position unconfirmed. Check the gate sensor."),De(e)*1e3)),t.sync();try{if(s.unlock){await t.ha.callService("lock","unlock",{entity_id:e.gate_lock});return}await t.ha.callService("switch","toggle",{entity_id:e.gate_switch}),s.sensorOnly&&this.gate===s&&(this.gate=null,t.sync())}catch{o(s.unlock?"Unlock failed. Check the lock.":"Gate command failed. Check the switch.")}}level(e,t=!1){let i=Et("light",this.card.ha.states[e]),s=this.lights.get(e);return s&&(i==null||+(i>0)===s.target)&&(clearTimeout(s.timer),this.lights.delete(e)),t&&s?.target===1?i:this.lights.get(e)?.target??i}async changeLight(e,t){if(this.lights.has(e))return;let i=this.card,s=Nt(i.ha.states[e]);if(!s||s[2].entity_id!==e)return;let o=s[1]==="turn_on"?1:0;if(t!=null&&o!==t)return;let a={target:o},n=r=>{this.lights.get(e)===a&&(clearTimeout(a.timer),this.lights.delete(e),i.sync(),i.notice(r+" "+e))};this.lights.set(e,a),a.timer=setTimeout(()=>n("Waiting for state timed out for"),6e3),i.sync();try{return await i.ha.callService(...s),!0}catch{return n("Unable to change"),!1}}};function Xt(h){let e=[[1800,255,126,0],[2700,255,169,87],[4e3,255,206,157],[5e3,255,228,206],[6500,255,254,250],[9e3,210,223,255]],t=Math.max(1800,Math.min(9e3,h)),i=e.findIndex(([n],r)=>r>0&&n>=t),s=e[i-1],o=e[i],a=(t-s[0])/(o[0]-s[0]);return[1,2,3].reduce((n,r)=>n*256+Math.round(s[r]+a*(o[r]-s[r])),0)}function Yt(h,e,t){let i=e?.attributes||{},s=String(i.effect??"").trim().toLowerCase().replace(/[\s_-]+/g,""),o=["","off","none","static","staticcolor","staticcolour","fixed","solid","solidcolor","solidcolour","default","normal","noeffect","disabled","steady","0"];if(!h.color_temp&&("effect"in i?!o.includes(s):t))return-1;let a=Number.isFinite(i.color_temp_kelvin)&&i.color_temp_kelvin>0?i.color_temp_kelvin:Number.isFinite(i.color_temp)&&i.color_temp>0?1e6/i.color_temp:null;if(a&&(h.color_temp||i.color_mode==="color_temp"))return Xt(a);if(Array.isArray(i.rgb_color)&&i.rgb_color.length===3&&i.rgb_color.every(n=>Number.isFinite(n)&&n>=0&&n<=255))return i.rgb_color.reduce((n,r)=>n*256+Math.round(r),0);if(Array.isArray(i.hs_color)&&i.hs_color.length===2&&i.hs_color.every(Number.isFinite)){let[n,r]=i.hs_color;if(n>=0&&n<=360&&r>=0&&r<=100)return[5,3,1].reduce((l,c)=>{let d=(c+n/60)%6,p=1-r/100*Math.max(0,Math.min(d,4-d,1));return l*256+Math.round(255*p)},0)}if(!i.color_mode&&a)return Xt(a);if(e?.entity_id?.startsWith("light.")){if(h.color_temp&&(!i.color_mode||i.color_mode==="color_temp"))return null;let n=["white","color_temp","brightness","onoff"],r=i.supported_color_modes;return n.includes(i.color_mode)||Array.isArray(r)&&r.length&&r.every(l=>n.includes(l))?16777215:null}return/^#[a-f0-9]{6}$/i.test(h.color)?parseInt(h.color.slice(1),16):16742336}var Ci={power:["voltage","rpm","fuel_rate"],controls:["gear","throttle","speed"],air:["intake","coolant"],rear:["rear_temp","rear_battery"],front:["front_temp","front_battery"]},Zt={voltage:"12 V",rpm:"Engine",fuel_rate:"Fuel rate",intake:"Intake",coolant:"Water",front_temp:"Tyre",rear_temp:"Tyre",front_battery:"TPMS",rear_battery:"TPMS"};function Kt(h,e,t,i){let s=[];for(let[n,r]of Object.entries(Ci)){let l=i[n],c=r.map(f=>t.find(u=>u.key===f)).filter(Boolean);if(!l&&!c.length)continue;let d=document.createElement("div");d.className="bike-group",d.dataset.part=n;let p=l?.wire;p||(p=document.createElementNS("http://www.w3.org/2000/svg","g"),p.innerHTML='<path/><circle r="3.6"/>',e.append(p)),l&&d.append(l.tag);for(let{key:f,button:u}of c)Zt[f]&&(u.firstChild.textContent=Zt[f]),d.append(u);h.append(d),s.push({key:n,block:d,wire:p,buttons:c,wheel:l})}function o(){for(let{block:n,wire:r,buttons:l,wheel:c}of s)n.hidden=!c&&l.every(d=>d.button.hidden),r.style.display=n.hidden?"none":""}function a(n,r,l,c){let{front:d,rear:p}=n;if(!d||!p)return;let f=qe(r,l),u=r/2,g=Math.min(r*.32,Math.max(146,l*.36)),m=l/2-f*.32,b=Math.max(4,(m-(l<460?85:r<541?124:106))*.48),y=l-b,x=d[0]<p[0]?-1:1,_=Math.min(r*.283,Math.max(72,f*.301)),z={power:-g,controls:0,air:g,front:x*_,rear:-x*_};for(let{key:S,block:A,wire:N}of s){let T=S==="front"||S==="rear",j=u+z[S],R=T?y:b;A.style.left=j+"px",A.style.top=R+"px",A.classList.toggle("lower",T);let E=S==="power"?.5:S==="air"?.68:.64,[X,Y]=n[S]||c?.[S]||[p[0]+(d[0]-p[0])*E,p[1]+(d[1]-p[1])*E-f*(S==="controls"?.29:S==="power"?.025:.155)];N.firstChild.setAttribute("d","M"+j+" "+(R+(T?-10:10))+" L"+X+" "+Y),N.lastChild.setAttribute("cx",X),N.lastChild.setAttribute("cy",Y)}}return{place:a,sync:o}}function re(h,e){return e?.vehicle_names?.[h.node]?.trim()||h.name||h.node.replace(/([a-z])([A-Z])/g,"$1 $2").replaceAll("_"," ")}function te(h){let e=String(h?.state??"").trim().toLowerCase();return e==="idle"?!!h.entity_id?.startsWith("media_player."):["on","active","running","playing","paused","buffering","heat","heating","cooking","true"].includes(e)?!0:["off","standby","inactive","false"].includes(e)?!1:e&&Number.isFinite(Number(e))&&Number(e)>=0?Number(e)>0:null}function Si(h,e=1){if(!String(h?.state??"").trim()||!Number.isFinite(Number(h.state)))return"\u2014";let t=10**e,i=Math.round((Number(h.state)+Number.EPSILON)*t)/t;return[String(i),h.attributes?.unit_of_measurement].filter(Boolean).join(" ")}function H(h,e){h.dispatchEvent(new CustomEvent("hass-more-info",{bubbles:!0,composed:!0,detail:{entityId:e}}))}function we(h,e,t){t?.startsWith("light.")&&(h.setAttribute("aria-keyshortcuts","Shift+Enter"),le(h,()=>H(e,t)))}function le(h,e){let t=h.onclick,i,s,o=!1;function a(){clearTimeout(s),i=null}h.onpointerdown=n=>{a(),!(!n.isPrimary||n.button!==0)&&(o=!1,i=[n.clientX,n.clientY],s=setTimeout(()=>{h.isConnected&&!h.disabled&&h.getClientRects().length&&(o=!0,e()),a()},500))},h.onpointermove=n=>{i&&Math.hypot(n.clientX-i[0],n.clientY-i[1])>8&&(o=!0,a())},h.onpointercancel=h.onpointerleave=h.onpointerup=a,h.oncontextmenu=n=>n.preventDefault(),h.onclick=n=>{(!o||n.detail===0)&&t?.(n),o=!1},h.onkeydown=n=>{n.key==="Enter"&&n.shiftKey&&(n.preventDefault(),n.repeat||e())}}function Jt(h){return G(h)===ee?ze:Le}var Ve=class{constructor(e){let t=this.root=e.el(".fleet");this.card=e,this.rows=[];let i=$(e.floor).filter(n=>Object.keys(G(n)).some(r=>e.cfg.tyres[n.node]?.[r])||Object.keys(Jt(n)).some(r=>e.cfg.vehicle_sensors[n.node]?.[r]));if(this.vehicles=i,this.mapped=new Set(i.map(n=>n.node)),!i.length)return;let s=i.every(n=>Object.keys(G(n)).some(r=>e.cfg.tyres[n.node]?.[r])),o=s?"Tyre pressure":"Vehicles";this.listTitle=s?"All tyre pressures":"All vehicles",this.button=w("tyre",o,()=>this.open?this.close():this.show(),s?"Tyres":"Vehicles"),this.button.setAttribute("aria-expanded","false");let a=this.panel=document.createElement("div");if(a.className="pressures",a.hidden=!0,a.setAttribute("role","dialog"),a.setAttribute("aria-label",o),a.innerHTML='<div class="ac-title"><b>Tyre pressure</b></div>',a.querySelector("b").textContent=o,i.length>1){let n=document.createElement("small");n.textContent=i.length+" vehicles",a.firstChild.append(n)}this.dismiss=w("close",s?"Close tyre pressure":"Close vehicles",()=>this.close()),a.firstChild.append(this.dismiss);for(let n of i){let r=re(n,e.cfg),l=G(n),c=document.createElement("div");c.className="vehicle-block",c.dataset.car=n.node,c.innerHTML=`<strong></strong><div class="axles">
      <svg aria-hidden="true" viewBox="0 0 54 96"><path d="M7 80V18Q7 4 18 4h18q11 0 11 14v62q0 11-10 11H17Q7 91 7 80Z" fill="currentColor" fill-opacity=".09"/>
      <path d="M11 26q16-6 32 0l-4 12H15zM14 64h26l3 9q-16 6-32 0zM11 38v24m32-24v24"/>
      <path d="m22 14 5-4 5 4"/></svg></div>`,l===ee&&(c.classList.add("bike"),c.querySelector("svg").innerHTML=`<rect x="23" y="3" width="8" height="19" rx="4"/>
          <rect x="22" y="72" width="10" height="21" rx="4"/>
          <path d="M27 17v7M8 25l12-4h14l12 4M16 26l-6 4m28-4 6 4M14 56h26M16 70h22"/>
          <path d="M17 35q0-11 10-11t10 11l-3 16 2 18q0 8-9 8t-9-8l2-18Z" fill="currentColor" fill-opacity=".14"/>
          <path d="M19 47q8 5 16 0M20 62h14M7 24l6-2m34 2-6-2"/>`);let d=w("chevron","Inspect "+r,()=>this.inspect(n.node,!0));d.className="inspect",c.firstChild.textContent=r,d.prepend(c.firstChild),c.prepend(d),c.querySelector('svg[viewBox="0 0 54 96"]').onclick=d.onclick;for(let[p,f]of Object.entries(l)){let u=e.cfg.tyres[n.node]?.[p];if(!u)continue;let g=w("",r+" \xB7 "+f,()=>H(e,u));g.dataset.wheel=p,g.innerHTML="<small></small><b></b>",g.firstChild.textContent=l===ee?f:p.toUpperCase(),c.lastChild.append(g),this.rows.push({btn:g,id:u,node:n.node,wheel:p,label:r+" \xB7 "+f})}a.append(c)}t.append(this.button,a),this.sync()}sync(){if(this.selected){let e=0;for(let{key:t,id:i,button:s}of this.metrics){let o=yt(t,this.card.ha.states[i]);s.hidden=!o,o&&(e++,s.lastChild.textContent!==o&&(s.lastChild.textContent=o))}this.readings.hidden=!e||!!this.bike,this.bike?.sync(),this.readings.style.setProperty("--count",e)}for(let{btn:e,id:t,label:i,tag:s,wheel:o}of this.rows){let a=Si(this.card.ha.states[t],o==="front"||o==="rear"?2:1);e.lastChild.textContent=a,e.title=i+" \xB7 "+(a==="\u2014"?"Unavailable":a),e.setAttribute("aria-label",e.title),s&&(s.lastChild.textContent=a,s.title=e.title,s.setAttribute("aria-label",e.title))}}show(){this.card.rooms.climate(null),this.open=!0,this.panel.hidden=!1,this.button.setAttribute("aria-expanded","true"),this.dismiss.focus({preventScroll:!0})}close(){this.open&&(this.open=!1,this.panel.hidden=!0,this.button.setAttribute("aria-expanded","false"),this.panel.contains(this.card.shadowRoot.activeElement)&&this.button.focus({preventScroll:!0}))}pick(e){if(this.selected||!this.button)return!1;let t=this.card.view?.pickVehicle?.(e,this.mapped);return t?(this.inspect(t,!1),!0):!1}inspect(e,t=this.fromList){let i=this.vehicles.find(c=>c.node===e);if(!i)return;let s=this.card;if(this.fromList=t,this.close(),s.rooms.climate(null),this.selected=i,s.ui.classList.add("inspecting"),!this.viewer){let c=this.viewer=document.createElement("div");c.className="inspection",c.innerHTML='<div class="inspection-top"><div class="vehicle-select"><div aria-live="polite"><small>Tyre pressure</small><b></b></div></div></div><div class="wheel-points"><svg aria-hidden="true"></svg></div><small class="orbit-hint"></small>';let d=c.firstChild,p=d.firstChild,f=w("back","Back to house",()=>this.exit(!1));if(f.className="go-house",d.prepend(f),d.append(w("tyre",this.listTitle,()=>this.exit(!0))),this.readings=document.createElement("div"),this.readings.className="vehicle-readings",c.insertBefore(this.readings,c.lastChild),this.footprint=new ResizeObserver(()=>this.fitReadings()),this.footprint.observe(this.readings),this.vehicles.length>1){let u=g=>this.inspect(this.vehicles[(this.vehicles.indexOf(this.selected)+g+this.vehicles.length)%this.vehicles.length].node);p.prepend(w("chevron","Previous vehicle",()=>u(-1))),p.append(w("chevron","Next vehicle",()=>u(1)))}s.el("main").append(c),f.focus({preventScroll:!0})}this.viewer.querySelector(".vehicle-select b").textContent=re(i,s.cfg),this.viewer.dataset.vehicle=e,this.readings.replaceChildren(),this.metrics=[];for(let[c,d]of Object.entries(Jt(i))){let p=s.cfg.vehicle_sensors[e]?.[c];if(!p)continue;let f=w("",d,()=>H(s,p));f.dataset.metric=c,f.innerHTML="<small></small><b></b>",f.firstChild.textContent=d,f.removeAttribute("aria-label"),this.readings.append(f),this.metrics.push({key:c,id:p,button:f})}this.viewer.querySelector(".vehicle-select small").textContent=this.metrics.length?"Vehicle details":"Tyre pressure";let o=this.viewer.querySelector(".wheel-points"),a=o.querySelector("svg");a.replaceChildren(),o.replaceChildren(a);let n={};for(let c of this.rows){if(c.tag=null,c.node!==e)continue;let d=c.tag=w("",c.label,()=>H(s,c.id)),p=document.createElementNS("http://www.w3.org/2000/svg","g");p.innerHTML='<path/><circle r="4.2"/>',a.append(p),d.dataset.tyre=c.wheel,d.innerHTML="<small></small><b></b>",d.firstChild.textContent=G(i)[c.wheel],o.append(d),n[c.wheel]={tag:d,wire:p}}this.bike=G(i)===ee?Kt(o,a,this.metrics,n):null,s.ui.classList.toggle("bike-view",!!this.bike),this.sync(),this.fitReadings(),this.resize?.disconnect();let r=()=>{if(this.selected!==i||!o.isConnected)return;let d=[...this.panel.querySelectorAll(".vehicle-block")].find(f=>f.dataset.car===e).querySelector(".axles svg").cloneNode(!0);d.classList.add("wheel-plan"),o.prepend(d);let p=()=>{let f=o.clientWidth,u=o.clientHeight,g=Math.min(f*.46,u*.79),m={};for(let b of Object.keys(G(i))){let y=b.length>2?0:b.endsWith("l")?-.218:.218;m[b]=[f/2+g*y,u/2+(b.startsWith("f")?-.32:.32)*g]}d.style.height=g+"px",d.style.width=g*54/96+"px",this.bike?this.bike.place(m,f,u):Qt(m,f,u,n)};this.resize=new ResizeObserver(p),this.resize.observe(o),p()},l=s.view.inspect?.(e,this.bike?.place||((c,d,p)=>Qt(c,d,p,n)),r);this.viewer.lastChild.textContent=l===!0?"Drag to rotate  \xB7  Tap a reading for details":"Tap a reading for details",l||r()}fitReadings(){if(!this.selected)return;let e=this.readings.offsetHeight;this.card.ui.style.setProperty("--metrics-height",e?e+10+"px":"0px")}exit(e=this.fromList){if(this.selected){this.selected=null,this.footprint?.disconnect(),this.card.ui.style.removeProperty("--metrics-height"),this.metrics=[],this.readings=null,this.resize?.disconnect(),this.viewer?.remove(),this.viewer=null;for(let t of this.rows)t.tag=null;this.bike=null,this.card.ui.classList.remove("inspecting","bike-view"),this.card.view?.inspect?.(null),e?this.show():this.button.focus({preventScroll:!0})}}dispose(){this.selected&&this.exit(!1),this.root.replaceChildren()}};function Qt(h,e,t,i){let s=e<580,o=t<300,a=Math.min(e*(s?.32:.35),t*.62+66,e/2-(s?56:72)),n=Math.min(t/2-(o?27:43),Math.max(t*.31,Math.min(e*.32,t*.36))),r=Object.entries(h).sort((c,d)=>c[1][1]-d[1][1]),l=r.length/2;for(let c of[0,1]){let d=r.slice(c*l,(c+1)*l).sort((p,f)=>p[1][0]-f[1][0]);for(let[p,[f,[u,g,m]]]of d.entries()){if(!i[f])continue;let{tag:b,wire:y}=i[f];y.classList.toggle("opposite",!!m);let x=l===1?u>=e/2:p===1,_=e/2+(x?a:-a),z=t/2+(c?n:-n);b.style.left=_+"px",b.style.top=z+"px",y.firstChild.setAttribute("d","M"+_+" "+z+" L"+u+" "+g),y.lastChild.setAttribute("cx",u),y.lastChild.setAttribute("cy",g)}}}var ce=h=>h.connected===!1?{}:h.states,Ai=["stove","dishwasher","washer"],ke=(h,e)=>({washer:"Washing machine",dishwasher:"Dishwasher",stove:e.hob_layout==="induction_3"?"Induction hob":"Stove",tv:"TV"})[h],ye=h=>h?.state!=null&&!["unknown","unavailable","none",""].includes(String(h.state).trim().toLowerCase()),ei=h=>String(h||"").trim().replace(/[_-]+/g," ").replace(/^./,e=>e.toUpperCase()).slice(0,56);function Mi(h){if(!ye(h))return"";let e=String(h.state).trim(),t=(h.attributes?.unit_of_measurement||"min").toLowerCase(),i=/^(\d{1,3}):([0-5]\d)(?::([0-5]\d))?$/.exec(e),s=i?Number(i[1])*60+Number(i[2])+Number(i[3]||0)/60:Number(e)*({s:1/60,sec:1/60,min:1,minutes:1,h:60,hr:60}[t]??NaN);if(!Number.isFinite(s)||s<=0||s>10080)return"";let o=Math.ceil(s),a=Math.floor(o/60),n=o%60;return(a?a+" h ":"")+(n?n+" min ":"")+"left"}function ht(h,e={},t){let i=e[t],s=h[i],o=h[e[t+"_cycle"]],a=h[e[t+"_remaining"]],n=te(s),r=i?ye(s)?n===null?ei(s.state):n?"On":"Off":"Unavailable":"Unlinked",l=t!=="stove"&&n!==!1&&ye(s)&&ye(o)?ei(o.state):"",c=/^(idle|standby|off|finished|complete|completed|done|end|error|fault|cancelled)$/i.test(l),d=t!=="stove"&&n!==!1&&ye(s)&&!c?Mi(a):"",p=s?.attributes?.unit_of_measurement,f=n&&["W","kW"].includes(p)&&Number.isFinite(Number(s.state))?Number(Number(s.state).toFixed(p==="W"?0:2))+" "+p:"";return{id:i,power:n,status:r,stage:l,left:d,reading:f,summary:[l||r,d||f].filter(Boolean).join(" \xB7 ")}}var Li={stove:'<rect x="6" y="6" width="52" height="52" rx="6" fill="#283331"/><g fill="none" stroke="#bdcecb" stroke-width="1.7"><circle cx="20" cy="19" r="7"/><circle cx="20" cy="40" r="9"/><circle cx="43" cy="30" r="12"/></g><path d="M15 53h9m4 0h9m4 0h8" stroke="#abb8b6"/><rect class="a-glow" x="6" y="6" width="52" height="52" rx="6" stroke="#ff874b" stroke-width="3" fill="none"/>',dishwasher:'<rect x="10" y="4" width="44" height="56" rx="4" fill="#9da9a8"/><rect x="11" y="5" width="42" height="50" rx="3" fill="#fffefa"/><path d="M11 17h42M15 56h34" stroke="#bac6c3"/><rect x="21" y="20" width="22" height="4" rx="2" fill="#7c8987"/><rect x="37" y="9" width="12" height="5" rx="1" fill="#263434"/><path d="M39 11.5h8" stroke="#5de1dc" stroke-width="2" class="a-glow"/><circle cx="17" cy="11" r="2" fill="#627372"/><circle cx="24" cy="11" r="2" fill="#9da9a8"/>',washer:'<rect x="10" y="4" width="44" height="56" rx="4" fill="#505c65"/><path d="M11 17h42M14 55h36" stroke="#98a7af"/><rect x="14" y="8" width="10" height="5" rx="1" fill="#9da9a8"/><circle cx="31" cy="11" r="4" fill="#efefea"/><rect x="38" y="8" width="12" height="6" rx="1" fill="#29353c"/><path d="M40 11h8" stroke="#65f2ea" stroke-width="2" class="a-glow"/><circle cx="32" cy="36" r="15" stroke="#aebbbc" stroke-width="3" fill="#26353e"/><path class="a-glow" d="M20 37q6-4 12 0t12 0a12 12 0 0 1-24 0" fill="#62babc"/><path d="M25 35q0-5 5-7" fill="none" stroke="#bdcfda" stroke-width="2" stroke-linecap="round"/>'};function V(h,e,t){let i=document.createElement(h);return i.className=e,t&&(i.textContent=t),i}var Be=class{constructor(e){this.card=e,this.rows=[],this.waiting=new Map,this.button=w("appliances","Appliances",()=>this.show(),"Appliances"),this.button.className="appliance-menu",this.button.hidden=!0,this.button.setAttribute("aria-haspopup","dialog"),this.count=V("b","appliance-count"),this.button.append(this.count),e.el("aside").insertBefore(this.button,e.sun);let t=this.dialog=V("dialog","appliances");t.setAttribute("aria-labelledby","appliance-heading"),t.innerHTML='<div class="a-head"><div><h2 id="appliance-heading">Appliances</h2><p></p></div></div><div class="a-list"></div><div class="a-request" hidden><h3></h3><p></p><div></div></div><p class="a-message" role="status"></p>',e.ui.append(t),this.header=t.querySelector(".a-head"),this.header.append(w("close","Close appliances",()=>t.close())),this.list=t.querySelector(".a-list"),this.tabs=V("div","a-tabs"),this.tabs.setAttribute("role","group"),this.tabs.setAttribute("aria-label","Choose appliance"),this.list.before(this.tabs),this.summary=this.header.querySelector("p"),this.message=t.querySelector(".a-message"),this.request=t.querySelector(".a-request"),this.cancel=w("","Cancel",()=>this.reset(!0),"Cancel"),this.confirm=w("","Confirm",()=>this.send(),"Confirm"),this.request.querySelector("div").append(this.cancel,this.confirm),t.onclick=i=>{i.target===t&&t.close()},t.oncancel=i=>{this.target&&(i.preventDefault(),this.reset(!0))},t.onclose=()=>this.reset(!1)}clear(){this.dialog.close(),this.reset(!1);for(let e of this.rows)e.request?.abort(),e.url&&URL.revokeObjectURL(e.url);this.rows=[],this.selected=null,this.tabs.replaceChildren(),this.list.replaceChildren();for(let e of this.waiting.values())clearTimeout(e.timer);this.waiting.clear(),this.button.hidden=!0,this.card.ui.classList.remove("has-appliances")}bind(e){this.clear();for(let t of Ai)for(let i of e.floors)for(let s of i.rooms){if(!s.fixtures?.[t]||t==="stove"&&s.hob_layout!=="induction_3")continue;let o=this.card.cfg.devices[s.id]||{},a=ke(t,s),n={k:t,floor:i,room:s,fields:o,label:a,id:o[t]};this.rows.push(n);let r=n.tab=w("",a+" \xB7 "+s.name,()=>this.select(n),{stove:"Hob",dishwasher:"Dishwasher",washer:"Washer"}[t]);r.dataset.selectMachine=t,this.tabs.append(r);let l=n.item=V("article","a-item");l.dataset.machine=t;let c=V("div","a-top"),d=V("div","a-art"),p=V("div","a-copy");d.innerHTML='<svg viewBox="0 0 64 64" aria-hidden="true">'+Li[t]+"</svg>",n.status=V("b","a-status"),n.text=V("div","a-meta"),p.append(V("div","a-room",(i.short_name||i.name)+" \xB7 "+s.name),n.text),n.art=d,n.art.setAttribute("aria-hidden","true"),c.append(p,n.status);let f=V("div","a-actions"),u=w("locate","View "+a+" in 3D",()=>this.locate(n),"Locate");n.details=w("","Details for "+a,()=>{this.dialog.close(),H(this.card,n.id)},"Details"),n.power=w("power","Power",()=>this.change(n),"Power"),n.power.className="a-power",f.append(u,n.details,n.power),l.append(d,c,f),this.list.append(l)}if(this.rows.length>1)for(let t of this.rows)this.rows.some(i=>i!==t&&i.k===t.k)&&(t.tab.textContent=t.label+" \xB7 "+(t.floor.short_name||t.floor.name)+" "+t.room.name);this.tabs.hidden=this.rows.length<2,this.button.hidden=!this.rows.length,this.card.ui.classList.toggle("has-appliances",!!this.rows.length),this.sync()}at(e,t,i,s,o){let a,n=1/0;for(let r of this.rows){if(r.floor.id!==e.id||o&&o.id!==r.room.id||!r.id&&this.card.hideUnlinked)continue;let[l,c,d]=r.room.fixtures[r.k],[p,f]=t.project([l,c+e.elevation,d]),[u,g]=t.project([l+.38,c+e.elevation,d]),m=Math.hypot(p-i,f-s);m<n&&m<Math.max(12,Math.min(68,Math.hypot(u-p,g-f)))&&(a=r,n=m)}return a}find(e,t,i){return this.rows.find(s=>s.k===e&&s.id===t&&(!i||s.room.id===i))}has(e,t,i){return!!this.find(e,t,i)}show(e,t,i){let s=this.find(e,t,i)||this.rows.find(o=>o.room.id===this.card.rooms?.current?.id)||this.rows.find(o=>o.floor.id===this.card.index)||this.rows[0];s&&(this.card.showSettings(!1),this.reset(!1),this.select(s),this.dialog.open||this.dialog.showModal(),this.dialog.scrollTop=0)}select(e){if(!this.target){this.selected=e,this.header.querySelector("h2").textContent=e.label,this.message.textContent="";for(let t of this.rows)t.item.hidden=t!==e,t.tab.setAttribute("aria-pressed",t===e);this.sync(),this.picture(e)}}async picture(e){let t=e.room.appliance_images?.[e.k];if(!t||e.request||e.url)return;let i=e.request=new AbortController;try{let o=await(await Z(this.card.ha,this.card.cfg.house,t,i.signal)).blob();if(i.signal.aborted)return;e.url=URL.createObjectURL(o);let a=new Image;a.alt="",a.src=e.url,await a.decode(),i.signal.aborted||e.art.replaceChildren(a)}catch{e.url&&URL.revokeObjectURL(e.url),e.url=null}finally{e.request=null}}async locate(e){let t=this.card;this.dialog.close(),t.index!==e.floor.id&&await t.loadFloor(e.floor.id),!(t.index!==e.floor.id||!t.rooms)&&t.rooms.focus(e.room,e.k)}reset(e){let t=this.target?.row;this.target=null,this.tabs.hidden=this.rows.length<2,this.list.hidden=!1,this.request.hidden=!0,e&&t?.power.focus()}updateRow(e){let{fields:t,k:i,id:s,label:o}=e,a=this.card,{power:n,reading:r,status:l,stage:c,left:d}=ht(ce(a.ha),t,i),p=this.waiting.get(s);p&&n===p.desired&&(clearTimeout(p.timer),this.waiting.delete(s));let f=this.waiting.has(s);e.item.dataset.state=n===!0?"on":n===!1?"off":"unknown",e.tab.dataset.state=e.item.dataset.state,e.status.textContent=f?"Waiting\u2026":l,e.text.textContent=s?l==="Unavailable"?"Check connection":[c,d,r].filter(Boolean).join(" \xB7 ")||(i==="stove"?"Whole hob power":"Power status"):"Link in Devices";let u=i!=="stove"&&/^(switch|input_boolean)\./.test(s||"");e.power.hidden=!a.appliancePreview&&!u,e.details.hidden=!s||!!a.appliancePreview,e.power.disabled=f||n==null;let g=n==null?"Power":n?"Turn off":"Turn on";return e.power.lastElementChild.textContent=g,e.power.setAttribute("aria-label",g+" "+o),e.power.setAttribute("aria-busy",f),n===!0}sync(){if(!this.rows.length)return;let e=0;for(let t of this.rows)this.updateRow(t)&&e++;this.count.textContent=e,this.count.hidden=!e,this.button.title="Appliances \xB7 "+e+" on",this.summary.textContent=(this.card.appliancePreview?"Preview \xB7 ":"")+e+" of "+this.rows.length+" on",this.target&&!this.valid(this.target)&&(this.reset(!1),this.message.textContent="Status changed. Check the appliance and try again.")}change(e){let t=this.card,i=ce(t.ha)[e.id];if(!this.dialog.open||!this.rows.includes(e)||this.waiting.has(e.id))return;let s=te(i);if(s==null)return;if(t.appliancePreview){t.appliancePreview(e.k,!s);return}if(this.target={row:e,original:i.state,id:e.id},!this.valid(this.target)){this.reset(!1);return}let o=s?"Turn off":"Turn on";this.request.querySelector("h3").textContent=o+" the "+e.label.toLowerCase()+"?",this.request.querySelector("p").textContent=(i.attributes?.friendly_name||e.id)+" \xB7 "+e.floor.short_name+" \xB7 "+e.room.name+". "+(s?"This may interrupt an active cycle.":"This changes power only. No program is selected."),this.confirm.textContent=o,this.confirm.setAttribute("aria-label",o),this.tabs.hidden=!0,this.list.hidden=!0,this.request.hidden=!1,this.message.textContent="",this.cancel.focus()}valid({row:e,id:t,original:i}){let s=this.card;return this.rows.includes(e)&&e.k!=="stove"&&/^(switch|input_boolean)\.[a-z0-9_]+$/.test(t)&&(i==="on"||i==="off")&&s.cfg.devices[e.room.id]?.[e.k]===t&&ce(s.ha)[t]?.state===i}async send(){let e=this.target,t=this.card;if(!e||!this.dialog.open)return;if(this.reset(!1),!this.valid(e)||!t.isConnected||document.hidden||this.waiting.has(e.id)){this.message.textContent="Status changed. Check the appliance and try again.";return}let i=e.original==="off",s=a=>{this.waiting.get(e.id)===o&&(clearTimeout(o.timer),this.waiting.delete(e.id),this.message.textContent=a,this.sync())},o={desired:i,timer:setTimeout(()=>s("No updated power state received. Check the machine."),15e3)};this.waiting.set(e.id,o),this.sync();try{await t.ha.callService(e.id.split(".")[0],i?"turn_on":"turn_off",{entity_id:e.id})}catch{s("Power command failed. Check the connection and try again.")}}};var Ge=class{constructor(e){if(this.card=e,this.groups=e.home.floors.flatMap(a=>a.rooms.flatMap(n=>{let r=[...new Set(e.cfg.cameras[n.id]||[])];return r.length?[{floor:a.id,room:n.id,name:n.name||n.id,label:(a.name||a.id)+" \xB7 "+(n.name||n.id),feeds:r}]:[]})),!this.groups.length)return;this.trigger=w("cctv","Cameras",()=>this.open(),"Cameras"),this.trigger.className="show-feeds",this.trigger.setAttribute("aria-haspopup","dialog"),this.count=document.createElement("b"),this.trigger.append(this.count),e.el(".view-tools").prepend(this.trigger);let t=this.dialog=document.createElement("dialog");t.className="feeds",t.setAttribute("aria-label","Room cameras"),t.innerHTML=`<div class="feeds-head"><select aria-label="Camera area"></select></div>
   <div class="monitor"></div>
   <div class="transport"><div class="feed-caption" aria-live="polite"><b></b><small></small></div></div>
   <div class="feed-list" aria-label="Cameras in this area"></div>`,e.ui.append(t),this.area=t.querySelector("select");for(let a of this.groups)this.area.add(new Option(a.label,a.room));this.area.onchange=()=>this.choose(this.groups.find(a=>a.room===this.area.value),0),this.area.disabled=this.groups.length===1,this.monitor=t.querySelector(".monitor"),this.list=t.querySelector(".feed-list"),this.caption=t.querySelector(".feed-caption b"),this.subtitle=t.querySelector(".feed-caption small"),this.prev=w("chevron","Previous camera",()=>this.move(-1)),this.next=w("chevron","Next camera",()=>this.move(1));let i=t.querySelector(".transport");i.prepend(this.prev),i.append(this.next);let s=t.firstChild;this.mode=w("","Camera mode",()=>{this.still=!this.still,this.refresh(!0)},"Live"),this.mode.className="feed-mode",this.exit=w("close","Close cameras",()=>this.close()),s.append(this.mode,w("sensor","Camera details",()=>{let a=this.id;this.close(),H(e,a)}),this.exit),t.onclick=a=>{a.target===t&&this.close()},t.oncancel=a=>{a.preventDefault(),this.close()},t.onkeydown=a=>{a.target!==this.area&&["ArrowLeft","ArrowRight"].includes(a.key)&&(a.preventDefault(),this.move(a.key==="ArrowLeft"?-1:1))};let o;this.monitor.ontouchstart=a=>{o=a.touches.length===1?a.touches[0]:null},this.monitor.ontouchend=a=>{if(!o||a.touches.length)return;let n=a.changedTouches[0],r=n.clientX-o.clientX,l=n.clientY-o.clientY;o=null,Math.abs(r)>52&&Math.abs(r)>Math.abs(l)*2&&this.move(r<0?1:-1)},this.focus(null)}focus(e){if(!this.trigger||(this.group=this.groups.find(i=>e?i.room===e.id:i.floor===this.card.floor.id)||(e?null:this.groups[0]),this.trigger.hidden=!this.group,!this.group))return;let t=e?this.group.feeds.length:new Set(this.groups.flatMap(i=>i.feeds)).size;this.count.textContent=t,this.trigger.title="Cameras \xB7 "+(e?this.group.name+" \xB7 ":"")+t,this.trigger.setAttribute("aria-label",this.trigger.title)}open(){!this.group||this.dialog.open||(this.card.rooms.fleet.close(),this.card.rooms.climate(null),this.still=!1,this.dialog.showModal(),this.card.view?.pause?.(!0),this.choose(this.group,0),this.exit.focus({preventScroll:!0}))}choose(e,t){this.active=e,this.area.value=e.room,this.index=t,this.id=e.feeds[t],this.prev.hidden=this.next.hidden=this.list.hidden=e.feeds.length<2,this.list.dataset.room!==e.room&&(this.list.dataset.room=e.room,this.list.replaceChildren(...e.feeds.map((s,o)=>w("",s,()=>this.choose(e,o),s)))),this.refresh(!0);let i=this.list.children[t];this.list.scrollLeft=i.offsetLeft-(this.list.clientWidth-i.offsetWidth)/2}move(e){let t=this.active;t.feeds.length>1&&this.choose(t,(this.index+e+t.feeds.length)%t.feeds.length)}release(){this.request?.abort(),this.request=null,this.url&&URL.revokeObjectURL(this.url),this.url=null,this.child=null,this.monitor.replaceChildren()}refresh(e=!1){if(!this.dialog?.open)return;let t=this.card.ha,i=this.id,s=t.states[i],o=r=>t.states[r]?.attributes?.friendly_name||r.slice(7).replaceAll("_"," "),a=!!s&&!["unavailable","unknown","off"].includes(s.state),n=typeof window.loadCardHelpers!="function";if(!e&&this.available===a&&this.child&&(this.child.hass=t),!(!e&&this.available===a&&this.active.feeds.every((r,l)=>this.states[l]===t.states[r]))&&(this.states=this.active.feeds.map(r=>t.states[r]),this.caption.textContent=o(i),this.subtitle.textContent="Camera "+(this.index+1)+" of "+this.active.feeds.length+(a?this.still||n?" \xB7 Snapshot":"":s?.state==="off"?" \xB7 Camera off":" \xB7 Unavailable"),this.mode.lastChild.textContent=n?"Refresh":this.still?"Go live":"Snapshot",this.mode.title=n?"Refresh snapshot":this.still?"Request live view":"Use snapshot",this.mode.setAttribute("aria-label",this.mode.title),this.mode.disabled=!a,this.active.feeds.forEach((r,l)=>{let c=this.list.children[l];c.lastChild.textContent=c.title=o(r),c.setAttribute("aria-label",o(r)),c.setAttribute("aria-pressed",l===this.index)}),!(!e&&this.available===a&&a))){if(this.available=a,this.release(),!a){this.monitor.textContent=s?.state==="off"?"Camera is off":"Camera unavailable";return}this.mount()}}async mount(){let e=this.request=new AbortController;this.monitor.textContent="Opening camera\u2026";try{if(typeof window.loadCardHelpers!="function"){let s=await this.card.ha.callApiRaw("GET","camera_proxy/"+this.id,void 0,void 0,e.signal);if(!s.ok)throw Error();let o=await s.blob();if(e.signal.aborted)return;let a=document.createElement("img");if(a.className="feed-snapshot",a.alt=this.caption.textContent,a.src=this.url=URL.createObjectURL(o),await a.decode(),e.signal.aborted)return;this.monitor.replaceChildren(a);return}let t=await window.loadCardHelpers();if(e!==this.request)return;let i=t.createCardElement({type:"picture-entity",entity:this.id,camera_view:this.still?"auto":"live",show_name:!1,show_state:!1,aspect_ratio:"16:9",fit_mode:"contain",tap_action:{action:"none"},hold_action:{action:"none"}});if(i.localName==="hui-error-card")throw Error();i.hass=this.card.ha,this.child=i,this.monitor.replaceChildren(i)}catch{if(e!==this.request)return;this.monitor.textContent="Could not load this view. ",this.monitor.append(w("","Retry camera",()=>this.refresh(!0),"Retry"))}}close(){this.dialog?.open&&(this.release(),this.states=[],this.dialog.close(),this.card.view?.pause?.(document.hidden||this.card.offscreen))}dispose(){this.close(),this.dialog?.remove(),this.trigger?.remove()}};function F(h,e,t){let i=document.createElement(h);return i.className=e,t!=null&&(i.textContent=t),i}function $e(h){let[e,t,i,s]=h.bounds;return[(e+i)/2,.19,(t+s)/2]}function ti(h,{bounds:[e,t,i,s]}){let[o]=h([0,0,0]),a=Math.abs(h([1,0,0])[0]-o),n=Math.abs(h([0,0,1])[0]-o),r=Math.hypot(a,n),l=r?Math.min((i-e)*r/a,(s-t)*r/n):0;return{units:l,pixels:l*r}}function ii(h,e,t,i,s,o){if(h<0||h>i||e<0||e>s||i<t+8||s<88)return;let n=m=>Q(m,t/2+4,i-t/2-4),r=m=>Q(m,80/2+4,s-80/2-4),l=n(h),c=r(e+11),d=(m,b)=>o.every(([y,x,_,z])=>Math.abs(m-y)>=(_+t)/2+4||Math.abs(b-x)>=(z+80)/2+4);if(d(l,c))return[l,c,t,80];let p=new Set([l]),f=new Set([c]);for(let[m,b,y,x]of o)for(let _ of[-1,1])p.add(n(m+_*((y+t)/2+5))),f.add(r(b+_*((x+80)/2+5)));let u,g=106;for(let m of p)for(let b of f){let y=Math.hypot(m-h,b-e-11);y<g&&d(m,b)&&(u=[m,b,t,80],g=y)}return u}function _e(h){return h&&!["unavailable","unknown"].includes(h.state)}function si(h){let e=h?.split(".")[0];return e==="climate"?"climate":!e||e==="light"?"bulb":["button","input_button","scene"].includes(e)?"play":["switch","input_boolean","fan"].includes(e)?"power":"sensor"}function zi(h,e,t,i,s){let o=t+.15,[a,n]=h([0,o,0]),[r,l]=h([1,o,0]),[c,d]=h([0,o,1]),p=r-a,f=c-a,u=l-n,g=d-n,m=p*g-f*u;if(Math.abs(m)<1e-5)return;let b=((i-a)*g-(s-n)*f)/m,y=((s-n)*p-(i-a)*u)/m;return e.find(({bounds:[x,_,z,S]})=>b>=x&&b<z&&y>=_&&y<S)}var Xe=class{constructor(e){this.card=e,this.layer=e.el(".rooms"),this.dock=e.el(".room-dock"),this.bar=e.el(".focusbar"),this.panel=e.el(".climate"),this.groups=[],this.pending=new Set;let{stage:t,view:i,floor:s,cfg:o}=e;this.fleet=new Ve(e),this.cameras=new Ge(e),this.stoves=[];let a=Ee(e.home);if(this.pins=[],this.gateRoom=s.gate?.room||"gate",this.pressOrigin=n=>{n.isPrimary&&(this.pressedButton=n.target.closest("button"))},this.guardClick=n=>{if(!n.detail&&!n.pointerType)return;let r=this.pressedButton;this.pressedButton=void 0;let l=n.target.closest("button");r!==void 0&&l&&l!==r&&(n.preventDefault(),n.stopImmediatePropagation())},e.ui.addEventListener("pointerdown",this.pressOrigin,!0),e.ui.addEventListener("click",this.guardClick,!0),this.dismiss=n=>{this.ac&&!n.composedPath().includes(this.panel)&&this.climate(null),this.fleet.open&&!n.composedPath().includes(this.fleet.root)&&this.fleet.close()},e.ui.addEventListener("pointerdown",this.dismiss),!(!s.rooms.length&&!this.fleet.button)){this.selector=F("select","room-picker"),this.selector.setAttribute("aria-label","Focus room"),this.selector.add(new Option("Rooms",""));for(let n of s.rooms){let r=[];for(let m of U(s).filter(b=>b.room===n.id)){let b=o.entities[m.id],y=b&&o.controls.find(x=>x.entity===b&&x.rooms.includes(n.id));r.push({...y,entity:b,key:m.id,name:y?.name||m.name||m.id})}let l=o.devices[n.id];if(n.air_devices)for(let[m,b]of Object.entries(be)){if(!dt(n,m))continue;let y=m==="tower_speed"?l?.tower_fan:l?.[m]||(m==="tower_swing"?l?.tower_fan:null);m==="tower_speed"&&!y?.startsWith("fan.")||r.push({air:m,name:b,symbol:m,entity:y,roomId:n.id})}n.fixtures?.desk&&r.push({desk:n,symbol:"desk",name:"Desk",entity:Se(l)}),n.water_pump===!0&&r.push({pump:n.id,symbol:"pump",name:"Pump",entity:l?.water_pump,location:(s.short_name||s.name)+" \xB7 "+(n.name||n.id)});for(let m of["stove","tv","soundbar","washer","dishwasher"]){let b=l?.[m]||(m==="tv"?l?.media_player:void 0);if(m==="soundbar"&&!n.fixtures?.soundbar||!b&&!(["tv","soundbar"].includes(m)&&n.fixtures?.[m])||(m==="washer"||m==="dishwasher")&&!n.fixtures?.[m])continue;let y=m==="stove"&&n.hob_layout==="induction_3"?"induction":m;if(m==="stove"){if(!a.has(n.id))continue;let x=w(y,ke(m,n),()=>this.current===n||e.appliances.has(m,b,n.id)?this.act({kind:m,entity:b,roomId:n.id}):this.focus(n,m),"Stove");x.dataset.stove=n.id,x.hidden=!0,e.el(".stove-status").append(x),this.stoves.push({entity:b,room:n,badge:x})}r.push({kind:m,roomId:n.id,entity:b,name:m==="soundbar"?"Soundbar":ke(m,n),symbol:y,details:m==="tv"&&l?.media_player||b})}for(let m of o.controls)m.rooms.includes(n.id)&&!r.some(b=>b.entity===m.entity)&&r.push(m);let c=F("div","room");c.dataset.room=n.id,this.selector.add(new Option(n.name||n.id,n.id));let d=new Map,p=r.map(m=>{let{entity:b}=m,y=e.ha.states[b],x=m.name||y?.attributes?.friendly_name||b,_,z;if(m.kind){b&&m.kind!=="soundbar"&&(_=w(m.symbol,x,()=>e.appliances.has(m.kind,b,n.id)?this.act(m):this.focus(n,m.kind)),_.className="appliance-pin",_.dataset.appliance=m.kind,le(_,()=>this.info(m.details)),this.layer.append(_)),n.surfaces?.[m.kind]&&e.ui.dataset.quality==="lite"&&(z=F("div","surface "+m.kind),this.layer.prepend(z));let T=m.kind==="stove"&&n.fixtures?.stove?F("div","heat"):null;T&&(T.innerHTML=O("heat"),T.hidden=!0,this.layer.append(T)),this.pins.push({kind:m.kind,pin:_,room:n,heat:T,surface:z,point:n.fixtures?.[m.kind]||$e(n)})}let S=this.device(m,x),A=m.air||m.kind;if(m.desk&&(A="desk"),m.pump&&(A="water_pump"),(A==="tower_swing"||A==="tower_speed")&&(A="tower_fan"),A&&!d.has(A)){let T=A==="tower_fan"?"tower":"purifier",j=n.fixtures?.[A]||m.air&&i.deviceCenter?.(n.air_devices[T]);if(j){let R=F("div","room");R.dataset.room=n.id,R.dataset.fixture=A,this.layer.append(R),d.set(A,{point:j,anchor:R})}}let N=d.get(A);return(N?.anchor||c).append(S.btn),{item:m,...S,label:x,pin:_,surface:z,fixture:N}}),f=w("",n.name||n.id,()=>this.roomTap(g));f.className="device summary",f.dataset.summary=n.id,c.append(f);let u=p.find(m=>m.item.air==="tower_speed"),g={room:n,group:c,nodes:p,summary:f,fixtures:d,speed:u};this.layer.append(c),this.groups.push(g)}this.back=w("back","All rooms",()=>this.focus(null)),this.back.hidden=!0,this.selector.onchange=()=>this.focus(s.rooms.find(n=>n.id===this.selector.value)),this.roomButton=w("bulb","Room lights",()=>this.roomTap(this.groups.find(n=>n.room===this.current))),this.roomButton.className="room-switch",s.rooms.length&&this.bar.append(this.back,this.selector,this.roomButton),this.down=n=>{this.start=!this.fleet.selected&&n.isPrimary&&n.button===0&&!n.target.closest("button")?[n.clientX,n.clientY]:null},this.move=n=>{this.start&&Math.hypot(n.clientX-this.start[0],n.clientY-this.start[1])>6&&(this.start=null)},this.up=n=>{if(this.move(n),!this.start||!i.project||(this.start=null,this.fleet.pick(n))||!s.rooms.length)return;let r=t.getBoundingClientRect(),l=this.card.appliances.at(s,i,n.clientX-r.left,n.clientY-r.top,this.current);if(l)return this.card.appliances.show(l.k,l.id,l.room.id);let c=i.pickRoom?.(n)||zi(i.project,s.rooms,s.elevation,n.clientX-r.left,n.clientY-r.top);c&&c!==this.current?this.focus(c):!c&&this.current&&this.focus(null)},t.addEventListener("pointerdown",this.down),t.addEventListener("pointermove",this.move),t.addEventListener("pointerup",this.up),this.cancel=()=>{this.start=null},t.addEventListener("pointercancel",this.cancel),this.filter()}}device(e,t){let{entity:i,key:s}=e,o=w(e.symbol||e.kind||(s?"bulb":si(i)),t,()=>this.act(e));o.className="device",(e.pump||e.air)&&i&&le(o,()=>this.info(i)),e.desk&&(o.dataset.desk=e.desk.id,o.setAttribute("aria-haspopup","dialog"),i||(o.dataset.preview="true")),s&&(o.dataset.circuit=s),s&&!i&&(o.dataset.preview="true",o.setAttribute("aria-label",t+" \xB7 Unlinked light \xB7 Preview only")),e.kind&&(o.dataset.appliance=e.kind,i?le(o,()=>this.info(e.details)):o.dataset.preview="true"),!e.kind&&e.action!=="none"&&we(o,this.card,i),i&&(o.dataset.entity=i);let a=e.key==="front_panels"&&t==="Front panels"?"Panels":String(t).split(" \xB7 ").pop(),n=F("span","caption",a.toLowerCase()==="air conditioning"?"AC":a),r=F("span","reading");return o.append(r,n),{btn:o,caption:n,value:r}}preferred({room:e,lights:t}){let i=[this.card.cfg.room_lights[e.id]].flat();return t.filter(({item:s,btn:o})=>!o.disabled&&i.includes(s.key||s.entity)&&(!s.action||s.action==="toggle"))}roomTap(e){if(!e)return;let{room:t,lights:i}=e;if(this.current&&this.current!==t)return this.focus(t);if(i.some(n=>n.btn.getAttribute("aria-busy")==="true"))return;let s=i.filter(n=>n.btn.getAttribute("aria-pressed")==="true"),o=s.length?0:1,a=new Set;for(let{item:n,btn:r}of o?this.preferred(e):s){let l=n.entity||n.key;a.has(l)||r.disabled||n.action&&n.action!=="toggle"||(a.add(l),n.entity?this.card.commands.changeLight(n.entity,o):this.card.toggle(n.key,o))}!a.size&&t!==this.current&&this.focus(t)}dispose(){let{stage:e,ui:t}=this.card;this.down&&(e.removeEventListener("pointerdown",this.down),e.removeEventListener("pointermove",this.move),e.removeEventListener("pointerup",this.up),e.removeEventListener("pointercancel",this.cancel)),t.removeEventListener("pointerdown",this.pressOrigin,!0),t.removeEventListener("click",this.guardClick,!0),t.removeEventListener("pointerdown",this.dismiss),this.desk?.dialog.close(),this.cameras.dispose(),this.card.el(".stove-status").replaceChildren(),this.fleet.dispose(),this.climate(null),this.layer.replaceChildren(),this.dock.replaceChildren(),this.bar.replaceChildren(),t.classList.remove("focused","gate-focus","fixture-focus")}focus(e,t){if(!this.selector)return;e!==this.current&&this.card.assist?.voice&&this.card.assist.cancelVoice(),this.climate(null),this.fleet.close(),this.desk?.dialog.close(),this.current=e,this.cameras.focus(e),this.selector.value=e?.id||"",this.back.hidden=!e;let{view:i,floor:s,ui:o}=this.card;o.classList.toggle("focused",!!e),o.classList.toggle("gate-focus",e?.id===this.gateRoom);let a=e?.fixtures?.[t]&&(["washer","dishwasher"].includes(t)||t==="stove"&&e.hob_layout==="induction_3")&&i.fixture;if(o.classList.toggle("fixture-focus",!!a),a){let n=[...e.fixtures[t]];n[1]+=s.elevation,i.fixture(n,t,e.fixture_hide?.[t])}else if(e?.focus&&i.project){let{target:n,span:r,direction:l}=e.focus,[c,d,p]=n;i.focus([c,d+s.elevation,p],r,i.fixture?l:void 0)}else if(e&&i.project){let[n,r,l,c]=e.bounds,d=$e(e);d[1]+=s.elevation;let p=Math.max(2.7,1.46*Math.hypot(l-n,c-r)),f=this.groups.find(b=>b.room===e).controls.filter(b=>!b.fixture).length,{stage:u}=this.card,m=Math.min(u.clientWidth,u.clientHeight/.8)*ti(i.project,e).units/(f*64+24);e.air_devices?.tower&&i.fixture?i.focus([d[0],s.elevation+.77,d[2]],6.45,[.91,1.49,-.46]):i.focus(d,f>1&&m?Q(m,p*.48,p):p)}else i.focus(null);this.filter()}filter(){let{el:e,hideUnlinked:t}=this.card;if(!this.roomButton)return this.card.filterFooter();let i=this.current;this.roomButton.hidden=!0;let s=e("footer");s.querySelectorAll(".extra").forEach(a=>a.remove()),this.dock.replaceChildren();let o=new Set;for(let a of this.groups){let n=!i||a.room===i,r=a.nodes.filter(c=>(!t||c.item.entity)&&(c!==a.speed||this.card.air.read(a.room.id,"tower_speed").supported));a.controls=r,a.lights=r.filter(c=>c.item.key||c.item.entity?.startsWith("light.")),a.summary.innerHTML=O(a.lights.length?"bulb":"sensor"),a.lights.some(c=>c.btn.dataset.preview)?a.summary.dataset.preview="true":delete a.summary.dataset.preview;let l=n&&i&&r.length?F("div","room"):null;l&&(a.group.scrollLeft=0,l.dataset.room=a.room.id,a.room.air_devices&&(l.dataset.airGroup="true",r.length>7&&(l.dataset.many="true"),l.style.setProperty("--count",r.length)),this.dock.append(l)),a.visible=n&&r.length?i?r.filter(c=>!c.fixture):[a.summary]:[];for(let c of a.fixtures.values())c.count=l?r.filter(d=>d.fixture===c).length:0,c.anchor.hidden=!0;a.group.hidden=!a.visible.length||!this.card.view.project,a.summary.hidden=!!i||!r.length;for(let c of a.nodes){c.btn.hidden=!l||!r.includes(c),c.docked=c.btn.hidden?null:this.device(c.item,c.label),c.docked&&l.append(c.docked.btn),c.footer=null;let d=c.item.air?a.room.id+"."+c.item.air:c.item.entity||c.item.pump;if(!i&&!c.item.key&&d&&r.includes(c)&&!o.has(d)){let p=w(c.item.symbol||c.item.kind||si(c.item.entity),c.label,()=>this.act(c.item),c.label);c.item.kind&&(p.dataset.appliance=c.item.kind,le(p,()=>this.info(c.item.details))),!c.item.kind&&c.item.action!=="none"&&we(p,this.card,c.item.entity),c.item.air==="tower_speed"&&le(p,()=>this.info(c.item.entity)),p.className="extra",c.footer=p,o.add(d),s.append(p)}}}this.card.filterFooter(),s.scrollLeft=this.dock.scrollLeft=0,this.sync(),this.place()}place(){let{view:e,stage:t,floor:i}=this.card;if(!e?.project)return;let s=t.clientWidth,o=t.clientHeight;this.fleet.button&&this.fleet.height!==o&&(this.fleet.height=o,this.fleet.root.style.setProperty("--available-height",Math.max(88,o-75)+"px"));let a=[];for(let n of this.groups){let{room:r,group:l,visible:c}=n;if(!c.length)continue;if(this.current){let S=$e(r);S[1]+=i.elevation;let[A,N]=e.project(S);l.hidden=A<0||A>s||N<0||N>o;let T=Math.min(s-12,ti(e.project,r).pixels-16),j=Q(Math.floor(T/c.length),58,s<380&&n.fixtures.size?68:80),R=Math.max(1,Math.floor(T/j));l.classList.toggle("overflow",R<c.length);let E=Math.min(R,c.length)*j;l.hidden||a.push([A,N+11,E,80]),l.style.width=E+"px",l.style.setProperty("--step",j+"px"),l.style.transform=`translate3d(${Math.round(A)}px,${Math.round(N)}px,0) translate(-50%, calc(-50% + 11px))`;continue}let d=[...r.anchor||$e(r)];d[1]+=i.elevation;let[p,f]=e.project(d),u=s<610?34:40,g=Math.max(1,Math.floor((s-26)/u)),b=Math.min(g,c.length)*u,y=Math.ceil(c.length/g)*u,x=Q(p,b/2+4,s-b/2-4),_=Q(f,y/2+4,o-y/2-4),z=()=>a.some(([S,A,N,T])=>Math.abs(x-S)<(N+b)/2&&Math.abs(_-A)<(T+y)/2);l.hidden=z()||p<0||p>s||f<0||f>o,!l.hidden&&(a.push([x,_,b,y]),l.style.width=b+"px",l.style.setProperty("--step",u+"px"),l.style.transform=`translate3d(${Math.round(x)}px,${Math.round(_)}px,0) translate(-50%,-50%)`)}if(this.current){let{fixtures:n}=this.groups.find(r=>r.room===this.current);n.size&&this.placeFixtures(n,a,s,o)}for(let{pin:n,room:r,point:l,surface:c,heat:d,kind:p}of this.pins){n&&(n.hidden=!0);let[f,u]=e.project([l[0],l[1]+i.elevation,l[2]]);if(d&&(d.style.left=Math.round(f)+"px",d.style.top=Math.round(u)+"px"),c){let[g,m,b]=r.surfaces[p],y=b*Math.PI/180,x=Math.cos(y),_=Math.sin(y),[z,S,A]=[l[0],l[1]+i.elevation,l[2]],[N,T]=e.project([z+g*x,S,A-g*_]),[j,R]=e.project(p==="tv"?[z,S-m,A]:[z+m*_,S,A+m*x]),E=N-f,X=T-u,Y=j-f,de=R-u;c.style.transform=`matrix(${E/100},${X/100},${Y/100},${de/100},${f-(E+Y)/2},${u-(X+de)/2})`,c.style.visibility=E*de>Y*X?"visible":"hidden"}if(!(this.current||!n))for(let[g,m]of[[0,0],[0,-40],[40,0],[-40,0],[0,40]]){let b=f+g,y=u+m;if(!(b<19||b>s-19||y<19||y>o-19||a.some(([x,_,z,S])=>Math.abs(b-x)<(z+36)/2&&Math.abs(y-_)<(S+36)/2))){a.push([b,y,36,36]),n.hidden=!1,n.style.left=Math.round(b)+"px",n.style.top=Math.round(y)+"px";break}}}}placeFixtures(e,t,i,s){let{stage:o,view:a,floor:n}=this.card,r=o.getBoundingClientRect();for(let c of this.card.ui.querySelectorAll(".focusbar, .stove-status button:not([hidden]), .camera, .view-tools > button, .fleet > button")){let d=c.getBoundingClientRect();d.width&&d.height&&t.push([d.x-r.x+d.width/2,d.y-r.y+d.height/2,d.width,d.height])}let l=this.current?.fixtures?.desk||this.current?.fixtures?.soundbar?Array.from(e.values(),({point:c})=>{let[d,p]=a.project([c[0],c[1]+n.elevation,c[2]]);return[d,p,42,40]}):[];for(let{anchor:c,point:d,count:p}of e.values()){if(!p)continue;let[f,u]=a.project([d[0],d[1]+n.elevation,d[2]]),g=i<380?66:72,m=l.length&&ii(f,u,g*p,i,s,t.concat(l))||ii(f,u,g*p,i,s,t);if(c.hidden=!m,!m)continue;t.push(m);let[b,y]=m;c.style.setProperty("--step",g+"px"),c.style.transform=`translate3d(${Math.round(b)}px,${Math.round(y)}px,0) translate(-50%, -50%)`;let x=f-b,_=u-y+11;c.style.setProperty("--distance",Math.hypot(x,_)+"px"),c.style.setProperty("--angle",Math.atan2(_,x)+"rad")}}sync(){if(this.groups.some(({speed:o,controls:a,room:n})=>o&&a.includes(o)!==this.card.air.read(n.id,"tower_speed").supported))return this.filter();this.desk?.dialog.open&&this.desk.paint();let{state:e,ha:t,buttons:i}=this.card,s=ce(t);this.fleet.sync();for(let{entity:o,room:a,badge:n}of this.stoves){let r=s[o],l=te(r),c=r?.attributes?.unit_of_measurement,d=l&&["W","kW"].includes(c)&&Number.isFinite(Number(r.state))?" \xB7 "+Number(Number(r.state).toFixed(c==="W"?0:2))+" "+c:"",p=(this.current?"":(a.name||a.id)+" \xB7 ")+ke("stove",a)+(l==null?" unknown":" on")+d;n.hidden=l===!1||!!this.current&&this.current!==a,n.dataset.power=l==null?"unknown":l?"on":"off",n.lastChild.textContent!==p&&(n.lastChild.textContent=p),n.title=p+" \xB7 "+(this.current===a?"View details":"Go to "+(a.name||a.id)),n.setAttribute("aria-label",n.title)}for(let{heat:o,room:a}of this.pins)o&&(o.hidden=this.current!==a||!e[":device:"+a.id+":stove"]);for(let{nodes:o}of this.groups)for(let a of o){let{item:{key:n,entity:r},label:l,btn:c,value:d,docked:p,footer:f}=a;if(a.item.desk){let{reading:x,local:_}=Ae(this.card,a.item.desk),z=["Desk",x,_?"Preview only":"Adjust height"].filter(Boolean).join(" \xB7 ");for(let S of[c,p?.btn,f])S&&(S.title=z,S.setAttribute("aria-label",z),S===f?S.lastChild.textContent="Desk"+(x?" \xB7 "+x:""):S.querySelector(".reading").textContent=x);continue}if(a.item.air){this.card.air.paint(a);continue}if(a.item.pump){this.card.pumps.paint(a);continue}let u=(a.item.kind?s:t.states)[r];if(a.item.kind){let x=r?te(u):!!e[":device:"+a.item.roomId+":"+a.item.kind];a.surface&&(a.surface.hidden=!x);let _=x==null?"Unavailable":x?"On":"Off",S=["washer","dishwasher"].includes(a.item.kind)?ht(s,this.card.cfg.devices[a.item.roomId],a.item.kind):null,A=u?.attributes?.volume_level,N=a.item.kind==="soundbar"&&x&&(u?.attributes?.is_volume_muted?"Muted":Number.isFinite(A)?Math.round(A*100)+"%":""),T=l+" \xB7 "+(N||S?.summary||_);(a.item.kind==="soundbar"||a.item.kind==="tv")&&(d.textContent=x==null?"N/A":a.item.kind==="soundbar"?N||_:"",p&&(p.value.textContent=d.textContent));let j={soundbar:"Soundbar",washer:"Washer",dishwasher:"Dishwasher",induction:"Hob",stove:"Stove"},R=d.textContent?l:T;a.caption.textContent=a.fixture&&j[a.item.symbol]||R,p&&(p.caption.textContent=R);for(let E of[c,p?.btn,f,a.pin])E&&(E.dataset.power=x==null?"unknown":x?"on":"off",E.title=T+(r?" \xB7 Hold for details":" \xB7 Preview only"),E.setAttribute("aria-label",E.title),E===f&&(E.lastChild.textContent=T));continue}let g=(n?i.get(n).disabled:r&&!_e(u))||this.pending.has(r)||this.card.commands.lights.has(r),m=n?e[n]>0:r?.startsWith("light.")?this.card.commands.level(r)>0:u?.state==="on"||r?.startsWith("climate.")&&u?.state!=="off"&&!g;if(n&&":rgb:"+n in e){let x=e[":rgb:"+n];for(let _ of[c,p?.btn,i.get(n)])if(_){if(_.classList.toggle("rainbow",m&&x===-1),_.classList.toggle("rgb-lamp",m&&x!=null),x==null){_.style.removeProperty("--lamp");continue}_.style.setProperty("--lamp",x===-1?"#f599c3":"#"+x.toString(16).padStart(6,"0"))}}let b=u?.attributes||{},y=r?.startsWith("climate.")?b.current_temperature!=null?b.current_temperature+"\xB0":"":r?.startsWith("sensor.")&&_e(u)?u.state+(b.unit_of_measurement||""):"";d.textContent=y,p&&(p.value.textContent=y);for(let x of[c,p?.btn,f])x&&(x.disabled=g,x.setAttribute("aria-pressed",!!m),x.setAttribute("aria-busy",this.card.commands.lights.has(r)),x.title=l+" \xB7 "+(g?"Unavailable":r?y||u?.state:"Unlinked light \xB7 Preview only")+(x.hasAttribute("aria-keyshortcuts")?" \xB7 Hold for details":""))}for(let o of this.groups){let{summary:a,room:n,lights:r}=o,l=r.filter(p=>p.btn.getAttribute("aria-pressed")==="true").length,c=n.name||n.id;a.setAttribute("aria-pressed",l>0);let d=this.preferred(o);if(a.title=l?c+" \xB7 "+l+" on \xB7 Turn off room lights":d.length?c+" \xB7 Turn on "+d.map(p=>p.label).join(", "):"Focus "+c,a.dataset.preview){let p=r.filter(f=>f.btn.dataset.preview).length;a.title+=" \xB7 "+p+" unlinked "+(p===1?"light":"lights")+" (preview only)"}n===this.current&&(a.dataset.preview?this.roomButton.dataset.preview="true":delete this.roomButton.dataset.preview,this.roomButton.hidden=!r.length||!l&&!d.length,this.roomButton.title=a.title,this.roomButton.setAttribute("aria-label",a.title),this.roomButton.setAttribute("aria-pressed",l>0)),a.setAttribute("aria-label",a.title)}this.ac&&this.paintClimate()}info(e){H(this.card,e)}act({entity:e,key:t,action:i,kind:s,pump:o,air:a,roomId:n,desk:r}){if(r){this.desk?.dialog.open||(this.desk=new xt(this.card,r));return}if(a)return this.card.air.toggle(n,a);if(o)return this.card.pumps.toggle(o);if((s==="tv"||s==="soundbar")&&!e){let l=":device:"+n+":"+s;return this.card.local[l]=!this.card.local[l],this.card.notice((s==="tv"?"TV":"Soundbar")+" preview only. Link it in Devices.",1800),this.card.sync()}if(s&&this.card.appliances.has(s,e,n))return this.card.appliances.show(s,e,n);if(s)return this.info(e);if(!e)return this.card.toggle(t);if(i||(i=Re(e)[0]),i!=="none"){if(i==="more-info")return this.info(e);if(i==="climate")return this.climate(e);if(i==="toggle"&&t)return this.card.toggle(t);if(i==="toggle"&&e.startsWith("light."))return this.card.commands.changeLight(e);this.call(e,i==="activate"?"turn_on":i)}}async call(e,t,i={}){if(!(this.pending.has(e)||!_e(this.card.ha.states[e]))){this.pending.add(e),this.sync();try{await this.card.ha.callService(e.split(".")[0],t,{entity_id:e,...i})}catch{this.card.rooms===this&&this.card.notice("Unable to change "+e+". Check device availability and permissions.")}finally{this.pending.delete(e),this.card.rooms===this&&this.sync()}}}climate(e){if(this.ac=e,this.panel.hidden=!e,this.panel.replaceChildren(),!e)return;let{cfg:t,home:i}=this.card,s=new Set(t.controls.filter(l=>l.entity===e).flatMap(l=>l.rooms)),o=i.floors.flatMap(l=>l.rooms.filter(c=>s.has(c.id)).map(c=>c.name||c.id)),a=F("div","ac-title"),n=t.controls.find(l=>l.entity===e)?.name||this.card.ha.states[e]?.attributes?.friendly_name||e;a.append(F("strong","",n),w("close","Close climate",()=>this.climate(null)));let r=F("div","ac-adjust");this.temp=F("b","target"),this.currentTemp=F("div","ac-current"),this.dec=w("minus","Lower target",()=>this.adjust(-1)),this.inc=w("plus","Raise target",()=>this.adjust(1)),r.append(this.dec,this.temp,this.inc),this.modes=F("div","ac-modes"),this.panel.append(a,F("div","ac-rooms",o.join(" \xB7 ")),r,this.currentTemp,this.modes,w("chevron","Climate details",()=>this.info(e),"More details")),this.paintClimate()}adjust(e){let t=this.card.ha.states[this.ac]?.attributes;if(!Number.isFinite(t?.temperature))return;let i=t.target_temp_step>0?t.target_temp_step:1,s=Q(+(t.temperature+i*e).toFixed(3),t.min_temp??-1/0,t.max_temp??1/0);this.call(this.ac,"set_temperature",{temperature:s})}paintClimate(){let e=this.card.ha.states[this.ac],t=e?.attributes||{},i=this.card.ha.config?.unit_system?.temperature||"\xB0C",s=!_e(e)||this.pending.has(this.ac),o=Number.isFinite(t.temperature)&&(t.supported_features==null||t.supported_features&1);this.temp.textContent=o?t.temperature+i:"\u2014",this.dec.disabled=s||!o||t.temperature<=t.min_temp,this.inc.disabled=s||!o||t.temperature>=t.max_temp,this.currentTemp.textContent=_e(e)?[t.current_temperature!=null?"Room "+t.current_temperature+i:"",t.hvac_action||e.state].filter(Boolean).join("  \xB7  "):"Unavailable";let a=Array.isArray(t.hvac_modes)?t.hvac_modes:[];this.modes.dataset.keys!==a.join(",")&&(this.modes.dataset.keys=a.join(","),this.modes.replaceChildren(...a.map(n=>{let r=n.replaceAll("_"," ");return w("",r,()=>this.call(this.ac,"set_hvac_mode",{hvac_mode:n}),r)})));for(let[n,r]of[...this.modes.children].entries())r.disabled=s,r.setAttribute("aria-pressed",e?.state===a[n])}};async function oi(h,e,t,i,s={}){if(!e.image)throw new Error("Add an image for this floor to enable Lite mode.");let o=document.createElement("div");o.className="poster";let a=new Map,n=[],r=[],l,c=!1,d=v=>(a.has(v)||a.set(v,t(v).then(k=>k.blob()).then(k=>{if(c)throw new DOMException("Disposed","AbortError");return URL.createObjectURL(k)})),a.get(v)),p=()=>{let v=document.createElement("img");return v.alt="",v.draggable=!1,o.append(v),v},f=p(),u=e.base||e,g=e.bindings?.some(v=>v.gate_latch_problem)&&u.gate?.latch,m=g&&new Set([...Object.values(e.gate?.open||{}),...Object.values(e.gate?.open_away||{}),...[...Object.entries(e.variants||{}),...Object.entries(e.panels||{})].filter(([v])=>v.endsWith("-open")).map(([,v])=>v)]),b;function y(v,k){g&&(f.onload=()=>{c||(b=v,_?.())}),f.src=k}function x({sky:v,vehicle:k,gate:C,":panels":L}){let M=k>=.5;if(e.exterior){let D=v+(M?"-away":"")+(C>=.5?"-open":"");if(L&&e.panels?.[v])return e.panels[D]||e.panels[v];if(e.variants?.[D])return e.variants[D]}return C>=.5&&e.gate?.[M?"open_away":"open"]?.[v]||M&&e.vehicle?.away?.[v]||["night","dusk"].includes(v)&&e[v]||e.image}let _,z,S,A,N=s;function T(){if(!A)return;let{info:v,photo:k,position:C}=A,L=h.clientWidth,M=h.clientHeight,q=v.wheels.front?qe(L,M):Lt(L,M);k.style.width=k.style.height=q+"px";let D={};for(let[P,[W,B]]of Object.entries(v.wheels))D[P]=[L/2+(W-.5)*q,M/2+(B-.5)*q,P==="fr"||P==="rr"];if(v.engine){let[P,W]=v.engine;D.power=[L/2+(P-.5)*q,M/2+(W-.5)*q]}C(D,L,M)}function j([v,k,C]){let{target:L,azimuth:M=45,elevation:q=35.264,span:D}=e.camera,P=M*Math.PI/180,W=q*Math.PI/180,B=Math.min(o.offsetWidth/D[0],o.offsetHeight/D[1]);v-=L[0],k-=L[1],C-=L[2];let se=(Math.cos(P)*v-Math.sin(P)*C)*B,he=(Math.sin(W)*(Math.sin(P)*v+Math.cos(P)*C)-Math.cos(W)*k)*B,{zoom:J,cx:pe,cy:oe}=E;return[h.clientWidth/2+(se-pe)*J,h.clientHeight/2+(he-oe)*J]}let R={zoom:1,cx:0,cy:0},E=R;function X(v,k,C=!1){z=v?[v,k]:null;let L=E;E=R;let M=h.clientWidth,q=h.clientHeight,[D,P]=v?j(v):[M/2,q/2],W=e.camera&&Math.min(o.offsetWidth/e.camera.span[0],o.offsetHeight/e.camera.span[1]),B={zoom:v?Math.max(1,Math.min(8,Math.min(M,q/(e.roofView?1.08:.8))/(k*W))):1,cx:D-M/2,cy:P-q/2},se=performance.now(),he=!C&&!matchMedia("(prefers-reduced-motion: reduce)").matches;cancelAnimationFrame(S);let J=pe=>{let oe=he?1-Math.pow(1-Math.min(1,Math.max(0,(pe-se)/320)),3):1;E={};for(let ue of Object.keys(B))E[ue]=L[ue]+oe*(B[ue]-L[ue]);o.style.transform=`scale(${E.zoom}) translate(${-E.cx}px,${-E.cy}px)`,_?.(),oe<1&&(S=requestAnimationFrame(J))};J(se)}function Y(){T();let v=Math.min(h.clientWidth/f.naturalWidth,h.clientHeight/f.naturalHeight);Number.isFinite(v)&&(o.style.width=v*f.naturalWidth+"px",o.style.height=v*f.naturalHeight+"px",z?X(...z,!0):_?.())}let de=new ResizeObserver(Y);function bt(){c=!0,cancelAnimationFrame(S),de.disconnect(),o.remove();for(let v of a.values())v.then(k=>URL.revokeObjectURL(k),()=>{});a.clear()}try{l=x(s);try{y(l,await d(l)),await f.decode()}catch(v){if(l===e.image||c)throw v;l=e.image,y(l,await d(l)),await f.decode()}for(let v of[...U(e),...Object.entries(e.overlays||{}).map(([k,C])=>({id:k,overlay:C})),{...e.gate,id:"gate"},{...e.vehicle,id:"vehicle"}]){if(v.overlay){let k=v.rgb?document.createElement("div"):p();v.rgb&&(k.className="lite-rgb",o.append(k)),k.style.opacity="0",k.classList.toggle("add",!["gate","vehicle"].includes(v.id)),n.push({overlay:k,id:v.id,name:v.overlay,rgb:v.rgb})}if(v.pin&&!e.rooms?.some(k=>k.id===v.room)){let k=document.createElement("button");k.className="pin",k.dataset.zone=v.id,k.style.left=v.pin[0]+"%",k.style.top=v.pin[1]+"%",k.title=v.name||v.id,k.setAttribute("aria-label",k.title),k.onclick=()=>i(v.id),o.append(k),r.push([k,v.id])}}Y(),h.append(o),de.observe(h)}catch(v){throw bt(),v}return{dispose:bt,project:e.camera?j:null,latchPoint(){if(!g||!b)return;let[v,k,C]=m.has(b)?g.open:g.closed;return[v,k+u.elevation,C]},pickVehicle(v,k){if(!e.camera)return;let C=h.getBoundingClientRect(),L=v.clientX-C.left,M=v.clientY-C.top,q=1/0,D;for(let P of $(e)){let W=P.inspection?.bounds;if(!k.has(P.node)||!W||P.node===(e.base||e).vehicle?.node&&N.vehicle>=.5)continue;let[B,se,he,J,pe,oe]=W,[ue,fi]=j([(B+J)/2,(se+pe)/2,(he+oe)/2]),gi=j([B,se,oe]),bi=j([J,pe,he]),vi=Math.max(6,Math.abs(gi[0]-bi[0])*.48),et=Math.hypot(L-ue,1.35*(M-fi))/vi;et<1&&et<q&&(q=et,D=P.node)}return D},inspect(v,k,C){A?.photo.remove(),A=null;let L=$(e).find(D=>D.node===v)?.inspection;if(!L)return!1;let M=document.createElement("img");M.className="vehicle-photo",M.draggable=!1,M.alt="",h.append(M),A={info:L,photo:M,position:k},T();let q=()=>{c||A?.photo!==M||(M.remove(),A=null,C?.())};return M.onerror=q,d(L.image).then(D=>{A?.photo===M&&(M.src=D)}).catch(q),"lite"},focus:X,listen(v,k){_=v,v(),k()},capture(){let v=document.createElement("canvas"),k=h.getBoundingClientRect(),C=o.getBoundingClientRect(),L=Math.min(1,Math.sqrt(85e4/(k.width*k.height)));v.width=k.width*L,v.height=k.height*L;let M=v.getContext("2d");M.scale(L,L);for(let q of o.querySelectorAll("img"))q.naturalWidth&&(M.globalCompositeOperation=q.classList.contains("add")?"screen":"source-over",M.globalAlpha=Number(q.style.opacity||1),M.drawImage(q,C.left-k.left,C.top-k.top,C.width,C.height));return v},update(v){N=v;let k=x(v);k!==l&&(l=k,d(k).then(C=>{!c&&k===l&&y(k,C)},()=>{!c&&l===k&&(l=e.image)})),f.style.filter=k===e.image&&v.sky!=="day"?v.sky==="night"?"brightness(.52) saturate(.74)":"sepia(.18) brightness(.82)":"none";for(let C of n){let L=v[":rgb:"+C.id],M=C.rgb&&L===null?0:v[C.id]??0;M>0&&!C.loaded&&(C.loaded=!0,d(C.name).then(q=>{c||(C.rgb?C.overlay.style.setProperty("--mask",'url("'+q+'")'):C.overlay.src=q)},()=>{C.loaded=!1})),C.rgb&&(C.overlay.classList.toggle("rainbow",L===-1&&M>0),M>0&&L!=null&&(C.overlay.style.backgroundColor=L===-1?"#ff74b4":"#"+L.toString(16).padStart(6,"0"))),C.overlay.style.opacity=M}for(let[C,L]of r)C.disabled=v[L]==null,C.setAttribute("aria-pressed",v[L]>0)}}}var ai=`/* Appliance overview and device close-ups. */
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
`;var ni=`:host {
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
/* Anchor feedback above the dock even when the controls wrap on a phone. */
.focused .feedback {
  position: relative;
}
.focused .feedback .notice,
.focused .feedback .voice-status {
  bottom: 12px;
  pointer-events: none;
}
.feedback .notice {
  width: max-content;
  overflow-wrap: anywhere;
}
.feedback:has(.voice-status:not([hidden])) .notice {
  display: none;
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
`;function I(h,e,t){return{name:h,label:e,selector:{entity:{domain:t}}}}var pt=["binary_sensor","sensor","switch","input_boolean"],li=[I("stove","Electric stove \xB7 power status",pt),I("tv","TV \xB7 power status",[...pt,"media_player"]),I("media_player","TV \xB7 hold for details (optional)","media_player")],ri=li.filter(h=>h.name!=="stove"),Ye=class{constructor(e,t){this.root=e,this.save=t,e.innerHTML=`<div class="device-settings">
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
      <small>Choose the RGB light under Rooms. Active effects cycle through the rainbow. Select a separate mode entity only if the light has no effect attribute.</small>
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
  </div>`,this.el=i=>e.querySelector(i),this.room=this.el("#device-room"),this.car=this.el("#device-car"),this.light=this.el("#room-light"),this.room.onchange=this.car.onchange=()=>this.update(this.raw),this.light.onchange=i=>{let s=[...this.light.querySelectorAll("input:checked")].map(a=>a.value),o=i.target.value;this.change("room_lights",this.room.value,s.length>1?s:s[0]),Array.from(this.light.querySelectorAll("input")).find(a=>a.value===o)?.focus({preventScroll:!0})},this.name=this.el("#vehicle-name"),this.speeds=this.el("#fan-speeds"),this.speeds.onchange=()=>{let i=this.speeds.value.trim(),s=i.split(",").map(a=>/^\d+%?$/.test(a.trim())?parseInt(a,10):NaN),o=this.el("#fan-speed-error");if(i&&(!wt(s)||me(this.fanState()?.attributes,s).speeds.length<2)){this.speeds.setAttribute("aria-invalid","true"),o.textContent="Use distinct whole numbers from 1 to 100 that give at least two fan speeds. The previous cycle is unchanged.",o.hidden=!1;return}this.change("fan_speeds",this.room.value,i?s:null)},this.speeds.onkeydown=i=>{i.key==="Enter"&&(i.preventDefault(),this.speeds.blur())},this.name.onchange=()=>this.change("vehicle_names",this.car.value,this.name.value.trim()),this.name.onkeydown=i=>{i.key==="Enter"&&(i.preventDefault(),this.name.blur())},this.cameras=this.el("#camera-list"),this.cameras.schema=[{name:"feeds",label:"Cameras",selector:{entity:{domain:"camera",multiple:!0}}}],this.cameras.computeLabel=i=>i.label,this.cameras.addEventListener("value-changed",i=>{i.stopPropagation();let s=[...new Set(i.detail.value.feeds||[])];this.change("cameras",this.room.value,s.length?s:null)}),this.loop=this.el("#strip-loop"),this.loop.schema=[],this.loop.computeLabel=i=>i.label,this.loop.addEventListener("value-changed",i=>{if(i.stopPropagation(),this.el("#strip-options").hidden)return;let s={...this.raw.light_modes};for(let[a,n]of this.rgbZones.entries()){let r=this.loop.schema[a].name,l=i.detail.value[r];l?s[n.id]=l:delete s[n.id]}let o={...this.raw,light_modes:s};if(Object.entries(o.devices||{}).some(([a,n])=>ot(o,a,n))){this.update(this.raw),this.el("#air-error").hidden=!1;return}Object.keys(s).length||delete o.light_modes,this.save(o)}),this.pump=this.el("#pump-switch"),this.pump.schema=[I("water_pump","Water pump \xB7 switch or toggle helper",Ct)],this.pump.computeLabel=i=>i.label,this.pump.addEventListener("value-changed",i=>{if(i.stopPropagation(),this.el("#pump-row").hidden)return;let s=this.room.value,o=i.detail.value?.water_pump,a={...this.raw.devices?.[s]};if(Mt(this.raw,s,o)){this.el("#pump-error").hidden=!1,this.pump.data={water_pump:a.water_pump};return}this.el("#pump-error").hidden=!0,o?a.water_pump=o:delete a.water_pump,this.change("devices",s,Object.keys(a).length?a:null)}),this.el("#appliances").schema=ri,this.el("#tyres").schema=[],this.el("#vehicle-sensors").schema=[];for(let[i,s,o]of[["appliances","devices",this.room],["tyres","tyres",this.car],["vehicle-sensors","vehicle_sensors",this.car]]){let a=this.el("#"+i);a.computeLabel=n=>n.label,a.addEventListener("value-changed",n=>{n.stopPropagation();let r=Object.fromEntries(a.schema.map(({name:l})=>[l,n.detail.value[l]]).filter(([,l])=>l));if(s==="devices")for(let[l,c]of Object.entries(this.raw.devices?.[o.value]||{}))a.schema.some(d=>d.name===l)||(r[l]=c);if(s==="devices"){let l=Object.keys(tt).map(c=>r[c]).filter(Boolean);if(new Set(l).size!==l.length){this.update(this.raw),this.el("#desk-error").hidden=!1;return}}if(s==="devices"&&ot(this.raw,o.value,r)){this.update(this.raw),this.el("#air-error").hidden=!1;return}this.change(s,o.value,Object.keys(r).length?r:null)})}}change(e,t,i){if(!t)return;let s={...this.raw},o={...s[e]};i?o[t]=i:delete o[t],Object.keys(o).length?s[e]=o:delete s[e],this.save(s)}set hass(e){this.ha=e;for(let t of this.root.querySelectorAll("ha-form"))t.hass=e;this.speedHelp()}fanState(){let e=this.raw?.devices?.[this.room.value]?.tower_fan;return this.ha?.states?.[e]}speedHelp(){if(this.el("#fan-speed-row").hidden)return;let e=this.room.value,t=this.fanState(),i=this.raw.fan_speeds?.[e],{speeds:s}=me(t?.attributes,i);this.speeds.placeholder=me(t?.attributes).speeds.join(", "),this.el("#fan-speed-help").textContent=t&&!Me(t)?"This fan is not reporting percentage control.":s.length<2?"These values resolve to one speed. Choose a wider range.":"Tap Speed to cycle through "+s.map(o=>o+"%").join(" \u2192 ")+" and repeat."}open(e,t){this.home=e,this.stoveRooms=Ee(e),this.fleet=e.floors.flatMap($);let i=this.room.value,s=this.car.value;this.room.replaceChildren(),this.car.replaceChildren();for(let o of e.floors){for(let a of o.rooms)this.room.add(new Option((o.name||o.id)+" \xB7 "+(a.name||a.id),a.id,!1,i===a.id));for(let a of $(o))this.car.add(new Option(re(a),a.node,!1,s===a.node))}for(let o of[this.car,this.room])o.closest(".device-settings").hidden=!o.options.length;this.update(t)}update(e){this.raw=e;let t=this.room.value;this.cameras.data={feeds:[...e.cameras?.[t]||[]]};let i=this.stoveRooms.has(t),s=this.el("#appliances"),o=this.home.floors.flatMap(u=>u.rooms).find(u=>u.id===t);this.el("#pump-row").hidden=o?.water_pump!==!0,this.el("#pump-error").hidden=!0,this.pump.data={water_pump:e.devices?.[t]?.water_pump};let a=["washer","dishwasher"].filter(u=>o?.fixtures?.[u]);this.el("#desk-error").hidden=!0,this.el("#air-help").hidden=!o?.air_devices?.tower,this.el("#fan-speed-row").hidden=!o?.air_devices?.tower||!e.devices?.[t]?.tower_fan?.startsWith("fan."),this.speeds.value=e.fan_speeds?.[t]?.join(", ")||"",this.speeds.removeAttribute("aria-invalid"),this.el("#fan-speed-error").hidden=!0,this.speedHelp(),this.el("#air-error").hidden=!0,this.rgbZones=this.home.floors.flatMap(u=>U(u).filter(g=>g.room===t&&g.rgb&&!g.color_temp)),this.el("#strip-options").hidden=!this.rgbZones.length,this.loop.schema=this.rgbZones.map((u,g)=>I(g?"mode_"+g:"mode",(u.name||u.id)+" \xB7 rainbow mode (optional)",["switch","binary_sensor","input_boolean"])),this.loop.data=Object.fromEntries(this.rgbZones.map((u,g)=>[this.loop.schema[g].name,e.light_modes?.[u.id]])),s.schema=[...o?.air_devices?.tower?[I("tower_fan","Tower fan \xB7 power and speed",["fan","switch"]),I("tower_swing","Swing \xB7 separate switch (optional)","switch")]:[],...o?.air_devices?.purifier?[I("purifier","Air purifier \xB7 power",["fan","switch"])]:[],...o?.fixtures?.soundbar?[I("soundbar","Soundbar \xB7 media controls","media_player")]:[],...o?.fixtures?.desk?[...Object.entries(tt).map(([u,g])=>I(u,"Desk \xB7 "+g+(["desk_sit","desk_stand"].includes(u)?" preset":""),["button","input_button"])),I("desk_height","Desk \xB7 height feedback (optional)","sensor")]:[],...a.flatMap(u=>{let g=u==="washer"?"Washing machine":"Dishwasher";return[I(u,g+" \xB7 power switch or status",pt),I(u+"_cycle",g+" \xB7 cycle phase (optional)","sensor"),I(u+"_remaining",g+" \xB7 remaining duration (optional)","sensor")]}),...(i?li:ri).map(u=>u.name==="stove"&&o?.hob_layout==="induction_3"?{...u,label:"Induction hob \xB7 power status"}:u)],this.el("#machine-help").hidden=!a.length,this.el("#stove-help").hidden=!i;let n={...e.devices?.[t]};delete n.water_pump,i||delete n.stove,s.data=n;let r=this.fleet.find(u=>u.node===this.car.value);if(r){for(let[m,b]of this.fleet.entries()){let y=re(b),x=re(b,e);this.car.options[m].textContent=x===y?y:x+" \xB7 "+y}this.name.placeholder=re(r),this.name.value=e.vehicle_names?.[r.node]||"";let u=G(r),g=this.el("#tyres");this.slots!==u&&(g.schema=Object.entries(u).map(([m,b])=>I(m,u===ee?b+" tyre":m.toUpperCase()+" \xB7 "+b,"sensor")),this.el("#vehicle-sensors").schema=Object.entries(u===ee?ze:Le).map(([m,b])=>I(m,{coolant:"Water temperature",intake:"Intake air temperature",rpm:"Engine speed (rpm)",speed:"Current speed (km/h)",battery:"Battery (%)",range:"Remaining range (km)",throttle:"Throttle (%)"}[m]||b,"sensor")),this.slots=u),this.el("#vehicle-sensors").data={...e.vehicle_sensors?.[r.node]},g.data={...e.tyres?.[r.node]}}let l=this.home.floors.flatMap(u=>U(u).filter(g=>g.room===t)),c=new Set(l.map(u=>e.entities?.[u.id]).filter(Boolean)),d=(e.controls||[]).filter(u=>u.rooms.includes(t)),p=[e.room_lights?.[t]].flat();this.light.querySelectorAll("label").forEach(u=>u.remove());let f=(u,g)=>{let m=document.createElement("label"),b=document.createElement("input");b.type="checkbox",b.value=u,b.checked=p.includes(u),m.append(b,g),this.light.append(m)};for(let u of l){let g=e.entities?.[u.id],m=d.find(b=>b.entity===g)?.action;(!m||m==="toggle")&&f(u.id,(u.name||u.id)+(g?"":" (preview)"))}for(let u of d)u.entity.startsWith("light.")&&!c.has(u.entity)&&(!u.action||u.action==="toggle")&&f(u.entity,u.name||u.entity);this.light.hidden=!this.light.querySelector("input"),this.light.nextElementSibling.hidden=this.light.hidden}};var Ze=class{constructor(e){this.send=e,this.root=document.createElement("details"),this.root.id="opening",this.root.hidden=!0,this.root.innerHTML=`
      <summary>Opening view <span></span></summary>
      <label>Default for everyone<select id="default-floor"></select></label>
      <strong>By user</strong>
      <small>Pick a starting view for each account. Everyone can still switch views.</small>
      <div id="user-floors"></div>
      <small class="account-status" role="status"></small>`,this.shared=this.root.querySelector("#default-floor"),this.list=this.root.querySelector("#user-floors"),this.status=this.root.querySelector(".account-status"),this.root.ontoggle=()=>{this.root.open&&this.loadUsers()},this.root.onchange=({target:t})=>{let i={...this.raw},s=t.dataset.user;if(s){let o={...i.user_floors};t.value?o[s]=t.value:delete o[s],Object.keys(o).length?i.user_floors=o:delete i.user_floors}else t.value?i.default_floor=t.value:delete i.default_floor;this.send(i)}}reset(){this.root.hidden=!0,this.root.open=!1,this.views=this.users=null,this.list.replaceChildren(),this.status.textContent=""}set hass(e){let t=this.ha?.user?.id!==e.user?.id||this.ha?.user?.is_admin!==e.user?.is_admin;this.ha=e,t&&(this.users=null,this.list.replaceChildren(),this.root.open&&this.loadUsers())}open(e){this.views=Oe(e),this.first=e.floors[0],this.root.hidden=!1,this.render()}setConfig(e){this.raw=e,this.views&&this.render()}async loadUsers(){if(this.users||!this.views)return;let e=this.users=new Map,t=this.ha.user;if(t?.id&&e.set(t.id,(t.name||"Current user")+" (you)"),this.status.textContent="",t?.is_admin&&this.ha.callWS){this.status.textContent="Loading accounts\u2026";try{let i=await this.ha.callWS({type:"config/auth/list"});if(this.users!==e)return;this.status.textContent="";let s=i.filter(o=>o.is_active&&!o.system_generated);for(let o of s){if(o.id===t.id)continue;let a=o.name||o.username||o.id,n=s.some(r=>r.id!==o.id&&r.name===a);e.set(o.id,n?a+" \xB7 "+(o.username||o.id.slice(0,8)):a)}}catch{if(this.users!==e)return;this.status.textContent="Could not load other accounts. You can still edit the saved choices."}}else this.status.textContent="Open the editor as an administrator to list all accounts.";this.render()}render(){let e=this.raw.default_floor,t=this.raw.user_floors||{},i=this.views.find(l=>l.id===e)||this.first,s=i.name||i.id,o=Object.keys(t).length;this.root.querySelector("summary span").textContent=s+(o?" \xB7 "+o+(o===1?" override":" overrides"):"");let a=(l,c,d)=>{l.replaceChildren(new Option(d,""));for(let p of this.views)l.add(new Option(p.name||p.id,p.id));c&&!this.views.some(p=>p.id===c)&&l.add(new Option("Unavailable \xB7 "+c,c)),l.value=c||""};if(a(this.shared,e,"Automatic \xB7 "+(this.first.name||this.first.id)),!this.users)return;let n=new Map(this.users);for(let l of Object.keys(t))n.has(l)||n.set(l,"Saved ID \xB7 "+l);let r=new Map([...this.list.querySelectorAll("select")].map(l=>[l.dataset.user,l]));for(let[l,c]of r)n.has(l)||c.parentElement.remove();for(let[l,c]of n){let d=r.get(l);if(d)d.parentElement.firstChild.textContent=c;else{let p=document.createElement("label");d=document.createElement("select"),d.dataset.user=l,p.append(c,d),this.list.append(p)}a(d,t[l],"Use default \xB7 "+s)}}};var ie=h=>h.name||h.id,Ce=h=>String(h).normalize().toLowerCase().replace(/[\s\u200b._-]+/g,""),ci=(h,e)=>h.room_aliases?.[e.id]??e.aliases??[],qi=(h,e)=>h+" "+e+(h===1?"":"s");function di(h,e,t){h.hidden=!e.length;let i=e.filter(s=>t.entities?.[s.id]).length;h.classList.toggle("complete",i===e.length),h.textContent=i+"/"+e.length,h.title=h.ariaLabel=i+" of "+e.length+" lights linked"}function Ni(h){return h.floors.map(e=>{let t=e.rooms.map(s=>({room:s,zones:e.zones.filter(o=>o.room===s.id)})),i=e.zones.filter(s=>!s.room);return i.length&&t.push({zones:i}),{floor:e,rows:t}}).filter(({rows:e})=>e.length)}var Ke=class{constructor(e,t,i){this.save=e,this.devices=t,this.buttons=i,this.root=document.createElement("section"),this.root.id="directory",this.root.hidden=!0,this.root.innerHTML=`
      <div class="directory-head">
        <div><strong>Rooms &amp; lights</strong><small></small></div>
        <button type="button">Extra buttons</button>
      </div>
      <label class="find-room"><input type="search" aria-label="Search rooms, aliases and lights" placeholder="Search rooms, aliases and lights"></label>
      <div class="floor-list"></div>
      <p role="status" hidden>No matches. Try a room, floor or light name.</p>`,this.root.querySelector("button").onclick=()=>i(),this.list=this.root.querySelector(".floor-list"),this.search=this.root.querySelector("input"),this.search.oninput=()=>this.filter(),this.shortcut=document.createElement("button"),this.shortcut.type="button",this.shortcut.id="room-shortcut",this.shortcut.hidden=!0,this.shortcut.innerHTML=O("bulb")+"<span>Rooms &amp; lights<small></small></span>"+O("chevron"),this.groups=[]}set hass(e){this.ha=e;for(let t of this.list.querySelectorAll("ha-form"))t.hass=e}reset(){this.groups=[],this.list.replaceChildren(),this.search.value="",this.shortcut.hidden=!0}open(e,t){this.reset(),this.groups=Ni(e),this.hasRooms=e.floors.some(i=>i.rooms.length),this.root.querySelector("button").hidden=!this.hasRooms;for(let i of this.groups){let{floor:s,rows:o}=i,a=i.node=document.createElement("details");a.className="floor-group",a.dataset.floor=s.id,a.innerHTML=`<summary>${O("chevron")}<b></b><span class="meter"></span></summary>`,a.querySelector("b").textContent=[s.short_name,ie(s)].filter(Boolean).join(" \xB7 "),a.open=this.groups.length===1;for(let n of o){let r=n.node=document.createElement("details");r.className="room-row";let{room:l}=n;l&&(r.dataset.room=l.id),r.innerHTML=`<summary><span><b></b><small></small></span><span class="meter"></span>${O("chevron")}</summary>`,r.querySelector("b").textContent=l?ie(l):s.rooms.length?"Other lights":"Floor lights",r.ontoggle=()=>{r.open&&!n.body?this.expand(n):!r.open&&n.body&&(n.body.remove(),n.body=n.form=null)},a.append(r)}this.list.append(a)}this.update(t)}filter(){let e=Ce(this.search.value),t=0;for(let i of this.groups){let s=0;for(let o of i.rows)o.node.hidden=!!e&&!o.terms.some(a=>a.includes(e)),o.node.hidden||s++;i.node.hidden=!s,e?(i.wasOpen??(i.wasOpen=i.node.open),i.node.open=!!s):i.wasOpen!==void 0&&(i.node.open=i.wasOpen,delete i.wasOpen),t+=s}this.root.querySelector("[role=status]").hidden=t!==0}update(e){if(this.raw=e,!this.groups.length)return;let t=0,i=0,s=0;for(let{floor:a,node:n,rows:r}of this.groups){t+=a.zones.length,i+=a.zones.filter(l=>e.entities?.[l.id]).length,s+=a.rooms.length,di(n.querySelector(".meter"),a.zones,e);for(let l of r){let{room:c,zones:d,body:p,form:f}=l,u=c?ci(e,c):[];l.terms=[a.short_name,ie(a),c?.id,l.node.querySelector("b").textContent,...u,...d.flatMap(m=>[m.id,ie(m),e.entities?.[m.id]])].filter(Boolean).map(Ce),di(l.node.querySelector(".meter"),d,e);let g=l.node.querySelector("small");g.textContent=u.join(" \xB7 "),g.hidden=!u.length,f&&(f.data=Object.fromEntries(d.map(m=>[m.id,e.entities?.[m.id]]))),p&&c&&this.renderNames(l,u)}}let o=[s&&qi(s,"room"),t&&i+" of "+t+" lights linked"].filter(Boolean).join(" \xB7 ");this.shortcut.querySelector("small").textContent=o,this.root.querySelector("small").textContent=o}expand(e){let{room:t,zones:i}=e,s=e.body=document.createElement("div");if(s.className="room-fields",t){s.innerHTML=`<label>Assist aliases
          <input type="text" autocomplete="off" placeholder="Add a name in any language">
        </label>
        <small role="alert" hidden></small>
        <div class="alias-list"></div>`;let o=s.querySelector("input"),a=()=>{let r=ci(this.raw,t),l=[...r],c=new Set([ie(t),...r].map(Ce));for(let p of o.value.split(/[,，\n]/)){let f=p.trim();!f||c.has(Ce(f))||(l.push(f),c.add(Ce(f)))}let d=s.querySelector("[role=alert]");if(d.hidden=l.length<=it&&l.every(p=>[...p].length<=st),!d.hidden){d.textContent="Use up to "+it+" names of "+st+" characters each.";return}o.value="",l.length!==r.length&&this.saveNames(t,l)};o.onchange=a,o.onkeydown=r=>{!r.isComposing&&(r.key==="Enter"||r.key===",")&&(r.preventDefault(),a())};let n=w("plus","Add alias",a);n.onmousedown=r=>r.preventDefault(),s.querySelector("label").after(n)}if(i.length){let o=e.form=document.createElement("ha-form");o.hass=this.ha,o.computeLabel=a=>a.label,o.schema=i.map(a=>({name:a.id,label:ie(a),selector:{entity:{domain:["light","switch","input_boolean"]}}})),o.addEventListener("value-changed",a=>{a.stopPropagation();let n={...this.raw.entities};for(let r of i){let l=a.detail.value[r.id];l?n[r.id]=l:delete n[r.id]}this.save({...this.raw,entities:n})}),s.append(o)}if(t){let o=document.createElement("div");o.className="room-actions",o.append(w("settings","Devices in "+ie(t),()=>this.devices(t.id),"Devices"),w("plus","Add button in "+ie(t),()=>this.buttons(t.id),"Add button")),s.append(o)}e.node.append(s),this.update(this.raw)}renderNames({room:e,body:t},i){let s=t.querySelector(".alias-list");s.replaceChildren(...i.map((o,a)=>w("close","Remove "+o,()=>this.saveNames(e,i.filter((n,r)=>a!==r)),o))),e.aliases?.length&&this.raw.room_aliases?.[e.id]!==void 0&&s.append(w("reset","Restore aliases",()=>this.saveNames(e,e.aliases),"Restore"))}saveNames(e,t){let i={...this.raw},s={...i.room_aliases};JSON.stringify(t)===JSON.stringify(e.aliases||[])?delete s[e.id]:s[e.id]=t,Object.keys(s).length?i.room_aliases=s:delete i.room_aliases,this.save(i)}};var ji={toggle:"Toggle",climate:"Climate controls","more-info":"Home Assistant details",press:"Press",activate:"Activate scene",none:"Display only"},Je=class{constructor(e,t){this.root=e,this.save=t,e.innerHTML=`<button class="back-rooms" type="button">\u2039 Rooms &amp; lights</button><p>Choose an entity and the rooms where it should appear. Select multiple rooms for a shared air conditioner. Linked light circuits already have a button.</p>
      <div class="assignments"></div>
      <div class="room-edit">
      <ha-form></ha-form>
      <label>Tap action<select disabled></select></label>
      <label>Button name<input placeholder="Entity name"></label>
      <fieldset><legend>Show in</legend></fieldset>
      <div class="actions"><button class="add-device" disabled>Add button</button><button class="clear-device">Clear</button></div>
      </div>`,this.el=i=>e.querySelector(i),this.back=this.el(".back-rooms"),this.form=this.el("ha-form"),this.form.schema=[{name:"entity",required:!0,selector:{entity:{}}}],this.form.computeLabel=()=>"Entity",this.form.addEventListener("value-changed",i=>{i.stopPropagation(),this.choose(i.detail.value.entity)}),this.add=this.el(".add-device"),this.add.onclick=()=>{let i=this.el("select").value,s=this.el("input").value.trim(),o=[...this.controls],a={entity:this.entity,rooms:this.selected(),action:i,...s?{name:s}:{}};o.splice(this.index??o.length,this.index==null?0:1,a),this.save(o),this.edit()},this.el(".clear-device").onclick=()=>this.edit(),this.el("fieldset").onchange=()=>this.check()}set hass(e){this.form.hass=e}choose(e,t){this.entity=e;let i=this.el("select");if(i.replaceChildren(),i.disabled=!e,e){for(let s of Re(e))i.add(new Option(ji[s],s));t&&(i.value=t)}this.check()}selected(){return[...this.root.querySelectorAll("input:checked")].map(e=>e.value)}check(){let e=this.selected(),t=this.controls?.some((i,s)=>s!==this.index&&i.entity===this.entity&&i.rooms.some(o=>e.includes(o)));this.add.disabled=!this.entity||!e.length||t,this.add.textContent=t?"Already in room":this.index==null?"Add button":"Save button"}edit(e){this.index=e;let t=this.controls[e];this.form.data=t?{entity:t.entity}:{},this.el("input").value=t?.name||"";for(let i of this.root.querySelectorAll("input[type=checkbox]"))i.checked=t?.rooms.includes(i.value)||!1;this.choose(t?.entity,t?.action)}open(e,t,i){let s=this.el("fieldset");s.querySelectorAll("label").forEach(o=>o.remove()),this.names=new Map;for(let o of e.floors)for(let a of o.rooms){let n=document.createElement("label"),r=document.createElement("input");r.type="checkbox",r.value=a.id,this.names.set(a.id,a.name||a.id),n.append(r,(o.name||o.id)+" \xB7 "+(a.name||a.id)),s.append(n)}if(this.update(t),this.edit(),i){for(let o of s.querySelectorAll("input"))o.checked=o.value===i;this.check()}}update(e){this.controls=e.controls||[];let t=this.el(".assignments");t.replaceChildren(),this.controls.forEach((i,s)=>{let o=document.createElement("div"),a=document.createElement("button");a.textContent=(i.name||i.entity)+" \xB7 "+i.rooms.map(r=>this.names.get(r)||r).join(", "),a.onclick=()=>this.edit(s);let n=document.createElement("button");n.textContent="Remove",n.onclick=()=>{this.save(this.controls.filter((r,l)=>l!==s)),this.edit()},o.append(a,n),t.append(o)})}};var Oi=`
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
  <p id="feedback" role="status"></p>`;function ve(h,e,t){h.replaceChildren(...e.map(([i,s])=>new Option(s,i))),h.value=t}function Ri(h){let e=1;for(;h.some(t=>t.id==="motion"+e);)e++;return"motion"+e}var Qe=class{constructor(e,t){this.root=e,this.commit=t,e.innerHTML=Oi;let i=this.el=s=>e.querySelector("#"+s);ve(i("mode"),Object.entries(Ot),"binary"),ve(i("speed"),Rt.map(s=>[s,s+"\xD7"]),1),i("floor").onchange=()=>this.changeFloor(i("floor").value),i("mapping").onchange=()=>this.edit(i("mapping").value),i("add").onclick=()=>this.edit(""),i("save").onclick=()=>this.save(),i("delete").onclick=()=>this.remove(),i("discard").onclick=()=>this.edit(this.original?.id||this.onFloor()[0]?.id),i("clip").onchange=()=>{i("reverse").value="",this.resetPreview(),this.changed()},i("reverse").onchange=()=>{i("direction").value=i("reverse").value?"return":"forward",this.resetPreview(!1),this.changed()},i("direction").onchange=()=>this.resetPreview(!1),i("role").onchange=()=>{!this.original&&!this.triggerChosen&&(i("mode").value={gate:"position",vehicle:"presence",custom:"binary"}[i("role").value]),this.changed()},i("mode").onchange=()=>{this.triggerChosen=!0,i("mode").value==="loop"&&this.resetPreview(),this.changed()};for(let s of["speed","sync","control","gate-invert","gate-contact-invert","gate-smooth"])i(s).onchange=()=>this.changed();for(let s of["label","state"])i(s).oninput=()=>this.changed();i("replace").onchange=()=>this.validate(),i("load").onclick=()=>this.view?this.closeModel():this.loadModel(),i("play").onclick=()=>this.play(),i("position").oninput=()=>{this.pause(),this.view||this.loadModel(),this.seek()},this.makePicker()}makePicker(){this.picker=document.createElement("ha-form"),this.picker.schema=[{name:"entity",selector:{entity:{}}}],this.picker.computeLabel=()=>"Home Assistant entity",this.picker.addEventListener("value-changed",e=>{e.stopPropagation(),this.setEntity(e.detail.value.entity)}),this.el("entity").append(this.picker),this.command=this.el("gate-relay"),this.command.schema=[{name:"gate_switch",selector:{entity:{domain:"switch"}}}],this.command.computeLabel=()=>"Gate toggle switch (optional)",this.command.addEventListener("value-changed",e=>{e.stopPropagation(),this.switchID=e.detail.value.gate_switch||"",this.command.data=this.switchID?{gate_switch:this.switchID}:{},this.changed()}),this.unlock=this.el("gate-unlock"),this.unlock.schema=[{name:"gate_lock",selector:{entity:{domain:"lock"}}}],this.unlock.computeLabel=()=>"Door lock \xB7 unlock only (optional)",this.unlock.addEventListener("value-changed",e=>{e.stopPropagation(),this.lockID=e.detail.value.gate_lock||"",this.unlock.data=this.lockID?{gate_lock:this.lockID}:{},this.changed()}),this.latch=this.el("gate-latch"),this.latch.schema=[{name:"gate_latch_problem",selector:{entity:{domain:"binary_sensor"}}}],this.latch.computeLabel=()=>"Gate latch problem (optional)",this.latch.addEventListener("value-changed",e=>{e.stopPropagation(),this.setLatch(e.detail.value.gate_latch_problem),this.changed()});for(let e of["gate-timeout","gate-open","gate-close"])this.el(e).oninput=()=>this.changed()}set hass(e){this.ha=e,this.picker.hass=e,this.command.hass=e,this.unlock.hass=e,this.latch.hass=e,this.opened&&!this.el("fields").hidden&&this.liveLabel()}setLatch(e){this.latchID=e||"",this.latch.data=e?{gate_latch_problem:e}:{}}setEntity(e){this.entity=e||"",this.picker.data=this.entity?{entity:this.entity}:{},this.el("control").checked=!1,this.changed()}open(e,t){this.close(),this.opened=!0,this.home=e,this.cfg=t,this.el("feedback").textContent="",this.el("floor").disabled=this.el("add").disabled=this.el("mapping").disabled=!0;try{if(this.rules=Ft(e,t),t.animations===void 0&&t.gate_timeout==null)for(let s of this.rules)delete s.gate_timeout}catch(s){this.el("summary").textContent=s.message+" Check the animations list in the card YAML.";return}this.el("floor").disabled=!1;let i=e.floors.find(s=>s.id===t.default_floor)?.id||e.floors[0].id;ve(this.el("floor"),e.floors.map(s=>[s.id,s.name||s.id]),i),this.changeFloor(i)}close(){this.opened=!1,this.request?.abort(),this.closeModel(),this.el("fields").hidden=!0}onFloor(){return this.rules.filter(e=>e.floor===this.floor.id)}async changeFloor(e){let t=this.el;this.request?.abort(),this.closeModel();let i=this.request=new AbortController;if(this.floor=this.home.floors.find(s=>s.id===e),this.clips=[],t("feedback").textContent="",t("mapping").replaceChildren(),t("fields").hidden=!0,t("add").disabled=t("mapping").disabled=!0,t("summary").textContent="Reading animation names\u2026",!this.floor.model){t("summary").textContent="This floor only has an image. Choose a floor with a GLB.";return}try{let s=await this.ha.callApiRaw("GET",`zen_baan/${this.cfg.house}/${this.floor.model}/clips`,void 0,void 0,i.signal);if(!s.ok)throw Error("Clip discovery failed");let o=await s.json();if(i.signal.aborted)return;if(this.clips=o,!o.length){t("summary").textContent="No animation clips in this floor\u2019s model.";return}t("summary").textContent=o.length+" clip"+(o.length===1?"":"s")+" in "+this.floor.model,t("add").disabled=!1,this.edit(this.onFloor()[0]?.id)}catch{i.signal.aborted||(t("summary").textContent="Could not read clips. Check the model and restart Home Assistant after upgrading Zen Baan.")}}edit(e){let t=this.el,i=this.onFloor(),s=this.original=i.find(r=>r.id===e),o=s||{name:"",clip:this.clips[0].name,mode:"binary",speed:1,sync:!0};this.customId=s&&!["gate","vehicle"].includes(e)?e:Ri(this.rules),t("fields").hidden=!1,t("feedback").textContent="";let a=i.map(r=>[r.id,Ne(this.floor,r,this.cfg)||r.name||r.id]);s||a.push(["","New mapping"]),ve(t("mapping"),a,s?.id||""),t("mapping").disabled=!i.length,t("label").value=o.name||"",t("role").value=["gate","vehicle"].includes(e)?e:"custom",this.triggerChosen=!1,t("mode").value=o.mode,t("state").value=o.on_state||"",t("speed").value=o.speed,t("sync").checked=o.sync,t("control").checked=!!o.control;let n=this.clips.map(r=>[r.name,r.name+" \xB7 "+Number(r.duration.toFixed(2))+"s"]);ve(t("clip"),n,o.clip),ve(t("reverse"),[["","Play backward"],...n],o.reverse_clip||""),this.switchID=o.gate_switch||"",this.command.data=this.switchID?{gate_switch:this.switchID}:{},this.lockID=o.gate_lock||"",this.unlock.data=this.lockID?{gate_lock:this.lockID}:{},this.setLatch(o.gate_latch_problem),t("gate-contact-invert").checked=!!o.on_means_closed,t("gate-invert").checked=!!o.invert_position,t("gate-timeout").value=o.gate_timeout??"",t("gate-open").value=o.gate_open_seconds??"",t("gate-close").value=o.gate_close_seconds??"",t("gate-smooth").checked=o.gate_smoothing!==!1,this.entity=o.entity||"",this.picker.data=this.entity?{entity:this.entity}:{},t("delete").hidden=!s,this.deleting=!1,t("delete").textContent="Remove",t("replace").checked=!1,this.resetPreview(),this.validate(),this.refreshControls()}travelSettings(){let e=this.el;if(e("role").value!=="gate"||!["position","binary"].includes(e("mode").value))return{};let t={};return e("gate-open").value&&(t.gate_open_seconds=Number(e("gate-open").value)),e("gate-close").value&&(t.gate_close_seconds=Number(e("gate-close").value)),e("gate-smooth").checked||(t.gate_smoothing=!1),t}smoothGate(){let e=this.el;return Pe({id:e("role").value,mode:e("mode").value,sync:e("sync").checked,entity:this.entity})}draft(){let e=this.el,t=e("role").value,i=e("mode").value;return It({id:t==="custom"?this.customId:t,floor:this.floor.id,name:e("label").value.trim()||e("clip").value,clip:e("clip").value,...e("reverse").value&&i!=="loop"?{reverse_clip:e("reverse").value}:{},...i==="match"?{on_state:e("state").value.trim()}:{},...this.entity?{entity:this.entity}:{},mode:i,speed:Number(e("speed").value),sync:e("sync").checked,control:e("control").checked,...this.travelSettings(),...t==="gate"&&this.entity.startsWith("sensor.")&&e("gate-invert").checked?{invert_position:!0}:{},...t==="gate"&&this.entity.startsWith("binary_sensor.")&&["binary","position"].includes(i)&&e("gate-contact-invert").checked?{on_means_closed:!0}:{},...t==="gate"&&this.latchID&&e("sync").checked?{gate_latch_problem:this.latchID}:{},...t==="gate"&&(this.switchID||this.lockID)&&e("sync").checked?{...this.switchID?{gate_switch:this.switchID}:{},...this.lockID?{gate_lock:this.lockID}:{},...e("gate-timeout").value?{gate_timeout:Number(e("gate-timeout").value)}:{}}:{}})}changed(){this.deleting=!1,this.el("delete").textContent="Remove",this.el("replace").checked=!1,this.el("feedback").textContent="Apply this mapping before switching or saving the card.",this.refreshControls(),this.validate()}refreshControls(){let e=this.el,t=e("role").value==="gate",i=t?"Gate position sensor":e("mode").value==="presence"?"Presence entity":"Home Assistant entity";this.pickerLabel!==i&&(this.pickerLabel=i,this.picker.computeLabel=()=>i),e("control").parentElement.hidden=t&&/^(binary_sensor|sensor)\./.test(this.entity),e("gate-invert").parentElement.hidden=!this.entity.startsWith("sensor.")||!["binary","position"].includes(e("mode").value),t&&this.entity.startsWith("sensor.")&&e("mode").value==="binary"&&(e("mode").value="position"),e("gate-travel").hidden=!t||!["binary","position"].includes(e("mode").value);let s=this.entity.startsWith("binary_sensor.")&&!e("gate-travel").hidden;e("gate-contact-invert").parentElement.hidden=!s,this.command.hidden=!!this.lockID,this.unlock.hidden=!this.lockID&&(!s||!!this.switchID),this.latch.hidden=e("latch-help").hidden=!this.latchID&&(!this.entity||e("gate-travel").hidden),e("gate-help").textContent=this.lockID?"Only the sensor moves the door. Confirm to unlock once. Close and lock by hand.":this.switchID?"Confirm to send one toggle. Clear the switch to change the action.":s?"On normally means open. Choose a switch or an unlock-only lock. Leave both empty for read-only status.":"Use a 0\u2013100% sensor for position or a binary sensor for open and closed. Unlock only requires a binary sensor.";let o=this.travelSettings();e("speed").disabled=!!o.gate_open_seconds,e("gate-close").placeholder=o.gate_open_seconds?"Same as opening":"Clip speed";let a=this.smoothGate();e("gate-smooth").parentElement.hidden=!a,e("gate-smooth-help").hidden=!a||!e("gate-smooth").checked;let n=De(o);e("gate-timeout").placeholder=String(n);let r=Number(e("gate-timeout").value)||n;e("gate-timeout").parentElement.hidden=a,e("timeout-help").hidden=a||!(this.switchID||this.lockID),e("timeout-help").textContent=r<=Math.max(o.gate_open_seconds||0,o.gate_close_seconds||0)?"This timeout may expire before the gate arrives. Allow at least "+n+" seconds.":"Leave blank for automatic timing ("+n+" s).",e("gate-command").hidden=!t||!e("sync").checked,e("gate-timeout").disabled=a||!(this.switchID||this.lockID),e("presence-help").hidden=e("mode").value!=="presence",e("match").hidden=e("mode").value!=="match",e("reverse").disabled=e("mode").value==="loop",e("direction").disabled=e("mode").value==="loop",e("direction").disabled&&(e("direction").value="forward"),e("control").disabled=!e("sync").checked||!Pt(this.entity),e("control").disabled&&(e("control").checked=!1);let l=this.cfg.quality==="lite"||!window.WebGL2RenderingContext;for(let c of["play","load","position"])e(c).disabled=l;l&&(e("hint").textContent="3D preview needs a WebGL 2 device and a non-Lite quality setting. Mappings still work here."),this.liveLabel()}liveLabel(){let e=this.el,t=ae(this.ha,this.latchID),i=t?ne[t]||"No latch problem reported":"Use a separate sensor that turns on when the latch fails to engage. The alert appears on every floor.";e("latch-help").textContent!==i&&(e("latch-help").textContent=i);let s="Preview only. Link an entity to follow its state.";if(this.entity&&!e("sync").checked&&(s="Preview only. Synchronization is off."),this.entity&&e("sync").checked){let o=null;try{o=K(this.draft(),this.ha.states[this.entity])}catch{}e("role").value==="gate"&&this.lockID?s="Door \xB7 "+xe({id:"gate"},o)+" \xB7 Lock \xB7 "+(this.ha.states[this.lockID]?.state||"unknown"):s=(o==null?"No position available":"Current position "+Math.round(o*100)+"%")+" \xB7 "+(e("control").checked?"Tap the dashboard status to open Home Assistant controls.":"Read only")}e("role").value==="gate"&&this.switchID&&e("sync").checked&&(s=this.smoothGate()?"Confirm to send one toggle. The gate follows the position sensor, including partial stops.":"Confirm to send one toggle. The sensor confirms the position."),e("explain").textContent!==s&&(e("explain").textContent=s)}validate(){let e=this.el,t="",i=!1,s;try{let o=this.draft();Ut(this.clips,o);let a=this.rules.filter(l=>l!==this.original),n=Wt(this.clips,o,a),r=a.find(l=>l.id===o.id);if(r&&n.push(r),i=n.length>0,i&&(t="Shared animation or role with "+n.map(l=>l.name||l.id).join(", ")+"."),!i||e("replace").checked){let l=this.rules.filter(c=>!n.includes(c)).map(c=>c===this.original?o:c);this.original||l.push(o),s={rule:o,rules:l}}}catch(o){t=o.message}return e("warning").hidden=!t,e("warning").textContent=t,e("confirm").hidden=!i,e("save").disabled=!s,s}save(){let e=this.validate();e&&(this.rules=e.rules,this.commit(this.rules),this.edit(e.rule.id),this.el("feedback").textContent="Applied. Save the dashboard card to keep this mapping.")}remove(){if(!this.deleting){this.deleting=!0,this.el("delete").textContent="Confirm removal";return}this.rules=this.rules.filter(e=>e!==this.original),this.commit(this.rules),this.edit(this.onFloor()[0]?.id),this.el("feedback").textContent="Mapping removed. Save the card to keep this change."}closeModel(){this.pause(),this.job?.abort(),this.job=null,this.view?.dispose(),this.view=null,this.el("canvas").replaceChildren(),this.el("canvas").hidden=!0,this.el("load").querySelector("span").textContent="Show model",this.el("hint").textContent="Preview is local. No device commands are sent."}async loadModel(){if(this.el("load").disabled)return;if(this.job)return this.pending;let e=this.job=new AbortController,t=this.el;return t("canvas").hidden=!1,t("hint").textContent="Loading local model\u2026",this.pending=(async()=>{try{let{scene:i}=await import("./scene-HIHWE5TW.js");if(e.signal.aborted)return;let s=new Set(this.clips.flatMap(a=>a.nodes.map(n=>n.index))),o=await i(t("canvas"),{...this.floor,bindings:[],pickable:s},null,a=>Z(this.ha,this.cfg.house,a,e.signal),"balanced",0,()=>{e.signal.aborted||this.closeModel()},null,a=>this.pick(a));if(e.signal.aborted){o.dispose();return}this.view=o,t("load").querySelector("span").textContent="Hide model",t("hint").textContent="Tap an animated object to select its clip. Drag to orbit.",this.seek()}catch{if(e.signal.aborted)return;this.closeModel(),t("hint").textContent="3D preview unavailable. Try a WebGL 2 browser."}})(),this.pending}pick(e){let t=this.clips.filter(o=>o.nodes.some(a=>a.index===e)).sort((o,a)=>o.nodes.length-a.nodes.length);if(!t.length){this.el("hint").textContent="No animated object at that point.";return}let i=this.onFloor().find(o=>t.some(a=>a.name===o.clip));i&&i===this.original?this.resetPreview():i?this.edit(i.id):(this.edit(""),this.el("clip").value=t[0].name,this.el("clip").onchange());let s=t[0].nodes.find(o=>o.index===e).name;this.el("hint").textContent=s+" \xB7 "+t.map(o=>o.name).join(", ")}sample(){let e=this.el,t=e("direction").value==="return",i=t&&e("reverse").value,s=this.clips?.find(a=>a.name===(i||e("clip").value)),o=Number(e("position").value)/1e3;return{clip:s,t:o,fraction:t&&!i?1-o:o}}seek(){let{clip:e,t,fraction:i}=this.sample();if(!e)return;this.el("time").textContent=Math.round(t*100)+"%";let s=e.nodes.some(a=>a.name===this.floor.vehicle?.node||this.floor.vehicles?.some(n=>n.node===a.name)),o=!!fe(this.travelSettings(),!0)||this.smoothGate();this.view?.sample(e.name,i,s,s?this.floor.gate?.clip:null,o)}resetPreview(e=!0){this.pause(),this.el("position").value=0,e&&(this.el("direction").value="forward"),this.seek()}pause(){cancelAnimationFrame(this.frame),this.frame=0,this.el("play").innerHTML=O("play"),this.el("play").setAttribute("aria-label","Play preview")}async play(){if(this.frame){this.pause();return}this.view||await this.loadModel();let{clip:e,t}=this.sample();if(!e||!this.view||this.frame)return;let i=this.el,s=performance.now(),o=t===1?0:t;i("play").innerHTML=O("pause"),i("play").setAttribute("aria-label","Pause preview");let a=n=>{let r=fe(this.travelSettings(),i("direction").value==="return")??e.duration/Number(i("speed").value);o+=Math.max(0,n-s)/Math.max(1,r*1e3),s=n,i("position").value=Math.round(Math.min(1,o)*1e3),this.seek(),o>=1?this.pause():this.frame=requestAnimationFrame(a)};this.frame=requestAnimationFrame(a)}};var hi=`:host {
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

/* Use the dashboard theme for the editor, including dark mode in daylight. */
#display,
#opening,
#room-shortcut,
.floor-group {
  border: 1px solid var(--line);
  border-radius: 14px;
  background: var(--card);
  padding: 0;
  margin: 10px 0;
  min-width: 0;
}
#display,
#opening {
  padding-inline: 14px;
}
#display[open],
#opening[open] {
  padding-bottom: 14px;
}
#display summary,
#opening summary {
  font-weight: 600;
  padding: 13px 0;
  cursor: pointer;
}
#room-shortcut,
.directory-head,
#directory summary,
.room-actions,
.alias-list {
  display: flex;
  align-items: center;
  gap: 10px;
}
#room-shortcut,
.directory-head {
  justify-content: space-between;
}
#room-shortcut {
  width: 100%;
  padding: 12px;
  text-align: start;
  background: color-mix(in srgb, var(--card) 93%, var(--primary-color, var(--green)));
}
#room-shortcut span {
  flex: 1;
}
#directory small,
#room-shortcut small {
  font-weight: 400;
  font-size: 12px;
  margin-top: 2px;
}
.directory-head strong {
  font-size: 16px;
}
.directory-head button {
  font-size: 13px;
  flex-shrink: 0;
}
.find-room input {
  margin: 14px 0;
  width: 100%;
  min-height: 44px;
  cursor: text;
  background: var(--wash);
  font-size: 15px;
}
#directory summary {
  padding: 10px 12px;
  list-style: none;
  cursor: pointer;
  min-height: 52px;
  border-radius: 12px;
}
#directory summary::-webkit-details-marker {
  display: none;
}
#directory summary:hover,
.floor-group[open] > summary {
  background: var(--wash);
}
#directory summary:focus-visible {
  outline: 2px solid var(--primary-color, var(--green));
}
#directory summary > :is(b, span:first-child) {
  min-width: 0;
  flex: 1;
  overflow-wrap: anywhere;
}
#directory summary > svg {
  color: var(--subtle);
  flex: none;
  width: 16px;
  height: 16px;
}
#directory details[open] > summary > svg {
  transform: rotate(90deg);
}
.room-row[open] > summary small {
  display: none;
}
#directory summary small {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.meter {
  color: var(--subtle);
  background: var(--wash);
  border: 1px solid var(--line);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  font-weight: 500;
  padding: 3px 9px;
  border-radius: 20px;
}
.meter.complete {
  background: var(--green);
  border-color: var(--green);
  color: white;
}
.room-row {
  margin-inline: 8px;
}
#directory .room-row > summary {
  padding: 12px 6px;
}
.room-row b {
  font-weight: 500;
}
.room-row + .room-row {
  border-top: 1px solid var(--line);
}
.room-fields {
  padding: 0 6px 14px;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: end;
  gap: 10px 6px;
}
.room-fields > :not(label, button) {
  grid-column: 1 / -1;
  min-width: 0;
}
.room-fields > button {
  color: #fff;
  background: var(--green);
  border: 0;
  width: 40px;
}
.room-fields [role='alert'] {
  color: var(--error-color, #be3926);
}
.alias-list,
.room-actions {
  flex-wrap: wrap;
  gap: 6px;
}
.alias-list:empty {
  display: none;
}
.alias-list button {
  min-height: 34px;
  background: var(--wash);
  border-radius: 18px;
  font-size: 13px;
  gap: 5px;
  font-weight: 500;
  max-width: 100%;
  overflow-wrap: anywhere;
}
.alias-list svg {
  order: 1;
  flex: none;
  height: 14px;
  width: 14px;
  color: var(--subtle);
}
.room-actions button {
  flex: 1;
  gap: 5px;
  font-size: 13px;
  padding: 0 5px;
  min-width: max-content;
}
`;var ui=h=>h[0].toUpperCase()+h.slice(1),ut=h=>({select:{mode:"dropdown",options:h.map(e=>({value:e,label:ui(e)}))}}),pi=[{name:"house",required:!0,selector:{text:{}}},{name:"title",selector:{text:{}}},{name:"show_assist",label:"Show Assist button",selector:{boolean:{}}},{name:"assist_voice",label:"Allow voice input",helper:"Hold to speak or use the microphone in chat. Turn off for text only.",selector:{boolean:{}}},{name:"assist_fallback",label:"Use Assist on hold",helper:"Try navigation first, then room lights and the selected assistant. It can control devices. Turn off for navigation only.",selector:{boolean:{}}},{name:"quality",selector:ut(kt)},{name:"lighting",selector:ut(_t)},{name:"sun_transition",label:"Sunrise and sunset lead time (0 for horizon only)",selector:{number:{min:0,max:180,step:1,mode:"box",unit_of_measurement:"min"}}},{name:"sunrise_entity",label:"Next sunrise \xB7 optional override",selector:{entity:{domain:"sensor",device_class:"timestamp"}}},{name:"sunset_entity",label:"Next sunset \xB7 optional override",selector:{entity:{domain:"sensor",device_class:"timestamp"}}},{name:"markers",label:"Room buttons",selector:{select:{mode:"dropdown",options:[{value:"show",label:"Show"},{value:"focus",label:"On focus"}]}}},{name:"sizing",label:"Height",selector:ut(["auto","fullscreen","fixed"])},{name:"height",label:"Fixed height",selector:{number:{min:320,max:1600,step:10,unit_of_measurement:"px"}}},{name:"blur",selector:{number:{min:0,max:24,step:1,unit_of_measurement:"px"}}},{name:"accent",selector:{text:{}}}],mt=class extends HTMLElement{constructor(){super();let e=this.attachShadow({mode:"open"});e.innerHTML="<style>"+hi+'</style><nav><button aria-pressed="true">Home</button><button disabled aria-pressed="false">Animations</button><button disabled aria-pressed="false">Rooms</button><button disabled aria-pressed="false">Devices</button></nav><div id="devices" hidden></div><div id="rooms" hidden></div><div id="animations" hidden></div>',this.devices=new Ye(e.querySelector("#devices"),i=>this.send(i)),this.panel=e.querySelector("#animations"),this.tabs=[...e.querySelectorAll("nav button")],this.tabs.forEach((i,s)=>i.onclick=()=>this.tab(s)),this.rooms=new Je(e.querySelector("#rooms"),i=>this.send({...this.raw,controls:i})),this.animations=new Qe(this.panel,i=>{let s={...this.raw.entities};delete s.gate,delete s.gate_switch,delete s.gate_lock,delete s.gate_latch_problem,delete s.vehicle;let o={...this.raw,entities:s,animations:i};delete o.gate_timeout;for(let a of rt)delete o[a];delete o.invert_position,delete o.on_means_closed,this.send(o)}),this.directory=new Ke(i=>this.send(i),i=>{this.tab(3),this.devices.room.value=i,this.devices.update(this.raw),this.devices.room.focus()},i=>{this.directory.root.hidden=!0,this.rooms.root.hidden=!1,this.rooms.open(this.home,this.raw,i),this.rooms.back.focus()}),this.rooms.back.onclick=()=>this.tab(2),this.directory.shortcut.onclick=()=>{this.tab(2),this.tabs[2].focus()},this.opening=new Ze(i=>this.send(i)),this.form=document.createElement("ha-form"),this.form.computeHelper=i=>i.helper,this.form.computeLabel=i=>i.label||{house:"House folder",accent:"Accent color (#rrggbb)",blur:"Lower floor blur"}[i.name]||ui(i.name),this.note=document.createElement("p"),this.display=document.createElement("details"),this.display.id="display",this.display.innerHTML="<summary>Display &amp; sun settings</summary><ha-form></ha-form>",this.options=this.display.querySelector("ha-form"),this.options.computeLabel=this.form.computeLabel,this.options.computeHelper=this.form.computeHelper;let t=i=>{i.stopPropagation();let s={...this.raw,...i.detail.value};this.raw.show_assist===!1&&(s.assist_voice=this.raw.assist_voice),(this.raw.show_assist===!1||this.raw.assist_voice===!1)&&(s.assist_fallback=this.raw.assist_fallback);for(let[o,a]of Object.entries(Te))s[o]===a&&delete s[o];if(i.currentTarget===this.options){for(let o of["sunrise_entity","sunset_entity"])i.detail.value[o]||delete s[o];s.sizing==="fixed"?s.height=Number.isFinite(s.height)?s.height:540:s.sizing==="fullscreen"?s.height="fullscreen":delete s.height}delete s.sizing;for(let o of Object.keys(s))(s[o]==null||s[o]==="")&&delete s[o];if(s.house!==this.raw.house){delete s.default_floor,delete s.user_floors,s.entities={},delete s.animations,delete s.controls,delete s.light_modes,delete s.gate_timeout;for(let o of rt)delete s[o];delete s.invert_position,delete s.on_means_closed,delete s.room_lights,delete s.room_aliases,delete s.fan_speeds,delete s.devices,delete s.cameras,delete s.tyres,delete s.vehicle_sensors,delete s.vehicle_names}this.send(s)};this.form.addEventListener("value-changed",t),this.options.addEventListener("value-changed",t),e.append(this.directory.root,this.directory.shortcut,this.form,this.note,this.opening.root,this.display)}send(e){this.setConfig(e),this.dispatchEvent(new CustomEvent("config-changed",{detail:{config:e},bubbles:!0,composed:!0}))}tab(e){e=Number(e);let t=e===1;this.tabs.forEach((i,s)=>i.setAttribute("aria-pressed",e===s)),this.devices.root.hidden=e!==3,e===3&&this.devices.open(this.home,this.raw),this.rooms.root.hidden=!0,this.directory.root.hidden=e!==2,this.directory.shortcut.hidden=e!==0||this.tabs[2].disabled,this.display.hidden=e!==0,e===2&&this.directory.update(this.raw),this.panel.hidden=!t,this.form.hidden=this.note.hidden=e!==0,this.opening.root.hidden=e!==0||!this.home,t?this.home&&!this.animations.opened&&this.animations.open(this.home,this.raw):this.animations.close()}set hass(e){this.opening.hass=e,this.devices.hass=e,this.rooms.hass=e,this.animations.hass=e,this.form.hass=this.options.hass=this.directory.hass=e,this.refresh()}setConfig(e){this.raw=e,this.opening.setConfig(e),this.directory.update(e),this.rooms.root.hidden||this.rooms.update(e),this.devices.root.hidden||this.devices.update(e);let t={...Te,sun_transition:60,...e,sizing:Number.isFinite(e.height)?"fixed":e.height||"auto"};t.sizing!=="fixed"&&delete t.height,this.sizeFields(),this.form.data=this.options.data=t,this.refresh()}sizeFields(){let e=["house","title",...Object.keys(Te)];this.form.schema=pi.filter(t=>e.includes(t.name)&&(t.name!=="assist_voice"||this.raw.show_assist!==!1)&&(t.name!=="assist_fallback"||this.raw.show_assist!==!1&&this.raw.assist_voice!==!1)),this.options.schema=pi.filter(t=>!e.includes(t.name)&&(t.name!=="height"||Number.isFinite(this.raw.height)))}disconnectedCallback(){this.request?.abort(),this.opening.reset(),this.tab(!1),this.house=void 0}connectedCallback(){this.refresh()}refresh(){let e=this.raw?.house;if(!this.form.hass||!this.isConnected||!this.raw||e===this.house&&this.form.schema)return;this.request?.abort();let t=this.request=new AbortController;this.tab(!1),this.home=null,this.opening.reset(),this.tabs[1].disabled=!0,this.house=e,this.tabs[2].disabled=!0,this.tabs[3].disabled=!0,this.directory.reset(),this.sizeFields(),this.note.textContent="Enter only the folder name, e.g. home for /config/zen_baan/home/house.json.",e&&Z(this.form.hass,e,"house.json",t.signal).then(i=>i.json()).then(je).then(i=>{t.signal.aborted||(this.directory.open(i,this.raw),this.home=i,this.opening.open(i),this.tabs[1].disabled=!1,this.tabs[2].disabled=this.directory.shortcut.hidden=!this.directory.groups.length,this.tabs[3].disabled=!i.floors.some(s=>s.rooms.length||$(s).length),this.note.textContent="Changing the house folder clears device links and room settings.")}).catch(()=>{t.signal.aborted||(this.note.textContent="Check /config/zen_baan/"+e+"/house.json and enter only the folder name.")})}};customElements.get("zen-baan-editor")||customElements.define("zen-baan-editor",mt);var ft;function mi(){if(!ft){let h=document.createElement("canvas").getContext("webgl2");ft={webgl:!!h,saveData:navigator.connection?.saveData,mobile:/Android|iPad|iPhone/i.test(navigator.userAgent),memory:navigator.deviceMemory??4,cores:navigator.hardwareConcurrency??4},h?.getExtension("WEBGL_lose_context")?.loseContext()}return ft}var gt=class extends HTMLElement{static getStubConfig(){return{house:"home",quality:"auto"}}static getConfigElement(){return document.createElement("zen-baan-editor")}getCardSize(){return Math.ceil((Number.isFinite(this.cfg?.height)?this.cfg.height:540)/50)}constructor(){super(),this.attachShadow({mode:"open"}).innerHTML="<style>"+ni+ai+Gt+"</style>"+vt,this.el=e=>this.shadowRoot.querySelector(e),this.ui=this.el("ha-card"),this.ui.addEventListener("animationstart",e=>{if(e.animationName!=="colorloop")return;let t=e.target.getAnimations?.().find(i=>i.animationName==="colorloop");t&&(t.currentTime=(document.timeline?.currentTime??performance.now())%9e3)}),this.stage=this.el(".stage"),this.message=this.el(".message"),this.commands=new Ue(this),this.air=new He(this),this.pumps=new We(this),this.latchAlert=this.el(".latch-alert"),this.latchAlert.onclick=()=>{this.latchID&&this.ha.states[this.latchID]&&H(this,this.latchID)},this.prompt=this.el(".gate-prompt"),this.el(".gate-cancel").onclick=()=>this.dismissGate(),this.el(".gate-confirm").onclick=()=>this.confirmGate(),this.prompt.oncancel=e=>{e.preventDefault(),this.dismissGate()},this.prompt.onclick=e=>{e.target===this.prompt&&this.dismissGate()},this.selectedViews=new Map,this.blobs=new Map,this.pool={},this.scheme=matchMedia("(prefers-color-scheme: dark)"),this.sizeToView=()=>{if(!this.cfg||!this.isConnected)return;let e=this.cfg.height==="fullscreen";if(this.cfg.height==="auto"){e=this.layout==="panel";for(let o=this;o;o=o.parentElement||o.getRootNode()?.host){if(o.localName==="hui-panel-view"){e=!0;break}if(["hui-masonry-view","hui-sections-view","hui-dialog-edit-card","hui-card-preview"].includes(o.localName))break}}this.toggleAttribute("data-panel",e);let t=window.visualViewport,s=(t&&t.scale===1?t.height:innerHeight)-Math.max(0,this.getBoundingClientRect().top);this.ui.style.height=(e?Math.max(1,Math.floor(s)):Number.isFinite(this.cfg.height)?this.cfg.height:540)+"px",this.theme()},this.resize=new ResizeObserver(([e])=>{this.sizeToView(),this.ui.classList.toggle("narrow",e.contentRect.width<810),this.ui.classList.toggle("compact",e.contentRect.width<610),this.ui.classList.toggle("tiny",e.contentRect.width<346)}),this.intersection=new IntersectionObserver(([e])=>{this.offscreen=!e.isIntersecting,this.visibility()}),this.visibility=()=>{(document.hidden||this.offscreen)&&(this.assist.close(),this.dismissGate(),this.rooms?.cameras.close()),this.view?.pause?.(document.hidden||this.offscreen||!!this.rooms?.cameras.dialog?.open),this.clock()},this.sun=w("sun","Change lighting",()=>{let e=["day","dusk","night"];this.selectSky(e[(e.indexOf(this.state.sky)+1)%3])}),this.settings=w("settings","Display settings",()=>this.showSettings(!0)),this.assist=new Fe(this),this.el("aside").append(this.sun,this.assist.button,this.settings),this.appliances=new Be(this),this.el("section div").append(w("close","Close settings",()=>this.showSettings(!1))),this.el(".shade").onclick=()=>this.showSettings(!1),this.el("#markers").onchange=e=>this.ui.classList.toggle("focus-only",e.target.value==="focus"),this.el("#hide-unlinked").onchange=e=>{this.hideUnlinked=e.target.checked,this.ui.classList.toggle("hide-unlinked",this.hideUnlinked),this.rooms?this.rooms.filter():this.filterFooter();try{if(this.hideUnlinked){let t=this.previewLights.filter(i=>this.local[i]);localStorage.setItem(this.previewKey,JSON.stringify(t))}else localStorage.removeItem(this.previewKey)}catch{}},this.el("#lighting").onchange=e=>this.selectSky(e.target.value),this.el("#quality").onchange=e=>{this.cfg.quality=e.target.value,this.loadFloor()},this.el("#blur").onchange=e=>{this.cfg.blur=Number(e.target.value),this.loadFloor()},this.ui.onkeydown=e=>{if(e.key==="Escape"){if(this.assist.dialog.open||this.appliances.dialog.open||this.rooms?.desk?.dialog.open)return;this.rooms?.cameras.dialog?.open?(e.preventDefault(),e.stopPropagation(),this.rooms.cameras.close()):this.gateRequest?(e.stopPropagation(),e.preventDefault(),this.dismissGate()):this.el("section").hidden?this.rooms?.fleet?.selected?this.rooms.fleet.exit():this.rooms?.fleet?.open?this.rooms.fleet.close():this.rooms?.ac?this.rooms.climate(null):this.rooms?.focus(null):this.showSettings(!1)}}}setConfig(e){let t=St(e);this.stop(),this.cfg=t,this.sizeToView(),this.ui.style.setProperty("--zen",t.accent),this.el("#markers").value=t.markers,this.ui.classList.toggle("focus-only",t.markers==="focus"),this.el("strong").textContent=t.title||"Zen Baan",this.begin()}theme(){let e=this.ha?.themes?.darkMode??this.ha?.selectedTheme?.dark??this.scheme.matches;this.toggleAttribute("data-dark",!!e)}clock(){clearTimeout(this.clockTimer);let e=this.el(".solar"),t=this.cfg&&at(this.cfg,this.ha?.states);if(this.floor&&this.state&&this.cfg?.lighting==="auto"&&!document.hidden&&!this.offscreen&&this.isConnected){let s=nt("auto",t,this.cfg.sun_transition);if(s.sky!==this.state.sky||s[":solar"]!==this.state[":solar"]){let o={...this.state};delete o[":solar"],this.state=Object.assign(o,s),this.showSky(s.sky),this.view?.update(this.state,!!this.motion)}}let i=this.cfg?.lighting==="auto"&&jt(t);e.hidden=!i,!(!i||document.hidden||this.offscreen||!this.isConnected)&&(e.firstElementChild.textContent=i.label+"  "+i.clock,e.title="Follow sun \xB7 "+i.label+" in "+i.clock,e.style.setProperty("--progress",i.progress),this.clockTimer=setTimeout(()=>this.clock(),1020-Date.now()%1e3))}set hass(e){let t=e.user?.id;if(this.home&&t!==this.viewerId&&this.stop(),this.viewerId=t,this.ha=e,this.assist.sync(),this.theme(),!this.home){this.begin();return}this.rooms?.cameras.refresh(),(this.watchedConnection!==e.connected||this.watch.some(([i,s,o])=>e.states[i]!==s||s?.state!==o))&&this.sync()}connectedCallback(){window.addEventListener("resize",this.sizeToView),window.visualViewport?.addEventListener("resize",this.sizeToView),this.scheme.addEventListener?.("change",this.sizeToView),this.sizeToView(),this.resize.observe(this),this.intersection.observe(this),document.addEventListener("visibilitychange",this.visibility),this.begin()}disconnectedCallback(){window.removeEventListener("resize",this.sizeToView),window.visualViewport?.removeEventListener("resize",this.sizeToView),this.scheme.removeEventListener?.("change",this.sizeToView),this.resize.disconnect(),this.intersection.disconnect(),document.removeEventListener("visibilitychange",this.visibility),this.stop()}stop(){this.run?.abort(),this.run=null,this.appliances.clear(),this.home=null,this.assist.selected=null,this.assist.sync(),this.clearFloor(),this.pool.idle?.dispose(),this.pool={},clearTimeout(this.clockTimer),this.el(".solar").hidden=!0,this.commands.clear(),this.air.clear(),this.pumps.clear(),this.selectedViews.clear(),this.blobs.clear(),clearTimeout(this.noticeTimer),this.el(".notice").hidden=!0,this.latchID=null,this.latchAlert.hidden=!0,this.el("nav").replaceChildren(),this.el("small").textContent="",this.showSettings(!1)}clearFloor(e=!1){this.dismissGate(),this.job?.abort(),this.rooms?.dispose(),this.rooms=null,e||(this.still?.remove(),this.still=null),this.view?.pose&&this.selectedViews.set(this.index,this.view.pose()),this.view?.dispose(e),this.view=null,delete this.ui.dataset.quality,this.stage.replaceChildren(),this.latchMarker=null,cancelAnimationFrame(this.anim),this.motion&&(this.local.gate=0,this.local.vehicle=this.local.vehicle>=.5?1:0),this.motion=null,this.buttons=new Map,this.el(".bearing").hidden=!0,this.resetRoof=null;for(let t of["footer",".motion",".camera",".exterior-tools"])this.el(t).replaceChildren()}async begin(){if(!this.isConnected||!this.ha||!this.cfg||this.run)return;let e=this.run=new AbortController;this.message.textContent="Opening home\u2026",this.sun.disabled=this.settings.disabled=!0;try{let t=await Z(this.ha,this.cfg.house,"house.json",e.signal),i=je(await t.json());if(e.signal.aborted)return;this.rules=Ht(i,this.cfg),this.latchID=this.rules.find(o=>o.id==="gate")?.gate_latch_problem,this.views=Oe(i);let s=zt(i,this.views,this.cfg,this.viewerId);if(this.home=i,this.assist.sync(),this.appliances.bind(i),this.panels=!1,this.ui.classList.toggle("has-exterior",!!i.exterior),this.local=Object.create(null),this.local.gate=0,this.local.vehicle=0,this.restorePreviews(),this.state={},this.el("strong").textContent=this.cfg.title||i.name||"Zen Baan",this.views.length>1)for(let o of this.views){let a=w(o.exterior?o.roofView?"roof":"house":"",o.name||o.id,()=>{this.index!==o.id&&this.loadFloor(o.id)},i.exterior?o.short_name||o.name||o.id:o.name||o.id);a.dataset.floor=o.id,this.el("nav").append(a)}this.index=s,this.settings.disabled=this.sun.disabled=!1,this.loadFloor()}catch(t){e.signal.aborted||this.fail(t,()=>{this.stop(),this.begin()})}}restorePreviews(){this.previewLights=this.home.floors.flatMap(o=>o.zones.map(a=>a.id).filter(a=>!this.cfg.entities[a])),this.previewKey=`zen-baan:${this.ha.user?.id||""}:${this.cfg.house}:hidden-previews`;let e;try{e=JSON.parse(localStorage.getItem(this.previewKey))}catch{}if(this.hideUnlinked=Array.isArray(e),this.hideUnlinked){let o=new Set(e);for(let a of this.previewLights)o.has(a)&&(this.local[a]=1)}this.el("#hide-unlinked").checked=this.hideUnlinked,this.ui.classList.toggle("hide-unlinked",this.hideUnlinked);let t=this.home.floors.some(o=>o.rooms.some(a=>a.air_devices?.tower&&!this.cfg.devices[a.id]?.tower_fan||a.air_devices?.purifier&&!this.cfg.devices[a.id]?.purifier)),i=this.home.floors.some(o=>o.rooms.some(a=>a.water_pump&&!this.cfg.devices[a.id]?.water_pump)),s=this.home.floors.some(o=>o.rooms.some(a=>a.fixtures?.tv&&!this.cfg.devices[a.id]?.tv&&!this.cfg.devices[a.id]?.media_player||a.fixtures?.soundbar&&!this.cfg.devices[a.id]?.soundbar||a.fixtures?.desk&&!Se(this.cfg.devices[a.id])));this.el(".preview-switch").hidden=this.el(".preview-key").hidden=!this.previewLights.length&&!i&&!t&&!s}fail(e,t){this.message.textContent=e.message||"Could not load this home.",this.message.append(w("","Retry",t,"Retry"))}notice(e,t=4500){let i=this.el(".notice");i.textContent=e,i.hidden=!1,clearTimeout(this.noticeTimer),this.noticeTimer=setTimeout(()=>i.hidden=!0,t)}selectSky(e){this.cfg.lighting=e,this.el("#lighting").value=e,this.sync()}showSettings(e){e&&this.rooms?.climate(null),this.el("section").hidden=this.el(".shade").hidden=!e,this.settings.setAttribute("aria-expanded",e),e&&(this.el("#quality").value=this.floor.model?this.cfg.quality:"lite",this.el("#lighting").value=this.cfg.lighting,this.el("#blur").value=this.cfg.blur,this.el("section button").focus())}async loadFloor(e=this.index,t=!1,i=null){this.assist.close();let s=e!==this.index,o=s&&!matchMedia("(prefers-reduced-motion: reduce)").matches,a=this.views.findIndex(g=>g.id===e)>this.views.findIndex(g=>g.id===this.index)?1:-1;if(o&&this.view){let g=this.view.capture?.();g&&(this.still?.remove(),this.still=g,g.className="still",g.style.top=this.stage.offsetTop+"px",g.style.height=this.stage.offsetHeight+"px",this.stage.after(g))}this.clearFloor(s),this.index=e;let n=this.job=new AbortController,r=this.cfg.house,l=async g=>{if(n.signal.aborted)throw new DOMException("Cancelled","AbortError");let m=this.blobs.get(g);if(m||(m=await(await Z(this.ha,r,g,n.signal)).blob()),n.signal.aborted)throw new DOMException("Cancelled","AbortError");let b=u==="lite"?4*1024*1024:24*1024*1024;if(m.size<=b){this.blobs.delete(g),this.blobs.set(g,m);let y=0;for(let[x,_]of[...this.blobs].reverse())y+=_.size,y>b&&this.blobs.delete(x)}return new Response(m)},c=this.floor=this.views.find(g=>g.id===e);this.ui.classList.toggle("outside",!!c.exterior),this.ui.classList.toggle("roof-view",!!c.roofView);let d=this.home.floors.indexOf(c),p=this.home.floors[d-1];for(let g of this.el("nav").children)g.setAttribute("aria-pressed",g.dataset.floor===e);let f=this.cfg.quality,u=t||f==="lite"||!c.model?"lite":Tt(f,mi());u==="lite"&&!c.image&&!t&&f==="auto"&&mi().webgl&&(u="balanced"),this.pool.idle&&this.pool.idle.quality!==u&&(this.pool.idle.dispose(),this.pool.idle=null),this.message.textContent=this.still?"":"Loading floor\u2026",this.el("section p").textContent="Loading\u2026",this.el("#blur").disabled=u==="lite"||!p?.model,this.el("#quality").disabled=!c.model,this.el("#quality").querySelector("[value=lite]").disabled=!c.image,this.createControls(c),this.sync();try{let g;if(u==="lite")g=await oi(this.stage,c,l,m=>this.toggle(m),this.state);else{let{scene:m}=await import("./scene-HIHWE5TW.js");if(n.signal.aborted)return;g=await m(this.stage,c,p,l,u,this.cfg.blur,()=>{n.signal.aborted||this.loadFloor(e,!0)},this.selectedViews.get(e),void 0,this.pool)}if(n.signal.aborted){g.dispose();return}this.view=g,this.message.textContent="",this.ui.dataset.quality=u,this.drive&&(this.drive.disabled=!1),u==="lite"&&this.drive&&(this.drive.title="Preview parked or away"),this.el("section p").textContent=u==="lite"?"Lite \xB7 Fixed camera, no WebGL":(u==="ultra"?"Ultra":"Balanced")+(c.roofView?" \xB7 Drag to pan, pinch to zoom":" \xB7 Drag to orbit, pinch to zoom"),g.zoom&&this.el(".camera").append(w("plus","Zoom in",()=>g.zoom(1.25)),w("minus","Zoom out",()=>g.zoom(.8)),w("reset","Reset camera",()=>{this.rooms?.focus(null),g.reset(),this.resetRoof?.()}));for(let m of this.stage.querySelectorAll(".pin[data-zone]")){let b=this.buttons.get(m.dataset.zone);b?.dataset.preview&&(m.dataset.preview="true",m.title=b.getAttribute("aria-label"),m.setAttribute("aria-label",m.title))}c.exterior&&this.exteriorTools(c,u),g.project&&(c.base||c).gate?.latch&&c.bindings.some(m=>m.gate_latch_problem)&&(this.latchMarker=w("warning",ne.on,this.latchAlert.onclick),this.latchMarker.className="latch-marker",this.latchMarker.hidden=!0,this.stage.append(this.latchMarker)),(!c.exterior||c.vehicles?.length)&&(this.rooms=new Xe(this)),i&&this.rooms?.focus(i),this.visibility(),this.sync(),g.listen(()=>{this.placeLatch(),this.rooms?.place()},()=>{let m=this.still;if(!m)return;this.still=null;let b={duration:285,easing:"cubic-bezier(.22,.65,.32,1)"};if(!m.animate){m.remove();return}let y=m.animate([{opacity:1},{opacity:0,transform:"translateY("+a*14+"px)"}],b);y.onfinish=y.oncancel=()=>m.remove()})}catch(g){if(n.signal.aborted)return;if(u!=="lite"&&c.image)return console.warn("Zen Baan: 3D failed",g),this.notice("3D unavailable. Showing Lite view."),this.loadFloor(e,!0,i);this.still?.remove(),this.still=null,this.fail(g,()=>this.loadFloor())}}exteriorTools(e,t){let i=this.el(".exterior-tools"),{solar:s,front_bearing:o}=e.exterior;if(e.roofView){this.el(".bearing").hidden=!1,this.el(".bearing span").textContent="Gate "+o+"\xB0";let a=e.exterior.roof;if(a.focus){let n=w("fit","Focus roof",()=>{n.getAttribute("aria-pressed")==="true"?(this.view.focus(null),this.resetRoof()):(this.view.focus(a.focus,a.width),n.setAttribute("aria-pressed","true"),n.title=n.lastChild.textContent="Full plot",n.setAttribute("aria-label",n.title))},"Focus roof");this.resetRoof=()=>{n.setAttribute("aria-pressed","false"),n.title=n.lastChild.textContent="Focus roof",n.setAttribute("aria-label",n.title)},this.resetRoof(),i.append(n)}}if(s&&(t!=="lite"||e.panels)){let a=w("panels","Preview solar panels",()=>{this.panels=!this.panels,r(),this.sync()},"Preview solar"),n=s.watt_peak&&+(s.watt_peak*s.count/1e3).toFixed(3);n&&(a.title="Preview \xB7 "+s.count+" \xD7 "+s.watt_peak+" W \xB7 "+n+" kWp");let r=()=>{a.setAttribute("aria-pressed",this.panels),a.lastChild.textContent=this.panels?s.count+" panels \xB7 "+(n?n+" kWp":"Preview"):"Preview solar"};r(),i.append(a)}}filterFooter(){let e=this.rooms?.current;for(let t of U(this.floor)){let i=this.buttons.get(t.id);i.hidden=!!e&&t.room!==e.id||this.hideUnlinked&&!this.cfg.entities[t.id]}this.el("footer").hidden=!this.el("footer button:not([hidden])")}createControls(e){for(let s of U(e)){let o=s.name||s.id,a=this.cfg.controls.find(r=>r.entity===this.cfg.entities[s.id]&&r.rooms.includes(s.room)),n=w("bulb",o,()=>a&&this.rooms?this.rooms.act({...a,key:s.id}):this.toggle(s.id),o);this.cfg.entities[s.id]||(n.dataset.preview="true",n.setAttribute("aria-label",o+" \xB7 Unlinked light \xB7 Preview only")),we(n,this,this.cfg.entities[s.id]),n.dataset.zone=s.id,this.buttons.set(s.id,n),this.el(e.exterior?".exterior-tools":"footer").append(n)}this.filterFooter(),this.status=new Map,this.drive=null;let t=e.bindings.some(s=>s.id==="vehicle"),i=e.bindings.some(s=>["gate","vehicle"].includes(s.id)&&s.sync&&s.entity);for(let s of e.bindings){let o=s.key,a=Ne(e.base||e,s,this.cfg),n=a||s.name||s.id,r=(!s.sync||!s.entity)&&(o.startsWith("@")||o==="gate"),l=ge(s),c=document.createElement(l||s.control||r?"button":"div");c.dataset.binding=s.id,o==="gate"&&(r||l)&&(c.className="gate-command"),c.innerHTML=O(o==="vehicle"?"car":o==="gate"?"gate":"play")+"<span></span>",c.title=n+(s.sync&&s.entity?" \xB7 "+s.entity:" \xB7 Preview"),l||r&&o==="gate"?(c.setAttribute("aria-haspopup","dialog"),c.onclick=()=>this.askGate(s)):s.control?(c.title="Open controls for "+n,c.onclick=()=>this.dispatchEvent(new CustomEvent("hass-more-info",{bubbles:!0,composed:!0,detail:{entityId:s.entity}}))):r&&(c.onclick=()=>{this.motion||(this.local[o]=this.local[o]?0:1,this.sync())}),this.status.set(s,{badge:c,label:n,displayName:a}),this.el(".motion").append(c)}t&&!i&&(this.drive=w("play","Preview drive",()=>this.preview(),"Drive out"),this.drive.disabled=!0,this.el(".motion").append(this.drive))}askGate(e){if(this.gateRequest||this.motion||this.commands.gate||!this.status.has(e))return;let t=this.state.gate,i=ge(e);if(t==null||i&&!this.commands.gateReady(e))return;if(e.gate_lock){let o=this.ha.states[i].attributes?.friendly_name||i;this.el("#gate-question").textContent="Unlock the door?",this.el("#gate-detail").textContent=o+" \xB7 The door is closed. Close and lock it manually after entry.",this.el(".gate-confirm").textContent="Unlock door"}else{let o=t===0?"Open":t===1?"Close":"Toggle";this.el("#gate-question").textContent=o+" the gate"+(i?"":" in preview")+"?",this.el("#gate-detail").textContent=i?t===0?"The gate is closed.":t===1?"The gate is open.":"The gate is "+xe(e,t)+" open. The switch may open, close or stop it.":"This only changes the illustration.",this.el(".gate-confirm").textContent=o+" gate"}let s=ae(this.ha,e.gate_latch_problem);ne[s]&&(this.el("#gate-detail").textContent+=" "+ne[s]+"."),this.gateRequest={rule:e,position:t,latch:s,actuatorState:this.ha.states[i]?.state,timer:setTimeout(()=>this.dismissGate(),3e4)},this.prompt.showModal(),this.el(".gate-cancel").focus({preventScroll:!0})}dismissGate(){this.gateRequest&&(clearTimeout(this.gateRequest.timer),this.gateRequest=null,this.prompt.close())}gateUnchanged(){let{rule:e,position:t,actuatorState:i,latch:s}=this.gateRequest,o=ge(e);return!this.motion&&this.status.has(e)&&ae(this.ha,e.gate_latch_problem)===s&&(o?this.commands.gateReady(e)&&K(e,this.ha.states[e.entity])===t&&this.ha.states[o]?.state===i:this.local.gate===t)}confirmGate(){if(!this.gateRequest||!this.prompt.open)return;let{rule:e,position:t}=this.gateRequest,i=this.gateUnchanged()&&this.isConnected&&!document.hidden&&!this.offscreen;if(this.dismissGate(),!i)return this.notice("Gate status changed. Check the gate and try again.");if(ge(e))return this.commands.commandGate(e);this.local.gate=t===0?1:0,this.sync()}preview(){if(!this.drive||this.motion)return;let e=this.local.vehicle===1,t=(d,p,f)=>{let u=this.floor.bindings.find(m=>m.key===d);if(d==="gate"&&u&&fe(u,f))return fe(u,f);let g=this.view?.duration?.(d,f)||this.floor[d]?.seconds||p;return(u?.seconds??g)/(u?.speed||1)},i=this.floor.bindings.some(d=>d.key==="gate"),s=i?t("gate",2.4,!1):.001,o=i?t("gate",2.4,!0):.001,a=t("vehicle",6.2,e),n=s+a+o,r=performance.now();this.drive.disabled=!0,this.motion=!0;let l=-100,c=d=>{if(d-l<30){this.anim=requestAnimationFrame(c);return}l=d;let p=this.ui.dataset.quality==="lite"||matchMedia("(prefers-reduced-motion: reduce)").matches?n:Math.max(0,(d-r)/1e3),f=p>=n,u=qt(Math.min(n,p),s,a,o);e&&(u.vehicle=1-u.vehicle),Object.assign(this.local,u),f?(this.local.gate=0,this.local.vehicle=e?0:1,this.motion=!1,this.drive.disabled=!1):this.anim=requestAnimationFrame(c);let g={...this.state,gate:this.local.gate,vehicle:this.local.vehicle};this.state=g,this.updateMotion(g),this.view?.update(g,!0)};c(r)}toggle(e,t){if(!this.buttons.has(e))return;let i=this.cfg.entities[e];if(i)return this.commands.changeLight(i,t);this.local[e]=t??(this.local[e]?0:1),t==null&&this.notice("Preview only \xB7 This light isn\u2019t linked to Home Assistant.",2200),this.sync()}sync(){let e=this.cfg.entities,t=e.sun||"sun.sun",i=this.rules.filter(d=>d.sync&&d.entity).map(d=>d.entity);this.watchedConnection=this.ha.connected,this.watch=[...Object.values(e),t,...i,...[...this.rules.map(ge),this.latchID].filter(Boolean),...Object.values(this.cfg.light_modes),...[this.cfg.sunrise_entity,this.cfg.sunset_entity].filter(Boolean),...[...Object.values(this.cfg.devices),...Object.values(this.cfg.tyres),...Object.values(this.cfg.vehicle_sensors)].flatMap(Object.values),...this.cfg.controls.map(d=>d.entity)].map(d=>[d,this.ha.states[d],this.ha.states[d]?.state]);let s=nt(this.cfg.lighting,at(this.cfg,this.ha.states),this.cfg.sun_transition),o=this.home.floors.flatMap(d=>d.zones);this.floor.exterior&&(s[":panels"]=this.panels);for(let d of this.floor.rooms){for(let p of["tv","soundbar"]){let f=":device:"+d.id+":"+p;d.fixtures?.[p]&&(s[f]=!!this.local[f])}if(d.fixtures?.desk){let{key:p,height:f}=Ae(this,d);s[p]=f}}let a=ce(this.ha);for(let[d,p]of Object.entries(this.cfg.devices))for(let f of["stove","tv","soundbar","washer","dishwasher"]){let u=p[f]||f==="tv"&&p.media_player;u&&(s[":device:"+d+":"+f]=te(a[u]))}for(let d of this.rules){let p=Dt(d.id);s[p]=d.entity&&d.sync?K(d,this.ha.states[d.entity]):this.local[p]??0}this.commands.gate&&(s.gate=this.commands.gatePosition(s.gate));for(let d of o){let p=d.id;if(s[p]=e[p]?this.commands.level(e[p],d.rgb):this.local[p]??0,d.rgb){let f=this.cfg.light_modes[p],u=f&&this.commands.level(f)>0;s[":rgb:"+p]=Yt(d,this.ha.states[e[p]],u)}}this.air.refresh(),this.air.setVisuals(s),this.state=s,this.showSky(s.sky);let n=0,r=!1;for(let[d,p]of this.buttons)p.disabled=s[d]==null||this.commands.lights.has(e[d]),p.setAttribute("aria-busy",this.commands.lights.has(e[d])),p.title=p.getAttribute("aria-label")+" \xB7 "+(s[d]==null?"Unavailable":e[d]||"Preview")+(p.hasAttribute("aria-keyshortcuts")?" \xB7 Hold for details":""),p.setAttribute("aria-pressed",s[d]>0),s[d]>0&&n++,e[d]||(r=!0);let l=U(this.floor).filter(d=>e[d.id]).length,c=r?l?" \xB7 "+l+" linked":" \xB7 Preview":"";this.el("small").textContent=this.buttons.size&&!this.floor.exterior?n+" light"+(n===1?"":"s")+" on"+c:this.floor.roofView?"Roof \xB7 North up":this.floor.exterior?"Whole house":this.floor.name||this.floor.id,this.updateLatch(),this.updateMotion(s),this.clock(),this.pumps.refresh(),this.appliances.sync(),this.rooms?.sync(),this.view?.update(s,!!this.motion)}showSky(e){this.ui.dataset.sky=e,this.sun.dataset.sky!==e&&(this.sun.innerHTML=O(e==="day"?"sun":e),this.sun.dataset.sky=e),this.sun.title="Lighting \xB7 "+e}updateLatch(){let e=ae(this.ha,this.latchID),t=ne[e],i=this.latchAlert;t&&(i.dataset.state=e,i.disabled=!this.ha.states[this.latchID]||this.ha.connected===!1,i.title=i.disabled?t:"View latch sensor details",i.lastChild.textContent!==t&&(i.lastChild.textContent=t)),i.hidden=!t,this.placeLatch()}placeLatch(){let e=this.latchMarker;if(!e)return;let t=ae(this.ha,this.latchID)==="on"&&this.view.latchPoint();if(!t){e.hidden=!0;return}let[i,s]=this.view.project(t);e.hidden=i<0||s<0||i>this.stage.clientWidth||s>this.stage.clientHeight,e.hidden||(e.style.transform=`translate3d(${i}px,${s}px,0) translate(-50%,-50%)`)}updateMotion(e){this.gateRequest&&!this.gateUnchanged()&&(this.dismissGate(),this.notice("Gate status changed. Check the gate and try again."));for(let[t,{badge:i,label:s,displayName:o}]of this.status){let a=e[t.key],n=(o||t.key.startsWith("@")?s+" \xB7 ":"")+xe(t,a);if(t.gate_lock){let r=!!this.commands.gate,l=this.ha.states[t.gate_lock]?.state;i.disabled=!this.commands.gateReady(t),i.setAttribute("aria-busy",r),i.disabled?r?n+=" \xB7 Waiting\u2026":a===0&&l==="unlocked"&&(n+=" \xB7 Unlocked"):n+=" \xB7 Unlock",i.title=r?"Waiting for the door sensor":a===1?"Door open \xB7 Close and lock manually":a==null?"Door sensor unavailable":i.disabled?l==="unlocked"?"Door closed \xB7 Lock manually":"Unlock unavailable":"Unlock door",i.setAttribute("aria-label",i.title)}else if(t.key==="gate"&&i.tagName==="BUTTON"&&!t.control){let r=this.commands.gate;i.disabled=t.gate_switch?!this.commands.gateReady(t):!!this.motion,i.setAttribute("aria-busy",!!r),r&&!r.sensorOnly&&(n=r.target?"Opening\u2026":"Closing\u2026");let l=a>0&&a<1?"Toggle gate":a===1?"Close gate":"Open gate";i.title=r?r.sensorOnly?"Sending gate command":"Waiting for the gate sensor":t.gate_switch?i.disabled?"Gate sensor or switch unavailable":l:"Preview \xB7 "+l,i.setAttribute("aria-label",r?n:i.title)}i.lastChild.textContent!==n&&(i.lastChild.textContent=n),t.control&&(i.disabled=a==null)}this.drive&&(this.drive.lastChild.textContent=this.motion?"Preview\u2026":e.vehicle===1?"Return":"Drive out")}};customElements.get("zen-baan-card")||(customElements.define("zen-baan-card",gt),window.customCards||(window.customCards=[]),window.customCards.push({type:"zen-baan-card",name:"Zen Baan",preview:!1,description:"Interactive home, room lights and a lightweight wall tablet view."}));
