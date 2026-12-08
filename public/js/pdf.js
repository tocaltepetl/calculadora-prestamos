/*
 * Generador de PDF propio y mínimo, sin dependencias (research.md R9; contracts/pdf.md).
 * PDF 1.4 sin compresión, fuentes estándar Helvetica y Helvetica-Bold con WinAnsiEncoding,
 * tamaño carta. Puro y determinista: no lee la fecha ni toca el DOM. Funciona en el navegador
 * (window.CreditoPdf) y en Node (module.exports).
 */
(function (raiz, fabrica) {
  'use strict';
  var modulo = fabrica(raiz);
  if (typeof module === 'object' && module.exports) module.exports = modulo;
  else raiz.CreditoPdf = modulo;
})(typeof self !== 'undefined' ? self : this, function (raiz) {
  'use strict';

  var enNode = typeof module === 'object' && module.exports;
  var Comun = enNode ? require('./comun.js') : raiz.CalculoComun;
  // core.js (crédito) se carga solo cuando se necesita: la página de interés compuesto no lo usa.
  function Core() { return enNode ? require('./core.js') : raiz.CreditoCore; }
  function Compuesto() { return enNode ? require('./compuesto.js') : raiz.CalculoCompuesto; }

  var ANCHO = 612;
  var ALTO = 792;
  var MARGEN = 40;
  var SITIO = 'calculadoras.tocaltepetl.org';

  // Anchos de Helvetica (1/1000 del tamaño) para ASCII 32–126.
  var ANCHOS_ASCII = [
    278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278,
    556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556,
    1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778,
    667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556,
    333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556,
    556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584,
  ];
  // Caracteres de WinAnsi fuera de Latin-1 que sí usamos, con su byte.
  var WINANSI_EXTRA = {
    '–': 0x96, '—': 0x97, '‘': 0x91, '’': 0x92, '“': 0x93,
    '”': 0x94, '•': 0x95, '…': 0x85, '€': 0x80,
  };
  var REEMPLAZOS = { '−': '-', ' ': ' ', ' ': ' ', ' ': ' ' };

  /** Texto → cadena de bytes WinAnsi (un carácter = un byte). Lo que no cabe se aproxima. */
  function aWinAnsi(texto) {
    var salida = '';
    var t = String(texto);
    for (var i = 0; i < t.length; i++) {
      var c = t.charAt(i);
      var cp = t.codePointAt(i);
      if (cp > 0xffff) i++; // par sustituto (emoji, etc.)
      if (REEMPLAZOS[c]) c = REEMPLAZOS[c];
      var code = c.charCodeAt(0);
      if (cp <= 0xffff && ((code >= 32 && code <= 126) || (code >= 0xa0 && code <= 0xff))) salida += c;
      else if (cp <= 0xffff && WINANSI_EXTRA[c]) salida += String.fromCharCode(WINANSI_EXTRA[c]);
      else {
        var base = cp <= 0xffff ? c.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : '';
        salida += base && base.charCodeAt(0) < 127 && base.charCodeAt(0) >= 32 ? base : '?';
      }
    }
    return salida;
  }

  function anchoCaracter(byte) {
    if (byte >= 32 && byte <= 126) return ANCHOS_ASCII[byte - 32];
    var ch = String.fromCharCode(byte);
    var especiales = { '\xbf': 611, '\xa1': 333, '\xb0': 400, '\xab': 556, '\xbb': 556, '\xb7': 278, '\x96': 556, '\x97': 1000, '\x95': 350, '\x85': 1000, '\x93': 333, '\x94': 333, '\x91': 222, '\x92': 222 };
    if (especiales[ch]) return especiales[ch];
    var base = ch.normalize('NFD').charAt(0);
    var b = base.charCodeAt(0);
    if (b >= 32 && b <= 126) return ANCHOS_ASCII[b - 32] || 556;
    return 556;
  }

  /** Ancho en puntos de un texto ya en WinAnsi. */
  function medir(texto, tam, negrita) {
    var total = 0;
    for (var i = 0; i < texto.length; i++) total += anchoCaracter(texto.charCodeAt(i));
    return (total * tam * (negrita ? 1.06 : 1)) / 1000;
  }

  function escaparPdf(t) {
    return t.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
  }

  function n2(v) {
    return String(Math.round(v * 100) / 100);
  }

  /** Divide un texto en líneas que caben en «ancho» puntos (devuelve texto sin convertir). */
  function envolver(texto, tam, ancho, negrita) {
    var palabras = String(texto).split(' ');
    var lineas = [];
    var actual = '';
    palabras.forEach(function (p) {
      var prueba = actual ? actual + ' ' + p : p;
      if (medir(aWinAnsi(prueba), tam, negrita) <= ancho || !actual) actual = prueba;
      else {
        lineas.push(actual);
        actual = p;
      }
    });
    if (actual) lineas.push(actual);
    return lineas;
  }

  // ---------- Lienzo por página ----------

  function Pagina() {
    this.ops = [];
  }
  Pagina.prototype.texto = function (x, y, t, tam, opciones) {
    var o = opciones || {};
    var w = aWinAnsi(t);
    var px = x;
    if (o.alinear === 'derecha') px = x - medir(w, tam, o.negrita);
    else if (o.alinear === 'centro') px = x - medir(w, tam, o.negrita) / 2;
    var gris = o.gris === undefined ? 0 : o.gris;
    this.ops.push('BT /' + (o.negrita ? 'F2' : 'F1') + ' ' + n2(tam) + ' Tf ' + n2(gris) + ' g ' + n2(px) + ' ' + n2(y) +
      ' Td (' + escaparPdf(w) + ') Tj ET');
  };
  Pagina.prototype.linea = function (xa, ya, xb, yb, grosor, gris, guiones) {
    this.ops.push('q ' + n2(grosor || 0.5) + ' w ' + n2(gris === undefined ? 0 : gris) + ' G ' + (guiones ? '[' + guiones + '] 0 d ' : '') +
      n2(xa) + ' ' + n2(ya) + ' m ' + n2(xb) + ' ' + n2(yb) + ' l S Q');
  };
  Pagina.prototype.rect = function (x, y, w, h, gris) {
    this.ops.push('q ' + n2(gris) + ' g ' + n2(x) + ' ' + n2(y) + ' ' + n2(w) + ' ' + n2(h) + ' re f Q');
  };
  Pagina.prototype.trazo = function (puntos, opciones) {
    var o = opciones || {};
    if (!puntos.length) return;
    var d = puntos.map(function (p, i) { return n2(p[0]) + ' ' + n2(p[1]) + (i ? ' l' : ' m'); }).join(' ');
    if (o.relleno !== undefined) this.ops.push('q ' + n2(o.relleno) + ' g ' + d + ' h f Q');
    else {
      this.ops.push('q ' + n2(o.grosor || 1) + ' w ' + n2(o.gris || 0) + ' G ' + (o.guiones ? '[' + o.guiones + '] 0 d ' : '') +
        '1 j ' + d + ' S Q');
    }
  };

  // ---------- Armado del documento ----------

  function nombrePeriodicidad(p) {
    return { semanal: 'Semanal', catorcenal: 'Catorcenal', quincenal: 'Quincenal', mensual: 'Mensual' }[p];
  }
  function nombreUnidad(sim) {
    var u = { pagos: ['pago', 'pagos'], meses: ['mes', 'meses'], anios: ['año', 'años'] }[sim.unidadPlazo];
    return Comun.formatoNumero(sim.plazo) + ' ' + (sim.plazo === 1 ? u[0] : u[1]);
  }

  function dibujarGrafica(pag, g, caja, opciones) {
    var x0 = caja.x + 52, x1 = caja.x + caja.w - (g.ejeY2 && g.ejeY2.length ? 52 : 8);
    var y0 = caja.y + 16, y1 = caja.y + caja.h - 18;
    function X(x) { return x0 + x * (x1 - x0); }
    function Y(y) { return y0 + y * (y1 - y0); }
    pag.texto(caja.x, caja.y + caja.h - 8, opciones.titulo, 10, { negrita: true });
    g.ejeY.forEach(function (m) {
      pag.linea(x0, Y(m.y), x1, Y(m.y), 0.3, 0.8);
      pag.texto(x0 - 4, Y(m.y) - 3, m.etiqueta, 7, { alinear: 'derecha', gris: 0.3 });
    });
    (g.ejeY2 || []).forEach(function (m) {
      pag.texto(x1 + 4, Y(m.y) - 3, m.etiqueta, 7, { gris: 0.3 });
    });
    g.ejeX.forEach(function (m) {
      pag.texto(X(m.x), y0 - 11, m.etiqueta, 7, { alinear: 'centro', gris: 0.3 });
    });
    var s = {};
    g.series.forEach(function (serie) { s[serie.nombre] = serie.puntos; });
    function pts(lista) { return lista.map(function (p) { return [X(p.x), Y(p.y)]; }); }
    if (s.saldo) {
      var area = pts(s.saldo);
      area.push([X(s.saldo[s.saldo.length - 1].x), y0], [X(s.saldo[0].x), y0]);
      pag.trazo(area, { relleno: 0.85 });
      pag.trazo(pts(s.saldo), { grosor: 1.2 });
    }
    if (s.interes && s.capital) {
      var cap = pts(s.capital).concat(pts(s.interes).reverse());
      pag.trazo(cap, { relleno: 0.82 });
      var int = pts(s.interes);
      int.push([X(s.interes[s.interes.length - 1].x), y0], [X(s.interes[0].x), y0]);
      pag.trazo(int, { relleno: 0.35 });
    }
    if (s.acumulado) pag.trazo(pts(s.acumulado), { grosor: 1.2, guiones: '3 2' });
    if (s.total && s.aportado) {
      var ganado = pts(s.total).concat(pts(s.aportado).reverse());
      pag.trazo(ganado, { relleno: 0.82 });
      var ap = pts(s.aportado);
      ap.push([X(s.aportado[s.aportado.length - 1].x), y0], [X(s.aportado[0].x), y0]);
      pag.trazo(ap, { relleno: 0.45 });
      pag.trazo(pts(s.total), { grosor: 1.2 });
    }
    if (s.real) pag.trazo(pts(s.real), { grosor: 1.2, guiones: '3 2' });
    pag.linea(x0, y0, x1, y0, 0.6, 0);
    // Leyenda.
    var lx = caja.x + 52;
    var ly = caja.y - 10;
    (opciones.leyenda || []).forEach(function (l) {
      if (l.guiones) pag.linea(lx, ly + 3, lx + 14, ly + 3, 1.2, 0, l.guiones);
      else pag.rect(lx, ly, 14, 7, l.gris);
      pag.texto(lx + 18, ly, l.texto, 7.5);
      lx += 30 + medir(aWinAnsi(l.texto), 7.5);
    });
  }

  // ---------- Documento: páginas, texto, gráficas y tablas (compartido) ----------

  /**
   * Constructor de documento reutilizable por las calculadoras. Lleva la posición vertical y
   * pasa de página cuando no cabe lo siguiente.
   */
  function crearDocumento() {
    var d = { paginas: [], pag: null, y: 0, ancho: ANCHO - 2 * MARGEN };
    d.nuevaPagina = function () {
      d.pag = new Pagina();
      d.paginas.push(d.pag);
      d.y = ALTO - MARGEN;
    };
    d.espacio = function (h) {
      if (d.y - h < MARGEN + 20) d.nuevaPagina();
    };
    d.parrafo = function (texto, tam, opc) {
      envolver(texto, tam, d.ancho, opc && opc.negrita).forEach(function (l) {
        d.espacio(tam + 3);
        d.y -= tam + 3;
        d.pag.texto(MARGEN, d.y, l, tam, opc);
      });
    };
    d.titulo = function (texto) {
      d.espacio(30);
      d.y -= 18;
      d.pag.texto(MARGEN, d.y, texto, 12, { negrita: true });
      d.y -= 4;
      d.pag.linea(MARGEN, d.y, ANCHO - MARGEN, d.y, 0.5, 0.6);
    };
    d.pares = function (lista) {
      lista.forEach(function (par) {
        d.espacio(13);
        d.y -= 13;
        d.pag.texto(MARGEN, d.y, par[0], 9, { gris: 0.25 });
        d.pag.texto(MARGEN + 200, d.y, par[1], 9, { negrita: !!par[2] });
      });
    };
    d.encabezado = function (titulo, subtitulo) {
      d.nuevaPagina();
      d.y -= 16;
      d.pag.texto(MARGEN, d.y, titulo, 18, { negrita: true });
      d.y -= 14;
      d.pag.texto(MARGEN, d.y, subtitulo, 8.5, { gris: 0.35 });
    };
    /** Gráfica de alto «alto»; «baja» es cuánto se mueve y antes de dibujarla. */
    d.grafica = function (geometria, alto, baja, opciones) {
      d.espacio(alto + 34);
      d.y -= alto + baja;
      dibujarGrafica(d.pag, geometria, { x: MARGEN, y: d.y, w: d.ancho, h: alto }, opciones);
    };
    /**
     * Tabla paginada con encabezado repetido. columnas: [[nombre, x, izquierda?]]; filas: listas
     * de textos. Las columnas sin «izquierda» se alinean a la derecha en x.
     */
    d.tabla = function (titulo, columnas, filas) {
      function cabeza() {
        d.y -= 14;
        columnas.forEach(function (c) {
          d.pag.texto(MARGEN + c[1], d.y, c[0], 8.5, { negrita: true, alinear: c[2] ? undefined : 'derecha' });
        });
        d.y -= 4;
        d.pag.linea(MARGEN, d.y, ANCHO - MARGEN, d.y, 0.5, 0.4);
      }
      d.y -= 12;
      d.titulo(titulo);
      cabeza();
      filas.forEach(function (fila) {
        if (d.y - 11 < MARGEN + 20) {
          d.nuevaPagina();
          cabeza();
        }
        d.y -= 11;
        fila.forEach(function (v, i) {
          d.pag.texto(MARGEN + columnas[i][1], d.y, v, 8, { alinear: columnas[i][2] ? undefined : 'derecha' });
        });
      });
    };
    /** Pie con «Página X de Y» y el sitio; luego los bytes del PDF. */
    d.terminar = function (tituloDocumento) {
      d.paginas.forEach(function (p, i) {
        p.texto(ANCHO / 2, MARGEN - 14, 'Página ' + (i + 1) + ' de ' + d.paginas.length, 8, { alinear: 'centro', gris: 0.4 });
        p.texto(ANCHO - MARGEN, MARGEN - 14, SITIO, 7.5, { alinear: 'derecha', gris: 0.5 });
      });
      return serializar(d.paginas, tituloDocumento);
    };
    return d;
  }

  var AVISO_NO_OFICIAL = 'No es oficial ni asesoría financiera; no está afiliado a ningún banco ni dependencia. ';

  // ---------- Crédito ----------

  /**
   * Genera el PDF del crédito. geometrias = {saldo, pagos} (graficas.js); opciones =
   * {fechaElaboracion, version}. Devuelve Uint8Array.
   */
  function generarPdf(sim, res, geometrias, opciones) {
    var o = opciones || {};
    var d = crearDocumento();
    d.encabezado('Costo de tu crédito', 'Elaborado el ' + Comun.formatoFecha(o.fechaElaboracion || sim.fechaDisposicion) +
      ' · Versión ' + (o.version || 'dev') + ' · ' + SITIO);

    d.titulo('Datos capturados');
    var comisionTexto = sim.comision.tipo === 'porcentaje' ? Comun.formatoNumero(sim.comision.valor) + ' % del monto'
      : sim.comision.tipo === 'monto' ? Comun.formatoPesos(sim.comision.valor) : 'Sin comisión';
    d.pares([
      ['Monto del crédito', Comun.formatoPesos(sim.monto)],
      ['Tasa de interés anual', Comun.formatoNumero(sim.tasaAnual) + ' %'],
      ['Forma de pago', nombrePeriodicidad(sim.periodicidad)],
      ['Plazo', nombreUnidad(sim) + ' (' + Comun.formatoNumero(res.numeroPagos) + ' pagos)'],
      ['Fecha de disposición', Comun.formatoFecha(sim.fechaDisposicion)],
      ['IVA sobre intereses', sim.iva.activo ? 'Sí, ' + Comun.formatoNumero(sim.iva.tasa) + ' %' : 'No'],
      ['Comisión por apertura', comisionTexto],
    ]);

    d.titulo('Resumen');
    d.y -= 2;
    d.parrafo(Core().frase(res, sim), 9.5);
    d.y -= 4;
    var cifras = [
      ['Pago por periodo', Comun.formatoPesos(res.pago), true],
    ];
    if (res.ultimoPago !== res.pago) cifras.push(['Último pago', Comun.formatoPesos(res.ultimoPago)]);
    cifras.push(['Total pagado', Comun.formatoPesos(res.totalPagado)]);
    cifras.push(['Intereses (costo financiero)', Comun.formatoPesos(res.intereses)]);
    if (sim.iva.activo) cifras.push(['IVA de intereses', Comun.formatoPesos(res.ivaIntereses)]);
    if (res.comision) {
      cifras.push(['Comisión por apertura', Comun.formatoPesos(res.comision)]);
      if (sim.iva.activo) cifras.push(['IVA de la comisión', Comun.formatoPesos(res.ivaComision)]);
    }
    if (sim.iva.activo || res.comision) cifras.push(['Costo total del crédito', Comun.formatoPesos(res.costoTotal), true]);
    cifras.push(['Fecha del último pago', Comun.formatoFecha(res.fechaUltimoPago)]);
    d.pares(cifras);
    res.avisos.forEach(function (a) { d.y -= 2; d.parrafo('Aviso: ' + a, 8.5, { gris: 0.2 }); });

    var altoG = 150;
    d.grafica(geometrias.saldo, altoG, 18, {
      titulo: 'Saldo restante', leyenda: [{ gris: 0.85, texto: 'Saldo por pagar' }],
    });
    d.grafica(geometrias.pagos, altoG, 34, {
      titulo: 'De cada pago: interés y capital',
      leyenda: [
        { gris: 0.35, texto: sim.iva.activo ? 'Interés + IVA' : 'Interés' },
        { gris: 0.82, texto: 'Capital' },
        { guiones: '3 2', texto: 'Interés acumulado (eje derecho)' },
      ],
    });

    var conIva = sim.iva.activo;
    var cols = conIva
      ? [['No.', 30], ['Fecha', 48, true], ['Pago', 175], ['Interés', 252], ['IVA', 322], ['Capital', 412], ['Saldo', 532]]
      : [['No.', 30], ['Fecha', 100, true], ['Pago', 200], ['Interés', 300], ['Capital', 410], ['Saldo', 532]];
    d.tabla('Tabla de amortización', cols, res.periodos.map(function (p) {
      var valores = [String(p.numero), Comun.formatoFecha(p.fecha), Comun.formatoPesos(p.pago), Comun.formatoPesos(p.interes)];
      if (conIva) valores.push(Comun.formatoPesos(p.iva));
      valores.push(Comun.formatoPesos(p.capital), Comun.formatoPesos(p.saldo));
      return valores;
    }));

    d.titulo('Supuestos');
    res.supuestos.forEach(function (s) { d.parrafo('• ' + s, 8.5); });
    d.y -= 6;
    d.parrafo(AVISO_NO_OFICIAL + 'Valen las condiciones de tu contrato. Método de cálculo: ' + SITIO + ' (Cómo se calcula).', 8.5, { negrita: true });

    return d.terminar('Costo de tu crédito');
  }

  // ---------- Interés compuesto ----------

  var NOMBRE_APORTACION = { semanal: 'Semanal', quincenal: 'Quincenal', mensual: 'Mensual', trimestral: 'Trimestral', semestral: 'Semestral', anual: 'Anual' };
  var NOMBRE_CAPITALIZACION = { diaria: 'Diaria (365 días)', mensual: 'Mensual', trimestral: 'Trimestral', semestral: 'Semestral', anual: 'Anual' };

  /**
   * Genera el PDF de interés compuesto. geometria = geometriaCrecimiento() (graficas.js);
   * opciones = {fechaElaboracion, version, detalle: 'anio' | 'periodo'}. Devuelve Uint8Array.
   */
  function generarPdfCompuesto(e, res, geometria, opciones) {
    var o = opciones || {};
    var F = Comun.formatoPesos;
    var N = Comun.formatoNumero;
    var d = crearDocumento();
    d.encabezado('Tu ahorro con interés compuesto', 'Elaborado el ' + Comun.formatoFecha(o.fechaElaboracion || '2026-01-01') +
      ' · Versión ' + (o.version || 'dev') + ' · ' + SITIO);

    d.titulo('Datos capturados');
    var datos = [
      ['Capital inicial', F(e.capitalInicial)],
      ['Aportación periódica', e.aportacion ? F(e.aportacion) + ' · ' + NOMBRE_APORTACION[e.frecuenciaAportacion] +
        ' · al ' + (e.momentoAportacion === 'inicio' ? 'inicio' : 'final') + ' de cada periodo' : 'Sin aportaciones'],
      ['Tasa de rendimiento anual', N(e.tasaAnual) + ' % nominal'],
      ['Capitalización', NOMBRE_CAPITALIZACION[e.capitalizacion]],
      ['Plazo', N(e.plazo) + (e.unidadPlazo === 'meses' ? ' meses' : ' años')],
    ];
    if (e.inflacion !== null) datos.push(['Inflación anual estimada', N(e.inflacion) + ' %']);
    if (e.impuesto !== null) datos.push(['Impuesto sobre intereses', N(e.impuesto) + ' %']);
    d.pares(datos);

    d.titulo('Resumen');
    d.y -= 2;
    d.parrafo(Compuesto().fraseCompuesto(res, e), 9.5);
    d.y -= 4;
    var cifras = [
      ['Saldo final', F(res.saldoFinal), true],
      ['Lo que pusiste', F(res.totalAportado)],
      ['Lo que ganaste (intereses)', F(res.intereses)],
      ['Tasa efectiva anual', N(res.tasaEfectivaAnual) + ' %'],
    ];
    if (res.saldoReal !== null) cifras.push(['Saldo en pesos de hoy', F(res.saldoReal), true]);
    if (res.saldoNeto !== null) {
      cifras.push(['Intereses después de impuestos', F(res.interesesNetos)]);
      cifras.push(['Saldo después de impuestos', F(res.saldoNeto), true]);
    }
    d.pares(cifras);
    res.avisos.forEach(function (a) { d.y -= 2; d.parrafo('Aviso: ' + a, 8.5, { gris: 0.2 }); });

    var leyenda = [{ gris: 0.45, texto: 'Lo que pusiste' }, { gris: 0.82, texto: 'Lo que ganaste' }];
    if (res.saldoReal !== null) leyenda.push({ guiones: '3 2', texto: 'Saldo en pesos de hoy' });
    d.grafica(geometria, 170, 18, { titulo: 'Cómo crece tu dinero', leyenda: leyenda });

    var porPeriodo = o.detalle === 'periodo';
    var filas = porPeriodo ? res.periodos : res.porAnio;
    d.tabla(porPeriodo ? 'Tabla por periodo' : 'Tabla por año', [
      [porPeriodo ? 'Periodo' : 'Año', 40], ['Aportación', 150], ['Intereses', 250], ['Intereses acumulados', 380], ['Saldo', 532],
    ], filas.map(function (p) {
      return [p.numero === 0 ? 'Inicio' : String(p.numero), F(p.aportacion), F(p.interes), F(p.interesAcumulado), F(p.saldo)];
    }));

    d.titulo('Supuestos');
    [
      'La tasa es anual nominal; cada aportación gana intereses con la tasa equivalente de su periodo desde que se hace.',
      'El cálculo no redondea en pasos intermedios; los intereses de cada renglón son la diferencia de acumulados ya redondeados, por eso la tabla cuadra al centavo.',
      'El impuesto, si lo activaste, se aplica al final sobre los intereses: es una aproximación, no un cálculo fiscal.',
    ].forEach(function (t) { d.parrafo('• ' + t, 8.5); });
    d.y -= 6;
    d.parrafo(AVISO_NO_OFICIAL + 'Los rendimientos reales dependen de cada producto. Método de cálculo: ' + SITIO + ' (Cómo se calcula).', 8.5, { negrita: true });

    return d.terminar('Tu ahorro con interés compuesto');
  }

  /** Objetos PDF → bytes. Objetos: 1 catálogo, 2 páginas, 3–4 fuentes, 5 info, luego página+contenido. */
  function serializar(paginas, tituloDocumento) {
    var objetos = [];
    var idsPaginas = paginas.map(function (_, i) { return 6 + i * 2; });
    objetos[1] = '<< /Type /Catalog /Pages 2 0 R >>';
    objetos[2] = '<< /Type /Pages /Kids [' + idsPaginas.map(function (id) { return id + ' 0 R'; }).join(' ') +
      '] /Count ' + paginas.length + ' >>';
    objetos[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
    objetos[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
    objetos[5] = '<< /Title (' + escaparPdf(aWinAnsi(tituloDocumento)) + ') /Producer (' + SITIO + ') >>';
    paginas.forEach(function (p, i) {
      var idPag = idsPaginas[i];
      var contenido = p.ops.join('\n');
      objetos[idPag] = '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + ANCHO + ' ' + ALTO + '] ' +
        '/Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ' + (idPag + 1) + ' 0 R >>';
      objetos[idPag + 1] = '<< /Length ' + contenido.length + ' >>\nstream\n' + contenido + '\nendstream';
    });

    var salida = '%PDF-1.4\n%\xe2\xe3\xcf\xd3\n';
    var desplazamientos = [];
    for (var id = 1; id < objetos.length; id++) {
      desplazamientos[id] = salida.length;
      salida += id + ' 0 obj\n' + objetos[id] + '\nendobj\n';
    }
    var inicioXref = salida.length;
    salida += 'xref\n0 ' + objetos.length + '\n0000000000 65535 f \n';
    for (var k = 1; k < objetos.length; k++) {
      salida += ('0000000000' + desplazamientos[k]).slice(-10) + ' 00000 n \n';
    }
    salida += 'trailer\n<< /Size ' + objetos.length + ' /Root 1 0 R /Info 5 0 R >>\nstartxref\n' + inicioXref + '\n%%EOF\n';

    var bytes = new Uint8Array(salida.length);
    for (var b = 0; b < salida.length; b++) bytes[b] = salida.charCodeAt(b) & 0xff;
    return bytes;
  }

  return {
    crearDocumento: crearDocumento,
    generarPdf: generarPdf,
    generarPdfCompuesto: generarPdfCompuesto,
    aWinAnsi: aWinAnsi,
    medir: medir,
  };
});
