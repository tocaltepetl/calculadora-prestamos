'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../public/js/comun.js');

test('redondear: medio hacia arriba', () => {
  assert.equal(C.redondear(2.5), 3);
  assert.equal(C.redondear(2.4999), 2);
  assert.equal(C.redondear(-2.5), -3);
  assert.equal(C.redondear(0), 0);
});

test('formatos de pesos, número y fecha', () => {
  assert.equal(C.formatoPesos(1331000), '$13,310.00');
  assert.equal(C.formatoPesos(-5), '−$0.05');
  assert.equal(C.formatoNumero(10.4719), '10.4719');
  assert.equal(C.formatoNumero(1234567.5), '1,234,567.5');
  assert.equal(C.formatoFecha('2026-12-07'), '07/12/2026');
});

test('leerNumero acepta lo que escribe la gente y rechaza lo demás', () => {
  assert.equal(C.leerNumero('10,000'), 10000);
  assert.equal(C.leerNumero('10 000'), 10000);
  assert.equal(C.leerNumero('$10,000.50'), 10000.5);
  assert.equal(C.leerNumero('4.5 %'), 4.5);
  assert.equal(C.leerNumero(7), 7);
  assert.ok(Number.isNaN(C.leerNumero('abc')));
  assert.ok(Number.isNaN(C.leerNumero('')));
  assert.ok(Number.isNaN(C.leerNumero(null)));
  assert.ok(Number.isNaN(C.leerNumero(Infinity)));
});

test('leerPares: fragmento a objeto, con o sin «#», tolera basura', () => {
  assert.deepEqual(C.leerPares('#c=1&i=10000&x'), { c: '1', i: '10000', x: '' });
  assert.deepEqual(C.leerPares('a=%E2%82%AC'), { a: '€' });
  assert.equal(C.leerPares('a=%E2%82')['a'], '\u0000');
  assert.deepEqual(C.leerPares(''), {});
  assert.deepEqual(C.leerPares(undefined), {});
});

test('core.js sigue exportando los formatos (compatibilidad)', () => {
  const core = require('../public/js/core.js');
  assert.equal(core.formatoPesos, C.formatoPesos);
  assert.equal(core.redondear, C.redondear);
});
