# Data Model: Calculadora del costo de un crédito

Datos planos (objetos y arreglos serializables). Dinero en **centavos enteros**; tasas en
**porcentaje** tal como lo escribe la persona; fechas como texto `AAAA-MM-DD`. Reglas de cálculo
en [research.md](research.md) (R2–R6).

## Simulacion (entrada)

| Campo | Tipo | Validación | Por defecto |
|---|---|---|---|
| `monto` | entero (centavos) | 100 ≤ monto ≤ 100,000,000,000 ($1 a $1,000 millones) | 7,600,000 |
| `tasaAnual` | número (%) | 0 ≤ tasa ≤ 1,000; ≥ 200 muestra aviso «tasa inusualmente alta» | 84 |
| `periodicidad` | `"semanal" \| "catorcenal" \| "quincenal" \| "mensual"` | uno de la lista; en la página y la especificación se llama «forma de pago» | `"mensual"` |
| `plazo` | número | > 0; hasta 1 decimal | 2 |
| `unidadPlazo` | `"pagos" \| "meses" \| "anios"` | uno de la lista; `pagos` debe ser entero | `"anios"` |
| `fechaDisposicion` | `AAAA-MM-DD` | fecha válida entre 1990-01-01 y 2100-12-31 | hoy |
| `iva.activo` | booleano | | `false` |
| `iva.tasa` | número (%) | 0 ≤ tasa ≤ 100 | 16 |
| `comision.tipo` | `"ninguna" \| "porcentaje" \| "monto"` | | `"ninguna"` |
| `comision.valor` | número | porcentaje: 0–100 %; monto: centavos, 0 ≤ valor ≤ `monto` | 0 |

Reglas derivadas:
- `periodosPorAnio` = 52 / 26 / 24 / 12.
- `numeroPagos` = `plazo` si `unidadPlazo = "pagos"`; si no,
  `redondear(meses · periodosPorAnio / 12)` con `meses = plazo` o `plazo · 12`.
  Debe quedar entre 1 y el equivalente a 40 años; `numeroPagosExacto` (booleano) indica si la
  conversión no tuvo redondeo.

Errores de validación: lista de `{campo, mensaje}` en español, uno por campo inválido. Con
cualquier error no se produce `Resultado`.

## Resultado (salida)

| Campo | Tipo | Qué es |
|---|---|---|
| `pago` | centavos | Pago fijo por periodo (todos menos, quizá, el último) |
| `ultimoPago` | centavos | Pago final, con el ajuste de centavos |
| `numeroPagos` | entero | n |
| `numeroPagosExacto` | booleano | ver arriba |
| `totalPagado` | centavos | Suma de los pagos de la tabla |
| `intereses` | centavos | Suma de intereses (costo financiero) |
| `ivaIntereses` | centavos | Suma del IVA de intereses (0 si inactivo) |
| `comision` | centavos | Comisión por apertura |
| `ivaComision` | centavos | IVA de la comisión (0 si inactivo o sin comisión) |
| `costoTotal` | centavos | `intereses + ivaIntereses + comision + ivaComision` |
| `costoSinRedondeo` | número (pesos) | `A·n − P` sin redondear ni IVA, solo para comparar |
| `fechaUltimoPago` | `AAAA-MM-DD` | |
| `supuestos` | lista de textos | Lo que se asumió (tasa nominal fija, periodos iguales, IVA…) |
| `avisos` | lista de textos | P. ej. tasa alta, plazo redondeado |
| `periodos` | `Periodo[]` | La tabla |

Invariantes (probadas en `test/calcular.test.js`):
- `sum(periodos.capital) = monto` y `periodos[n-1].saldo = 0`.
- `totalPagado = monto + intereses + ivaIntereses`.
- Con `iva.activo = false` y `comision.tipo = "ninguna"`: `costoTotal = intereses`.
- Con tasa 0: `intereses = 0` y cada pago = `monto / n` (centavos repartidos al último).

## Periodo (renglón de la tabla)

| Campo | Tipo |
|---|---|
| `numero` | entero, 1..n |
| `fecha` | `AAAA-MM-DD` |
| `pago` | centavos |
| `interes` | centavos |
| `iva` | centavos |
| `capital` | centavos |
| `saldo` | centavos (después del pago) |
| `interesAcumulado` | centavos (interés + IVA acumulados) |

## Geometria (para gráficas en página y PDF)

Generada desde `Resultado.periodos` por `graficas.js`:
- `series`: listas de puntos `{x: 0..1, y: 0..1, periodo}` (muestreadas a ≤ 360 puntos).
- `ejeY`: marcas `{y: 0..1, etiqueta: "$40,000"}` con valores «redondos».
- `ejeX`: marcas `{x: 0..1, etiqueta: "2027"}` (años o números de pago).
- `maximo`: valor en centavos que corresponde a `y = 1`.

## Estado guardado y enlace

Formatos versionados en [contracts/enlace-y-guardado.md](contracts/enlace-y-guardado.md).
Ciclo: *vacío* → (abrir enlace o lo guardado) → *simulación cargada* → (cambiar un dato válido)
→ *calculado y guardado* → (Borrar lo guardado) → *vacío con valores de ejemplo*.
