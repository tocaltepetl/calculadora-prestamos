'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../public/js/compuesto.js');

const base = {
  capitalInicial: '10000', aportacion: '0', frecuenciaAportacion: 'mensual', momentoAportacion: 'final',
  tasaAnual: '10', capitalizacion: 'anual', plazo: '3', unidadPlazo: 'anios', inflacion: null, impuesto: null,
};
const campos = (r) => r.errores.map((e) => e.campo).sort();
function calc(cambios) {
  const v = C.validarEscenario({ ...base, ...cambios });
  assert.ok(v.ok, JSON.stringify(v.errores));
  return { escenario: v.escenario, r: C.calcularCompuesto(v.escenario) };
}
function invariantes(r) {
  for (const lista of [r.periodos, r.porAnio]) {
    const suma = (k) => lista.reduce((t, p) => t + p[k], 0);
    assert.equal(suma('aportacion'), r.totalAportado);
    assert.equal(suma('interes'), r.intereses);
    assert.equal(lista[lista.length - 1].saldo, r.saldoFinal);
    for (const p of lista) assert.equal(p.saldo, p.aportadoAcumulado + p.interesAcumulado);
  }
  assert.equal(r.saldoFinal, r.totalAportado + r.intereses);
}

// ---------- Validación (T009): data-model.md, Escenario ----------

test('validarEscenario: caso válido y tipos normalizados', () => {
  const v = C.validarEscenario({ ...base, capitalInicial: '$10,000.50', aportacion: '1 000' });
  assert.ok(v.ok);
  assert.equal(v.escenario.capitalInicial, 1000050);
  assert.equal(v.escenario.aportacion, 100000);
  assert.equal(v.escenario.tasaAnual, 10);
  assert.equal(v.escenario.plazo, 3);
  assert.equal(v.escenario.inflacion, null);
});

test('validarEscenario: montos', () => {
  assert.deepEqual(campos(C.validarEscenario({ ...base, capitalInicial: 'abc' })), ['capitalInicial']);
  assert.deepEqual(campos(C.validarEscenario({ ...base, capitalInicial: '-1' })), ['capitalInicial']);
  assert.deepEqual(campos(C.validarEscenario({ ...base, capitalInicial: '1000000000.01' })), ['capitalInicial']);
  assert.deepEqual(campos(C.validarEscenario({ ...base, capitalInicial: '10.005' })), ['capitalInicial']);
  assert.deepEqual(campos(C.validarEscenario({ ...base, aportacion: '-5' })), ['aportacion']);
  assert.deepEqual(campos(C.validarEscenario({ ...base, capitalInicial: '0', aportacion: '0' })), ['capitalInicial']);
  assert.ok(C.validarEscenario({ ...base, capitalInicial: '0', aportacion: '500' }).ok);
  assert.ok(C.validarEscenario({ ...base, aportacion: '' }).ok, 'aportación vacía = 0');
});

test('validarEscenario: listas cerradas', () => {
  assert.deepEqual(campos(C.validarEscenario({ ...base, frecuenciaAportacion: 'diaria' })), ['frecuenciaAportacion']);
  assert.deepEqual(campos(C.validarEscenario({ ...base, momentoAportacion: 'medio' })), ['momentoAportacion']);
  assert.deepEqual(campos(C.validarEscenario({ ...base, capitalizacion: 'semanal' })), ['capitalizacion']);
  assert.deepEqual(campos(C.validarEscenario({ ...base, unidadPlazo: 'pagos' })), ['unidadPlazo']);
  for (const f of ['semanal', 'quincenal', 'mensual', 'trimestral', 'semestral', 'anual']) {
    assert.ok(C.validarEscenario({ ...base, frecuenciaAportacion: f }).ok, f);
  }
  for (const f of ['diaria', 'mensual', 'trimestral', 'semestral', 'anual']) {
    assert.ok(C.validarEscenario({ ...base, capitalizacion: f }).ok, f);
  }
});

test('validarEscenario: tasa y plazo', () => {
  assert.deepEqual(campos(C.validarEscenario({ ...base, tasaAnual: '-1' })), ['tasaAnual']);
  assert.deepEqual(campos(C.validarEscenario({ ...base, tasaAnual: '100.01' })), ['tasaAnual']);
  assert.deepEqual(campos(C.validarEscenario({ ...base, tasaAnual: '10.12345' })), ['tasaAnual']);
  assert.ok(C.validarEscenario({ ...base, tasaAnual: '0' }).ok);
  assert.ok(C.validarEscenario({ ...base, tasaAnual: '9.9512' }).ok);
  assert.deepEqual(campos(C.validarEscenario({ ...base, plazo: '0' })), ['plazo']);
  assert.deepEqual(campos(C.validarEscenario({ ...base, plazo: '100.01' })), ['plazo']);
  assert.deepEqual(campos(C.validarEscenario({ ...base, plazo: '1.234' })), ['plazo']);
  assert.deepEqual(campos(C.validarEscenario({ ...base, plazo: '1201', unidadPlazo: 'meses' })), ['plazo']);
  assert.ok(C.validarEscenario({ ...base, plazo: '1200', unidadPlazo: 'meses' }).ok);
});

test('validarEscenario: inflación e impuesto opcionales', () => {
  assert.equal(C.validarEscenario({ ...base, inflacion: '' }).escenario.inflacion, null);
  assert.equal(C.validarEscenario({ ...base, inflacion: '4' }).escenario.inflacion, 4);
  assert.deepEqual(campos(C.validarEscenario({ ...base, inflacion: '101' })), ['inflacion']);
  assert.deepEqual(campos(C.validarEscenario({ ...base, impuesto: 'x' })), ['impuesto']);
  assert.equal(C.validarEscenario({ ...base, impuesto: '0' }).escenario.impuesto, 0);
});

test('validarEscenario nunca lanza', () => {
  for (const e of [undefined, null, 5, 'x', [], {}, { ...base, plazo: {} }, { ...base, tasaAnual: NaN }]) {
    const v = C.validarEscenario(e);
    assert.equal(v.ok, false);
    assert.ok(v.errores.length > 0);
  }
  assert.throws(() => C.calcularCompuesto({}), TypeError);
});

// ---------- Cálculo básico (US1) ----------

test('caso base: $10,000 al 10 % anual, 3 años', () => {
  const { r } = calc({});
  assert.equal(r.saldoFinal, 1331000);
  assert.equal(r.totalAportado, 1000000);
  assert.equal(r.intereses, 331000);
  assert.equal(r.tasaEfectivaAnual.toFixed(4), '10.0000');
  invariantes(r);
});

test('capitalización mensual: $13,481.82 y tasa efectiva 10.47 %', () => {
  const { r } = calc({ capitalizacion: 'mensual' });
  assert.equal(r.saldoFinal, 1348182);
  assert.equal(r.tasaEfectivaAnual.toFixed(2), '10.47');
  invariantes(r);
});

test('aportación al inicio gana un periodo más que al final', () => {
  const fin = calc({ aportacion: '1000', capitalizacion: 'mensual' }).r;
  const ini = calc({ aportacion: '1000', capitalizacion: 'mensual', momentoAportacion: 'inicio' }).r;
  assert.ok(ini.saldoFinal > fin.saldoFinal);
  assert.equal(ini.totalAportado, fin.totalAportado);
  assert.equal(fin.totalAportado, 1000000 + 36 * 100000);
  invariantes(fin);
  invariantes(ini);
});

test('aportaciones mensuales con capitalización anual usan la tasa equivalente', () => {
  const { r } = calc({ capitalInicial: '0', aportacion: '100', plazo: '1' });
  const req = Math.pow(1.1, 1 / 12) - 1;
  let s = 0;
  for (let i = 0; i < 12; i++) s = s * (1 + req) + 10000;
  assert.equal(r.saldoFinal, Math.round(s));
  invariantes(r);
});

test('tabla anual con fila de inicio y una por año', () => {
  const { r } = calc({ aportacion: '1000', capitalizacion: 'mensual', plazo: '5' });
  assert.equal(r.porAnio.length, 6);
  assert.equal(r.porAnio[0].numero, 0);
  assert.equal(r.porAnio[0].aportacion, 1000000);
  assert.equal(r.periodos.length, 61);
  assert.equal(r.porAnio[5].saldo, r.periodos[60].saldo);
});

test('frase en español sencillo', () => {
  const { escenario, r } = calc({ aportacion: '1000', capitalizacion: 'mensual' });
  const f = C.fraseCompuesto(r, escenario);
  assert.match(f, /\$10,000\.00/);
  assert.match(f, /\$1,000\.00 cada mes/);
  assert.match(f, /3 años/);
  assert.match(f, /capitalizable mensualmente/);
  assert.ok(f.includes(require('../public/js/comun.js').formatoPesos(r.saldoFinal)));
  const solo = calc({ capitalInicial: '0', aportacion: '500' });
  assert.match(C.fraseCompuesto(solo.r, solo.escenario), /^Si ahorras \$500\.00/);
});

test('escenarioPorDefecto es válido', () => {
  assert.ok(C.validarEscenario(C.escenarioPorDefecto()).ok);
});

// ---------- Límites (T011) ----------

test('tasa 0: intereses $0.00', () => {
  const { r } = calc({ tasaAnual: '0', aportacion: '250' });
  assert.equal(r.intereses, 0);
  assert.equal(r.saldoFinal, r.totalAportado);
  assert.equal(r.tasaEfectivaAnual, 0);
  invariantes(r);
});

test('un solo periodo', () => {
  const { r } = calc({ plazo: '1' });
  assert.equal(r.saldoFinal, 1100000);
  assert.equal(r.numeroPeriodos, 1);
  invariantes(r);
});

test('plazo no exacto: la fracción final solo gana intereses y se avisa', () => {
  const { r } = calc({ capitalInicial: '20000', plazo: '124', unidadPlazo: 'meses', tasaAnual: '8' });
  assert.equal(r.numeroPeriodos, 10);
  assert.ok(Math.abs(r.fraccionFinal - 1 / 3) < 1e-9);
  assert.equal(r.periodos[r.periodos.length - 1].aportacion, 0);
  assert.ok(r.avisos.some((a) => /exacto/.test(a)));
  invariantes(r);
});

test('100 años, capitalización diaria y aportación semanal: rápido y cuadrado', () => {
  const t0 = process.hrtime.bigint();
  const { r } = calc({ aportacion: '100', frecuenciaAportacion: 'semanal', capitalizacion: 'diaria', plazo: '100', tasaAnual: '5' });
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  assert.ok(ms < 200, `${ms} ms`);
  assert.equal(r.periodos.length, 5201);
  assert.equal(r.porAnio.length, 101);
  invariantes(r);
});

test('saldo mayor a $10 billones: error en el campo de la tasa', () => {
  const v = C.validarEscenario({ ...base, capitalInicial: '1000000000', tasaAnual: '100', plazo: '100' });
  assert.equal(v.ok, false);
  assert.match(v.errores[0].mensaje, /10 billones/);
});

test('capital 0 con plazo menor que una aportación: error', () => {
  const v = C.validarEscenario({ ...base, capitalInicial: '0', aportacion: '100', frecuenciaAportacion: 'anual', plazo: '6', unidadPlazo: 'meses' });
  assert.equal(v.ok, false);
  assert.deepEqual(campos(v), ['plazo']);
});

test('montos muy chicos y muy grandes', () => {
  invariantes(calc({ capitalInicial: '0.01', plazo: '1' }).r);
  invariantes(calc({ capitalInicial: '1000000000', aportacion: '1000000000', tasaAnual: '5', plazo: '10' }).r);
});
