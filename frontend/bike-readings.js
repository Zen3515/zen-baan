// Pins are projected with the bike. The groups stay upright as the wheels
// trade sides, including the fixed-camera portrait used by Lite.
import { bikeSize } from './model.js';
const groups = {
  power: ['voltage', 'rpm', 'fuel_rate'],
  controls: ['gear', 'throttle', 'speed'],
  air: ['intake', 'coolant'],
  rear: ['rear_temp', 'rear_battery'],
  front: ['front_temp', 'front_battery'],
};
const aliases = {
  voltage: '12 V',
  rpm: 'Engine',
  fuel_rate: 'Fuel rate',
  intake: 'Intake',
  coolant: 'Water',
  front_temp: 'Tyre',
  rear_temp: 'Tyre',
  front_battery: 'TPMS',
  rear_battery: 'TPMS',
};
export function bikeReadings(layer, wires, metrics, tags) {
  const blocks = [];
  for (const [key, fields] of Object.entries(groups)) {
    const wheel = tags[key];
    const buttons = fields.map((k) => metrics.find((m) => m.key === k)).filter(Boolean);
    if (!wheel && !buttons.length) continue;
    const block = document.createElement('div');
    block.className = 'bike-group';
    block.dataset.part = key;
    let wire = wheel?.wire;
    if (!wire) {
      wire = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      wire.innerHTML = '<path/><circle r="3.6"/>';
      wires.append(wire);
    }
    if (wheel) block.append(wheel.tag);
    for (const { key: k, button } of buttons) {
      if (aliases[k]) button.firstChild.textContent = aliases[k];
      block.append(button);
    }
    layer.append(block);
    blocks.push({ key, block, wire, buttons, wheel });
  }
  function sync() {
    for (const { block, wire, buttons, wheel } of blocks) {
      block.hidden = !wheel && buttons.every((m) => m.button.hidden);
      wire.style.display = block.hidden ? 'none' : '';
    }
  }
  function place(points, w, h, parts) {
    const { front, rear } = points;
    if (!front || !rear) return;
    const span = bikeSize(w, h);
    const center = w / 2,
      gap = Math.min(w * 0.32, Math.max(146, h * 0.36));
    const margin = h / 2 - span * 0.32;
    const above = Math.max(4, (margin - (h < 460 ? 85 : w < 541 ? 124 : 106)) * 0.48);
    const below = h - above;
    const reverse = front[0] < rear[0] ? -1 : 1;
    const axle = Math.min(w * 0.283, Math.max(72, span * 0.301));
    const dx = { power: -gap, controls: 0, air: gap, front: reverse * axle, rear: -reverse * axle };
    for (const { key, block, wire } of blocks) {
      const bottom = key === 'front' || key === 'rear';
      const px = center + dx[key],
        py = bottom ? below : above;
      block.style.left = px + 'px';
      block.style.top = py + 'px';
      block.classList.toggle('lower', bottom);
      const t = key === 'power' ? 0.5 : key === 'air' ? 0.68 : 0.64;
      const [x, y] = points[key] ||
        parts?.[key] || [
          rear[0] + (front[0] - rear[0]) * t,
          rear[1] +
            (front[1] - rear[1]) * t -
            span * (key === 'controls' ? 0.29 : key === 'power' ? 0.025 : 0.155),
        ];
      wire.firstChild.setAttribute(
        'd',
        'M' + px + ' ' + (py + (bottom ? -10 : 10)) + ' L' + x + ' ' + y,
      );
      wire.lastChild.setAttribute('cx', x);
      wire.lastChild.setAttribute('cy', y);
    }
  }
  return { place, sync };
}
