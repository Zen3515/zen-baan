// All readings are optional, read-only Home Assistant sensors.
export const carSensors = {
  battery: 'Battery',
  range: 'Range',
};
export const bikeSensors = {
  speed: 'Speed',
  rpm: 'Engine speed',
  throttle: 'Throttle',
  coolant: 'Water temp',
  intake: 'Intake air',
  gear: 'Gear',
  voltage: 'Battery voltage',
  fuel_rate: 'Engine fuel rate',
  front_temp: 'Front tyre temperature',
  front_battery: 'Front TPMS battery (%)',
  rear_temp: 'Rear tyre temperature',
  rear_battery: 'Rear TPMS battery (%)',
};
export const sensorFields = { ...carSensors, ...bikeSensors };

export function vehicleReading(key, state) {
  const raw = String(state?.state ?? '').trim();
  if (key === 'gear' && /^(n|neutral)$/i.test(raw)) return 'N';
  if (!raw || !Number.isFinite(Number(raw))) return '';
  let n = Number(raw);
  const unit = String(state.attributes?.unit_of_measurement ?? '')
    .trim()
    .toLowerCase();
  const value = (digits, suffix) => Number(n.toFixed(digits)) + ' ' + suffix;
  if (key === 'coolant' || key === 'intake' || key === 'front_temp' || key === 'rear_temp') {
    if (['f', '°f', '℉'].includes(unit)) return value(1, '°F');
    if (unit === 'k') n -= 273.15;
    else if (!['', '°c', 'c', '℃'].includes(unit)) return '';
    return value(1, '°C');
  }
  if (n < 0) return '';
  if (key === 'battery' || key === 'throttle' || key === 'front_battery' || key === 'rear_battery')
    return n <= 100 && (!unit || unit === '%') ? value(key === 'throttle' ? 3 : 1, '%') : '';
  if (key === 'gear') return Number.isInteger(n) && n <= 12 ? String(n) : '';
  if (key === 'voltage') return !unit || unit === 'v' ? value(2, 'V') : '';
  if (key === 'fuel_rate')
    return value(4, String(state.attributes?.unit_of_measurement || '').slice(0, 10)).trim();
  if (key === 'rpm') return ['', 'rpm', 'r/min', 'rev/min'].includes(unit) ? value(0, 'rpm') : '';
  if (key !== 'range' && key !== 'speed') return '';
  const isRange = key === 'range';
  const factors = isRange
    ? { km: 1, mi: 1.609344, m: 0.001 }
    : { 'km/h': 1, kph: 1, mph: 1.609344, 'mi/h': 1.609344, 'm/s': 3.6 };
  if (unit && !Object.hasOwn(factors, unit)) return '';
  n *= unit ? factors[unit] : 1;
  return Number.isFinite(n) ? value(1, isRange ? 'km' : 'km/h') : '';
}
