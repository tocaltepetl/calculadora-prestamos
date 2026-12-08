'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { validar, calcular, frase, redondear } = require('../public/js/core.js');

const referencia = {
  monto: '76000', tasaAnual: '84', periodicidad: 'mensual', plazo: '24',
  unidadPlazo: 'meses', fechaDisposicion: '2026-11-15',
};
function simular(entrada) {
  const r = validar(entrada);
  assert.equal(r.ok, true, JSON.stringify(r.errores));
  return { simulacion: r.simulacion, resultado: calcular(r.simulacion) };
}
const campos = (r) => r.errores.map((e) => e.campo).sort();

test('validación de IVA y comisión', () => {
  assert.deepEqual(campos(validar({ ...referencia, iva: { activo: true, tasa: '101' } })), ['iva.tasa']);
  assert.deepEqual(campos(validar({ ...referencia, iva: { activo: true, tasa: 'x' } })), ['iva.tasa']);
  assert.equal(validar({ ...referencia, iva: { activo: true, tasa: '' } }).simulacion.iva.tasa, 16);
  assert.deepEqual(campos(validar({ ...referencia, comision: { tipo: 'porcentaje', valor: '120' } })), ['comision.valor']);
  assert.deepEqual(campos(validar({ ...referencia, comision: { tipo: 'monto', valor: '76000.01' } })), ['comision.valor']);
  assert.deepEqual(campos(validar({ ...referencia, comision: { tipo: 'regalo', valor: '1' } })), ['comision.tipo']);
  assert.deepEqual(validar({ ...referencia, comision: { tipo: 'monto', valor: '$1,500.50' } }).simulacion.comision, { tipo: 'monto', valor: 150050 });
  // Con el IVA apagado la tasa de IVA no se valida ni se usa.
  assert.equal(validar({ ...referencia, iva: { activo: false, tasa: 'x' } }).ok, true);
});

test('IVA 16 %: pago fijo, IVA por renglón y saldo final 0', () => {
  const { simulacion, resultado: r } = simular({ ...referencia, iva: { activo: true, tasa: '16' } });
  const p = r.periodos;
  assert.ok(p.slice(0, -1).every((x) => x.pago === r.pago), 'pago fijo salvo el último');
  assert.ok(p.every((x) => x.iva === redondear(x.interes * 0.16)));
  assert.equal(p[p.length - 1].saldo, 0);
  assert.equal(p.reduce((s, x) => s + x.capital, 0), simulacion.monto);
  assert.equal(r.ivaIntereses, p.reduce((s, x) => s + x.iva, 0));
  assert.equal(r.totalPagado, simulacion.monto + r.intereses + r.ivaIntereses);
  assert.equal(r.costoTotal, r.intereses + r.ivaIntereses);
  assert.ok(r.pago > 662637 && r.intereses > 8303261);
  assert.ok(r.supuestos.some((s) => /IVA de 16 %/.test(s)));
});

test('comisión de 2 % con IVA: $1,520.00 + $243.20', () => {
  const { resultado: r } = simular({ ...referencia, iva: { activo: true, tasa: '16' }, comision: { tipo: 'porcentaje', valor: '2' } });
  assert.equal(r.comision, 152000);
  assert.equal(r.ivaComision, 24320);
  assert.equal(r.costoTotal, r.intereses + r.ivaIntereses + r.comision + r.ivaComision);
});

test('comisión sin IVA no causa IVA', () => {
  const { resultado: r } = simular({ ...referencia, comision: { tipo: 'monto', valor: '1520' } });
  assert.equal(r.comision, 152000);
  assert.equal(r.ivaComision, 0);
  assert.equal(r.costoTotal, r.intereses + 152000);
});

test('con ajustes apagados el resultado es idéntico al de la referencia (FR-009d)', () => {
  const a = simular(referencia).resultado;
  const b = simular({ ...referencia, iva: { activo: false, tasa: '16' }, comision: { tipo: 'ninguna', valor: '' } }).resultado;
  assert.deepEqual(b, a);
});

test('la frase menciona IVA, comisión y costo total', () => {
  const { simulacion, resultado } = simular({ ...referencia, iva: { activo: true, tasa: '16' }, comision: { tipo: 'porcentaje', valor: '2' } });
  const t = frase(resultado, simulacion);
  assert.match(t, /de IVA sobre los intereses/);
  assert.match(t, /\$1,520\.00 de comisión por apertura más \$243\.20 de IVA/);
  assert.match(t, /El crédito te cuesta \$/);
});
