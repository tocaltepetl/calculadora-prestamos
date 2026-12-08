'use strict';
// Casos externos con fuente (docs/metodo-compuesto.md, «Casos de referencia»).
// [PR] «Problemas resueltos» de matemáticas financieras, Scalahed:
//      https://gc.scalahed.com/recursos/files/r161r/w24670w/Problemas_resueltos.pdf
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../public/js/compuesto.js');

function saldo(e) {
  const v = C.validarEscenario({ momentoAportacion: 'final', inflacion: null, impuesto: null, ...e });
  assert.ok(v.ok, JSON.stringify(v.errores));
  const r = C.calcularCompuesto(v.escenario);
  for (const lista of [r.periodos, r.porAnio]) {
    assert.equal(lista.reduce((t, p) => t + p.interes, 0), r.intereses);
    assert.equal(lista.reduce((t, p) => t + p.aportacion, 0), r.totalAportado);
  }
  return r;
}

test('[PR] $4,000 anuales vencidos, 6 años al 7.3 % anual → $28,830.35', () => {
  const r = saldo({ capitalInicial: '0', aportacion: '4000', frecuenciaAportacion: 'anual', tasaAnual: '7.3', capitalizacion: 'anual', plazo: '6', unidadPlazo: 'anios' });
  assert.equal(r.saldoFinal, 2883035);
});

test('[PR] $100 al final de cada mes, 6 % capitalizable mensualmente, 20 años → $46,204.09', () => {
  const r = saldo({ capitalInicial: '0', aportacion: '100', frecuenciaAportacion: 'mensual', tasaAnual: '6', capitalizacion: 'mensual', plazo: '20', unidadPlazo: 'anios' });
  assert.equal(r.saldoFinal, 4620409);
});

test('[PR] $301,239.17 al principio de cada año, 6 %, 5 años → $1,800,000.00', () => {
  const r = saldo({ capitalInicial: '0', aportacion: '301239.17', frecuenciaAportacion: 'anual', momentoAportacion: 'inicio', tasaAnual: '6', capitalizacion: 'anual', plazo: '5', unidadPlazo: 'anios' });
  assert.equal(r.saldoFinal, 180000000);
});

test('[PR] $20,000 al 8 % capitalizable anualmente, 10 años 4 meses → $44,300.52', () => {
  const r = saldo({ capitalInicial: '20000', aportacion: '0', frecuenciaAportacion: 'mensual', tasaAnual: '8', capitalizacion: 'anual', plazo: '124', unidadPlazo: 'meses' });
  assert.equal(r.saldoFinal, 4430052);
});

test('[PR] $100 al 5 % capitalizable trimestralmente, 10 años → $164.36; anual → $162.89', () => {
  const base = { capitalInicial: '100', aportacion: '0', frecuenciaAportacion: 'mensual', tasaAnual: '5', plazo: '10', unidadPlazo: 'anios' };
  assert.equal(saldo({ ...base, capitalizacion: 'trimestral' }).saldoFinal, 16436);
  assert.equal(saldo({ ...base, capitalizacion: 'anual' }).saldoFinal, 16289);
});

test('GAT de Banxico: 9.95 % a 28 días (base 360) equivale a 10.42 % anual', () => {
  // https://www.banxico.org.mx/waGAT/ — la GAT anualiza la tasa del plazo con capitalización.
  const gat = Math.pow(1 + 0.0995 * 28 / 360, 360 / 28) - 1;
  assert.equal((gat * 100).toFixed(2), '10.42');
});

test('ejemplo de prensa atribuido a CONDUSEF: $10,000 al 9.95 % mensual, 5 años ≈ $16,412.32 (±5 ¢)', () => {
  // https://www.adn40.mx/finanzas/2025-01-12/condusef-cantidad-ahorro-que-obtendras-cinco-anos-si-depositas-10-mil-pesos/
  // La fórmula da $16,412.35; la nota no detalla el método, así que solo se acepta como aproximado.
  const r = saldo({ capitalInicial: '10000', aportacion: '0', frecuenciaAportacion: 'mensual', tasaAnual: '9.95', capitalizacion: 'mensual', plazo: '5', unidadPlazo: 'anios' });
  assert.ok(Math.abs(r.saldoFinal - 1641232) <= 5);
});
