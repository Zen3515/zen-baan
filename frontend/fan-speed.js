export function validSpeeds(values) {
  return (
    Array.isArray(values) &&
    values.length >= 2 &&
    values.every((v) => Number.isInteger(v) && v >= 1 && v <= 100) &&
    new Set(values).size === values.length
  );
}

export function supportsSpeed(state) {
  const attrs = state?.attributes;
  if (!state?.entity_id?.startsWith('fan.') || !attrs) return false;
  // FanEntityFeature.SET_SPEED. Some older entities omit the feature mask.
  return attrs.supported_features == null
    ? Number.isFinite(attrs.percentage) || attrs.percentage_step > 0
    : !!(attrs.supported_features & 1);
}

// HA reports the step as 100 / speed_count. Use the integer percentages
// of those levels so a three-speed fan can cycle through 33, 66 and 100.
export function speedCycle(attrs, saved = [25, 50, 75, 100]) {
  const step = attrs?.percentage_step;
  const count = Number.isFinite(step) && step > 1 && step <= 100 ? Math.round(100 / step) : 100;
  const level = (value) =>
    Math.floor((100 * Math.max(1, Math.round((value * count) / 100))) / count);
  const speeds = [...new Set(saved.map(level))];
  const current = attrs?.percentage;
  const value = Number.isFinite(current) && current > 0 && current <= 100 ? current : null;
  const index = value == null ? -1 : speeds.indexOf(level(value));
  // Respect the saved order. A speed chosen elsewhere rejoins at the next higher level.
  const next =
    index >= 0
      ? speeds[(index + 1) % speeds.length]
      : value == null
        ? speeds[0]
        : (speeds.filter((v) => v > value).sort((a, b) => a - b)[0] ?? speeds[0]);
  return { speeds, value, next };
}
