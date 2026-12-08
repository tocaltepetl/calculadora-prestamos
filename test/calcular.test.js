'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { validar, calcular, frase } = require('../public/js/core.js');

function simular(entrada) {
  const r = validar(entrada);
  assert.equal(r.ok, true, JSON.stringify(r.errores));
  return { simulacion: r.simulacion, resultado: calcular(r.simulacion) };
}
const referencia = {
  monto: '76000', tasaAnual: '84', periodicidad: 'mensual', plazo: '24',
  unidadPlazo: 'meses', fechaDisposicion: '2026-11-15',
};

function invariantes(sim, res) {
  const p = res.periodos;
  assert.equal(p.length, res.numeroPagos);
  assert.equal(p.reduce((s, x) => s + x.capital, 0), sim.monto, 'Σ capital = monto');
  assert.equal(p[p.length - 1].saldo, 0, 'saldo final 0');
  assert.equal(res.totalPagado, sim.monto + res.intereses + res.ivaIntereses);
  assert.equal(res.totalPagado, p.reduce((s, x) => s + x.pago, 0));
  for (const x of p) {
    for (const k of ['pago', 'interes', 'iva', 'capital', 'saldo', 'interesAcumulado']) {
      assert.ok(Number.isInteger(x[k]), `${k} entero en el periodo ${x.numero}`);
    }
    assert.equal(x.pago, x.interes + x.iva + x.capital);
  }
}

test('caso de referencia: $76,000, 84 %, mensual, 24 pagos', () => {
  const { simulacion, resultado: r } = simular(referencia);
  assert.equal(r.pago, 662637);
  assert.equal(r.ultimoPago, 662610);
  assert.equal(r.numeroPagos, 24);
  assert.equal(r.numeroPagosExacto, true);
  assert.equal(r.intereses, 8303261);
  assert.equal(r.totalPagado, 15903261);
  assert.equal(r.ivaIntereses, 0);
  assert.equal(r.comision, 0);
  assert.equal(r.ivaComision, 0);
  assert.equal(r.costoTotal, r.intereses);
  assert.equal(Math.round(r.costoSinRedondeo * 100), 8303277);
  assert.equal(r.fechaUltimoPago, '2028-11-15');
  assert.equal(r.periodos[0].fecha, '2026-12-15');
  assert.equal(r.periodos[0].interes, 532000);
  assert.equal(r.periodos[0].capital, 130637);
  assert.equal(r.periodos[0].saldo, 7469363);
  assert.equal(r.periodos[23].interesAcumulado, r.intereses);
  assert.ok(r.supuestos.length >= 3);
  assert.deepEqual(r.avisos, []);
  invariantes(simulacion, r);
});

test('frase en lenguaje claro del caso de referencia', () => {
  const { simulacion, resultado } = simular(referencia);
  assert.equal(frase(resultado, simulacion),
    'Si el 15/11/2026 pides un crédito de $76,000.00 a 24 pagos mensuales con una tasa de interés anual de 84 %, pagarás $6,626.37 cada mes y $83,032.61 de intereses: en total $159,032.61.');
});

test('tasa 0 %: sin intereses y los centavos al último pago', () => {
  const { simulacion, resultado: r } = simular({ ...referencia, monto: '1000', tasaAnual: '0', plazo: '3', unidadPlazo: 'pagos' });
  assert.deepEqual(r.periodos.map((x) => x.pago), [33333, 33333, 33334]);
  assert.equal(r.intereses, 0);
  assert.equal(r.costoSinRedondeo, 0);
  invariantes(simulacion, r);
});

test('un solo pago', () => {
  const { simulacion, resultado: r } = simular({ ...referencia, plazo: '1', unidadPlazo: 'pagos' });
  assert.equal(r.periodos.length, 1);
  assert.equal(r.periodos[0].capital, simulacion.monto);
  assert.equal(r.periodos[0].interes, 532000);
  invariantes(simulacion, r);
});

test('$50,000,000 a 30 % semanal por 40 años: exacto al centavo', () => {
  const { simulacion, resultado: r } = simular({ ...referencia, monto: '50000000', tasaAnual: '30', periodicidad: 'semanal', plazo: '40', unidadPlazo: 'anios' });
  assert.equal(r.numeroPagos, 2080);
  invariantes(simulacion, r);
  assert.ok(r.ultimoPago > 0);
  // Un centavo en el pago se multiplica por ((1+r)^n − 1)/r ≈ 2.7e7 al final: se avisa.
  assert.ok(r.avisos.some((a) => /último pago/.test(a)));
});

test('hipoteca a 30 años mensual al 12 %: ajuste final de unos pesos, sin aviso', () => {
  const { simulacion, resultado: r } = simular({ ...referencia, monto: '2000000', tasaAnual: '12', plazo: '30', unidadPlazo: 'anios' });
  invariantes(simulacion, r);
  assert.ok(Math.abs(r.ultimoPago - r.pago) <= 2000, `ajuste ${r.ultimoPago - r.pago}`);
  assert.deepEqual(r.avisos, []);
});

test('caso degenerado (84 % semanal, 40 años): nunca liquida antes ni deja pagos de $0', () => {
  const { simulacion, resultado: r } = simular({ ...referencia, periodicidad: 'semanal', plazo: '40', unidadPlazo: 'anios' });
  invariantes(simulacion, r);
  assert.ok(r.periodos.slice(0, -1).every((x) => x.saldo > 0 && x.pago > 0));
  assert.ok(r.ultimoPago > r.pago);
  assert.ok(r.avisos.some((a) => /último pago/.test(a)));
});

test('avisos: tasa alta y plazo redondeado', () => {
  const alta = simular({ ...referencia, tasaAnual: '200' }).resultado;
  assert.ok(alta.avisos.some((a) => /inusualmente alta/.test(a)));
  const red = simular({ ...referencia, plazo: '7', periodicidad: 'semanal' }).resultado;
  assert.equal(red.numeroPagos, 30);
  assert.equal(red.numeroPagosExacto, false);
  assert.ok(red.avisos.some((a) => /30 pagos/.test(a)));
});

test('casos aleatorios cumplen las invariantes', () => {
  let semilla = 7;
  const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
  const per = ['semanal', 'catorcenal', 'quincenal', 'mensual'];
  for (let i = 0; i < 300; i++) {
    const e = {
      monto: String(Math.round(1000 + azar() * 5e6) / 100 * 100),
      tasaAnual: String(Math.round(azar() * 3000) / 10),
      periodicidad: per[Math.floor(azar() * 4)],
      plazo: String(1 + Math.floor(azar() * 120)),
      unidadPlazo: 'pagos',
      fechaDisposicion: '2026-11-15',
    };
    const { simulacion, resultado } = simular(e);
    invariantes(simulacion, resultado);
  }
});

test('calcular rechaza entradas que no vienen de validar', () => {
  assert.throws(() => calcular({ monto: '76000' }), TypeError);
  assert.throws(() => calcular(null), TypeError);
});

// Casos externos documentados en docs/metodo.md, «Casos de referencia».
test('referencia externa 1: captura del simulador ($83,032.77 sin redondear)', () => {
  const { resultado } = simular(referencia);
  assert.equal(resultado.costoSinRedondeo.toFixed(2), '83032.77');
});

test('referencia externa 2: interés del primer mes de $1,000,000 al 10 % = $8,333.33', () => {
  const { resultado } = simular({ ...referencia, monto: '1000000', tasaAnual: '10', plazo: '12' });
  assert.equal(resultado.periodos[0].interes, 833333);
});
