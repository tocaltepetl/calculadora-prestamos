'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { validar } = require('../public/js/core.js');

const base = {
  monto: '76000', tasaAnual: '84', periodicidad: 'mensual', plazo: '24',
  unidadPlazo: 'meses', fechaDisposicion: '2026-11-15',
};
const con = (cambios) => Object.assign({}, base, cambios);
const campos = (r) => r.errores.map((e) => e.campo).sort();

test('normaliza textos con $, comas, espacios y %', () => {
  const r = validar(con({ monto: ' $76,000.00 ', tasaAnual: '84 %', plazo: '3.5', unidadPlazo: 'anios' }));
  assert.equal(r.ok, true);
  assert.equal(r.simulacion.monto, 7600000);
  assert.equal(r.simulacion.tasaAnual, 84);
  assert.equal(r.simulacion.plazo, 3.5);
  assert.deepEqual(r.simulacion.iva, { activo: false, tasa: 16 });
  assert.deepEqual(r.simulacion.comision, { tipo: 'ninguna', valor: 0 });
});

test('acepta fecha dd/mm/aaaa', () => {
  const r = validar(con({ fechaDisposicion: '15/11/2026' }));
  assert.equal(r.ok, true);
  assert.equal(r.simulacion.fechaDisposicion, '2026-11-15');
});

test('rechaza montos fuera de rango', () => {
  for (const monto of ['', 'abc', '0', '-5', '0.99', '1000000000.01']) {
    const r = validar(con({ monto }));
    assert.equal(r.ok, false, monto);
    assert.deepEqual(campos(r), ['monto'], monto);
    assert.match(r.errores[0].mensaje, /\S/);
  }
  assert.equal(validar(con({ monto: '1' })).ok, true);
  assert.equal(validar(con({ monto: '1000000000' })).ok, true);
});

test('tasa: 0 a 1,000 %; 200 % o más es válido (solo aviso)', () => {
  assert.equal(validar(con({ tasaAnual: '0' })).ok, true);
  assert.equal(validar(con({ tasaAnual: '200' })).ok, true);
  assert.equal(validar(con({ tasaAnual: '1000' })).ok, true);
  for (const t of ['-1', '1000.5', '', 'x']) {
    assert.deepEqual(campos(validar(con({ tasaAnual: t }))), ['tasaAnual'], t);
  }
});

test('periodicidad y unidad de plazo de la lista', () => {
  assert.deepEqual(campos(validar(con({ periodicidad: 'anual' }))), ['periodicidad']);
  assert.deepEqual(campos(validar(con({ unidadPlazo: 'dias' }))), ['unidadPlazo']);
});

test('plazo: mayor que 0, hasta un decimal, pagos enteros, máximo 40 años', () => {
  for (const plazo of ['0', '-1', '', '1.25']) {
    assert.deepEqual(campos(validar(con({ plazo }))), ['plazo'], plazo);
  }
  assert.deepEqual(campos(validar(con({ plazo: '2.5', unidadPlazo: 'pagos' }))), ['plazo']);
  assert.deepEqual(campos(validar(con({ plazo: '41', unidadPlazo: 'anios' }))), ['plazo']);
  assert.equal(validar(con({ plazo: '40', unidadPlazo: 'anios', periodicidad: 'semanal' })).ok, true);
  assert.deepEqual(campos(validar(con({ plazo: '0.2', unidadPlazo: 'meses' }))), ['plazo']);
});

test('fecha válida entre 1990 y 2100', () => {
  for (const f of ['', '2026-02-30', '1989-12-31', '2101-01-01', '15-11-2026', 'mañana']) {
    assert.deepEqual(campos(validar(con({ fechaDisposicion: f }))), ['fechaDisposicion'], f);
  }
});

test('monto demasiado chico para tantos pagos', () => {
  const r = validar(con({ monto: '1', plazo: '40', unidadPlazo: 'anios', periodicidad: 'semanal' }));
  assert.deepEqual(campos(r), ['monto']);
});

test('nunca lanza con entradas basura', () => {
  for (const e of [null, undefined, {}, 'texto', 42, [], { monto: {} }, { iva: 'si', comision: 5 }]) {
    const r = validar(e);
    assert.equal(r.ok, false);
    assert.ok(Array.isArray(r.errores) && r.errores.length > 0);
  }
});
