/*
 * Núcleo de la calculadora de interés compuesto.
 * Puro: sin DOM, sin red y sin localStorage. Funciona en el navegador (window.CalculoCompuesto)
 * y en Node (module.exports). Contrato: specs/002-interes-compuesto/contracts/compuesto-api.md.
 * Modelo: specs/002-interes-compuesto/data-model.md. Método: docs/metodo-compuesto.md.
 * Aportaciones en centavos enteros; el saldo se calcula sin redondeos intermedios y se redondea al
 * centavo al salir (research R4).
 */
(function (raiz, fabrica) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = fabrica(require('./comun.js'));
  else raiz.CalculoCompuesto = fabrica(raiz.CalculoComun);
})(typeof self !== 'undefined' ? self : this, function (Comun) {
  'use strict';

  var redondear = Comun.redondear;
  var leerNumero = Comun.leerNumero;
  var decimales = Comun.decimales;
  var formatoPesos = Comun.formatoPesos;
  var formatoNumero = Comun.formatoNumero;

  var APORTACIONES = { semanal: 52, quincenal: 24, mensual: 12, trimestral: 4, semestral: 2, anual: 1 };
  var CAPITALIZACIONES = { diaria: 365, mensual: 12, trimestral: 4, semestral: 2, anual: 1 };
  var MOMENTOS = ['inicio', 'final'];
  var UNIDADES = ['meses', 'anios'];
  var MONTO_MAX = 100000000000; // $1,000 millones, en centavos
  var SALDO_MAX = 1e15; // $10 billones, en centavos
  var ANIOS_MAX = 100;

  var TEXTO_APORTACION = {
    semanal: 'cada semana', quincenal: 'cada quincena', mensual: 'cada mes',
    trimestral: 'cada trimestre', semestral: 'cada semestre', anual: 'cada año',
  };
  var TEXTO_CAPITALIZACION = {
    diaria: 'diariamente', mensual: 'mensualmente', trimestral: 'trimestralmente',
    semestral: 'semestralmente', anual: 'anualmente',
  };

  function tiene(obj, clave) {
    return Object.prototype.hasOwnProperty.call(obj, clave);
  }

  function vacio(v) {
    return v === null || v === undefined || (typeof v === 'string' && v.trim() === '');
  }

  // ---------- Validación (data-model.md, Escenario) ----------

  /** Monto en pesos → centavos; null si no es válido. */
  function leerMonto(v, permitirVacio) {
    if (permitirVacio && vacio(v)) return 0;
    var x = leerNumero(v);
    if (isNaN(x) || x < 0 || decimales(x) > 2) return null;
    var c = Math.round(x * 100);
    return c > MONTO_MAX ? null : c;
  }

  function leerPorcentaje(v, maxDecimales) {
    var x = leerNumero(v);
    if (isNaN(x) || x < 0 || x > 100 || decimales(x) > maxDecimales) return null;
    return x;
  }

  function aniosDe(plazo, unidad) {
    return unidad === 'meses' ? plazo / 12 : plazo;
  }

  /** Periodos por año de la tabla: los de aportación, o los de capitalización (máx. 12) si no hay. */
  function periodosPorAnioDe(e) {
    return e.aportacion > 0 ? APORTACIONES[e.frecuenciaAportacion] : Math.min(CAPITALIZACIONES[e.capitalizacion], 12);
  }

  /**
   * Entrada del formulario (textos) → {ok, escenario?, errores: [{campo, mensaje}]}. Nunca lanza.
   * inflacion e impuesto vacíos o null = ajuste apagado.
   */
  function validarEscenario(entrada) {
    var errores = [];
    function error(campo, mensaje) { errores.push({ campo: campo, mensaje: mensaje }); }
    if (!Comun.esObjeto(entrada)) {
      return { ok: false, errores: [{ campo: 'capitalInicial', mensaje: 'Faltan los datos del ahorro.' }] };
    }
    var e = {};

    e.capitalInicial = leerMonto(entrada.capitalInicial, true);
    if (e.capitalInicial === null) error('capitalInicial', 'Escribe una cantidad en pesos de $0 a $1,000 millones, con hasta 2 decimales.');
    e.aportacion = leerMonto(entrada.aportacion, true);
    if (e.aportacion === null) error('aportacion', 'Escribe una cantidad en pesos de $0 a $1,000 millones, con hasta 2 decimales.');
    if (e.capitalInicial === 0 && e.aportacion === 0) error('capitalInicial', 'Escribe un capital inicial, una aportación o ambos.');

    e.frecuenciaAportacion = entrada.frecuenciaAportacion;
    if (!tiene(APORTACIONES, e.frecuenciaAportacion)) error('frecuenciaAportacion', 'Elige cada cuánto aportas.');
    e.momentoAportacion = entrada.momentoAportacion;
    if (MOMENTOS.indexOf(e.momentoAportacion) < 0) error('momentoAportacion', 'Elige si aportas al inicio o al final de cada periodo.');

    e.tasaAnual = leerPorcentaje(entrada.tasaAnual, 4);
    if (e.tasaAnual === null) error('tasaAnual', 'Escribe una tasa anual de 0 % a 100 %, con hasta 4 decimales.');
    e.capitalizacion = entrada.capitalizacion;
    if (!tiene(CAPITALIZACIONES, e.capitalizacion)) error('capitalizacion', 'Elige cada cuánto se capitalizan los intereses.');

    e.unidadPlazo = entrada.unidadPlazo;
    if (UNIDADES.indexOf(e.unidadPlazo) < 0) error('unidadPlazo', 'Elige meses o años.');
    var plazo = leerNumero(entrada.plazo);
    if (isNaN(plazo) || plazo <= 0 || decimales(plazo) > 2) {
      error('plazo', 'Escribe un plazo mayor que 0, con hasta 2 decimales.');
      e.plazo = null;
    } else if (UNIDADES.indexOf(e.unidadPlazo) >= 0 && aniosDe(plazo, e.unidadPlazo) > ANIOS_MAX + 1e-9) {
      error('plazo', 'El plazo puede ser de hasta 100 años (1,200 meses).');
      e.plazo = null;
    } else e.plazo = plazo;

    e.inflacion = null;
    if (!vacio(entrada.inflacion)) {
      e.inflacion = leerPorcentaje(entrada.inflacion, 4);
      if (e.inflacion === null) error('inflacion', 'Escribe una inflación anual de 0 % a 100 %.');
    }
    e.impuesto = null;
    if (!vacio(entrada.impuesto)) {
      e.impuesto = leerPorcentaje(entrada.impuesto, 4);
      if (e.impuesto === null) error('impuesto', 'Escribe un impuesto de 0 % a 100 % sobre los intereses.');
    }

    if (!errores.length) {
      var t = trayectoria(e, false);
      if (t.n === 0 && e.capitalInicial === 0) {
        error('plazo', 'El plazo es más corto que una aportación: alárgalo o aporta más seguido.');
      } else if (t.saldo > SALDO_MAX) {
        error('tasaAnual', 'El saldo pasaría de $10 billones: baja la tasa, el plazo o los montos.');
      }
    }
    return errores.length ? { ok: false, errores: errores } : { ok: true, escenario: e, errores: [] };
  }

  function esEscenario(e) {
    return Comun.esObjeto(e) && validarEscenario(aEntrada(e)).ok;
  }

  // ---------- Cálculo (research R3, R4) ----------

  /**
   * Recorre el plazo. Con «filas» devuelve los saldos exactos (en centavos, sin redondear) y lo
   * aportado acumulado al final de cada periodo, empezando por el periodo 0 (inicio).
   */
  function trayectoria(e, filas) {
    var j = e.tasaAnual / 100;
    var m = CAPITALIZACIONES[e.capitalizacion];
    var k = periodosPorAnioDe(e);
    var r = Math.pow(1 + j / m, m / k) - 1;
    var anios = aniosDe(e.plazo, e.unidadPlazo);
    var x = anios * k;
    var n = Math.floor(x + 1e-9);
    var f = x - n < 1e-9 ? 0 : x - n;
    var A = e.aportacion;
    var s = e.capitalInicial;
    var aportado = e.capitalInicial;
    var lista = filas ? [{ saldo: s, aportado: aportado, aportacion: aportado }] : null;
    for (var i = 1; i <= n; i++) {
      if (e.momentoAportacion === 'inicio') s = (s + A) * (1 + r);
      else s = s * (1 + r) + A;
      aportado += A;
      if (filas) lista.push({ saldo: s, aportado: aportado, aportacion: A });
      if (s > SALDO_MAX * 10) break; // ya rebasó el límite; no hace falta seguir
    }
    if (f > 0) {
      s *= Math.pow(1 + r, f);
      if (filas) lista.push({ saldo: s, aportado: aportado, aportacion: 0 });
    }
    return { saldo: s, aportado: aportado, r: r, k: k, n: n, f: f, anios: anios, filas: lista };
  }

  /** Lista de puntos exactos → renglones redondeados cuyos intereses cuadran al centavo. */
  function renglones(puntos, numeros) {
    var previo = 0;
    var aportadoPrevio = 0;
    return puntos.map(function (p, i) {
      var acumulado = redondear(p.saldo - p.aportado);
      var fila = {
        numero: numeros[i],
        aportacion: p.aportado - aportadoPrevio,
        interes: acumulado - previo,
        interesAcumulado: acumulado,
        aportadoAcumulado: p.aportado,
        saldo: p.aportado + acumulado,
      };
      previo = acumulado;
      aportadoPrevio = p.aportado;
      return fila;
    });
  }

  /** Escenario válido → Resultado (data-model.md). Lanza TypeError si el escenario no es válido. */
  function calcularCompuesto(e) {
    if (!esEscenario(e)) throw new TypeError('Escenario no válido: usa validarEscenario primero.');
    var t = trayectoria(e, true);
    var periodos = renglones(t.filas, t.filas.map(function (_, i) { return i; }));

    // Por año: el inicio, cada k periodos, y el final si el último año es parcial.
    var puntosAnio = [t.filas[0]];
    var numerosAnio = [0];
    for (var i = t.k; i < t.filas.length; i += t.k) {
      puntosAnio.push(t.filas[i]);
      numerosAnio.push(i / t.k);
    }
    var ultimo = t.filas.length - 1;
    if (ultimo % t.k !== 0) {
      puntosAnio.push(t.filas[ultimo]);
      numerosAnio.push(Math.ceil(t.anios - 1e-9));
    }
    var porAnio = renglones(puntosAnio, numerosAnio);

    var final = periodos[periodos.length - 1];
    var m = CAPITALIZACIONES[e.capitalizacion];
    var avisos = [];
    if (t.f > 0) {
      avisos.push('El plazo no es un número exacto de periodos: el último tramo (' + formatoNumero(t.f) +
        ' de periodo) solo gana intereses, sin aportación.');
    }
    // Ajustes opcionales (research R5).
    var tasaEfectiva = (Math.pow(1 + e.tasaAnual / 100 / m, m) - 1) * 100;
    var saldoReal = null;
    if (e.inflacion !== null) {
      saldoReal = redondear(final.saldo / Math.pow(1 + e.inflacion / 100, t.anios));
      if (e.inflacion > tasaEfectiva + 1e-9) {
        avisos.push('La inflación (' + formatoNumero(e.inflacion) + ' %) es mayor que el rendimiento efectivo (' +
          formatoNumero(tasaEfectiva) + ' %): pierdes poder de compra aunque el saldo crezca.');
      }
    }
    var interesesNetos = null;
    var saldoNeto = null;
    if (e.impuesto !== null) {
      interesesNetos = redondear(final.interesAcumulado * (1 - e.impuesto / 100));
      saldoNeto = final.aportadoAcumulado + interesesNetos;
    }
    return {
      saldoFinal: final.saldo,
      totalAportado: final.aportadoAcumulado,
      intereses: final.interesAcumulado,
      tasaEfectivaAnual: tasaEfectiva,
      tasaPorPeriodo: t.r * 100,
      periodosPorAnio: t.k,
      numeroPeriodos: t.n,
      fraccionFinal: t.f,
      aniosPlazo: t.anios,
      periodos: periodos,
      porAnio: porAnio,
      saldoReal: saldoReal,
      interesesNetos: interesesNetos,
      saldoNeto: saldoNeto,
      avisos: avisos,
    };
  }

  // ---------- Textos ----------

  function textoPlazo(e) {
    var p = formatoNumero(e.plazo);
    if (e.unidadPlazo === 'meses') return p + (e.plazo === 1 ? ' mes' : ' meses');
    return p + (e.plazo === 1 ? ' año' : ' años');
  }

  /** Resumen en español sencillo. */
  function fraseCompuesto(res, e) {
    var momento = e.momentoAportacion === 'inicio' ? 'al inicio' : 'al final';
    var aporte = formatoPesos(e.aportacion) + ' ' + TEXTO_APORTACION[e.frecuenciaAportacion] +
      ' (' + momento + ' de cada periodo)';
    var inicio;
    if (e.capitalInicial > 0 && e.aportacion > 0) inicio = 'Si hoy depositas ' + formatoPesos(e.capitalInicial) + ' y agregas ' + aporte;
    else if (e.capitalInicial > 0) inicio = 'Si hoy depositas ' + formatoPesos(e.capitalInicial);
    else inicio = 'Si ahorras ' + aporte;
    return inicio + ' durante ' + textoPlazo(e) + ' con una tasa de ' + formatoNumero(e.tasaAnual) +
      ' % anual capitalizable ' + TEXTO_CAPITALIZACION[e.capitalizacion] + ', tendrás ' + formatoPesos(res.saldoFinal) +
      ': ' + formatoPesos(res.totalAportado) + ' que pusiste y ' + formatoPesos(res.intereses) + ' de intereses.' +
      fraseAjustes(res, e);
  }

  function fraseAjustes(res, e) {
    var t = '';
    if (res.saldoReal !== null) {
      t += ' Con una inflación de ' + formatoNumero(e.inflacion) + ' % anual, eso equivale a ' + formatoPesos(res.saldoReal) +
        ' en pesos de hoy';
      t += res.saldoReal < res.totalAportado ? ': menos de lo que pusiste, así que pierdes poder de compra.' : '.';
    }
    if (res.saldoNeto !== null) {
      t += ' Si pagas un impuesto de ' + formatoNumero(e.impuesto) + ' % sobre los intereses, te quedarían ' +
        formatoPesos(res.interesesNetos) + ' de intereses y ' + formatoPesos(res.saldoNeto) + ' en total (aproximado).';
    }
    return t;
  }

  /** Valores de ejemplo, como textos del formulario. */
  function escenarioPorDefecto() {
    return {
      capitalInicial: '10000', aportacion: '1000', frecuenciaAportacion: 'mensual', momentoAportacion: 'final',
      tasaAnual: '10', capitalizacion: 'mensual', plazo: '10', unidadPlazo: 'anios', inflacion: null, impuesto: null,
    };
  }

  /** Escenario → textos del formulario. */
  function aEntrada(e) {
    return {
      capitalInicial: Comun.aTextoPesos(e.capitalInicial),
      aportacion: Comun.aTextoPesos(e.aportacion),
      frecuenciaAportacion: e.frecuenciaAportacion,
      momentoAportacion: e.momentoAportacion,
      tasaAnual: String(e.tasaAnual),
      capitalizacion: e.capitalizacion,
      plazo: String(e.plazo),
      unidadPlazo: e.unidadPlazo,
      inflacion: e.inflacion === null || e.inflacion === undefined ? null : String(e.inflacion),
      impuesto: e.impuesto === null || e.impuesto === undefined ? null : String(e.impuesto),
    };
  }

  // ---------- Enlace y guardado (contracts/enlace-y-guardado.md) ----------

  var VERSION_FORMATO = 1;
  var CLAVES = {
    i: 'capitalInicial', a: 'aportacion', fa: 'frecuenciaAportacion', ma: 'momentoAportacion', t: 'tasaAnual',
    cap: 'capitalizacion', p: 'plazo', u: 'unidadPlazo', inf: 'inflacion', imp: 'impuesto',
  };

  /** Escenario → fragmento de URL (sin «#»). Los ajustes apagados no se escriben. */
  function aFragmentoCompuesto(e) {
    var x = aEntrada(e);
    var pares = [['c', VERSION_FORMATO], ['i', x.capitalInicial], ['a', x.aportacion], ['fa', x.frecuenciaAportacion],
      ['ma', x.momentoAportacion === 'inicio' ? 'i' : 'f'], ['t', x.tasaAnual], ['cap', x.capitalizacion],
      ['p', x.plazo], ['u', x.unidadPlazo]];
    if (x.inflacion !== null) pares.push(['inf', x.inflacion]);
    if (x.impuesto !== null) pares.push(['imp', x.impuesto]);
    return Comun.aPares(pares);
  }

  /**
   * Fragmento → {escenario, ignorados, ajeno}. Nunca lanza: lo inválido se reemplaza por lo de
   * porDefecto (un escenario válido) y su nombre va en ignorados. ajeno = es un enlace de crédito.
   */
  function deFragmentoCompuesto(texto, porDefecto) {
    var base = esEscenario(porDefecto) ? porDefecto : validarEscenario(escenarioPorDefecto()).escenario;
    var valores = Comun.leerPares(texto);
    if (tiene(valores, 'v') && !tiene(valores, 'c')) return { escenario: base, ignorados: [], ajeno: true };
    if (valores.c !== String(VERSION_FORMATO)) {
      return { escenario: base, ignorados: Object.keys(valores).length ? ['c'] : [], ajeno: false };
    }
    var entrada = aEntrada(base);
    // Los ajustes que no vienen en el enlace están apagados.
    entrada.inflacion = null;
    entrada.impuesto = null;
    Object.keys(CLAVES).forEach(function (c) {
      if (!tiene(valores, c)) return;
      var v = valores[c];
      if (c === 'ma') v = v === 'i' ? 'inicio' : v === 'f' ? 'final' : v;
      entrada[CLAVES[c]] = v;
    });
    var defecto = aEntrada(base);
    var ignorados = [];
    for (var intento = 0; intento < 12; intento++) {
      var r = validarEscenario(entrada);
      if (r.ok) return { escenario: r.escenario, ignorados: ignorados, ajeno: false };
      r.errores.forEach(function (er) {
        entrada[er.campo] = defecto[er.campo];
        if (ignorados.indexOf(er.campo) < 0) ignorados.push(er.campo);
      });
    }
    return { escenario: base, ignorados: ignorados, ajeno: false };
  }

  /** Escenario → texto para localStorage. */
  function aGuardadoCompuesto(e) {
    return JSON.stringify({ c: VERSION_FORMATO, escenario: e });
  }

  /** Texto de localStorage → escenario válido, o null si está roto o es de otra versión. */
  function desdeGuardadoCompuesto(texto) {
    var datos;
    try { datos = JSON.parse(texto); } catch (err) { return null; }
    if (!Comun.esObjeto(datos) || datos.c !== VERSION_FORMATO || !Comun.esObjeto(datos.escenario)) return null;
    var r = validarEscenario(aEntrada(datos.escenario));
    return r.ok ? r.escenario : null;
  }

  return {
    aFragmentoCompuesto: aFragmentoCompuesto,
    deFragmentoCompuesto: deFragmentoCompuesto,
    aGuardadoCompuesto: aGuardadoCompuesto,
    desdeGuardadoCompuesto: desdeGuardadoCompuesto,
    APORTACIONES: APORTACIONES,
    CAPITALIZACIONES: CAPITALIZACIONES,
    validarEscenario: validarEscenario,
    calcularCompuesto: calcularCompuesto,
    fraseCompuesto: fraseCompuesto,
    escenarioPorDefecto: escenarioPorDefecto,
    aEntrada: aEntrada,
  };
});
