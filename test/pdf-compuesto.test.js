'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../public/js/compuesto.js');
const { geometriaCrecimiento } = require('../public/js/graficas.js');
const { generarPdfCompuesto } = require('../public/js/pdf.js');

function pdf(cambios, opciones) {
  const e = C.validarEscenario({ ...C.escenarioPorDefecto(), ...cambios }).escenario;
  const r = C.calcularCompuesto(e);
  const g = geometriaCrecimiento(r, { inflacion: e.inflacion });
  return { r, t: Buffer.from(generarPdfCompuesto(e, r, g, { fechaElaboracion: '2026-12-07', version: 'v0.2.0', ...opciones })).toString('latin1') };
}
const paginas = (t) => (t.match(/\/Type \/Page\b(?!s)/g) || []).length;

function estructuraValida(t) {
  assert.ok(t.startsWith('%PDF-1.4'));
  const inicio = Number(/startxref\s+(\d+)\s+%%EOF\s*$/.exec(t)[1]);
  assert.equal(t.slice(inicio, inicio + 4), 'xref');
  const cab = /^xref\n0 (\d+)\n/.exec(t.slice(inicio));
  const entradas = t.slice(inicio + cab[0].length).split('\n');
  for (let i = 1; i < Number(cab[1]); i++) {
    const off = Number(entradas[i].slice(0, 10));
    assert.equal(t.slice(off, off + `${i} 0 obj`.length), `${i} 0 obj`);
  }
  for (const m of t.matchAll(/<< \/Length (\d+) >>\nstream\n/g)) {
    const ini = m.index + m[0].length;
    assert.equal(t.slice(ini + Number(m[1]), ini + Number(m[1]) + 10), '\nendstream');
  }
}

test('caso de ejemplo: estructura, cifras, avisos y tabla por año', () => {
  const { r, t } = pdf({});
  estructuraValida(t);
  assert.ok(t.includes('(Tu ahorro con inter\xe9s compuesto)'));
  assert.ok(t.includes('(' + require('../public/js/comun.js').formatoPesos(r.saldoFinal) + ')'));
  assert.ok(t.includes('P\xe1gina 1 de'));
  assert.ok(t.includes('No es oficial'));
  assert.ok(t.includes('(A\xf1o) Tj'));
  for (let k = 1; k <= 10; k++) assert.ok(t.includes(`(${k}) Tj`), `año ${k}`);
});

test('100 años por periodo semanal: varias páginas, sin perder renglones', () => {
  const { t } = pdf({ frecuenciaAportacion: 'semanal', plazo: '100' }, { detalle: 'periodo' });
  estructuraValida(t);
  assert.ok(paginas(t) > 50, `${paginas(t)} páginas`);
  for (let k = 1; k <= 5200; k += 97) assert.ok(t.includes(`(${k}) Tj`), `periodo ${k}`);
  assert.ok(t.includes('(5200) Tj'));
  assert.ok((t.match(/\(Periodo\) Tj/g) || []).length > 50, 'encabezado repetido');
});

test('ajustes en el PDF: inflación e impuesto', () => {
  const { r, t } = pdf({ inflacion: '4', impuesto: '20' });
  const F = require('../public/js/comun.js').formatoPesos;
  assert.ok(t.includes('(' + F(r.saldoReal) + ')'));
  assert.ok(t.includes('(' + F(r.saldoNeto) + ')'));
});

test('determinista y con acentos', () => {
  assert.equal(pdf({}).t, pdf({}).t);
  assert.ok(pdf({}).t.includes('(Capitalizaci\xf3n)'));
});
