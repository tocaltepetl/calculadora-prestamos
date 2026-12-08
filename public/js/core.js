/*
 * Núcleo de cálculo de la calculadora de préstamos.
 * Puro: sin DOM, sin red, sin localStorage y sin leer la fecha actual. Funciona en el navegador
 * (window.CreditoCore) y en Node (module.exports). Contrato:
 * specs/001-calculadora-credito/contracts/core-api.md. Método: docs/metodo.md.
 * Dinero en centavos enteros; tasas en porcentaje; fechas como texto AAAA-MM-DD.
 */
(function (raiz, fabrica) {
  'use strict';
  var modulo = fabrica();
  if (typeof module === 'object' && module.exports) module.exports = modulo;
  else raiz.CreditoCore = modulo;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var PERIODOS_POR_ANIO = { semanal: 52, catorcenal: 26, quincenal: 24, mensual: 12 };
  var DIAS_POR_PERIODO = { semanal: 7, catorcenal: 14, quincenal: 15 };
  var UNIDADES = ['pagos', 'meses', 'anios'];
  var TIPOS_COMISION = ['ninguna', 'porcentaje', 'monto'];
  var MONTO_MIN = 100; // $1.00
  var MONTO_MAX = 100000000000; // $1,000 millones
  var TASA_MAX = 1000;
  var TASA_ALTA = 200;
  var ANIOS_MAX = 40;
  var IVA_POR_DEFECTO = 16;

  var TEXTO_PERIODO = {
    semanal: { plural: 'semanales', singular: 'semanal', cada: 'cada semana' },
    catorcenal: { plural: 'catorcenales', singular: 'catorcenal', cada: 'cada catorce días' },
    quincenal: { plural: 'quincenales', singular: 'quincenal', cada: 'cada quincena' },
    mensual: { plural: 'mensuales', singular: 'mensual', cada: 'cada mes' },
  };

  // ---------- Utilidades ----------

  /** Redondeo medio hacia arriba (lejos de cero) a entero. */
  function redondear(x) {
    var s = x < 0 ? -1 : 1;
    return s * Math.floor(Math.abs(x) + 0.5 + 1e-9);
  }

  function esObjeto(x) {
    return x !== null && typeof x === 'object' && !Array.isArray(x);
  }

  /** Convierte «$76,000.00», «84 %», « 3.5 » o un número en número; NaN si no se puede. */
  function aNumero(valor) {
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

  function diasDelMes(anio, mes) {
    // mes 1..12
    return new Date(Date.UTC(anio, mes, 0)).getUTCDate();
  }

  function partesFecha(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
    return { anio: Number(m[1]), mes: Number(m[2]), dia: Number(m[3]) };
  }

  function aIso(anio, mes, dia) {
    return pad(anio, 4) + '-' + pad(mes, 2) + '-' + pad(dia, 2);
  }

  /** Normaliza «AAAA-MM-DD» o «dd/mm/aaaa» a AAAA-MM-DD; null si no es una fecha válida. */
  function normalizarFecha(valor) {
    if (typeof valor !== 'string') return null;
    var t = valor.trim();
    var anio, mes, dia, m;
    if ((m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t))) {
      anio = Number(m[1]); mes = Number(m[2]); dia = Number(m[3]);
    } else if ((m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(t))) {
      dia = Number(m[1]); mes = Number(m[2]); anio = Number(m[3]);
    } else {
      return null;
    }
    if (mes < 1 || mes > 12 || dia < 1 || dia > diasDelMes(anio, mes)) return null;
    return aIso(anio, mes, dia);
  }

  // ---------- Formato ----------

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
    var p = partesFecha(iso);
    return pad(p.dia, 2) + '/' + pad(p.mes, 2) + '/' + p.anio;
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

  // ---------- Plazo y fechas ----------

  /** Número de pagos para un plazo; exacto = la conversión no tuvo redondeo (research.md R6). */
  function numeroPagos(plazo, unidadPlazo, periodicidad) {
    var m = PERIODOS_POR_ANIO[periodicidad];
    var x;
    if (unidadPlazo === 'pagos') x = plazo;
    else if (unidadPlazo === 'meses') x = (plazo * m) / 12;
    else x = plazo * m;
    var n = redondear(x);
    return { n: n, exacto: Math.abs(x - n) < 1e-9 };
  }

  /** Fechas de los n pagos (research.md R5). */
  function fechasDePago(fechaDisposicion, periodicidad, n) {
    var p = partesFecha(fechaDisposicion);
    var fechas = [];
    var dias = DIAS_POR_PERIODO[periodicidad];
    var k;
    if (dias) {
      var base = Date.UTC(p.anio, p.mes - 1, p.dia);
      for (k = 1; k <= n; k++) {
        var d = new Date(base + k * dias * 86400000);
        fechas.push(aIso(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()));
      }
    } else {
      for (k = 1; k <= n; k++) {
        var total = p.mes - 1 + k;
        var anio = p.anio + Math.floor(total / 12);
        var mes = (total % 12) + 1;
        fechas.push(aIso(anio, mes, Math.min(p.dia, diasDelMes(anio, mes))));
      }
    }
    return fechas;
  }

  // ---------- Validación ----------

  /**
   * Valida y normaliza lo que escribe la persona (data-model.md, Simulacion).
   * Nunca lanza: devuelve {ok: true, simulacion} o {ok: false, errores: [{campo, mensaje}]}.
   */
  function validar(entrada) {
    var e = esObjeto(entrada) ? entrada : {};
    var errores = [];
    function error(campo, mensaje) { errores.push({ campo: campo, mensaje: mensaje }); }

    var montoPesos = aNumero(e.monto);
    var monto = isNaN(montoPesos) ? NaN : redondear(montoPesos * 100);
    if (isNaN(monto)) error('monto', 'Escribe el monto del crédito, por ejemplo 76,000.');
    else if (monto < MONTO_MIN) error('monto', 'El monto debe ser de al menos $1.00.');
    else if (monto > MONTO_MAX) error('monto', 'El monto no puede pasar de $1,000,000,000.00.');

    var tasaAnual = aNumero(e.tasaAnual);
    if (isNaN(tasaAnual)) error('tasaAnual', 'Escribe la tasa de interés anual, por ejemplo 84.');
    else if (tasaAnual < 0 || tasaAnual > TASA_MAX) error('tasaAnual', 'La tasa anual debe estar entre 0 % y 1,000 %.');

    var periodicidad = e.periodicidad;
    var periodicidadOk = typeof periodicidad === 'string' && Object.prototype.hasOwnProperty.call(PERIODOS_POR_ANIO, periodicidad);
    if (!periodicidadOk) error('periodicidad', 'Elige la forma de pago: semanal, catorcenal, quincenal o mensual.');

    var unidadPlazo = e.unidadPlazo;
    var unidadOk = UNIDADES.indexOf(unidadPlazo) >= 0;
    if (!unidadOk) error('unidadPlazo', 'Elige si el plazo es en pagos, meses o años.');

    var plazo = aNumero(e.plazo);
    var pagos = null;
    if (isNaN(plazo) || plazo <= 0) {
      error('plazo', 'Escribe un plazo mayor que 0.');
    } else if (decimales(plazo) > 1) {
      error('plazo', 'Escribe el plazo con un decimal como máximo.');
    } else if (unidadOk && unidadPlazo === 'pagos' && !Number.isInteger(plazo)) {
      error('plazo', 'El número de pagos debe ser entero.');
    } else if (unidadOk && periodicidadOk) {
      pagos = numeroPagos(plazo, unidadPlazo, periodicidad);
      var maximo = ANIOS_MAX * PERIODOS_POR_ANIO[periodicidad];
      if (pagos.n < 1) {
        error('plazo', 'El plazo es menor que un pago ' + TEXTO_PERIODO[periodicidad].singular + '.');
        pagos = null;
      } else if (pagos.n > maximo) {
        error('plazo', 'El plazo máximo es de 40 años (' + formatoNumero(maximo) + ' pagos ' + TEXTO_PERIODO[periodicidad].plural + ').');
        pagos = null;
      }
    }

    var fechaDisposicion = normalizarFecha(e.fechaDisposicion);
    if (!fechaDisposicion || fechaDisposicion < '1990-01-01' || fechaDisposicion > '2100-12-31') {
      error('fechaDisposicion', 'Escribe una fecha válida entre 1990 y 2100.');
      fechaDisposicion = null;
    }

    if (!isNaN(monto) && pagos && monto >= MONTO_MIN && monto / pagos.n < 1) {
      error('monto', 'El monto es muy chico para tantos pagos: cada pago sería de menos de un centavo.');
    }

    // Ajustes opcionales (historia 4).
    var ivaE = esObjeto(e.iva) ? e.iva : {};
    var iva = { activo: ivaE.activo === true, tasa: IVA_POR_DEFECTO };
    if (iva.activo) {
      var tasaIva = ivaE.tasa === undefined || ivaE.tasa === '' ? IVA_POR_DEFECTO : aNumero(ivaE.tasa);
      if (isNaN(tasaIva) || tasaIva < 0 || tasaIva > 100) error('iva.tasa', 'La tasa de IVA debe estar entre 0 % y 100 %.');
      else iva.tasa = tasaIva;
    }

    var comE = esObjeto(e.comision) ? e.comision : {};
    var comision = { tipo: 'ninguna', valor: 0 };
    var tipo = comE.tipo === undefined ? 'ninguna' : comE.tipo;
    if (TIPOS_COMISION.indexOf(tipo) < 0) {
      error('comision.tipo', 'Elige el tipo de comisión: ninguna, porcentaje o cantidad fija.');
    } else if (tipo === 'porcentaje') {
      var pct = aNumero(comE.valor);
      if (isNaN(pct) || pct < 0 || pct > 100) error('comision.valor', 'La comisión debe estar entre 0 % y 100 % del monto.');
      else comision = { tipo: 'porcentaje', valor: pct };
    } else if (tipo === 'monto') {
      var comPesos = aNumero(comE.valor);
      var comCent = isNaN(comPesos) ? NaN : redondear(comPesos * 100);
      if (isNaN(comCent) || comCent < 0) error('comision.valor', 'Escribe la comisión en pesos, por ejemplo 1,500.');
      else if (!isNaN(monto) && comCent > monto) error('comision.valor', 'La comisión no puede ser mayor que el monto del crédito.');
      else comision = { tipo: 'monto', valor: comCent };
    }

    if (errores.length) return { ok: false, errores: errores };
    return {
      ok: true,
      simulacion: {
        monto: monto,
        tasaAnual: tasaAnual,
        periodicidad: periodicidad,
        plazo: plazo,
        unidadPlazo: unidadPlazo,
        fechaDisposicion: fechaDisposicion,
        iva: iva,
        comision: comision,
      },
    };
  }

  /** Simulación → valores de texto para el formulario (inversa de validar). */
  function aFormulario(sim) {
    return {
      monto: aTextoPesos(sim.monto),
      tasaAnual: String(sim.tasaAnual),
      periodicidad: sim.periodicidad,
      plazo: String(sim.plazo),
      unidadPlazo: sim.unidadPlazo,
      fechaDisposicion: sim.fechaDisposicion,
      iva: { activo: sim.iva.activo, tasa: String(sim.iva.tasa) },
      comision: {
        tipo: sim.comision.tipo,
        valor: sim.comision.tipo === 'monto' ? aTextoPesos(sim.comision.valor)
          : sim.comision.tipo === 'porcentaje' ? String(sim.comision.valor) : '',
      },
    };
  }

  /** Valores de ejemplo; la fecha la da quien llama (el núcleo no lee la fecha actual). */
  function valoresPorDefecto(hoy) {
    return {
      monto: 7600000,
      tasaAnual: 84,
      periodicidad: 'mensual',
      plazo: 2,
      unidadPlazo: 'anios',
      fechaDisposicion: normalizarFecha(hoy || '') || '2026-01-01',
      iva: { activo: false, tasa: IVA_POR_DEFECTO },
      comision: { tipo: 'ninguna', valor: 0 },
    };
  }

  function esSimulacion(s) {
    return esObjeto(s) && Number.isInteger(s.monto) && s.monto >= MONTO_MIN &&
      typeof s.tasaAnual === 'number' && s.tasaAnual >= 0 &&
      Object.prototype.hasOwnProperty.call(PERIODOS_POR_ANIO, s.periodicidad) &&
      typeof s.plazo === 'number' && UNIDADES.indexOf(s.unidadPlazo) >= 0 &&
      typeof s.fechaDisposicion === 'string' && normalizarFecha(s.fechaDisposicion) === s.fechaDisposicion &&
      esObjeto(s.iva) && typeof s.iva.activo === 'boolean' && typeof s.iva.tasa === 'number' &&
      esObjeto(s.comision) && TIPOS_COMISION.indexOf(s.comision.tipo) >= 0 && typeof s.comision.valor === 'number';
  }

  // ---------- Cálculo ----------

  /** Tabla de amortización y resumen (research.md R2–R4; data-model.md, Resultado). */
  function calcular(sim) {
    if (!esSimulacion(sim)) throw new TypeError('calcular espera una simulación devuelta por validar');

    var m = PERIODOS_POR_ANIO[sim.periodicidad];
    var r = sim.tasaAnual / 100 / m;
    var tasaIva = sim.iva.activo ? sim.iva.tasa / 100 : 0;
    var rIva = r * (1 + tasaIva);
    var np = numeroPagos(sim.plazo, sim.unidadPlazo, sim.periodicidad);
    var n = np.n;
    var monto = sim.monto;

    var pagoExacto = rIva === 0 ? monto / n : (monto * rIva) / (1 - Math.pow(1 + rIva, -n));
    var fechas = fechasDePago(sim.fechaDisposicion, sim.periodicidad, n);

    // Con pagos en centavos el saldo casi nunca termina en 0 exacto: el último pago absorbe la
    // diferencia. Entre redondear el pago hacia abajo o hacia arriba se elige el que deja el
    // ajuste final más chico (docs/metodo.md).
    function tabla(pago) {
      var periodos = [];
      var saldo = monto;
      var acumulado = 0;
      for (var k = 1; k <= n; k++) {
        var interes = redondear(saldo * r);
        var iva = redondear(interes * tasaIva);
        var capital = pago - interes - iva;
        if (capital < 0) capital = 0;
        if (k === n || capital > saldo) capital = saldo;
        saldo -= capital;
        acumulado += interes + iva;
        periodos.push({
          numero: k, fecha: fechas[k - 1], pago: interes + iva + capital, interes: interes, iva: iva,
          capital: capital, saldo: saldo, interesAcumulado: acumulado,
        });
      }
      return periodos;
    }
    // Se descarta un redondeo que liquide el crédito antes del último pago (dejaría pagos de $0).
    function liquidaAntes(t) {
      for (var i = 0; i < t.length - 1; i++) if (t[i].saldo === 0) return true;
      return false;
    }
    var abajo = Math.max(1, Math.floor(pagoExacto + 1e-9));
    var arriba = Math.max(1, Math.ceil(pagoExacto - 1e-9));
    var candidatos = [[abajo, tabla(abajo)]];
    if (arriba !== abajo) candidatos.push([arriba, tabla(arriba)]);
    var validos = candidatos.filter(function (c) { return !liquidaAntes(c[1]); });
    if (!validos.length) validos = [candidatos[0]];
    validos.sort(function (a, b) {
      return Math.abs(a[1][n - 1].pago - a[0]) - Math.abs(b[1][n - 1].pago - b[0]);
    });
    var pago = validos[0][0];
    var periodos = validos[0][1];
    var intereses = 0;
    var ivaIntereses = 0;
    var totalPagado = 0;
    periodos.forEach(function (x) {
      intereses += x.interes;
      ivaIntereses += x.iva;
      totalPagado += x.pago;
    });

    var comision = 0;
    if (sim.comision.tipo === 'porcentaje') comision = redondear((monto * sim.comision.valor) / 100);
    else if (sim.comision.tipo === 'monto') comision = sim.comision.valor;
    var ivaComision = redondear(comision * tasaIva);

    var pagoSinRedondeo = r === 0 ? monto / n : (monto * r) / (1 - Math.pow(1 + r, -n));
    var costoSinRedondeo = r === 0 ? 0 : (pagoSinRedondeo * n - monto) / 100;

    var t = TEXTO_PERIODO[sim.periodicidad];
    var supuestos = [
      'Tasa de interés anual nominal fija de ' + formatoNumero(sim.tasaAnual) + ' %, dividida entre ' + m +
        ' periodos al año (' + formatoNumero(r * 100) + ' % por periodo).',
      'Pagos fijos (amortización francesa), redondeados a centavos; el último pago se ajusta por los centavos.',
      'Los intereses se calculan por periodos iguales, no por días naturales.',
      sim.iva.activo
        ? 'IVA de ' + formatoNumero(sim.iva.tasa) + ' % sobre los intereses, incluido en el pago fijo.'
        : 'Sin IVA sobre los intereses.',
      comision
        ? 'Comisión por apertura de ' + (sim.comision.tipo === 'porcentaje' ? formatoNumero(sim.comision.valor) + ' % del monto (' + formatoPesos(comision) + ')' : formatoPesos(comision)) +
          ', pagada al recibir el crédito' + (ivaComision ? ', más ' + formatoPesos(ivaComision) + ' de IVA.' : '.')
        : 'Sin comisión por apertura.',
    ];
    var avisos = [];
    if (sim.tasaAnual >= TASA_ALTA) {
      avisos.push('La tasa de ' + formatoNumero(sim.tasaAnual) + ' % anual es inusualmente alta. Revisa que sea anual y no mensual.');
    }
    if (!np.exacto) {
      avisos.push('El plazo no da un número entero de pagos; se usaron ' + formatoNumero(n) + ' pagos ' + t.plural + '.');
    }
    var ultimo = periodos[n - 1].pago;
    if (n > 1 && Math.abs(ultimo - pago) > pago / 100) {
      avisos.push('El último pago (' + formatoPesos(ultimo) + ') es distinto de los demás: en un plazo tan largo, ' +
        'el redondeo del pago a centavos se acumula y el último pago lo ajusta.');
    }

    return {
      pago: pago,
      ultimoPago: periodos[n - 1].pago,
      numeroPagos: n,
      numeroPagosExacto: np.exacto,
      totalPagado: totalPagado,
      intereses: intereses,
      ivaIntereses: ivaIntereses,
      comision: comision,
      ivaComision: ivaComision,
      costoTotal: intereses + ivaIntereses + comision + ivaComision,
      costoSinRedondeo: costoSinRedondeo,
      fechaUltimoPago: periodos[n - 1].fecha,
      supuestos: supuestos,
      avisos: avisos,
      periodos: periodos,
    };
  }

  /** Frase en lenguaje claro (contracts/core-api.md). */
  function frase(res, sim) {
    var t = TEXTO_PERIODO[sim.periodicidad];
    var texto = 'Si el ' + formatoFecha(sim.fechaDisposicion) + ' pides un crédito de ' + formatoPesos(sim.monto) +
      ' a ' + formatoNumero(res.numeroPagos) + ' ' + (res.numeroPagos === 1 ? 'pago ' + t.singular : 'pagos ' + t.plural) +
      ' con una tasa de interés anual de ' + formatoNumero(sim.tasaAnual) + ' %, pagarás ' + formatoPesos(res.pago) +
      ' ' + (res.numeroPagos === 1 ? 'en un solo pago' : t.cada) + ' y ' + formatoPesos(res.intereses) + ' de intereses';
    if (!res.ivaIntereses && !res.comision) {
      return texto + ': en total ' + formatoPesos(res.totalPagado) + '.';
    }
    if (res.ivaIntereses) texto += ', ' + formatoPesos(res.ivaIntereses) + ' de IVA sobre los intereses';
    if (res.comision) {
      texto += ', ' + formatoPesos(res.comision) + ' de comisión por apertura';
      if (res.ivaComision) texto += ' más ' + formatoPesos(res.ivaComision) + ' de IVA';
    }
    return texto + '. El crédito te cuesta ' + formatoPesos(res.costoTotal) + ' además de lo que te prestaron; en total pagarás ' +
      formatoPesos(res.totalPagado + res.comision + res.ivaComision) + '.';
  }

  // ---------- Enlace y guardado (contracts/enlace-y-guardado.md) ----------

  var VERSION_FORMATO = 1;

  /** Simulación → fragmento de URL (sin «#»). */
  function aFragmento(sim) {
    var partes = [
      'v=' + VERSION_FORMATO,
      'm=' + aTextoPesos(sim.monto),
      't=' + sim.tasaAnual,
      'f=' + sim.periodicidad,
      'p=' + sim.plazo,
      'u=' + sim.unidadPlazo,
      'd=' + sim.fechaDisposicion,
    ];
    if (sim.iva.activo) partes.push('iva=' + sim.iva.tasa);
    if (sim.comision.tipo === 'porcentaje') partes.push('com=p' + sim.comision.valor);
    else if (sim.comision.tipo === 'monto') partes.push('com=m' + aTextoPesos(sim.comision.valor));
    return partes.map(function (p) {
      var i = p.indexOf('=');
      return p.slice(0, i) + '=' + encodeURIComponent(p.slice(i + 1));
    }).join('&');
  }

  var CLAVES = { m: 'monto', t: 'tasaAnual', f: 'periodicidad', p: 'plazo', u: 'unidadPlazo', d: 'fechaDisposicion', iva: 'iva', com: 'comision' };

  /**
   * Fragmento → {simulacion, ignorados}. Nunca lanza: lo inválido se reemplaza por el valor de
   * porDefecto (una simulación) y su nombre va en ignorados.
   */
  function deFragmento(texto, porDefecto) {
    var base = esSimulacion(porDefecto) ? porDefecto : valoresPorDefecto();
    var entrada = aFormulario(base);
    var ignorados = [];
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
    if (valores.v !== String(VERSION_FORMATO)) {
      return { simulacion: base, ignorados: Object.keys(valores).length ? ['v'] : [] };
    }
    Object.keys(CLAVES).forEach(function (c) {
      if (!Object.prototype.hasOwnProperty.call(valores, c)) return;
      var v = valores[c];
      if (c === 'iva') entrada.iva = { activo: true, tasa: v };
      else if (c === 'com') {
        var tipo = v.charAt(0) === 'p' ? 'porcentaje' : v.charAt(0) === 'm' ? 'monto' : 'invalido';
        entrada.comision = { tipo: tipo, valor: v.slice(1) };
      } else entrada[CLAVES[c]] = v;
    });
    var defecto = aFormulario(base);
    for (var intento = 0; intento < 12; intento++) {
      var r = validar(entrada);
      if (r.ok) return { simulacion: r.simulacion, ignorados: ignorados };
      r.errores.forEach(function (e) {
        var campo = e.campo.split('.')[0];
        entrada[campo] = defecto[campo];
        if (ignorados.indexOf(campo) < 0) ignorados.push(campo);
      });
    }
    return { simulacion: base, ignorados: ignorados };
  }

  /** Texto de localStorage → simulación válida, o null si está roto o es de otra versión. */
  function desdeGuardado(texto) {
    var datos;
    try { datos = JSON.parse(texto); } catch (err) { return null; }
    if (!esObjeto(datos) || datos.v !== VERSION_FORMATO || !esObjeto(datos.simulacion)) return null;
    var s = datos.simulacion;
    if (!esSimulacion(s)) return null;
    var r = validar(aFormulario(s));
    return r.ok ? r.simulacion : null;
  }

  /** Simulación → texto para localStorage. */
  function aGuardado(sim) {
    return JSON.stringify({ v: VERSION_FORMATO, simulacion: sim });
  }

  return {
    PERIODOS_POR_ANIO: PERIODOS_POR_ANIO,
    validar: validar,
    calcular: calcular,
    numeroPagos: numeroPagos,
    fechasDePago: fechasDePago,
    formatoPesos: formatoPesos,
    formatoFecha: formatoFecha,
    formatoNumero: formatoNumero,
    frase: frase,
    aFormulario: aFormulario,
    valoresPorDefecto: valoresPorDefecto,
    aFragmento: aFragmento,
    deFragmento: deFragmento,
    desdeGuardado: desdeGuardado,
    aGuardado: aGuardado,
    redondear: redondear,
  };
});
