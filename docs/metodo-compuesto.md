# Cómo se calcula el interés compuesto

Método de la calculadora de interés compuesto, para revisarlo o compararlo con otro simulador.
El código está en [`public/js/compuesto.js`](../public/js/compuesto.js) y las pruebas en
[`test/compuesto*.test.js`](../test/). El método del crédito está en [`metodo.md`](metodo.md).

## Datos

- **Capital inicial** y **aportación periódica**, en pesos; internamente en centavos enteros.
- **Frecuencia de la aportación** (`k` al año): semanal 52, quincenal 24, mensual 12,
  trimestral 4, semestral 2, anual 1. **Momento**: al inicio o al final de cada periodo.
- **Tasa anual nominal** `j` y **capitalización** (`m` al año): diaria 365, mensual 12,
  trimestral 4, semestral 2, anual 1.
- **Plazo** en meses o años, hasta 100 años.
- Opcionales: **inflación anual** `π` e **impuesto sobre intereses** `t`.

## Fórmula

Cada aportación gana intereses con la **tasa equivalente** de su periodo, como si estuviera
depositada ese tiempo con la capitalización elegida:

```text
r = (1 + j/m)^(m/k) − 1
```

Si no hay aportaciones, la tabla usa el periodo de capitalización (como máximo mensual).

En cada periodo, partiendo del capital inicial:

```text
al final del periodo:   S = S·(1 + r) + A
al inicio del periodo:  S = (S + A)·(1 + r)
```

Cuando aportación y capitalización coinciden, `r = j/m` y se obtiene la fórmula de los libros:
`VF = C·(1 + i)^n + A·((1 + i)^n − 1)/i` (vencida) o multiplicada por `(1 + i)` (anticipada).

**Tasa efectiva anual**: `(1 + j/m)^m − 1`. Es la que se compara con la GAT nominal que
publican las instituciones (la GAT además descuenta comisiones; ver la
[calculadora de Banxico](https://www.banxico.org.mx/waGAT/)).

**Plazo no exacto**: si el plazo no es un número entero de periodos (p. ej. 10 años y 4 meses
con capitalización anual), el último tramo `f` solo gana intereses, `S·(1 + r)^f`, sin
aportación, y la página lo avisa.

## Redondeo

- El saldo se calcula **sin redondeos intermedios** (los bancos redondean de formas distintas;
  el valor exacto es lo comprobable). Las aportaciones son centavos exactos.
- Al mostrar, los intereses acumulados se redondean al centavo, medio hacia arriba, y los
  intereses de cada renglón son la **diferencia de acumulados ya redondeados**. Así la suma de
  la tabla cuadra al centavo con los totales, por periodo y por año.
- Si el saldo pasara de $10 billones se rechaza el cálculo: más allá, los números de la
  computadora ya no conservan los centavos.

## Inflación e impuesto

- **Saldo en pesos de hoy** = saldo final / `(1 + π)^años`. Si la inflación es mayor que la tasa
  efectiva, la página avisa que se pierde poder de compra.
- **Impuesto**: intereses netos = intereses × `(1 − t)`; saldo neto = aportado + intereses
  netos. Es una aproximación: en México el ISR sobre intereses se retiene sobre el capital y se
  ajusta por el interés real en la declaración anual, lo que depende de cada caso.

## Casos de referencia

Fuente [PR]: «Problemas resueltos» de matemáticas financieras,
[Scalahed](https://gc.scalahed.com/recursos/files/r161r/w24670w/Problemas_resueltos.pdf)
(consultado el 2026-12-07). Todos coinciden **al centavo** (`test/compuesto-referencias.test.js`).

| # | Caso | Publicado | Esta calculadora |
|---|---|---|---|
| 1 | [PR] $4,000 anuales vencidos, 6 años, 7.3 % anual | $28,830.35 | $28,830.35 ✅ |
| 2 | [PR] $100 al final de cada mes, 6 % capitalizable mensualmente, 20 años | $46,204.09 | $46,204.09 ✅ |
| 3 | [PR] $301,239.17 al principio de cada año, 6 %, 5 años (anticipada) | $1,800,000.00 | $1,800,000.00 ✅ |
| 4 | [PR] $20,000 al 8 % capitalizable anualmente, 10 años 4 meses (plazo no exacto) | $44,300.52 | $44,300.52 ✅ |
| 5 | [PR] $100 al 5 % capitalizable trimestralmente, 10 años | $164.36 | $164.36 ✅ |
| 6 | [PR] $100 al 5 % capitalizable anualmente, 10 años | $162.89 | $162.89 ✅ |
| 7 | [Banxico GAT](https://www.banxico.org.mx/waGAT/): 9.95 % a 28 días, base 360 | 10.42 % | 10.42 % ✅ (convención de la GAT, no de esta calculadora) |

Revisados y **descartados**:

- En la misma fuente [PR], tres resultados tienen errores de dedo: «$100 al 5 % capitalizable
  semestralmente → $164.86» (la fórmula del propio documento da $163.86), «mensualmente →
  $164.20» (da $164.70) y «$2,000 semestrales 8½ años → $47,395.07» (da $47,395.02).
- [ADN40](https://www.adn40.mx/finanzas/2025-01-12/condusef-cantidad-ahorro-que-obtendras-cinco-anos-si-depositas-10-mil-pesos/),
  atribuido al simulador de CONDUSEF: $10,000 al 9.95 % por 5 años → $16,412.32. Con
  capitalización mensual da $16,412.35; la nota no detalla el método, así que solo se acepta
  como aproximado (±5 ¢).
