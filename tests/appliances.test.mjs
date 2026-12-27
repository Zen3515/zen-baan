import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applianceState, timeLeft } from '../frontend/appliances.js';
import { config } from '../frontend/model.js';

test('machine power, phase and remaining time are independent', () => {
  const ids = {
    washer: 'switch.machine',
    washer_cycle: 'sensor.phase',
    washer_remaining: 'sensor.minutes',
  };
  const states = {
    'switch.machine': { state: 'on' },
    'sensor.phase': { state: 'rinsing' },
    'sensor.minutes': { state: 72, attributes: { unit_of_measurement: 'min' } },
  };
  const value = () => applianceState(states, ids, 'washer');
  assert.equal(value().summary, 'Rinsing · 1 h 12 min left');
  states['sensor.phase'].state = 'finished';
  assert.equal(value().summary, 'Finished');
  states['switch.machine'].state = 'off';
  assert.equal(value().summary, 'Off');
  states['switch.machine'].state = 'unavailable';
  assert.equal(value().summary, 'Unavailable');
  assert.equal(timeLeft({ state: '01:23:40' }), '1 h 24 min left');
  assert.equal(timeLeft({ state: 3600, attributes: { unit_of_measurement: 's' } }), '1 h left');
  assert.equal(timeLeft({ state: 'invalid' }), '');
  assert.equal(timeLeft({ state: 30, attributes: { unit_of_measurement: 'W' } }), '');
});
test('induction hob displays whole appliance power only', () => {
  const value = (s) =>
    applianceState(
      { a: { state: s, attributes: { unit_of_measurement: 'W' } } },
      { stove: 'a' },
      'stove',
    );
  assert.equal(value('850').summary, 'On · 850 W');
  assert.equal(value(0).summary, 'Off');
  assert.equal(value('unknown').summary, 'Unavailable');
});
test('machine assignments validate the status and duration domains', () => {
  const setup = (fields) => config({ house: 'test', devices: { utility: fields } });
  assert.doesNotThrow(() =>
    setup({
      washer: 'switch.test',
      washer_cycle: 'sensor.test',
      washer_remaining: 'sensor.minutes',
    }),
  );
  assert.doesNotThrow(() => setup({ dishwasher: 'binary_sensor.test' }));
  assert.throws(() => setup({ washer: 'script.test' }));
  assert.throws(() => setup({ dishwasher_remaining: 'light.test' }));
});
