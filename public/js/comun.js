/*
 * Utilidades compartidas por las calculadoras: redondeo, formatos en español de México, lectura
 * de números escritos por personas y del fragmento de la URL. Puro: sin DOM, sin red y sin
 * localStorage. Funciona en el navegador (window.CalculoComun) y en Node (module.exports).
 * Contrato: specs/002-interes-compuesto/contracts/compuesto-api.md, sección comun.js.
 */
(function (raiz, fabrica) {
  'use strict';
  var modulo = fabrica();
  if (typeof module === 'object' && module.exports) module.exports = modulo;
  else raiz.CalculoComun = modulo;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /** Redondeo medio hacia arriba (lejos de cero) a entero. */
  function redondear(x) {
    var s = x < 0 ? -1 : 1;
    return s * Math.floor(Math.abs(x) + 0.5 + 1e-9);
  }

  function esObjeto(x) {
    return x !== null && typeof x === 'object' && !Array.isArray(x);
  }

  /** Convierte «$76,000.00», «84 %», «10 000», « 3.5 » o un número en número; NaN si no se puede. */
  function leerNumero(valor) {
    if (typeof valor === 'number') return isFinite(valor) ? valor : NaN;
    if (typeof valor !== 'string') return NaN;
    var t = valor.replace(/[\s$,%]/g, '');
    if (!/^-?(\d+\.?\d*|\.\d+)$/.test(t)) return NaN;
    return Number(t);
  }

  function decimales(x) {
    var t = String(x);
    var i = t.indexOf('.');
    return i < 0 ? 0 : t.length - i - 1;
  }

  function pad(n, ancho) {
    var t = String(n);
    while (t.length < ancho) t = '0' + t;
    return t;
  }

  function conMiles(entero) {
    return String(entero).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  /** 7600000 → «$76,000.00»; negativos con «−». */
  function formatoPesos(centavos) {
    var c = Math.round(centavos);
    var signo = c < 0 ? '−' : '';
    c = Math.abs(c);
    return signo + '$' + conMiles(Math.floor(c / 100)) + '.' + pad(c % 100, 2);
  }

  /** «2026-11-15» → «15/11/2026». */
  function formatoFecha(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
    return m[3] + '/' + m[2] + '/' + m[1];
  }

  /** 84 → «84»; 84.5 → «84.5»; 2080 → «2,080». Hasta 4 decimales. */
  function formatoNumero(x) {
    var t = String(Math.round(x * 10000) / 10000);
    var partes = t.split('.');
    return conMiles(partes[0]) + (partes[1] ? '.' + partes[1] : '');
  }

  /** Centavos a texto de pesos para formularios y enlaces: 7600000 → «76000», 7600050 → «76000.5». */
  function aTextoPesos(centavos) {
    return String(Math.round(centavos) / 100);
  }

  /**
   * Fragmento de URL («#a=1&b=2», con o sin «#») → {a: '1', b: '2'}. Nunca lanza; un valor que no
   * se puede decodificar queda como «\u0000», que ningún validador acepta.
   */
  function leerPares(texto) {
    var valores = {};
    var t = typeof texto === 'string' ? texto.replace(/^#/, '') : '';
    t.split('&').forEach(function (par) {
      if (!par) return;
      var i = par.indexOf('=');
      var clave = i < 0 ? par : par.slice(0, i);
      var valor = '';
      try { valor = decodeURIComponent(i < 0 ? '' : par.slice(i + 1)); } catch (err) { valor = '\u0000'; }
      valores[clave] = valor;
    });
    return valores;
  }

  /** Lista de pares [clave, valor] → fragmento (sin «#»), con los valores codificados. */
  function aPares(lista) {
    return lista.map(function (p) { return p[0] + '=' + encodeURIComponent(String(p[1])); }).join('&');
  }

  return {
    redondear: redondear,
    esObjeto: esObjeto,
    leerNumero: leerNumero,
    decimales: decimales,
    pad: pad,
    conMiles: conMiles,
    formatoPesos: formatoPesos,
    formatoFecha: formatoFecha,
    formatoNumero: formatoNumero,
    aTextoPesos: aTextoPesos,
    leerPares: leerPares,
    aPares: aPares,
  };
});
