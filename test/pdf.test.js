'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { validar, calcular } = require('../public/js/core.js');
const { geometriaSaldo, geometriaPagos } = require('../public/js/graficas.js');
const { generarPdf, aWinAnsi } = require('../public/js/pdf.js');

function pdfDe(cambios, opciones) {
  const sim = validar(Object.assign({
    monto: '76000', tasaAnual: '84', periodicidad: 'mensual', plazo: '24',
    unidadPlazo: 'meses', fechaDisposicion: '2026-11-15',
  }, cambios)).simulacion;
  const res = calcular(sim);
  const geo = { saldo: geometriaSaldo(res.periodos), pagos: geometriaPagos(res.periodos) };
  return generarPdf(sim, res, geo, Object.assign({ fechaElaboracion: '2026-12-07', version: 'v0.1.0' }, opciones));
}
const latin1 = (bytes) => Buffer.from(bytes).toString('latin1');
const paginas = (t) => (t.match(/\/Type \/Page\b(?!s)/g) || []).length;

function estructuraValida(bytes) {
  assert.ok(bytes instanceof Uint8Array);
  const t = latin1(bytes);
  assert.ok(t.startsWith('%PDF-1.4'));
  assert.ok(t.trimEnd().endsWith('%%EOF'));
  const inicioXref = Number(/startxref\s+(\d+)\s+%%EOF\s*$/.exec(t)[1]);
  assert.equal(t.slice(inicioXref, inicioXref + 4), 'xref');
  const cab = /^xref\n0 (\d+)\n/.exec(t.slice(inicioXref));
  const total = Number(cab[1]);
  const entradas = t.slice(inicioXref + cab[0].length).split('\n').slice(0, total);
  for (let i = 1; i < total; i++) {
    const off = Number(entradas[i].slice(0, 10));
    assert.equal(t.slice(off, off + `${i} 0 obj`.length), `${i} 0 obj`, `objeto ${i}`);
  }
  // Cada flujo declara su longitud exacta.
  for (const m of t.matchAll(/<< \/Length (\d+) >>\nstream\n/g)) {
    const ini = m.index + m[0].length;
    assert.equal(t.slice(ini + Number(m[1]), ini + Number(m[1]) + 10), '\nendstream');
  }
  return t;
}

test('caso de referencia: estructura, textos y ≤ 2 páginas', () => {
  const t = estructuraValida(pdfDe({}));
  assert.ok(t.includes('($83,032.61)'));
  assert.ok(t.includes('P\xe1gina 1 de'));
  assert.ok(t.includes('No es oficial'));
  assert.ok(paginas(t) <= 2, `${paginas(t)} páginas`);
  for (let k = 1; k <= 24; k++) assert.ok(t.includes(`(${k}) Tj`), `renglón ${k}`);
  assert.ok(!t.includes('(IVA) Tj'), 'sin columna IVA si está apagado');
});

test('520 pagos: varias páginas sin perder renglones, encabezado repetido', () => {
  const t = estructuraValida(pdfDe({ periodicidad: 'semanal', plazo: '10', unidadPlazo: 'anios' }));
  const n = paginas(t);
  assert.ok(n > 5, `${n} páginas`);
  for (let k = 1; k <= 520; k++) assert.ok(t.includes(`(${k}) Tj`), `renglón ${k}`);
  assert.ok(t.includes(`P\xe1gina ${n} de ${n}`));
  const encabezados = (t.match(/\(Saldo\) Tj/g) || []).length;
  assert.ok(encabezados >= n - 2, `encabezados ${encabezados}`);
});

test('con IVA activo agrega la columna IVA', () => {
  const t = estructuraValida(pdfDe({ iva: { activo: true, tasa: '16' }, comision: { tipo: 'porcentaje', valor: '2' } }));
  assert.ok(t.includes('(IVA) Tj'));
  assert.ok(t.includes('($1,520.00)'));
  assert.ok(t.includes('($243.20)'));
});

test('caracteres fuera de WinAnsi no rompen el archivo', () => {
  const w = aWinAnsi('Crédito − año “bien” 😀 ñ ¿?');
  assert.ok([...w].every((c) => c.charCodeAt(0) < 256));
  assert.ok(w.includes('\xf1') && w.includes('\xe9'));
  estructuraValida(pdfDe({}, { version: 'v1 😀 − ✓' }));
});

test('determinista: misma entrada, mismos bytes', () => {
  assert.deepEqual(pdfDe({}), pdfDe({}));
});

test('qpdf --check (si está instalado)', (t) => {
  try { execFileSync('qpdf', ['--version'], { stdio: 'ignore' }); } catch { t.skip('qpdf no está instalado'); return; }
  const archivo = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'pdf-')), 'credito.pdf');
  fs.writeFileSync(archivo, pdfDe({ periodicidad: 'semanal', plazo: '10', unidadPlazo: 'anios', iva: { activo: true, tasa: '16' } }));
  execFileSync('qpdf', ['--check', archivo]);
});

// Huellas del PDF de crédito antes del refactor de pdf.js (feature 002, T001). Si cambian, el
// refactor alteró la salida. Solo cambian a propósito: el 2026-12-07 cambiaron una vez porque el
// PDF imprime el dominio y pasó a calculadoras.tocaltepetl.org (T035); nada más cambió.
test('regresión: el PDF de crédito no cambia con el refactor', () => {
  const crypto = require('node:crypto');
  const huella = (b) => crypto.createHash('sha256').update(b).digest('hex');
  const casos = [
    [{}, '16386436fe285c7580fe812b38048e15c309699276b9b5b814f36e995471821a'],
    [{ iva: { activo: true, tasa: '16' }, comision: { tipo: 'porcentaje', valor: '2' } }, '576e6a339f3f8b2130f00d2dff4acc443e6a7e00d2745222f22f7a3a8dcb42e4'],
    [{ periodicidad: 'semanal', plazo: '10', unidadPlazo: 'anios' }, '0ccdcb6907f87a96be40407be31b67b659c8d8360492a8fb83cb2f3a205e5da4'],
  ];
  for (const [cambios, esperada] of casos) assert.equal(huella(pdfDe(cambios)), esperada);
});
