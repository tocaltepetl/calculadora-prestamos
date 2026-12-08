# Contrato: núcleo `public/js/compuesto.js`

UMD: `window.CalculoCompuesto` en el navegador, `module.exports` en Node. Depende solo de
`comun.js` (`window.CalculoComun` / `require('./comun.js')`). Sin DOM, red ni `localStorage`.

| Función | Firma | Notas |
|---|---|---|
| `validarEscenario` | `(entrada) → {ok, escenario?, errores}` | Nunca lanza. Ver data-model. |
| `calcularCompuesto` | `(escenario) → Resultado` | Lanza `TypeError` si el escenario no es válido. |
| `fraseCompuesto` | `(resultado, escenario) → string` | Español sencillo; incluye inflación e impuesto si están activos. |
| `escenarioPorDefecto` | `() → objeto de formulario` | $10,000, $1,000 mensuales al final, 10 %, mensual, 10 años. |
| `aFragmentoCompuesto` | `(escenario) → string` | Sin `#`. |
| `deFragmentoCompuesto` | `(texto, porDefecto) → {entrada, ignorados, ajeno}` | `ajeno: true` si el texto es un enlace de crédito (`v=`). |
| `aGuardadoCompuesto` / `desdeGuardadoCompuesto` | `(escenario) → string` / `(texto) → escenario \| null` | Formato `{c:1, escenario}`; lo inválido da `null`. |

## `comun.js`

`redondear`, `formatoPesos`, `formatoNumero`, `formatoFecha`, `leerNumero(texto) → número |
NaN`, `leerPares(fragmento) → objeto`. `core.js` reexporta los que ya exportaba.

## `graficas.js`

`geometriaCrecimiento(resultado, {real}) → {series: {aportado, intereses, real?}, ejeX, ejeY,
maximo}`; se dibuja con el `aSvg` existente (áreas apiladas, línea opcional).

## `pdf.js`

`generarPdfCompuesto(escenario, resultado, geometria, {fechaElaboracion, version}) →
Uint8Array`. `generarPdf` (crédito) produce los mismos bytes que antes del refactor para la
misma entrada (prueba de regresión con hash).
