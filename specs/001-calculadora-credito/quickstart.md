# Quickstart: validar la calculadora

## Requisitos

- Node 22 o más reciente (solo para pruebas; la página no lo necesita).
- Un navegador. Opcional: `qpdf` para revisar el PDF.

## Pruebas automáticas

```sh
npm test      # node --test: núcleo, gráficas, enlace y PDF
npm run check # node --check en cada script
```

Esperado: todo en verde, incluidos los casos de
[contracts/core-api.md](contracts/core-api.md) y [contracts/pdf.md](contracts/pdf.md).

## Abrir la página

```sh
xdg-open public/index.html                      # como file://
python3 -m http.server -d public 8770           # o en http://localhost:8770
npx wrangler@4 dev                              # o como en producción (Worker con assets)
```

## Escenarios manuales

1. **Caso de referencia (historia 1)**: $76,000, 84 %, mensual, 24 meses, 15/11/2026 → pago
   $6,626.37, último $6,626.10, intereses $83,032.61, total $159,032.61, primer pago 15/12/2026,
   saldo final $0.00. «Cómo se calcula» menciona los $83,032.77 sin redondeo.
2. **Plazo libre**: 3.5 años quincenal → 84 pagos; 7 meses semanal → 30 pagos con aviso de
   redondeo.
3. **Validación**: monto vacío, tasa −1, plazo 0 → mensaje junto a cada campo, sin resultados.
4. **Gráficas (historia 2)**: saldo de $76,000 a $0; interés baja y capital sube; tocar o usar
   flechas muestra los valores del periodo. Con 40 años semanal siguen legibles en vista móvil.
5. **Ajustes (historia 4)**: IVA activo → columna IVA, pago fijo, saldo final $0; comisión 2 % →
   $1,520.00 + $243.20 de IVA en el resumen. Apagados → cifras del paso 1.
6. **PDF (historia 3)**: «Descargar PDF» → abre sin errores, con datos, resumen, ambas gráficas,
   24 renglones y aviso. Con 520 pagos: varias páginas, encabezados repetidos, «Página X de Y».
   `qpdf --check credito-2026-11-15.pdf` sin errores.
7. **Privacidad**: en las herramientas del navegador (Red), ninguna solicitud lleva datos de la
   simulación; solo el beacon de Cloudflare. Desconectar la red tras cargar: todo sigue
   funcionando.
8. **Enlace y guardado**: «Copiar enlace», abrir en otra pestaña → misma simulación. Recargar →
   se conserva. «Borrar lo guardado» → valores de ejemplo. Enlace alterado (`#v=1&m=abc`) →
   aviso y valor por defecto.
9. **Accesibilidad y modos**: todo con teclado; modo claro y oscuro; celular en vertical; lector
   de pantalla lee el resumen y la tabla; consola sin errores.

## Tras desplegar

```sh
curl -s https://calculadora-prestamo.tocaltepetl.org | grep cloudflareinsights
curl -s -o /dev/null -w '%{http_code}' https://calculadora-prestamo.tocaltepetl.org/og.png   # 200
```
