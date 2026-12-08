# Data Model: Calculadora de interés compuesto

Montos en **centavos enteros** al entrar; los resultados se calculan en coma flotante y se
redondean al centavo al salir (research R4).

## Escenario

| Campo | Tipo | Regla |
|---|---|---|
| `capitalInicial` | entero (centavos) | 0 ≤ x ≤ 10¹¹ (mil millones de pesos) |
| `aportacion` | entero (centavos) | 0 ≤ x ≤ 10¹¹; `capitalInicial + aportacion > 0` |
| `frecuenciaAportacion` | enum | `semanal` (52), `quincenal` (24), `mensual` (12), `trimestral` (4), `semestral` (2), `anual` (1) |
| `momentoAportacion` | enum | `inicio` \| `final` (por defecto `final`) |
| `tasaAnual` | número (%) | 0 ≤ x ≤ 100, hasta 4 decimales |
| `capitalizacion` | enum | `diaria` (365), `mensual` (12), `trimestral` (4), `semestral` (2), `anual` (1) |
| `plazo` | número | > 0, hasta 2 decimales; en años ≤ 100 |
| `unidadPlazo` | enum | `meses` \| `anios` |
| `inflacion` | número (%) o `null` | `null` = apagado; 0 ≤ x ≤ 100 |
| `impuesto` | número (%) o `null` | `null` = apagado; 0 ≤ x ≤ 100 |

Validación: `validarEscenario(entrada) → {ok, escenario?, errores: [{campo, mensaje}]}`, nunca
lanza; acepta textos del formulario («10,000», «10 000», «$10,000.50»).

## Resultado

| Campo | Descripción |
|---|---|
| `saldoFinal` | centavos, redondeado |
| `totalAportado` | centavos exactos: capital + aportaciones hechas |
| `intereses` | `saldoFinal − totalAportado` |
| `tasaEfectivaAnual` | `(1 + j/m)^m − 1`, en % |
| `tasaPorPeriodo` | tasa equivalente del periodo de la tabla |
| `periodosPorAnio` | 52, 24, 12, 4, 2 o 1 (o de capitalización si no hay aportaciones, máx. 12) |
| `numeroPeriodos` | completos; `fraccionFinal` en [0, 1) |
| `aniosPlazo` | duración en años |
| `periodos` | lista de **Periodo**, desde el 0 (inicio, con el capital) |
| `porAnio` | lista de **Periodo** agregada por año, desde el año 0 |
| `saldoReal` | si `inflacion`: `saldoFinal / (1 + π)^años`, redondeado; si no, `null` |
| `interesesNetos`, `saldoNeto` | si `impuesto`; si no, `null` |
| `avisos` | textos: plazo no exacto, inflación mayor que rendimiento, saldo muy grande |

## Periodo

| Campo | Descripción |
|---|---|
| `numero` | 1…n (y n+1 si hay fracción final); en `anios`, el número de año |
| `aportacion` | centavos aportados en el renglón |
| `interes` | diferencia de intereses acumulados redondeados |
| `interesAcumulado` | redondeado |
| `aportadoAcumulado` | centavos exactos |
| `saldo` | `aportadoAcumulado + interesAcumulado` |

Invariantes (probadas): `Σ periodos.aportacion = totalAportado`; `Σ periodos.interes =
intereses`; último `saldo = saldoFinal`; lo mismo para `porAnio`; con tasa 0, `intereses = 0`.

## Guardado y enlace

Ver [contracts/enlace-y-guardado.md](contracts/enlace-y-guardado.md).
