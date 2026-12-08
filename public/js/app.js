/*
 * Interfaz de la calculadora: lee el formulario, llama al núcleo (core.js) y dibuja resumen,
 * gráficas (graficas.js) y tabla; descarga el PDF (pdf.js); guarda la última simulación en el
 * navegador y genera el enlace para compartir. Es el único script que toca la página.
 */
(function () {
  'use strict';

  var Core = window.CreditoCore;
  var Graficas = window.CreditoGraficas;
  var Pdf = window.CreditoPdf;
  var Datos = window.CreditoDatos;
  var CLAVE = 'calculadora-prestamos:simulacion';

  var $ = function (id) { return document.getElementById(id); };
  var estado = { simulacion: null, resultado: null, geometrias: null, indice: null };

  function hoyIso() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  var porDefecto = Core.valoresPorDefecto(hoyIso());

  // ---------- Guardado (puede fallar si el navegador lo bloquea) ----------

  function leerGuardado() {
    try { return Core.desdeGuardado(window.localStorage.getItem(CLAVE)); } catch (e) { return null; }
  }
  function guardar(sim) {
    try { window.localStorage.setItem(CLAVE, Core.aGuardado(sim)); } catch (e) { /* sin almacenamiento */ }
  }
  function borrarGuardado() {
    try { window.localStorage.removeItem(CLAVE); } catch (e) { /* sin almacenamiento */ }
  }

  // ---------- Formulario ----------

  function llenarFormulario(sim) {
    var f = Core.aFormulario(sim);
    $('monto').value = f.monto;
    $('tasaAnual').value = f.tasaAnual;
    $('periodicidad').value = f.periodicidad;
    $('plazo').value = f.plazo;
    $('unidadPlazo').value = f.unidadPlazo;
    $('fechaDisposicion').value = f.fechaDisposicion;
    $('ivaActivo').checked = f.iva.activo;
    $('ivaTasa').value = f.iva.tasa;
    $('comisionTipo').value = f.comision.tipo;
    $('comisionValor').value = f.comision.valor;
    if (f.iva.activo || f.comision.tipo !== 'ninguna') $('ajustes').open = true;
    ajustarCamposOpcionales();
  }

  function leerFormulario() {
    return {
      monto: $('monto').value,
      tasaAnual: $('tasaAnual').value,
      periodicidad: $('periodicidad').value,
      plazo: $('plazo').value,
      unidadPlazo: $('unidadPlazo').value,
      fechaDisposicion: $('fechaDisposicion').value,
      iva: { activo: $('ivaActivo').checked, tasa: $('ivaTasa').value },
      comision: { tipo: $('comisionTipo').value, valor: $('comisionValor').value },
    };
  }

  function ajustarCamposOpcionales() {
    $('ivaTasa').disabled = !$('ivaActivo').checked;
    var tipo = $('comisionTipo').value;
    var conValor = tipo !== 'ninguna';
    $('comisionValor').hidden = !conValor;
    $('l-comisionValor').hidden = !conValor;
    $('l-comisionValor').textContent = tipo === 'porcentaje' ? 'Porcentaje del monto (%)' : 'Cantidad en pesos ($)';
  }

  var CAMPOS = ['monto', 'tasaAnual', 'periodicidad', 'plazo', 'unidadPlazo', 'fechaDisposicion', 'iva.tasa', 'comision.tipo', 'comision.valor'];
  var ENTRADA_DE = { 'iva.tasa': 'ivaTasa', 'comision.tipo': 'comisionTipo', 'comision.valor': 'comisionValor' };

  function mostrarErrores(errores) {
    CAMPOS.forEach(function (c) {
      $('e-' + c).textContent = '';
      var entrada = $(ENTRADA_DE[c] || c);
      if (entrada) entrada.removeAttribute('aria-invalid');
    });
    (errores || []).forEach(function (e) {
      var p = $('e-' + e.campo);
      if (p) p.textContent = e.mensaje;
      var entrada = $(ENTRADA_DE[e.campo] || e.campo);
      if (entrada) entrada.setAttribute('aria-invalid', 'true');
    });
  }

  // ---------- Resultados ----------

  function texto(el, t) { el.textContent = t; return el; }
  function crear(tag, clase, t) {
    var el = document.createElement(tag);
    if (clase) el.className = clase;
    if (t !== undefined) el.textContent = t;
    return el;
  }

  function dibujarResumen(sim, res, avisosExtra) {
    texto($('frase'), Core.frase(res, sim));
    var cifras = [['Pago por periodo', Core.formatoPesos(res.pago), true]];
    if (res.ultimoPago !== res.pago) cifras.push(['Último pago', Core.formatoPesos(res.ultimoPago)]);
    cifras.push(['Número de pagos', Core.formatoNumero(res.numeroPagos)]);
    cifras.push(['Total pagado', Core.formatoPesos(res.totalPagado)]);
    cifras.push(['Intereses (costo financiero)', Core.formatoPesos(res.intereses)]);
    if (sim.iva.activo) cifras.push(['IVA de intereses', Core.formatoPesos(res.ivaIntereses)]);
    if (res.comision) {
      cifras.push(['Comisión por apertura', Core.formatoPesos(res.comision)]);
      if (sim.iva.activo) cifras.push(['IVA de la comisión', Core.formatoPesos(res.ivaComision)]);
    }
    if (sim.iva.activo || res.comision) cifras.push(['Costo total del crédito', Core.formatoPesos(res.costoTotal), true]);
    cifras.push(['Fecha del último pago', Core.formatoFecha(res.fechaUltimoPago)]);
    var dl = $('cifras');
    dl.textContent = '';
    cifras.forEach(function (c) {
      var div = crear('div', 'cifra' + (c[2] ? ' destacada' : ''));
      div.appendChild(crear('dt', '', c[0]));
      div.appendChild(crear('dd', '', c[1]));
      dl.appendChild(div);
    });
    var ul = $('avisos');
    ul.textContent = '';
    (avisosExtra || []).concat(res.avisos).forEach(function (a) {
      var li = crear('li', '', typeof a === 'string' ? a : undefined);
      if (typeof a !== 'string') li.appendChild(a);
      ul.appendChild(li);
    });
    var sup = $('supuestos');
    sup.textContent = '';
    res.supuestos.forEach(function (s) { sup.appendChild(crear('li', '', s)); });
  }

  function dibujarTabla(sim, res) {
    var cols = ['No.', 'Fecha', 'Pago', 'Interés'];
    if (sim.iva.activo) cols.push('IVA');
    cols.push('Capital', 'Saldo');
    var tr = $('encabezado-tabla');
    tr.textContent = '';
    cols.forEach(function (c) {
      var th = crear('th', '', c);
      th.scope = 'col';
      tr.appendChild(th);
    });
    texto($('c-tabla'), formatoNumeroPagos(res.numeroPagos, sim.periodicidad));
    var frag = document.createDocumentFragment();
    res.periodos.forEach(function (p) {
      var fila = document.createElement('tr');
      var th = crear('th', '', String(p.numero));
      th.scope = 'row';
      fila.appendChild(th);
      var valores = [Core.formatoFecha(p.fecha), Core.formatoPesos(p.pago), Core.formatoPesos(p.interes)];
      if (sim.iva.activo) valores.push(Core.formatoPesos(p.iva));
      valores.push(Core.formatoPesos(p.capital), Core.formatoPesos(p.saldo));
      valores.forEach(function (v) { fila.appendChild(crear('td', '', v)); });
      frag.appendChild(fila);
    });
    var cuerpo = $('cuerpo-tabla');
    cuerpo.textContent = '';
    cuerpo.appendChild(frag);
  }

  function formatoNumeroPagos(n, periodicidad) {
    var nombres = { semanal: 'semanales', catorcenal: 'catorcenales', quincenal: 'quincenales', mensual: 'mensuales' };
    return Core.formatoNumero(n) + (n === 1 ? ' pago' : ' pagos ' + nombres[periodicidad]);
  }

  function dibujarGraficas(sim, res) {
    var p = res.periodos;
    var n = p.length;
    var mitad = p[Math.max(0, Math.floor(n / 2) - 1)];
    var descSaldo = 'El saldo baja de ' + Core.formatoPesos(sim.monto) + ' a $0.00 en ' + formatoNumeroPagos(n, sim.periodicidad) +
      '. A la mitad del plazo (pago ' + Core.formatoNumero(mitad.numero) + ') aún debes ' + Core.formatoPesos(mitad.saldo) + '.';
    var pri = p[0];
    var ult = p[n - 1];
    var cargo = sim.iva.activo ? 'de interés e IVA' : 'de interés';
    var descPagos = 'El primer pago lleva ' + Core.formatoPesos(pri.interes + pri.iva) + ' ' + cargo + ' y ' + Core.formatoPesos(pri.capital) +
      ' de capital; el último, ' + Core.formatoPesos(ult.interes + ult.iva) + ' ' + cargo + ' y ' + Core.formatoPesos(ult.capital) +
      ' de capital. En total pagas ' + Core.formatoPesos(res.intereses + res.ivaIntereses) + ' ' + cargo + '.';
    estado.geometrias = { saldo: Graficas.geometriaSaldo(p), pagos: Graficas.geometriaPagos(p) };
    estado.descripciones = { saldo: descSaldo, pagos: descPagos };
    pintarGraficas();
    texto($('r-saldo'), descSaldo);
    texto($('r-pagos'), descPagos);
    texto($('l-interes'), sim.iva.activo ? 'Interés + IVA' : 'Interés');
    estado.indice = null;
    texto($('detalle'), 'Toca una gráfica, pasa el puntero o usa las flechas del teclado para ver cada pago.');
  }

  /** Dibuja el SVG al ancho real del contenedor, para que las letras no se encojan en celular. */
  function pintarGraficas() {
    if (!estado.geometrias) return;
    [['saldo', 'g-saldo', 'Saldo que te falta pagar'], ['pagos', 'g-pagos', 'De cada pago: interés y capital']].forEach(function (g) {
      var lienzo = $(g[1]);
      var ancho = Math.round(Math.max(300, Math.min(640, lienzo.clientWidth || 640)));
      lienzo.innerHTML = Graficas.aSvg(estado.geometrias[g[0]], {
        id: 'svg-' + g[0], titulo: g[2], descripcion: estado.descripciones[g[0]],
        ancho: ancho, alto: Math.round(ancho < 480 ? ancho * 0.7 : ancho * 0.45),
      });
    });
    if (estado.indice) mostrarPeriodo(estado.indice);
  }

  // ---------- Interacción con las gráficas ----------

  function mostrarPeriodo(k) {
    var res = estado.resultado;
    if (!res) return;
    var n = res.numeroPagos;
    k = Math.max(1, Math.min(n, k));
    estado.indice = k;
    var p = res.periodos[k - 1];
    var partes = ['Pago ' + Core.formatoNumero(k) + ' de ' + Core.formatoNumero(n), Core.formatoFecha(p.fecha),
      'pago ' + Core.formatoPesos(p.pago), 'interés ' + Core.formatoPesos(p.interes)];
    if (estado.simulacion.iva.activo) partes.push('IVA ' + Core.formatoPesos(p.iva));
    partes.push('capital ' + Core.formatoPesos(p.capital), 'saldo ' + Core.formatoPesos(p.saldo));
    texto($('detalle'), partes.join(' · '));
    moverGuia($('g-saldo'), k / n);
    moverGuia($('g-pagos'), n === 1 ? 1 : (k - 1) / (n - 1));
  }

  function moverGuia(lienzo, x) {
    var svg = lienzo.querySelector('svg');
    if (!svg) return;
    var x0 = Number(svg.dataset.x0);
    var x1 = Number(svg.dataset.x1);
    var guia = svg.querySelector('.guia');
    var px = x0 + x * (x1 - x0);
    guia.setAttribute('x1', px);
    guia.setAttribute('x2', px);
    guia.setAttribute('visibility', 'visible');
  }

  function periodoDesdePuntero(lienzo, evento, tipo) {
    var svg = lienzo.querySelector('svg');
    if (!svg || !estado.resultado) return null;
    var caja = svg.getBoundingClientRect();
    var vb = svg.viewBox.baseVal;
    var xv = ((evento.clientX - caja.left) / caja.width) * vb.width;
    var x0 = Number(svg.dataset.x0);
    var x1 = Number(svg.dataset.x1);
    var f = Math.max(0, Math.min(1, (xv - x0) / (x1 - x0)));
    var n = estado.resultado.numeroPagos;
    return tipo === 'saldo' ? Math.max(1, Math.round(f * n)) : Math.round(f * (n - 1)) + 1;
  }

  function prepararGrafica(lienzo, tipo) {
    function alMover(ev) {
      var k = periodoDesdePuntero(lienzo, ev, tipo);
      if (k) mostrarPeriodo(k);
    }
    lienzo.addEventListener('pointermove', alMover);
    lienzo.addEventListener('pointerdown', alMover);
    lienzo.addEventListener('keydown', function (ev) {
      if (!estado.resultado) return;
      var n = estado.resultado.numeroPagos;
      var k = estado.indice || 0;
      var paso = ev.shiftKey ? Math.max(1, Math.round(n / 10)) : 1;
      if (ev.key === 'ArrowRight') k = (k || 0) + paso;
      else if (ev.key === 'ArrowLeft') k = (k || 2) - paso;
      else if (ev.key === 'Home') k = 1;
      else if (ev.key === 'End') k = n;
      else return;
      ev.preventDefault();
      mostrarPeriodo(k);
    });
  }

  // ---------- Ciclo principal ----------

  function actualizar(debeGuardar, avisosExtra) {
    var r = Core.validar(leerFormulario());
    mostrarErrores(r.ok ? [] : r.errores);
    if (!r.ok) {
      $('resultados').hidden = true;
      estado.simulacion = null;
      estado.resultado = null;
      return;
    }
    var res = Core.calcular(r.simulacion);
    estado.simulacion = r.simulacion;
    estado.resultado = res;
    dibujarResumen(r.simulacion, res, avisosExtra);
    dibujarGraficas(r.simulacion, res);
    dibujarTabla(r.simulacion, res);
    $('resultados').hidden = false;
    $('enlaceManual').hidden = true;
    texto($('estadoAcciones'), '');
    if (debeGuardar) guardar(r.simulacion);
  }

  var espera = null;
  function alCambiar() {
    ajustarCamposOpcionales();
    clearTimeout(espera);
    espera = setTimeout(function () { actualizar(true); }, 120);
  }

  // ---------- Acciones ----------

  function version() {
    var el = document.querySelector('.ver');
    return el ? el.textContent.trim() : 'dev';
  }

  function descargarPdf() {
    if (!estado.resultado) return;
    var bytes = Pdf.generarPdf(estado.simulacion, estado.resultado, estado.geometrias, { fechaElaboracion: hoyIso(), version: version() });
    var url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
    var a = document.createElement('a');
    a.href = url;
    a.download = 'credito-' + estado.simulacion.fechaDisposicion + '.pdf';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
    texto($('estadoAcciones'), 'PDF listo.');
  }

  function copiarEnlace() {
    if (!estado.simulacion) return;
    var url = window.location.href.split('#')[0] + '#' + Core.aFragmento(estado.simulacion);
    function manual() {
      var campo = $('enlaceManual');
      campo.value = url;
      campo.hidden = false;
      campo.focus();
      campo.select();
      texto($('estadoAcciones'), 'Copia el enlace de abajo.');
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(function () {
        texto($('estadoAcciones'), 'Enlace copiado. Quien lo abra verá este mismo cálculo.');
      }, manual);
    } else {
      manual();
    }
  }

  // ---------- Inicio ----------

  function iniciar() {
    var datosIva = Datos && Datos.iva ? Datos.iva : null;
    if (datosIva) porDefecto.iva.tasa = datosIva.valor;
    if (Datos && Datos.exencion) {
      var nota = $('n-iva');
      nota.textContent = Datos.exencion.texto + ' ';
      var a = crear('a', '', 'Ley del IVA');
      a.href = Datos.exencion.enlace;
      nota.appendChild(a);
      nota.appendChild(document.createTextNode(' (revisada el ' + Core.formatoFecha(Datos.exencion.revisado) + ').'));
    }

    var avisosExtra = [];
    var inicial = null;
    if (/^#c=/.test(window.location.hash)) {
      // Enlace de la calculadora de interés compuesto: se ofrece abrirlo allá.
      var aviso = document.createDocumentFragment();
      aviso.appendChild(document.createTextNode('Ese enlace es de la calculadora de interés compuesto. '));
      var otra = crear('a', '', 'Ábrelo allá');
      otra.href = '../interes-compuesto/index.html' + window.location.hash;
      aviso.appendChild(otra);
      aviso.appendChild(document.createTextNode('.'));
      avisosExtra.push(aviso);
      try { window.history.replaceState(null, '', window.location.href.split('#')[0]); } catch (e) { /* file:// */ }
    } else if (window.location.hash.length > 1) {
      var desdeEnlace = Core.deFragmento(window.location.hash, porDefecto);
      inicial = desdeEnlace.simulacion;
      if (desdeEnlace.ignorados.length) {
        var nombres = {
          v: 'versión del enlace', monto: 'monto', tasaAnual: 'tasa', periodicidad: 'forma de pago', plazo: 'plazo',
          unidadPlazo: 'unidad del plazo', fechaDisposicion: 'fecha', iva: 'IVA', comision: 'comisión',
        };
        avisosExtra.push('El enlace traía datos que no se pudieron leer (' + desdeEnlace.ignorados.map(function (c) { return nombres[c] || c; }).join(', ') +
          '); se usaron valores de ejemplo para esos campos.');
      }
      // La barra ya no muestra el enlace viejo; solo «Copiar enlace» genera uno nuevo.
      try { window.history.replaceState(null, '', window.location.href.split('#')[0]); } catch (e) { /* file:// */ }
    }
    if (!inicial) inicial = leerGuardado() || porDefecto;
    llenarFormulario(inicial);
    // El cálculo inicial no se guarda (en especial si viene de un enlace): se guarda hasta que
    // la persona cambie un campo o pulse «Calcular».
    actualizar(false, avisosExtra);

    var form = $('formulario');
    form.addEventListener('input', alCambiar);
    form.addEventListener('change', alCambiar);
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      clearTimeout(espera);
      actualizar(true);
      if (!estado.resultado) {
        var primero = form.querySelector('[aria-invalid="true"]');
        if (primero) primero.focus();
      }
    });
    $('descargarPdf').addEventListener('click', descargarPdf);
    $('copiarEnlace').addEventListener('click', copiarEnlace);
    $('imprimir').addEventListener('click', function () { window.print(); });
    $('borrarGuardado').addEventListener('click', function () {
      borrarGuardado();
      llenarFormulario(porDefecto);
      $('ajustes').open = false;
      actualizar(false);
      texto($('estadoAcciones'), '');
      var b = $('borrarGuardado');
      b.textContent = 'Listo: se borró lo guardado';
      setTimeout(function () { b.textContent = 'Borrar lo guardado'; }, 2500);
    });
    var anchoPrevio = window.innerWidth;
    var esperaTam = null;
    window.addEventListener('resize', function () {
      if (window.innerWidth === anchoPrevio) return;
      anchoPrevio = window.innerWidth;
      clearTimeout(esperaTam);
      esperaTam = setTimeout(pintarGraficas, 150);
    });
    prepararGrafica($('g-saldo'), 'saldo');
    prepararGrafica($('g-pagos'), 'pagos');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
