'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { validar, calcular } = require('../public/js/core.js');
const { geometriaSaldo, geometriaPagos, aSvg } = require('../public/js/graficas.js');

function resultado(cambios) {
  const s = validar(Object.assign({
    monto: '76000', tasaAnual: '84', periodicidad: 'mensual', plazo: '24',
    unidadPlazo: 'meses', fechaDisposicion: '2026-11-15',
  }, cambios)).simulacion;
  return calcular(s);
}
const corto = resultado({});
const largo = resultado({ monto: '50000000', tasaAnual: '30', periodicidad: 'semanal', plazo: '40', unidadPlazo: 'anios' });

function enRango(g) {
  for (const s of g.series) {
    assert.ok(s.puntos.length <= 361, `${s.nombre}: ${s.puntos.length} puntos`);
    for (const p of s.puntos) {
      assert.ok(p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1, JSON.stringify(p));
      assert.ok(Number.isInteger(p.periodo));
    }
    const xs = s.puntos.map((p) => p.x);
    assert.ok(xs.every((x, i) => i === 0 || x > xs[i - 1]), 'x creciente');
  }
  for (const m of g.ejeY) assert.ok(m.y >= 0 && m.y <= 1 && /^\$/.test(m.etiqueta));
  for (const m of g.ejeX) assert.ok(m.x >= 0 && m.x <= 1 && m.etiqueta);
  assert.ok(g.maximo > 0);
}

test('saldo: de monto a 0, con primero y último', () => {
  const g = geometriaSaldo(corto.periodos);
  enRango(g);
  const p = g.series[0].puntos;
  assert.equal(p.length, 25);
  assert.deepEqual([p[0].x, p[0].y, p[0].periodo], [0, 1, 0]);
  assert.deepEqual([p[24].x, p[24].y, p[24].periodo], [1, 0, 24]);
  assert.equal(g.maximo, 7600000);
  assert.ok(g.ejeY.some((m) => m.y === 0 && m.etiqueta === '$0'));
  assert.ok(g.ejeY.some((m) => m.etiqueta === '$20,000' || m.etiqueta === '$25,000'));
});

test('pagos: interés baja, capital sube y el acumulado crece', () => {
  const g = geometriaPagos(corto.periodos);
  enRango(g);
  const nombres = g.series.map((s) => s.nombre);
  assert.deepEqual(nombres, ['interes', 'capital', 'acumulado']);
  const [interes, capital, acumulado] = g.series.map((s) => s.puntos);
  assert.ok(interes[0].y > interes[interes.length - 1].y);
  assert.ok(capital.every((p, i) => p.y >= interes[i].y), 'capital apilado sobre interés');
  assert.ok(acumulado.every((p, i) => i === 0 || p.y >= acumulado[i - 1].y));
  assert.equal(acumulado[acumulado.length - 1].y, 1);
  assert.ok(g.maximo2 === corto.intereses);
  assert.ok(Array.isArray(g.ejeY2) && g.ejeY2.length > 0);
});

test('2,080 periodos se muestrean a ≤ 360 puntos sin perder extremos ni máximos', () => {
  const g = geometriaSaldo(largo.periodos);
  enRango(g);
  const p = g.series[0].puntos;
  assert.equal(p[0].periodo, 0);
  assert.equal(p[p.length - 1].periodo, 2080);
  const gp = geometriaPagos(largo.periodos);
  enRango(gp);
  const maxCap = gp.series[1].puntos.reduce((m, x) => Math.max(m, x.y), 0);
  assert.equal(maxCap, 1, 'el pago más alto (el último) se conserva');
  assert.ok(gp.ejeX.length >= 3 && gp.ejeX.length <= 9);
  assert.ok(gp.ejeX.every((m) => /^\d{4}$/.test(m.etiqueta)), 'años en plazos largos');
});

test('SVG accesible', () => {
  const svg = aSvg(geometriaSaldo(corto.periodos), { id: 'g1', titulo: 'Saldo restante', descripcion: 'Baja de $76,000.00 a $0.00.' });
  assert.match(svg, /^<svg[^>]*role="img"/);
  assert.match(svg, /<title id="g1-titulo">Saldo restante<\/title>/);
  assert.match(svg, /<desc id="g1-desc">Baja de \$76,000\.00 a \$0\.00\.<\/desc>/);
  assert.match(svg, /aria-labelledby="g1-titulo g1-desc"/);
  const svg2 = aSvg(geometriaPagos(corto.periodos), { id: 'g2', titulo: 'Pagos', descripcion: 'x < y & z' });
  assert.match(svg2, /x &lt; y &amp; z/);
  assert.match(svg2, /class="serie-interes"/);
  assert.match(svg2, /class="serie-acumulado"/);
});
