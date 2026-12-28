import test from 'node:test';
import assert from 'node:assert/strict';
import { config, manifest } from '../frontend/model.js';
import { vehicleReading } from '../frontend/vehicle-data.js';

const reading = (key, state, unit) =>
  vehicleReading(key, { state, attributes: { unit_of_measurement: unit } });
test('optional vehicle sensors are read-only and independent of pressure mappings', () => {
  const base = { house: 'home', tyres: { car: { fl: 'sensor.left' } } };
  assert.deepEqual(config(base).vehicle_sensors, {});
  const map = {
    car: { battery: 'sensor.battery', range: 'sensor.distance' },
    bike: {
      speed: 'sensor.wheel',
      throttle: 'sensor.throttle',
      intake: 'sensor.air',
      coolant: 'sensor.coolant',
      rpm: 'sensor.rpm',
    },
  };
  const cfg = config({ ...base, vehicle_sensors: map });
  assert.deepEqual(cfg.vehicle_sensors, map);
  assert.deepEqual(cfg.tyres, base.tyres);
  for (const invalid of [
    { rpm: 'switch.bike' },
    { lights: 'sensor.lamp' },
    { constructor: 'sensor.foo' },
    { speed: 'sensor.a/b' },
  ])
    assert.throws(() => config({ ...base, vehicle_sensors: { bike: invalid } }));
});
test('vehicle readings preserve zero and display only usable values', () => {
  assert.equal(reading('throttle', '0', '%'), '0 %');
  assert.equal(reading('battery', '78.46', '%'), '78.5 %');
  assert.equal(reading('speed', '0', 'km/h'), '0 km/h');
  assert.equal(reading('rpm', '3456', 'rpm'), '3456 rpm');
  assert.equal(reading('coolant', -10.4, '°C'), '-10.4 °C');
  assert.equal(reading('intake', '61', '°F'), '61 °F');
  for (const value of ['', undefined, 'unknown', 'unavailable', 'Infinity', '-1', '105'])
    assert.equal(reading('battery', value, '%'), '');
  assert.equal(reading('speed', '3', 'V'), '');
  assert.equal(reading('battery', '12.6', 'V'), '');
});
test('distance and speed use metric units even when the source reports miles', () => {
  assert.equal(reading('range', 120, 'mi'), '193.1 km');
  assert.equal(reading('range', 12500, 'm'), '12.5 km');
  assert.equal(reading('speed', 60, 'mph'), '96.6 km/h');
  assert.equal(reading('speed', 15, 'm/s'), '54 km/h');
});
test('a portrait can only reference a local appliance image', () => {
  const home = (file) => ({
    name: 'Home',
    floors: [
      {
        id: 'entry',
        name: 'Entry',
        scale: 1,
        elevation: 0,
        model: 'entry.glb',
        zones: [],
        rooms: [
          {
            id: 'utility',
            bounds: [0, 0, 2, 3],
            fixtures: { washer: [1, 0.6, 1] },
            appliance_images: { washer: file },
          },
        ],
      },
    ],
  });
  assert.doesNotThrow(() => manifest(home('machine.webp')));
  for (const bad of ['../other.webp', 'https://example.org/file.webp', 'other.js', null])
    assert.throws(() => manifest(home(bad)));
});

test('motorcycle equipment keeps low readings, tyre data and neutral distinct', () => {
  assert.equal(reading('gear', 'neutral'), 'N');
  assert.equal(reading('gear', 5), '5');
  assert.equal(reading('voltage', 14.14, 'V'), '14.14 V');
  assert.equal(reading('fuel_rate', 0.0251), '0.0251');
  assert.equal(reading('throttle', 1.176, '%'), '1.176 %');
  assert.equal(reading('front_battery', 75, '%'), '75 %');
  assert.equal(reading('rear_battery', 101, '%'), '');
  assert.equal(reading('rear_temp', 40, '°C'), '40 °C');
});

test('fixed motorcycle portraits accept an optional projected engine point', () => {
  const portrait = (point) => {
    const inspection = { image: 'bike.webp', wheels: { rear: [0.2, 0.6], front: [0.8, 0.6] } };
    if (point !== undefined) inspection.engine = point;
    return {
      name: 'Home',
      floors: [
        {
          id: 'entry',
          name: 'Entry',
          model: 'entry.glb',
          scale: 1,
          elevation: 0,
          zones: [],
          rooms: [],
          vehicles: [{ node: 'bike', wheels: 2, inspection }],
        },
      ],
    };
  };
  assert.doesNotThrow(() => manifest(portrait()));
  assert.doesNotThrow(() => manifest(portrait([0.5, 0.61])));
  for (const bad of [null, [0, 2], [0.3], [0.5, '0.2'], [0.1, NaN]])
    assert.throws(() => manifest(portrait(bad)));
});
