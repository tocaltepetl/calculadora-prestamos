# Contrato: PDF descargable (`public/js/pdf.js`)

## API

`generarPdf(simulacion, resultado, geometrias, { fechaElaboracion, version }) → Uint8Array`

- Puro y determinista (la fecha de elaboración entra como parámetro).
- La página lo descarga como `credito-AAAA-MM-DD.pdf` (fecha de disposición) con `Blob` y
  `<a download>`. Ningún dato sale del dispositivo.

## Contenido (en este orden)

1. Encabezado: «Costo de tu crédito», fecha de elaboración, versión de la página y dirección
   del sitio.
2. Datos capturados: monto, tasa anual, forma de pago, plazo (y número de pagos), fecha de
   disposición, IVA (sí/no y tasa), comisión.
3. Resumen: la frase en lenguaje claro y las cifras (pago, último pago, total pagado,
   intereses, IVA de intereses, comisión, IVA de comisión, costo total, fecha del último pago).
4. Gráfica de saldo restante y gráfica de interés/capital por pago, vectoriales, desde la misma
   geometría que la página.
5. Tabla de amortización completa: No., Fecha, Pago, Interés, IVA (solo si está activo),
   Capital, Saldo. Números alineados a la derecha.
6. Supuestos y aviso: «No es oficial ni asesoría financiera; no está afiliado a ningún banco ni
   dependencia. Valen las condiciones de tu contrato.»

## Formato

- Carta (612 × 792 pt), márgenes de 40 pt, Helvetica 9–16 pt, en blanco y negro legible
  (las series se distinguen también por trama o grosor).
- La tabla se reparte en páginas con el encabezado de columnas repetido; pie «Página X de Y» en
  cada página.
- Texto con `WinAnsiEncoding`; caracteres fuera de ella se reemplazan por su equivalente sin
  acento, nunca rompen el archivo.

## Pruebas (`test/pdf.test.js`)

- Empieza con `%PDF-1.4` y termina con `%%EOF`; la tabla `xref` apunta a los desplazamientos
  correctos.
- Contiene los textos esperados (p. ej. «$83,032.61», «Página 1 de»).
- 24 periodos → 2 páginas o menos; 520 periodos → la tabla completa, sin renglones perdidos.
- Se abre sin errores con un lector (prueba manual en quickstart y, si está instalado,
  `qpdf --check`).
