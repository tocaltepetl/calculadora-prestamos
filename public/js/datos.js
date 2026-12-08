/*
 * Cifras externas que usa la calculadora, cada una con su fuente oficial y la fecha en que se
 * revisó (constitución, principio IV). Revisión: docs/decisiones.md, «IVA sobre intereses».
 */
(function (raiz, datos) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = datos;
  else raiz.CreditoDatos = datos;
})(typeof self !== 'undefined' ? self : this, {
  iva: {
    valor: 16,
    fuente: 'Ley del Impuesto al Valor Agregado, art. 1 (tasa del 16 %). Cámara de Diputados, última reforma publicada DOF 12-11-2021.',
    enlace: 'https://www.diputados.gob.mx/LeyesBiblio/pdf/LIVA.pdf',
    revisado: '2026-12-07',
  },
  exencion: {
    texto: 'Los intereses de créditos hipotecarios o con garantía fiduciaria para comprar, ampliar, construir o reparar casa habitación no causan IVA (Ley del IVA, art. 15, fr. X, inciso d). Los préstamos personales a personas físicas sin actividad empresarial y las tarjetas de crédito sí lo causan (inciso b).',
    enlace: 'https://www.diputados.gob.mx/LeyesBiblio/pdf/LIVA.pdf',
    revisado: '2026-12-07',
  },
});
