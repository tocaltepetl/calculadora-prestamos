/*
 * Interfaz de la calculadora de interés compuesto: lee el formulario, llama al núcleo
 * (compuesto.js) y dibuja resumen, gráfica (graficas.js) y tabla; descarga el PDF (pdf.js);
 * guarda el último escenario en el navegador y genera el enlace para compartir.
 */
(function () {
  'use strict';

  var Comun = window.CalculoComun;
  var Nucleo = window.CalculoCompuesto;
  var Graficas = window.CreditoGraficas;
  var Pdf = window.CreditoPdf;
  var CLAVE = 'calculadoras:interes-compuesto';
  var INFLACION_EJEMPLO = '4';
  var IMPUESTO_EJEMPLO = '20';

  var $ = function (id) { return document.getElementById(id); };
  var estado = { escenario: null, resultado: null, geometria: null, indice: null, porPeriodo: null };
  var porDefecto = Nucleo.validarEscenario(Nucleo.escenarioPorDefecto()).escenario;

  function hoyIso() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  // ---------- Guardado ----------

  function leerGuardado() {
    try { return Nucleo.desdeGuardadoCompuesto(window.localStorage.getItem(CLAVE)); } catch (e) { return null; }
  }
  function guardar(e) {
    try { window.localStorage.setItem(CLAVE, Nucleo.aGuardadoCompuesto(e)); } catch (err) { /* sin almacenamiento */ }
  }
  function borrarGuardado() {
    try { window.localStorage.removeItem(CLAVE); } catch (err) { /* sin almacenamiento */ }
  }

  // ---------- Formulario ----------

  var CAMPOS = ['capitalInicial', 'aportacion', 'frecuenciaAportacion', 'momentoAportacion', 'tasaAnual', 'capitalizacion', 'plazo', 'unidadPlazo', 'inflacion', 'impuesto'];

  function llenarFormulario(e) {
    var x = Nucleo.aEntrada(e);
    ['capitalInicial', 'aportacion', 'frecuenciaAportacion', 'momentoAportacion', 'tasaAnual', 'capitalizacion', 'plazo', 'unidadPlazo']
      .forEach(function (c) { $(c).value = x[c]; });
    $('inflacionActiva').checked = x.inflacion !== null;
    $('inflacion').value = x.inflacion !== null ? x.inflacion : INFLACION_EJEMPLO;
    $('impuestoActivo').checked = x.impuesto !== null;
    $('impuesto').value = x.impuesto !== null ? x.impuesto : IMPUESTO_EJEMPLO;
    $('ajustes').open = x.inflacion !== null || x.impuesto !== null;
    ajustarCamposOpcionales();
  }

  function leerFormulario() {
    var x = {};
    ['capitalInicial', 'aportacion', 'frecuenciaAportacion', 'momentoAportacion', 'tasaAnual', 'capitalizacion', 'plazo', 'unidadPlazo']
      .forEach(function (c) { x[c] = $(c).value; });
    x.inflacion = $('inflacionActiva').checked ? $('inflacion').value : null;
    x.impuesto = $('impuestoActivo').checked ? $('impuesto').value : null;
    return x;
  }

  function ajustarCamposOpcionales() {
    $('inflacion').disabled = !$('inflacionActiva').checked;
    $('impuesto').disabled = !$('impuestoActivo').checked;
    var conAportacion = Comun.leerNumero($('aportacion').value) > 0;
    $('frecuenciaAportacion').disabled = !conAportacion;
    $('momentoAportacion').disabled = !conAportacion;
  }

  function mostrarErrores(errores) {
    CAMPOS.forEach(function (c) {
      $('e-' + c).textContent = '';
      $(c).removeAttribute('aria-invalid');
    });
    (errores || []).forEach(function (er) {
      $('e-' + er.campo).textContent = er.mensaje;
      $(er.campo).setAttribute('aria-invalid', 'true');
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
  var F = function (c) { return Comun.formatoPesos(c); };
  var N = function (x) { return Comun.formatoNumero(x); };

  function dibujarResumen(e, res, avisosExtra) {
    texto($('frase'), Nucleo.fraseCompuesto(res, e));
    var cifras = [
      ['Saldo final', F(res.saldoFinal), true],
      ['Lo que pusiste', F(res.totalAportado)],
      ['Lo que ganaste (intereses)', F(res.intereses)],
      ['Tasa efectiva anual', N(Math.round(res.tasaEfectivaAnual * 100) / 100) + ' %'],
    ];
    if (res.saldoReal !== null) cifras.push(['Saldo en pesos de hoy', F(res.saldoReal), true]);
    if (res.saldoNeto !== null) {
      cifras.push(['Intereses después de impuestos', F(res.interesesNetos)]);
      cifras.push(['Saldo después de impuestos', F(res.saldoNeto), true]);
    }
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
    (avisosExtra || []).forEach(function (a) {
      var li = crear('li', '', '');
      if (typeof a === 'string') li.textContent = a;
      else li.appendChild(a);
      ul.appendChild(li);
    });
    res.avisos.forEach(function (a) { ul.appendChild(crear('li', '', a)); });
  }

  function nombrePeriodo(e, res) {
    if (e.aportacion > 0) {
      return { semanal: 'semana', quincenal: 'quincena', mensual: 'mes', trimestral: 'trimestre', semestral: 'semestre', anual: 'año' }[e.frecuenciaAportacion];
    }
    return res.periodosPorAnio === 12 ? 'mes' : { 4: 'trimestre', 2: 'semestre', 1: 'año' }[res.periodosPorAnio];
  }

  function dibujarTabla(e, res) {
    var porPeriodo = estado.porPeriodo;
    var filas = porPeriodo ? res.periodos : res.porAnio;
    texto($('col-numero'), porPeriodo ? 'Periodo' : 'Año');
    texto($('c-tabla'), porPeriodo ? 'Saldo por periodo (cada ' + nombrePeriodo(e, res) + ')' : 'Saldo por año');
    texto($('cambiarDetalle'), porPeriodo ? 'Ver por año' : 'Ver por periodo');
    var frag = document.createDocumentFragment();
    filas.forEach(function (p) {
      var fila = document.createElement('tr');
      var th = crear('th', '', p.numero === 0 ? 'Inicio' : N(p.numero));
      th.scope = 'row';
      fila.appendChild(th);
      [F(p.aportacion), F(p.interes), F(p.interesAcumulado), F(p.saldo)].forEach(function (v) { fila.appendChild(crear('td', '', v)); });
      frag.appendChild(fila);
    });
    var cuerpo = $('cuerpo-tabla');
    cuerpo.textContent = '';
    cuerpo.appendChild(frag);
  }

  function dibujarGrafica(e, res) {
    var p = res.porAnio;
    var mitad = p[Math.floor((p.length - 1) / 2)];
    var desc = 'Empiezas con ' + F(res.periodos[0].saldo) + ' y terminas con ' + F(res.saldoFinal) + ': ' + F(res.totalAportado) +
      ' que pusiste y ' + F(res.intereses) + ' de intereses. ';
    if (mitad && mitad.numero > 0) {
      desc += 'Al año ' + N(mitad.numero) + ' llevas ' + F(mitad.saldo) + ', de los que ' + F(mitad.interesAcumulado) + ' son intereses.';
    }
    if (res.saldoReal !== null) desc += ' En pesos de hoy, el saldo final equivale a ' + F(res.saldoReal) + '.';
    estado.geometria = Graficas.geometriaCrecimiento(res, { inflacion: e.inflacion });
    estado.descripcion = desc;
    pintarGrafica();
    texto($('r-crecimiento'), desc);
    $('l-real').hidden = res.saldoReal === null;
    estado.indice = null;
    texto($('detalle'), 'Toca la gráfica, pasa el puntero o usa las flechas del teclado para ver cada periodo.');
  }

  function pintarGrafica() {
    if (!estado.geometria) return;
    var lienzo = $('g-crecimiento');
    var ancho = Math.round(Math.max(300, Math.min(640, lienzo.clientWidth || 640)));
    lienzo.innerHTML = Graficas.aSvg(estado.geometria, {
      id: 'svg-crecimiento', titulo: 'Saldo en el tiempo: lo que pusiste y lo que ganaste', descripcion: estado.descripcion,
      ancho: ancho, alto: Math.round(ancho < 480 ? ancho * 0.75 : ancho * 0.5),
    });
    if (estado.indice !== null) mostrarPeriodo(estado.indice);
  }

  // ---------- Interacción con la gráfica ----------

  function mostrarPeriodo(i) {
    var res = estado.resultado;
    if (!res) return;
    var ultimo = res.periodos.length - 1;
    i = Math.max(0, Math.min(ultimo, i));
    estado.indice = i;
    var p = res.periodos[i];
    var anios = Math.min(i / res.periodosPorAnio, res.aniosPlazo);
    var partes = [i === 0 ? 'Inicio' : 'Periodo ' + N(i) + ' de ' + N(ultimo) + ' (' + N(Math.round(anios * 100) / 100) + ' años)',
      'pusiste ' + F(p.aportadoAcumulado), 'ganaste ' + F(p.interesAcumulado), 'saldo ' + F(p.saldo)];
    if (estado.escenario.inflacion !== null) {
      partes.push('en pesos de hoy ' + F(Comun.redondear(p.saldo / Math.pow(1 + estado.escenario.inflacion / 100, anios))));
    }
    texto($('detalle'), partes.join(' · '));
    var svg = $('g-crecimiento').querySelector('svg');
    if (!svg) return;
    var x0 = Number(svg.dataset.x0);
    var x1 = Number(svg.dataset.x1);
    var guia = svg.querySelector('.guia');
    var px = x0 + (ultimo ? i / ultimo : 1) * (x1 - x0);
    guia.setAttribute('x1', px);
    guia.setAttribute('x2', px);
    guia.setAttribute('visibility', 'visible');
  }

  function prepararGrafica() {
    var lienzo = $('g-crecimiento');
    function alMover(ev) {
      var svg = lienzo.querySelector('svg');
      if (!svg || !estado.resultado) return;
      var caja = svg.getBoundingClientRect();
      var vb = svg.viewBox.baseVal;
      var xv = ((ev.clientX - caja.left) / caja.width) * vb.width;
      var x0 = Number(svg.dataset.x0);
      var x1 = Number(svg.dataset.x1);
      var f = Math.max(0, Math.min(1, (xv - x0) / (x1 - x0)));
      mostrarPeriodo(Math.round(f * (estado.resultado.periodos.length - 1)));
    }
    lienzo.addEventListener('pointermove', alMover);
    lienzo.addEventListener('pointerdown', alMover);
    lienzo.addEventListener('keydown', function (ev) {
      if (!estado.resultado) return;
      var ultimo = estado.resultado.periodos.length - 1;
      var i = estado.indice === null ? -1 : estado.indice;
      var paso = ev.shiftKey ? Math.max(1, Math.round(ultimo / 10)) : estado.resultado.periodosPorAnio > 12 ? estado.resultado.periodosPorAnio : 1;
      if (ev.key === 'ArrowRight') i = i + paso;
      else if (ev.key === 'ArrowLeft') i = (i < 0 ? 1 : i) - paso;
      else if (ev.key === 'Home') i = 0;
      else if (ev.key === 'End') i = ultimo;
      else return;
      ev.preventDefault();
      mostrarPeriodo(i);
    });
  }

  // ---------- Ciclo principal ----------

  function actualizar(debeGuardar, avisosExtra) {
    var r = Nucleo.validarEscenario(leerFormulario());
    mostrarErrores(r.ok ? [] : r.errores);
    if (!r.ok) {
      $('resultados').hidden = true;
      estado.escenario = null;
      estado.resultado = null;
      return;
    }
    var res = Nucleo.calcularCompuesto(r.escenario);
    estado.escenario = r.escenario;
    estado.resultado = res;
    if (estado.porPeriodo === null || estado.porPeriodoAuto) {
      estado.porPeriodo = res.aniosPlazo <= 3;
      estado.porPeriodoAuto = true;
    }
    dibujarResumen(r.escenario, res, avisosExtra);
    dibujarGrafica(r.escenario, res);
    dibujarTabla(r.escenario, res);
    $('resultados').hidden = false;
    $('enlaceManual').hidden = true;
    texto($('estadoAcciones'), '');
    if (debeGuardar) guardar(r.escenario);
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
    var bytes = Pdf.generarPdfCompuesto(estado.escenario, estado.resultado, estado.geometria, {
      fechaElaboracion: hoyIso(), version: version(), detalle: estado.porPeriodo ? 'periodo' : 'anio',
    });
    var url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
    var a = document.createElement('a');
    a.href = url;
    a.download = 'interes-compuesto-' + hoyIso() + '.pdf';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
    texto($('estadoAcciones'), 'PDF listo.');
  }

  function copiarEnlace() {
    if (!estado.escenario) return;
    var url = window.location.href.split('#')[0] + '#' + Nucleo.aFragmentoCompuesto(estado.escenario);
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

  var NOMBRES = {
    c: 'versión del enlace', capitalInicial: 'capital inicial', aportacion: 'aportación', frecuenciaAportacion: 'frecuencia de aportación',
    momentoAportacion: 'momento de la aportación', tasaAnual: 'tasa', capitalizacion: 'capitalización', plazo: 'plazo',
    unidadPlazo: 'unidad del plazo', inflacion: 'inflación', impuesto: 'impuesto',
  };

  function iniciar() {
    var avisosExtra = [];
    var inicial = null;
    if (window.location.hash.length > 1) {
      var d = Nucleo.deFragmentoCompuesto(window.location.hash, porDefecto);
      if (d.ajeno) {
        var aviso = document.createDocumentFragment();
        aviso.appendChild(document.createTextNode('Ese enlace es de la calculadora de crédito. '));
        var a = crear('a', '', 'Ábrelo allá');
        a.href = '../credito/index.html' + window.location.hash;
        aviso.appendChild(a);
        aviso.appendChild(document.createTextNode('.'));
        avisosExtra.push(aviso);
      } else {
        inicial = d.escenario;
        if (d.ignorados.length) {
          avisosExtra.push('El enlace traía datos que no se pudieron leer (' + d.ignorados.map(function (c) { return NOMBRES[c] || c; }).join(', ') +
            '); se usaron valores de ejemplo para esos campos.');
        }
      }
      // La barra ya no muestra el enlace; solo «Copiar enlace» genera uno nuevo.
      try { window.history.replaceState(null, '', window.location.href.split('#')[0]); } catch (e) { /* file:// */ }
    }
    if (!inicial) inicial = leerGuardado() || porDefecto;
    llenarFormulario(inicial);
    // El cálculo inicial no se guarda: se guarda hasta que la persona cambie algo.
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
    $('cambiarDetalle').addEventListener('click', function () {
      estado.porPeriodo = !estado.porPeriodo;
      estado.porPeriodoAuto = false;
      if (estado.resultado) dibujarTabla(estado.escenario, estado.resultado);
    });
    $('descargarPdf').addEventListener('click', descargarPdf);
    $('copiarEnlace').addEventListener('click', copiarEnlace);
    $('imprimir').addEventListener('click', function () { window.print(); });
    $('borrarGuardado').addEventListener('click', function () {
      borrarGuardado();
      llenarFormulario(porDefecto);
      estado.porPeriodo = null;
      actualizar(false);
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
      esperaTam = setTimeout(pintarGrafica, 150);
    });
    prepararGrafica();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
