import { clamp } from './model.js';
import { gateSeconds } from './animations.js';

// A sliding gate may have acceleration baked into the GLB. Invert its distance
// curve once so e.g. 25% open places the panel a quarter of the way along the rail.
const curves = new WeakMap();
function distanceCurve(clip) {
  const paths = clip.tracks.filter((t) => t.name.endsWith('.position'));
  if (!paths.length || !clip.duration) return null;
  // Use the longest translation for paired panels. Leave rotation-only clips alone.
  let range = 1e-6,
    slide;
  for (const path of paths) {
    const track = path.createInterpolant();
    const [x, y, z] = track.evaluate(0);
    const end = track.evaluate(clip.duration);
    const distance = Math.hypot(end[0] - x, end[1] - y, end[2] - z);
    if (distance > range) {
      range = distance;
      slide = track;
    }
  }
  if (!slide) return null;
  const points = new Float32Array(257);
  const [x, y, z] = slide.evaluate(0);
  for (let i = 1; i < points.length; i++) {
    const p = slide.evaluate((i * clip.duration) / 256);
    points[i] = Math.hypot(p[0] - x, p[1] - y, p[2] - z) / range;
    // Preserve complex paths that reverse or overshoot within a single clip.
    if (points[i] < points[i - 1] - 0.00001) return null;
  }
  return points;
}

export function gateTime(clip, fraction) {
  if (fraction <= 0 || fraction >= 1) return fraction * clip.duration;
  if (!curves.has(clip)) curves.set(clip, distanceCurve(clip));
  const points = curves.get(clip);
  if (!points) return fraction * clip.duration;
  let lo = 0,
    hi = points.length - 1;
  while (hi - lo > 1) {
    const mid = (hi + lo) >> 1;
    if (points[mid] < fraction) lo = mid;
    else hi = mid;
  }
  return (clip.duration * (lo + (fraction - points[lo]) / (points[hi] - points[lo]))) / 256;
}

// Only changed sensor readings start a segment. A report can arrive between
// frames, so sample the current segment before retargeting it.
export function gatePlan(previous, from, reading, now, item) {
  if (previous && previous.reading === reading) return previous;
  if (reading == null) return { reading, at: now, from, duration: 0 };
  if (previous?.reading == null) return { reading, at: now, from: reading, duration: 0 };

  from = sampleGate(previous, now).position;
  const distance = Math.abs(reading - from);
  const gap = now - previous.at;
  const delta = reading - previous.reading;
  const seconds = gateSeconds(item.rule, reading < from);
  // The first partial report can follow hours of idle time. Give it a short
  // linear transition rather than using the speed of a decorative GLB clip.
  let duration =
    seconds != null || distance === 1
      ? distance * item.secondsFor(reading < from)
      : Math.min(1, distance * 15);
  if (
    previous.delta &&
    Math.sign(previous.delta) === Math.sign(delta) &&
    gap >= 0.05 &&
    gap <= 10
  ) {
    // Stay about one report behind. Cap catch-up at one interval, and keep
    // the previous pace for a short final step instead of dragging it out.
    const pace =
      seconds ??
      (reading === 0 || reading === 1 ? previous.pace : undefined) ??
      gap / Math.abs(delta);
    duration = Math.min(gap, distance * pace);
  }
  return {
    reading,
    at: now,
    from,
    duration,
    delta,
    pace: distance ? duration / distance : undefined,
  };
}

export function sampleGate(plan, now) {
  if (!plan.duration) return { position: plan.reading ?? plan.from, moving: false };
  const t = clamp((now - plan.at) / plan.duration);
  return {
    position: t === 1 ? plan.reading : plan.from + (plan.reading - plan.from) * t,
    moving: t < 1,
  };
}
