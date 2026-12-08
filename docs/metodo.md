# Cómo se calcula

Método de la calculadora, para quien quiera revisarlo o comparar con otro simulador. El código
está en [`public/js/core.js`](../public/js/core.js) y las pruebas en [`test/`](../test/).

## Datos que se usan

- **Monto** (P), en pesos; internamente en centavos enteros.
- **Tasa de interés anual** nominal y fija, en porcentaje, **sin IVA** y sin incluir comisiones.
  No es el CAT (Costo Anual Total), que además incluye comisiones y otros cargos.
- **Forma de pago**: semanal (52 pagos al año), catorcenal (26), quincenal (24) o mensual (12).
- **Plazo**: en pagos, meses o años. El número de pagos es `n = redondear(meses × pagos al año / 12)`;
  si no da un número entero (p. ej. 7 meses en pagos semanales = 30.3), se redondea y la página
  lo avisa.
- **Fecha de disposición**: el día en que recibes el dinero; solo sirve para fechar los pagos.

## Pago fijo (amortización francesa)

Tasa por periodo `r = tasa anual / 100 / pagos al año`. Con `r > 0`:

```text
pago = P · r / (1 − (1 + r)^−n)
```

Con tasa 0 %, `pago = P / n`.

En cada periodo, sobre el saldo que queda:

```text
interés  = redondear(saldo × r)
IVA      = redondear(interés × tasa de IVA)      (0 si el IVA está apagado)
capital  = pago − interés − IVA
saldo    = saldo − capital
```

## Redondeo a centavos

- Todo se guarda en **centavos enteros**; el redondeo es **medio hacia arriba**.
- El pago se redondea a centavos. Un pago en centavos casi nunca deja el saldo exactamente en 0,
  así que **el último pago absorbe la diferencia**: su capital es el saldo que quede. Así la suma
  de los abonos a capital es igual al monto y el saldo final es $0.00, al centavo.
- Entre redondear el pago hacia abajo o hacia arriba se elige el que deja el ajuste final más
  chico, descartando el que liquidaría el crédito antes del último pago.
- En plazos muy largos con tasas altas (p. ej. 40 años en pagos semanales), un centavo de
  diferencia en el pago se multiplica millones de veces y el último pago puede ser muy distinto.
  La página lo avisa cuando el último pago difiere más de 1 % de los demás.

### Diferencia con otros simuladores

Muchos simuladores calculan el costo con el pago **sin redondear**. Ejemplo de la referencia:
$76,000 al 84 % anual, 24 pagos mensuales (r = 7 %):

| | Pago | Intereses |
|---|---|---|
| Sin redondear (como la referencia) | $6,626.3656 × 24 | **$83,032.77** |
| En centavos (esta calculadora) | $6,626.37 × 23 + $6,626.10 | **$83,032.61** |

Los 16 centavos de diferencia vienen solo del redondeo. La calculadora también calcula la cifra
sin redondear (`costoSinRedondeo`) para comprobar que la fórmula coincide.

## Fechas de pago

- Semanal, catorcenal y quincenal: se suman 7, 14 o 15 días a la fecha anterior.
- Mensual: el mismo día de cada mes; si ese día no existe (31 en un mes de 30, 29 de febrero en
  un año no bisiesto), el último día de ese mes, sin arrastrar el cambio a los meses siguientes.
- Los intereses **no** dependen de las fechas: todos los periodos valen lo mismo. No se usan
  días naturales (360/365), porque esa convención la conoce el banco, no quien pide el crédito.

## IVA y comisión por apertura (opcionales)

- **IVA sobre intereses** (16 % por defecto, art. 1 de la Ley del IVA). El pago sigue siendo
  fijo: se calcula con `r × (1 + tasa de IVA)`, y cada renglón separa interés, IVA y capital. Los
  intereses de créditos hipotecarios para casa habitación están exentos (art. 15, fr. X,
  inciso d); los préstamos personales a personas físicas sin actividad empresarial y las
  tarjetas de crédito sí causan IVA (inciso b). Ver [`decisiones.md`](decisiones.md).
- **Comisión por apertura**: porcentaje del monto o cantidad fija, que se paga al recibir el
  crédito (no se financia ni entra en la tabla). Si el IVA está activo, también causa IVA.
- **Costo total del crédito** = intereses + IVA de intereses + comisión + IVA de comisión: todo lo
  que pagas además de lo que te prestaron.

## Casos de referencia

Casos externos con los que se comprueba el cálculo (`test/calcular.test.js`):

| # | Fuente | Datos | Resultado publicado | Esta calculadora | Estado |
|---|---|---|---|---|---|
| 1 | Simulador «Calcula el costo de tu crédito» (captura de pantalla de la referencia, 15/11/2026) | $76,000, 84 % anual, mensual, 2 años | Costo financiero $83,032.77 | $83,032.77 sin redondear; $83,032.61 en centavos | ✅ coincide |
| 2 | [Perro Dinero, «Lo mínimo que debes saber sobre amortización»](https://perrodinero.substack.com/p/amortizacion) | Saldo $1,000,000, 10 % anual, mensual | Interés del primer mes $8,333.33 | $8,333.33 | ✅ coincide (solo primer periodo) |

Revisados y **descartados** (búsqueda del 2026-12-07):

- [Yotepresto](https://www.yotepresto.com/prestamos-personales), ejemplo representativo: $425,000
  al 18.6 % anual a 36 meses, «monto total a pagar $567,026.99 sin IVA». Con pago fijo da
  $557,747.67; la diferencia (~$9,279) sugiere que incluye comisiones u otra convención que el
  ejemplo no detalla.
- [The Money Best](https://themoneybest.com/revision-prestamo-personal-bbva/) sobre BBVA:
  $100,000 al 31 % a 36 meses, «pago mensual estimado $4,080». Con pago fijo da $4,300.11; es
  una fuente de terceros, sin método.
- La ficha del préstamo personal de BBVA y los simuladores de CONDUSEF no publican un ejemplo
  numérico con tabla.

**Pendiente**: reunir al menos 5 casos que coincidan al centavo (constitución, principio I).
Lo más prometedor: tablas de amortización reales de contratos (sin datos personales) o
ejemplos de libros de matemáticas financieras con tabla completa. Si tienes una, abre un issue.
