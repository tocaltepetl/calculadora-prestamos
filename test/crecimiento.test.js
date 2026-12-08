'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../public/js/compuesto.js');
const { geometriaCrecimiento, aSvg } = require('../public/js/graficas.js');

function res(cambios) {
  const v = C.validarEscenario({ ...C.escenarioPorDefecto(), ...cambios });
  assert.ok(v.ok, JSON.stringify(v.errores));
  return { e: v.escenario, r: C.calcularCompuesto(v.escenario) };
}
const serie = (g, n) => (g.series.find((s) => s.nombre === n) || {}).puntos;

test('geometriaCrecimiento: áreas apiladas que llegan al saldo final', () => {
  const { r } = res({});
  const g = geometriaCrecimiento(r);
  const ap = serie(g, 'aportado');
  const tot = serie(g, 'total');
  assert.ok(ap.length <= 361 && tot.length === ap.length);
  ap.forEach((p, i) => {
    assert.ok(p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1);
    assert.ok(p.y <= tot[i].y + 1e-12, 'lo aportado nunca pasa del total');
    assert.equal(p.x, tot[i].x);
  });
  assert.equal(tot[0].x, 0);
  assert.equal(tot[tot.length - 1].x, 1);
  assert.ok(Math.abs(tot[tot.length - 1].y * g.maximo - r.saldoFinal) < 1);
  assert.ok(Math.abs(ap[ap.length - 1].y * g.maximo - r.totalAportado) < 1);
  assert.equal(serie(g, 'real'), undefined);
  assert.ok(g.ejeX.length >= 2 && g.ejeX.every((m) => m.x >= 0 && m.x <= 1));
  assert.ok(g.ejeY.every((m) => /^\$/.test(m.etiqueta)));
});

test('100 años semanales: muestreo ≤ 361 puntos y conserva extremos', () => {
  const { r } = res({ frecuenciaAportacion: 'semanal', plazo: '100' });
  const g = geometriaCrecimiento(r);
  const tot = serie(g, 'total');
  assert.ok(tot.length <= 361);
  assert.equal(tot[0].periodo, 0);
  assert.equal(tot[tot.length - 1].periodo, r.periodos.length - 1);
});

test('línea de valor real solo con inflación, por debajo del total', () => {
  const { e, r } = res({ inflacion: '4' });
  const g = geometriaCrecimiento(r, { inflacion: e.inflacion });
  const real = serie(g, 'real');
  const tot = serie(g, 'total');
  assert.ok(real);
  real.forEach((p, i) => assert.ok(p.y <= tot[i].y + 1e-12));
  assert.equal(real[0].y, tot[0].y);
});

test('el SVG de crecimiento lleva áreas y título accesible', () => {
  const { r } = res({});
  const svg = aSvg(geometriaCrecimiento(r), { id: 'c', titulo: 'Crecimiento', descripcion: 'd' });
  assert.match(svg, /role="img"/);
  assert.match(svg, /class="serie-aportado"/);
  assert.match(svg, /class="serie-total"/);
});
