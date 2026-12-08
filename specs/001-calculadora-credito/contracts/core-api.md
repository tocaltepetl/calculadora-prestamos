# Contrato: núcleo de cálculo (`public/js/core.js`)

Módulo puro: sin DOM, sin red, sin `localStorage`, sin `Date.now()` implícito. Se expone como
`window.CreditoCore` en el navegador y `module.exports` en Node. Tipos en
[../data-model.md](../data-model.md).

## `validar(entrada) → { ok: true, simulacion } | { ok: false, errores }`

- `entrada`: objeto con los campos de `Simulacion`, donde los valores pueden venir como texto
  del formulario («$76,000.00», «84 %», «3.5»).
- Normaliza: quita `$`, `,`, espacios y `%`; convierte el monto a centavos.
- `errores`: `[{campo, mensaje}]`, mensajes en español y para cualquier persona
  («Escribe un monto mayor que $0»).
- Nunca lanza excepción por datos malos.

## `calcular(simulacion) → Resultado`

- Precondición: `simulacion` viene de `validar` (si no, lanza `TypeError`).
- Determinista: la misma entrada da siempre el mismo resultado.
- Cumple las invariantes de `Resultado` del modelo de datos.
- < 50 ms para 2,080 periodos en un celular de gama media.

## `numeroPagos(plazo, unidadPlazo, periodicidad) → { n, exacto }`

## `fechasDePago(fechaDisposicion, periodicidad, n) → string[]`

Reglas de R5 (mes sin el día → último día del mes, sin arrastrar).

## `formatoPesos(centavos) → string`

`7600000 → "$76,000.00"`; negativos con signo «−». Igual en página y PDF.

## `formatoFecha(iso) → string`

`"2026-11-15" → "15/11/2026"`.

## `frase(resultado, simulacion) → string`

Frase en lenguaje claro, p. ej.: «Si el 15/11/2026 pides un crédito de $76,000.00 a 24 pagos
mensuales con una tasa de interés anual de 84 %, pagarás $6,626.37 cada mes y $83,032.61 de
intereses: en total $159,032.61.» Con ajustes, agrega IVA y comisión.

## `aFragmento(simulacion) → string` / `deFragmento(texto) → { simulacion, ignorados }`

Formato en [enlace-y-guardado.md](enlace-y-guardado.md). `deFragmento` nunca lanza:
lo inválido va en `ignorados` (nombres de campo) y se usan los valores por defecto.

## Casos de prueba obligatorios (`test/calcular.test.js`, `test/fechas.test.js` y `test/ajustes.test.js`)

| Caso | Esperado |
|---|---|
| $76,000, 84 %, mensual, 24 pagos | pago 662,637; último 662,610; intereses 8,303,261; `costoSinRedondeo` ≈ 83,032.77 |
| Mismo con IVA 16 % | pago fijo; saldo final 0; `ivaIntereses = Σ redondear(interés·0.16)` |
| Mismo con comisión 2 % e IVA | comisión 152,000; IVA comisión 24,320 |
| Tasa 0 %, $1,000, 3 pagos | 33,333 / 33,333 / 33,334; intereses 0 |
| 1 pago | un renglón; capital = monto |
| $50,000,000, 30 %, semanal, 40 años | sin pérdida de precisión; saldo final 0 |
| 7 meses semanal | n = 30, `exacto = false` |
| Fecha 2027-01-31 mensual | 2027-02-28, 2027-03-31, 2027-04-30 |
| ≥ 5 casos externos con fuente citada | coinciden al centavo (fuentes en `docs/metodo.md`) |
