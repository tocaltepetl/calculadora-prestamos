'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { formatoPesos, formatoFecha, formatoNumero } = require('../public/js/core.js');

test('formatoPesos: miles, centavos y signo', () => {
  assert.equal(formatoPesos(7600000), '$76,000.00');
  assert.equal(formatoPesos(0), '$0.00');
  assert.equal(formatoPesos(5), '$0.05');
  assert.equal(formatoPesos(662637), '$6,626.37');
  assert.equal(formatoPesos(-100), '−$1.00');
  assert.equal(formatoPesos(100000000000), '$1,000,000,000.00');
});

test('formatoFecha: AAAA-MM-DD a dd/mm/aaaa', () => {
  assert.equal(formatoFecha('2026-11-15'), '15/11/2026');
  assert.equal(formatoFecha('2028-02-29'), '29/02/2028');
});

test('formatoNumero: sin ceros de más', () => {
  assert.equal(formatoNumero(84), '84');
  assert.equal(formatoNumero(84.5), '84.5');
  assert.equal(formatoNumero(16.125), '16.125');
  assert.equal(formatoNumero(2080), '2,080');
});
