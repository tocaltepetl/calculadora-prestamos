/*
 * Gráficas de la calculadora: geometría pura (sin DOM) a partir de la tabla de amortización, y
 * dibujo en SVG. La misma geometría la usa el PDF (pdf.js). Funciona en el navegador
 * (window.CreditoGraficas; también la usa interés compuesto) y en Node (module.exports). Ver research.md R8 y data-model.md,
 * Geometria. Además de los campos del modelo, la gráfica de pagos lleva un eje secundario
 * (ejeY2, maximo2) para el interés acumulado.
 */
(function (raiz, fabrica) {
  'use strict';
  var modulo = fabrica();
  if (typeof module === 'object' && module.exports) module.exports = modulo;
  else raiz.CreditoGraficas = modulo;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var MAX_PUNTOS = 360;

  function conMiles(entero) {
    return String(entero).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  /** Etiqueta corta en pesos para un eje: 2000000 centavos → «$20,000»; 5e9 → «$50 M». */
  function etiquetaPesos(centavos) {
    var pesos = centavos / 100;
    if (pesos >= 1000000) {
      var m = Math.round((pesos / 1000000) * 10) / 10;
      return '$' + String(m) + ' M';
    }
    return '$' + conMiles(Math.round(pesos));
  }

  /** Paso «redondo» (1, 2, 2.5 o 5 × 10^k) para unas 4 marcas. */
  function pasoRedondo(maximo, marcas) {
    var bruto = maximo / (marcas || 4);
    var potencia = Math.pow(10, Math.floor(Math.log10(bruto)));
    var opciones = [1, 2, 2.5, 5, 10];
    for (var i = 0; i < opciones.length; i++) {
      if (opciones[i] * potencia >= bruto) return opciones[i] * potencia;
    }
    return 10 * potencia;
  }

  function marcasY(maximo) {
    if (!(maximo > 0)) return [{ y: 0, etiqueta: '$0' }];
    var paso = pasoRedondo(maximo, 4);
    var marcas = [];
    for (var v = 0; v <= maximo + 1e-6; v += paso) {
      marcas.push({ y: v / maximo, etiqueta: etiquetaPesos(v) });
    }
    return marcas;
  }

  /** Marcas del eje X: años si el crédito dura más de dos años, si no números de pago. */
  function marcasX(periodos) {
    var n = periodos.length;
    var primero = Number(periodos[0].fecha.slice(0, 4));
    var ultimo = Number(periodos[n - 1].fecha.slice(0, 4));
    var marcas = [];
    if (ultimo - primero >= 3) {
      var paso = Math.max(1, Math.ceil((ultimo - primero + 1) / 8));
      var anioVisto = {};
      for (var i = 0; i < n; i++) {
        var anio = Number(periodos[i].fecha.slice(0, 4));
        if (!anioVisto[anio] && (anio - primero) % paso === 0) {
          anioVisto[anio] = true;
          var x = periodos[i].numero / n;
          // Sin etiquetas encimadas: la primera se omite si el siguiente año empieza muy cerca.
          if (marcas.length && x - marcas[marcas.length - 1].x < 0.07) marcas.pop();
          marcas.push({ x: x, etiqueta: String(anio) });
        }
      }
      return marcas.slice(0, 9);
    }
    var pasoN = Math.max(1, pasoRedondo(n, 5));
    pasoN = Math.max(1, Math.round(pasoN));
    for (var k = pasoN; k <= n; k += pasoN) marcas.push({ x: k / n, etiqueta: conMiles(k) });
    if (!marcas.length || marcas[marcas.length - 1].x < 1) {
      if (marcas.length && 1 - marcas[marcas.length - 1].x < 0.08) marcas.pop();
      marcas.push({ x: 1, etiqueta: conMiles(n) });
    }
    return marcas;
  }

  /** Índices a dibujar: todos si son pocos; si no, uno cada «paso» más extremos y máximos. */
  function indicesMuestra(total, maximos) {
    var i;
    if (total <= MAX_PUNTOS) {
      var todos = [];
      for (i = 0; i < total; i++) todos.push(i);
      return todos;
    }
    var paso = Math.ceil(total / (MAX_PUNTOS - 4));
    var set = {};
    for (i = 0; i < total; i += paso) set[i] = true;
    set[total - 1] = true;
    (maximos || []).forEach(function (m) { set[m] = true; });
    return Object.keys(set).map(Number).sort(function (a, b) { return a - b; });
  }

  /** Marcas del eje X por años (interés compuesto): n periodos, k por año. */
  function marcasAnios(nPuntos, k, aniosPlazo) {
    var ultimo = nPuntos - 1;
    var marcas = [];
    if (aniosPlazo >= 2) {
      var total = Math.ceil(aniosPlazo - 1e-9);
      var paso = Math.max(1, pasoRedondo(total, 6));
      paso = Math.max(1, Math.round(paso));
      for (var a = paso; a <= total; a += paso) {
        var x = Math.min(1, (a * k) / ultimo);
        marcas.push({ x: x, etiqueta: a + (a === paso ? ' año' + (a === 1 ? '' : 's') : '') });
      }
      if (marcas.length && marcas[marcas.length - 1].x < 1 && 1 - marcas[marcas.length - 1].x > 0.08) {
        marcas.push({ x: 1, etiqueta: formatoAnios(aniosPlazo) });
      }
      return marcas;
    }
    var pasoN = Math.max(1, Math.round(pasoRedondo(ultimo, 5)));
    for (var i = pasoN; i <= ultimo; i += pasoN) marcas.push({ x: i / ultimo, etiqueta: conMiles(i) });
    if (!marcas.length || marcas[marcas.length - 1].x < 1) {
      if (marcas.length && 1 - marcas[marcas.length - 1].x < 0.08) marcas.pop();
      marcas.push({ x: 1, etiqueta: conMiles(ultimo) });
    }
    return marcas;
  }

  function formatoAnios(a) {
    return String(Math.round(a * 100) / 100);
  }

  /**
   * Interés compuesto: saldo total y lo aportado, apilados (lo ganado es la diferencia), y si hay
   * inflación, el saldo en pesos de hoy. resultado = calcularCompuesto(); opciones = {inflacion}.
   */
  function geometriaCrecimiento(res, opciones) {
    var o = opciones || {};
    var periodos = res.periodos;
    var ultimo = periodos.length - 1;
    var k = res.periodosPorAnio;
    var maximo = periodos[ultimo].saldo || 1;
    var indices = indicesMuestra(periodos.length, [0]);
    function x(i) { return ultimo ? i / ultimo : 1; }
    function punto(i, valor) { return { x: x(i), y: Math.max(0, Math.min(1, valor / maximo)), periodo: i }; }
    var series = [
      { nombre: 'aportado', puntos: indices.map(function (i) { return punto(i, periodos[i].aportadoAcumulado); }) },
      { nombre: 'total', puntos: indices.map(function (i) { return punto(i, periodos[i].saldo); }) },
    ];
    if (o.inflacion !== null && o.inflacion !== undefined) {
      series.push({
        nombre: 'real',
        puntos: indices.map(function (i) {
          var anios = Math.min(i / k, res.aniosPlazo);
          return punto(i, periodos[i].saldo / Math.pow(1 + o.inflacion / 100, anios));
        }),
      });
    }
    return {
      series: series,
      ejeY: marcasY(maximo),
      ejeX: marcasAnios(periodos.length, k, res.aniosPlazo),
      maximo: maximo,
    };
  }

  function indiceMaximo(valores) {
    var m = 0;
    for (var i = 1; i < valores.length; i++) if (valores[i] > valores[m]) m = i;
    return m;
  }

  /** Saldo restante: punto 0 (el monto) y uno por periodo. */
  function geometriaSaldo(periodos) {
    var n = periodos.length;
    var monto = periodos[0].saldo + periodos[0].capital;
    var valores = [monto].concat(periodos.map(function (p) { return p.saldo; }));
    var indices = indicesMuestra(n + 1, [0]);
    return {
      series: [{
        nombre: 'saldo',
        puntos: indices.map(function (i) {
          return { x: i / n, y: monto ? valores[i] / monto : 0, periodo: i };
        }),
      }],
      ejeY: marcasY(monto),
      ejeX: marcasX(periodos),
      maximo: monto,
    };
  }

  /** Interés (con IVA) y capital apilados por pago, e interés acumulado en el eje secundario. */
  function geometriaPagos(periodos) {
    var n = periodos.length;
    var pagos = periodos.map(function (p) { return p.pago; });
    var cargos = periodos.map(function (p) { return p.interes + p.iva; });
    var maximo = Math.max.apply(null, pagos) || 1;
    var maximo2 = periodos[n - 1].interesAcumulado || 0;
    var indices = indicesMuestra(n, [indiceMaximo(pagos), indiceMaximo(cargos)]);
    function x(i) { return n === 1 ? 1 : i / (n - 1); }
    return {
      series: [
        { nombre: 'interes', puntos: indices.map(function (i) { return { x: x(i), y: cargos[i] / maximo, periodo: i + 1 }; }) },
        { nombre: 'capital', puntos: indices.map(function (i) { return { x: x(i), y: pagos[i] / maximo, periodo: i + 1 }; }) },
        {
          nombre: 'acumulado',
          puntos: indices.map(function (i) {
            return { x: x(i), y: maximo2 ? periodos[i].interesAcumulado / maximo2 : 0, periodo: i + 1 };
          }),
        },
      ],
      ejeY: marcasY(maximo),
      ejeX: marcasX(periodos).map(function (m) {
        // En esta gráfica el pago k está en (k − 1)/(n − 1).
        var k = Math.round(m.x * n);
        return { x: Math.min(1, Math.max(0, x(Math.max(0, k - 1)))), etiqueta: m.etiqueta };
      }),
      maximo: maximo,
      ejeY2: maximo2 ? marcasY(maximo2) : [],
      maximo2: maximo2,
    };
  }

  // ---------- SVG ----------

  function escapar(t) {
    return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function num(v) {
    return String(Math.round(v * 10) / 10);
  }

  /**
   * Geometría → texto SVG. opciones: {id, titulo, descripcion, ancho, alto}.
   * El área de dibujo va en data-x0/data-x1/data-y0/data-y1 (unidades del viewBox) para que la
   * página ubique el puntero.
   */
  function aSvg(g, opciones) {
    var o = opciones || {};
    var id = o.id || 'grafica';
    var W = o.ancho || 640;
    var H = o.alto || 280;
    var conEje2 = g.ejeY2 && g.ejeY2.length;
    var m = { izq: 64, der: conEje2 ? 64 : 16, arr: 12, aba: 28 };
    var x0 = m.izq, x1 = W - m.der, y0 = m.arr, y1 = H - m.aba;
    function X(x) { return x0 + x * (x1 - x0); }
    function Y(y) { return y1 - y * (y1 - y0); }
    function linea(puntos) {
      return puntos.map(function (p, i) { return (i ? 'L' : 'M') + num(X(p.x)) + ' ' + num(Y(p.y)); }).join(' ');
    }
    function area(arriba, abajo) {
      var ida = linea(arriba);
      var vuelta = abajo
        ? abajo.slice().reverse().map(function (p) { return 'L' + num(X(p.x)) + ' ' + num(Y(p.y)); }).join(' ')
        : 'L' + num(X(arriba[arriba.length - 1].x)) + ' ' + num(y1) + ' L' + num(X(arriba[0].x)) + ' ' + num(y1);
      return ida + ' ' + vuelta + ' Z';
    }

    var partes = [];
    partes.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-labelledby="' +
      id + '-titulo ' + id + '-desc" class="grafica" data-x0="' + x0 + '" data-x1="' + x1 + '" data-y0="' + y0 +
      '" data-y1="' + y1 + '">');
    partes.push('<title id="' + id + '-titulo">' + escapar(o.titulo || '') + '</title>');
    partes.push('<desc id="' + id + '-desc">' + escapar(o.descripcion || '') + '</desc>');
    partes.push('<defs><pattern id="' + id + '-trama" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">' +
      '<line x1="0" y1="0" x2="0" y2="6" class="trama"/></pattern></defs>');

    // Rejilla y ejes.
    partes.push('<g class="ejes" aria-hidden="true">');
    g.ejeY.forEach(function (mk) {
      partes.push('<line x1="' + x0 + '" x2="' + x1 + '" y1="' + num(Y(mk.y)) + '" y2="' + num(Y(mk.y)) + '" class="rejilla"/>');
      partes.push('<text x="' + (x0 - 6) + '" y="' + num(Y(mk.y) + 4) + '" text-anchor="end">' + escapar(mk.etiqueta) + '</text>');
    });
    if (conEje2) {
      g.ejeY2.forEach(function (mk) {
        partes.push('<text x="' + (x1 + 6) + '" y="' + num(Y(mk.y) + 4) + '" class="eje2">' + escapar(mk.etiqueta) + '</text>');
      });
    }
    g.ejeX.forEach(function (mk) {
      partes.push('<text x="' + num(X(mk.x)) + '" y="' + (y1 + 18) + '" text-anchor="middle">' + escapar(mk.etiqueta) + '</text>');
    });
    partes.push('<line x1="' + x0 + '" x2="' + x1 + '" y1="' + y1 + '" y2="' + y1 + '" class="eje"/>');
    partes.push('</g>');

    // Series.
    var porNombre = {};
    g.series.forEach(function (s) { porNombre[s.nombre] = s.puntos; });
    if (porNombre.saldo) {
      partes.push('<path d="' + area(porNombre.saldo) + '" class="serie-saldo-area"/>');
      partes.push('<path d="' + linea(porNombre.saldo) + '" class="serie-saldo" fill="none"/>');
    }
    if (porNombre.interes && porNombre.capital) {
      partes.push('<path d="' + area(porNombre.capital, porNombre.interes) + '" class="serie-capital"/>');
      partes.push('<path d="' + area(porNombre.interes) + '" class="serie-interes"/>');
      partes.push('<path d="' + area(porNombre.interes) + '" fill="url(#' + id + '-trama)" class="serie-interes-trama"/>');
    }
    if (porNombre.acumulado) {
      partes.push('<path d="' + linea(porNombre.acumulado) + '" class="serie-acumulado" fill="none"/>');
    }
    if (porNombre.total && porNombre.aportado) {
      partes.push('<path d="' + area(porNombre.total, porNombre.aportado) + '" class="serie-ganado"/>');
      partes.push('<path d="' + area(porNombre.total, porNombre.aportado) + '" fill="url(#' + id + '-trama)" class="serie-ganado-trama"/>');
      partes.push('<path d="' + area(porNombre.aportado) + '" class="serie-aportado"/>');
      partes.push('<path d="' + linea(porNombre.total) + '" class="serie-total" fill="none"/>');
    }
    if (porNombre.real) {
      partes.push('<path d="' + linea(porNombre.real) + '" class="serie-real" fill="none"/>');
    }

    // Guía para la interacción (la página la mueve).
    partes.push('<line class="guia" x1="' + x0 + '" x2="' + x0 + '" y1="' + y0 + '" y2="' + y1 + '" visibility="hidden"/>');
    partes.push('</svg>');
    return partes.join('');
  }

  return {
    geometriaSaldo: geometriaSaldo,
    geometriaPagos: geometriaPagos,
    geometriaCrecimiento: geometriaCrecimiento,
    aSvg: aSvg,
    etiquetaPesos: etiquetaPesos,
  };
});
