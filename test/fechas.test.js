'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { numeroPagos, fechasDePago } = require('../public/js/core.js');

test('numeroPagos convierte meses y años según la periodicidad', () => {
  assert.deepEqual(numeroPagos(3.5, 'anios', 'quincenal'), { n: 84, exacto: true });
  assert.deepEqual(numeroPagos(7, 'meses', 'semanal'), { n: 30, exacto: false });
  assert.deepEqual(numeroPagos(24, 'meses', 'mensual'), { n: 24, exacto: true });
  assert.deepEqual(numeroPagos(30, 'pagos', 'quincenal'), { n: 30, exacto: true });
  assert.deepEqual(numeroPagos(40, 'anios', 'semanal'), { n: 2080, exacto: true });
  assert.deepEqual(numeroPagos(1, 'anios', 'catorcenal'), { n: 26, exacto: true });
});

test('mensual: mismo día; si no existe, el último del mes, sin arrastrar', () => {
  assert.deepEqual(fechasDePago('2027-01-31', 'mensual', 3), ['2027-02-28', '2027-03-31', '2027-04-30']);
  assert.deepEqual(fechasDePago('2026-11-15', 'mensual', 2), ['2026-12-15', '2027-01-15']);
});

test('29 de febrero en años bisiestos y no bisiestos', () => {
  assert.deepEqual(fechasDePago('2028-02-29', 'mensual', 1), ['2028-03-29']);
  assert.deepEqual(fechasDePago('2028-01-29', 'mensual', 1), ['2028-02-29']);
  assert.deepEqual(fechasDePago('2029-01-29', 'mensual', 1), ['2029-02-28']);
  assert.deepEqual(fechasDePago('2027-02-28', 'mensual', 12).slice(-1), ['2028-02-28']);
});

test('semanal, catorcenal y quincenal suman 7, 14 y 15 días', () => {
  assert.deepEqual(fechasDePago('2026-12-28', 'semanal', 2), ['2027-01-04', '2027-01-11']);
  assert.deepEqual(fechasDePago('2026-12-28', 'catorcenal', 1), ['2027-01-11']);
  assert.deepEqual(fechasDePago('2028-02-20', 'quincenal', 2), ['2028-03-06', '2028-03-21']);
});

test('40 años semanales dan 2,080 fechas crecientes', () => {
  const f = fechasDePago('2026-01-01', 'semanal', 2080);
  assert.equal(f.length, 2080);
  assert.ok(f.every((x, i) => i === 0 || x > f[i - 1]));
});
