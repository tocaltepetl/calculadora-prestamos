'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../public/js/compuesto.js');

const base = {
  capitalInicial: '10000', aportacion: '0', frecuenciaAportacion: 'mensual', momentoAportacion: 'final',
  tasaAnual: '10', capitalizacion: 'anual', plazo: '3', unidadPlazo: 'anios', inflacion: null, impuesto: null,
};
function calc(cambios) {
  const v = C.validarEscenario({ ...base, ...cambios });
  assert.ok(v.ok, JSON.stringify(v.errores));
  return { e: v.escenario, r: C.calcularCompuesto(v.escenario) };
}

test('sin ajustes: no hay cifras de inflación ni de impuestos', () => {
  const { r } = calc({});
  assert.equal(r.saldoReal, null);
  assert.equal(r.interesesNetos, null);
  assert.equal(r.saldoNeto, null);
});

test('inflación 4 %: $13,310.00 equivalen a $11,832.54 de hoy', () => {
  const { e, r } = calc({ inflacion: '4' });
  assert.equal(r.saldoReal, 1183254);
  assert.match(C.fraseCompuesto(r, e), /pesos de hoy/);
  assert.match(C.fraseCompuesto(r, e), /\$11,832\.54/);
});

test('inflación mayor que el rendimiento: aviso de pérdida de poder de compra', () => {
  const { e, r } = calc({ inflacion: '12' });
  assert.ok(r.saldoReal < r.totalAportado);
  assert.ok(r.avisos.some((a) => /poder de compra/.test(a)));
  assert.match(C.fraseCompuesto(r, e), /poder de compra/);
});

test('impuesto 20 %: intereses netos y saldo neto', () => {
  const { e, r } = calc({ impuesto: '20' });
  assert.equal(r.interesesNetos, 264800);
  assert.equal(r.saldoNeto, 1264800);
  assert.match(C.fraseCompuesto(r, e), /impuesto/);
});

test('impuesto 0 % y 100 %', () => {
  assert.equal(calc({ impuesto: '0' }).r.saldoNeto, 1331000);
  const todo = calc({ impuesto: '100' }).r;
  assert.equal(todo.interesesNetos, 0);
  assert.equal(todo.saldoNeto, 1000000);
});
