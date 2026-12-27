// Evaluates glTF tracks at an absolute time, including the last sample.
// This module is only loaded with the 3D renderer.
import * as T from 'three';
import { gateSeconds, positionGate } from './animations.js';
import { gatePlan, sampleGate, gateTime } from './gate-motion.js';

export function createPlayer(root, clips, bindings, ambientNames = []) {
  const mixer = new T.AnimationMixer(root);
  const claimed = new Set();
  function find(name) {
    const clip = clips.find((c) => c.name === name);
    if (!clip) throw Error('Missing clip ' + name);
    return clip;
  }
  function prepare(clip) {
    const action = mixer.clipAction(clip);
    action.setLoop(T.LoopOnce, 1);
    action.clampWhenFinished = true;
    action.play();
    action.paused = true;
    return action;
  }
  const items = bindings.map((r) => {
    const clip = find(r.clip),
      reverse = r.reverse_clip ? find(r.reverse_clip) : null;
    const tracks = new Set([...clip.tracks, ...(reverse?.tracks || [])].map((t) => t.name));
    for (const track of tracks) {
      if (claimed.has(track)) throw Error('Overlapping animation tracks for ' + r.clip);
      claimed.add(track);
    }
    const measured = positionGate(r);
    return {
      rule: r,
      clip,
      reverse,
      forward: prepare(clip),
      back: reverse && prepare(reverse),
      position: null,
      returning: false,
      smooth: measured && r.gate_smoothing !== false,
      linear: measured || (r.id === 'gate' && !!gateSeconds(r, true)),
      secondsFor: (closing) =>
        gateSeconds(r, closing) ??
        (r.seconds || (closing && reverse ? reverse : clip).duration) / r.speed,
    };
  });
  // Passive, model-authored motion never reads or writes Home Assistant state.
  // An explicit dashboard mapping always owns its tracks, including return clips.
  const ambient = [];
  if (Array.isArray(ambientNames)) {
    for (const clip of clips) {
      if (!ambientNames.includes(clip.name) || !(clip.duration > 0)) continue;
      if (clip.tracks.some((track) => claimed.has(track.name))) continue;
      for (const track of clip.tracks) claimed.add(track.name);
      ambient.push(prepare(clip));
    }
  }
  let preview, aux;
  function previewAt(name, fraction, openGate, linear = false) {
    const clip = find(name);
    if (preview?.getClip() !== clip) {
      mixer.stopAllAction();
      preview = prepare(clip);
      aux = null;
      if (openGate && openGate !== name) {
        const gate = clips.find((c) => c.name === openGate);
        if (gate && !gate.tracks.some((t) => clip.tracks.some((c) => c.name === t.name))) {
          aux = prepare(gate);
          aux.time = gate.duration;
        }
      }
    }
    preview.time = linear ? gateTime(clip, fraction) : fraction * clip.duration;
    mixer.update(0);
  }
  let clock = 0;
  function update(state, dt, direct, reduced, now, foreground = true) {
    // The live renderer supplies a monotonic timestamp. Offline callers
    // advance from the previous pose by an explicit time step instead.
    const at = now ?? clock;
    clock = now ?? clock + dt;
    let moving = false;
    // A blurred lower floor must not keep the foreground rendering.
    if (foreground && !reduced) {
      for (const action of ambient) {
        action.time = (action.time + dt) % action.getClip().duration;
        moving = true;
      }
    }
    for (const item of items) {
      const { rule, clip, reverse, forward, back } = item;
      const key = rule.key;
      const target = state[key] ?? item.position ?? 0;
      const from = item.position ?? target;
      let p;
      if (direct || reduced) item.plan = undefined;
      if (rule.mode === 'loop') {
        const run = !!state[key] && !reduced && clip.duration > 0;
        p = run ? ((item.position || 0) + (dt * rule.speed) / clip.duration) % 1 : 0;
        moving ||= run;
      } else if (item.smooth && !direct && !reduced) {
        item.plan = gatePlan(item.plan, from, state[key], at, item);
        const sample = sampleGate(item.plan, clock);
        p = sample.position;
        moving ||= sample.moving;
        if (p !== from) item.returning = p < from;
      } else {
        if (target !== from) item.returning = target < from;
        const duration = item.secondsFor(item.returning);
        const step = duration > 0 ? dt / duration : 1;
        if (item.position !== null && !direct && !reduced && Math.abs(target - from) > step) {
          p = from + Math.sign(target - from) * step;
          moving = true;
        } else p = target;
      }
      item.position = p;
      state[key] = p;
      forward.enabled = !(back && item.returning);
      forward.time = item.linear ? gateTime(clip, p) : p * clip.duration;
      if (back) {
        back.enabled = item.returning;
        back.time = item.linear ? gateTime(reverse, 1 - p) : (1 - p) * reverse.duration;
      }
    }
    mixer.update(0);
    return moving;
  }
  function duration(key, returning) {
    const item = items.find((x) => x.rule.key === key);
    return ((returning && item?.reverse) || item?.clip)?.duration;
  }
  return {
    duration,
    update,
    previewAt,
    dispose() {
      mixer.stopAllAction();
      mixer.uncacheRoot(root);
    },
  };
}
