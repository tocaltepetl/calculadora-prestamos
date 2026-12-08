# Quickstart: validar la calculadora de interés compuesto

## Requisitos

Node 22 y un navegador. Sin instalar dependencias.

```sh
npm test          # todas las pruebas, incluidas las 49 de crédito sin cambios
npm run check     # sintaxis de cada script
```

Abrir `public/index.html` directo en el navegador (`file://`).

## Escenarios

1. **Portada**: se ven dos tarjetas; cada una abre su calculadora y cada calculadora enlaza a
   la otra y al inicio.
2. **Caso base (US1)**: $10,000, sin aportación, 10 %, capitalización anual, 3 años → saldo
   $13,310.00, aportado $10,000.00, intereses $3,310.00, tasa efectiva 10.00 %. Con
   capitalización mensual → $13,481.82 y tasa efectiva 10.47 %.
3. **Aportaciones**: agregar $1,000 mensuales; cambiar entre «al inicio» y «al final» → el
   saldo al inicio es mayor y la frase lo explica. Capital 0 con aportaciones → válido; capital
   0 y aportación 0 → error en el campo.
4. **Validación**: tasa −1, plazo 0, monto «abc» → mensaje junto al campo y sin cifras viejas.
5. **Gráfica y tabla (US2)**: dos áreas (lo que pusiste / lo que ganaste) que suman el saldo;
   flechas del teclado recorren los años; con plazo > 3 años la tabla es por año y se puede
   ver por periodo; la tabla cuadra con los totales al centavo.
6. **Plazo largo**: 100 años, capitalización diaria, aportaciones semanales → cifras completas
   sin romper el diseño y respuesta inmediata.
7. **Ajustes (US4)**: inflación 4 % con el caso base → saldo en pesos de hoy $11,832.54;
   inflación mayor que la tasa → la frase dice que se pierde poder de compra. Impuesto 20 % →
   intereses netos y saldo neto, con la aclaración de aproximación.
8. **Enlace y PDF (US3)**: «Copiar enlace», abrir en ventana privada → mismo escenario y barra
   sin datos. Alterar `#c=1&i=abc` → aviso «capital» y valor de ejemplo. Abrir un enlace `#v=1…`
   en la página de interés compuesto → aviso con enlace a crédito. PDF con «Página X de Y».
9. **Enlaces viejos (US5)**: abrir `public/index.html#v=1&m=76000&t=84&f=mensual&p=24&u=meses&d=2026-11-15`
   → termina en la calculadora de crédito con $6,626.37 de pago.
10. **Guardado**: recargar cada calculadora → conserva su último escenario; «Borrar lo
    guardado» en una no borra la otra.
11. **Accesibilidad y modos**: teclado, lector de pantalla, claro/oscuro, 320 px, consola sin
    errores.

## Tras desplegar

```sh
for u in https://calculadoras.tocaltepetl.org https://calculadora-prestamo.tocaltepetl.org; do
  curl -s $u/ | grep -c cloudflareinsights
  curl -s $u/interes-compuesto/ | grep -c cloudflareinsights
  curl -s -o /dev/null -w '%{http_code}\n' $u/og.png      # 200
done
```
