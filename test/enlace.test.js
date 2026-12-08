'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { validar, aFragmento, deFragmento, desdeGuardado, aGuardado, valoresPorDefecto } = require('../public/js/core.js');

const porDefecto = valoresPorDefecto('2026-12-07');
const referencia = validar({
  monto: '76000', tasaAnual: '84', periodicidad: 'mensual', plazo: '24',
  unidadPlazo: 'meses', fechaDisposicion: '2026-11-15',
}).simulacion;

test('formato del fragmento del contrato', () => {
  assert.equal(aFragmento(referencia), 'v=1&m=76000&t=84&f=mensual&p=24&u=meses&d=2026-11-15');
  const conAjustes = { ...referencia, iva: { activo: true, tasa: 16 }, comision: { tipo: 'porcentaje', valor: 2 } };
  assert.equal(aFragmento(conAjustes), 'v=1&m=76000&t=84&f=mensual&p=24&u=meses&d=2026-11-15&iva=16&com=p2');
  assert.match(aFragmento({ ...referencia, comision: { tipo: 'monto', valor: 150050 } }), /&com=m1500\.5$/);
});

test('ida y vuelta con cientos de simulaciones al azar', () => {
  let semilla = 11;
  const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
  const per = ['semanal', 'catorcenal', 'quincenal', 'mensual'];
  for (let i = 0; i < 500; i++) {
    const unidad = ['pagos', 'meses', 'anios'][Math.floor(azar() * 3)];
    const tipo = ['ninguna', 'porcentaje', 'monto'][Math.floor(azar() * 3)];
    const ivaActivo = azar() < 0.5;
    const entrada = {
      monto: (Math.floor(azar() * 1e8) + 10000) / 100,
      tasaAnual: Math.round(azar() * 5000) / 10,
      periodicidad: per[Math.floor(azar() * 4)],
      plazo: unidad === 'pagos' ? 1 + Math.floor(azar() * 200) : 1 + Math.round(azar() * 150) / 10,
      unidadPlazo: unidad,
      fechaDisposicion: `20${10 + Math.floor(azar() * 40)}-0${1 + Math.floor(azar() * 9)}-${10 + Math.floor(azar() * 18)}`,
      iva: { activo: ivaActivo, tasa: ivaActivo ? Math.round(azar() * 200) / 10 : 16 },
      comision: tipo === 'ninguna' ? { tipo } : { tipo, valor: tipo === 'porcentaje' ? Math.round(azar() * 50) / 10 : Math.floor(azar() * 1000) },
    };
    const r = validar(entrada);
    if (!r.ok) continue;
    const vuelta = deFragmento('#' + aFragmento(r.simulacion), porDefecto);
    assert.deepEqual(vuelta.ignorados, []);
    assert.deepEqual(vuelta.simulacion, r.simulacion);
  }
});

test('claves desconocidas se ignoran; valores inválidos usan el valor por defecto', () => {
  const r = deFragmento('#v=1&m=abc&t=84&f=mensual&p=24&u=meses&d=2026-11-15&x=1', porDefecto);
  assert.deepEqual(r.ignorados, ['monto']);
  assert.equal(r.simulacion.monto, porDefecto.monto);
  assert.equal(r.simulacion.tasaAnual, 84);
  assert.equal(r.simulacion.plazo, 24);
});

test('versión desconocida, vacío o truncado: valores por defecto sin excepción', () => {
  assert.deepEqual(deFragmento('#v=2&m=5', porDefecto), { simulacion: porDefecto, ignorados: ['v'] });
  assert.deepEqual(deFragmento('', porDefecto), { simulacion: porDefecto, ignorados: [] });
  for (const t of ['#', '#v=1&m=', '#v=1&m=7600%', '#v=1&com=z5&iva=abc', '#&&&', '#v=1&d=2026-02-31', null, 42]) {
    const r = deFragmento(t, porDefecto);
    assert.ok(r.simulacion && Array.isArray(r.ignorados), String(t));
  }
  const r = deFragmento('#v=1&com=z5&iva=abc', porDefecto);
  assert.deepEqual(r.ignorados.sort(), ['comision', 'iva']);
  assert.deepEqual(r.simulacion.iva, porDefecto.iva);
});

test('localStorage: ida y vuelta, JSON roto y versión desconocida', () => {
  assert.deepEqual(desdeGuardado(aGuardado(referencia)), referencia);
  assert.equal(desdeGuardado('{roto'), null);
  assert.equal(desdeGuardado(JSON.stringify({ v: 2, simulacion: referencia })), null);
  assert.equal(desdeGuardado(JSON.stringify({ v: 1, simulacion: { monto: 'x' } })), null);
  assert.equal(desdeGuardado(null), null);
});
