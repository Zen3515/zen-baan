// Rotate just the upper housing. The foot and the purifier stay fixed.
// Synthetic swing spans 78 degrees over 8 s. Home Assistant supplies on/off state.
export function airMotion(floor, root) {
  const devices = (floor.rooms || [])
    .filter((r) => r.air_devices?.tower)
    .map((r) => {
      const fan = root.getObjectByName(r.air_devices.tower);
      return { fan, id: r.id, rest: fan?.rotation.y, phase: 0 };
    });
  return (state, dt, play) => {
    let moving = false;
    for (const d of devices) {
      const value = (key) => state[':device:' + d.id + ':' + key] === true;
      const power = value('tower_fan'),
        swing = power && value('tower_swing');
      if (d.fan && play && swing) {
        d.phase = (d.phase + (Math.min(0.12, Math.max(0, dt)) * Math.PI) / 4) % (Math.PI * 2);
        d.fan.rotation.y = d.rest + (Math.sin(d.phase) * Math.PI * 39) / 180;
        moving = true;
      }
    }
    return moving;
  };
}
