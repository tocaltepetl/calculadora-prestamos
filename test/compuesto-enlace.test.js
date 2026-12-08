'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../public/js/compuesto.js');

const defecto = C.validarEscenario(C.escenarioPorDefecto()).escenario;

function aleatorio(semilla) {
  let s = semilla;
  const rnd = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
  const elige = (l) => l[Math.floor(rnd() * l.length)];
  const centavos = (max) => Math.floor(rnd() * max);
  const e = {
    capitalInicial: centavos(1e9), aportacion: rnd() < 0.3 ? 0 : centavos(1e7),
    frecuenciaAportacion: elige(Object.keys(C.APORTACIONES)), momentoAportacion: elige(['inicio', 'final']),
    tasaAnual: Math.round(rnd() * 300000) / 10000, capitalizacion: elige(Object.keys(C.CAPITALIZACIONES)),
    unidadPlazo: elige(['meses', 'anios']), inflacion: rnd() < 0.5 ? null : Math.round(rnd() * 1500) / 100,
    impuesto: rnd() < 0.5 ? null : Math.round(rnd() * 3000) / 100,
  };
  e.plazo = e.unidadPlazo === 'meses' ? 1 + Math.floor(rnd() * 600) : Math.round((0.5 + rnd() * 50) * 100) / 100;
  if (e.capitalInicial === 0 && e.aportacion === 0) e.capitalInicial = 100;
  return e;
}

test('ida y vuelta con 500 escenarios aleatorios', () => {
  let probados = 0;
  for (let i = 1; probados < 500; i++) {
    const v = C.validarEscenario(C.aEntrada(aleatorio(i)));
    if (!v.ok) continue;
    probados++;
    const texto = C.aFragmentoCompuesto(v.escenario);
    assert.ok(!texto.startsWith('#'));
    const d = C.deFragmentoCompuesto('#' + texto, defecto);
    assert.deepEqual(d.ignorados, [], texto);
    assert.equal(d.ajeno, false);
    assert.deepEqual(d.escenario, v.escenario, texto);
  }
});

test('fragmento legible y sin ajustes apagados', () => {
  const t = C.aFragmentoCompuesto(defecto);
  assert.equal(t, 'c=1&i=10000&a=1000&fa=mensual&ma=f&t=10&cap=mensual&p=10&u=anios');
  const con = C.validarEscenario({ ...C.escenarioPorDefecto(), inflacion: '4', impuesto: '20' }).escenario;
  assert.match(C.aFragmentoCompuesto(con), /&inf=4&imp=20$/);
});

test('campos inválidos se reemplazan por los de ejemplo y se listan', () => {
  const d = C.deFragmentoCompuesto('#c=1&i=abc&a=1000&fa=diaria&ma=f&t=10&cap=mensual&p=10&u=anios', defecto);
  assert.deepEqual(d.ignorados.sort(), ['capitalInicial', 'frecuenciaAportacion']);
  assert.equal(d.escenario.capitalInicial, defecto.capitalInicial);
  assert.equal(d.escenario.frecuenciaAportacion, defecto.frecuenciaAportacion);
});

test('versión desconocida, enlace de crédito y basura', () => {
  const v2 = C.deFragmentoCompuesto('#c=2&i=5', defecto);
  assert.deepEqual(v2.ignorados, ['c']);
  assert.deepEqual(v2.escenario, defecto);
  const credito = C.deFragmentoCompuesto('#v=1&m=76000&t=84', defecto);
  assert.equal(credito.ajeno, true);
  assert.deepEqual(credito.escenario, defecto);
  for (const t of ['', '#', '#%%%', '#c=1&p=%E2%82']) {
    const d = C.deFragmentoCompuesto(t, defecto);
    assert.ok(C.validarEscenario(C.aEntrada(d.escenario)).ok, t);
  }
});

test('guardado {c:1}: ida y vuelta, y lo roto da null', () => {
  const e = C.validarEscenario({ ...C.escenarioPorDefecto(), inflacion: '3.5' }).escenario;
  assert.deepEqual(C.desdeGuardadoCompuesto(C.aGuardadoCompuesto(e)), e);
  assert.equal(JSON.parse(C.aGuardadoCompuesto(e)).c, 1);
  for (const t of [null, '', '{', '[]', '{"c":2,"escenario":{}}', '{"c":1}', '{"c":1,"escenario":{"tasaAnual":500}}']) {
    assert.equal(C.desdeGuardadoCompuesto(t), null, String(t));
  }
});
