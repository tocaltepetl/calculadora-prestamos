# Research: Calculadora del costo de un crédito

Fase 0 de [plan.md](plan.md). Cada punto: decisión, razón y alternativas consideradas.

## R1. Lo que ya existe (principio V)

Búsqueda del 2026-12-07:

- **CONDUSEF** ofrece un «Simulador de crédito personal y de nómina» (condusef.gob.mx) que
  compara productos reales de 30+ instituciones: pide monto, plazo, periodicidad e ingreso, y
  da pago, pago total y tabla de amortización semanal, quincenal o mensual. Fuentes:
  [IDC 2015](https://idconline.mx/juridico/2015/08/14/condusef-presenta-simulador-de-crditos),
  [IDC 2015b](https://idconline.mx/juridico/2015/10/26/app-para-elegir-el-mejor-crdito).
- **Banxico** publica la [Calculadora del CAT](https://www.banxico.org.mx/CAT/Explicaciones.html)
  (Circular 21/2009) para créditos personales, de nómina, automotrices e hipotecarios.
- **Bancos** (p. ej. [Banamex](https://www.banamex.com/es/personas/creditos/credito-personal/tabla-amortizacion.html))
  tienen simuladores de sus propios productos.
- La referencia de la imagen es otro simulador de este tipo (sin gráficas ni PDF y con plazos
  fijos).

**Decisión**: seguir. Lo que aporta este proyecto frente a lo existente: cualquier tasa y
cualquier plazo (no solo los productos de un catálogo), gráficas de saldo e intereses, PDF
descargable, IVA y comisión separados y explicados, código abierto y los datos en el navegador.

**Pendiente** (tarea de implementación, antes de publicar): revisar en navegador el simulador de
CONDUSEF y el [buscador de la PNT](https://buscador.plataformadetransparencia.org.mx/) (p. ej.
«simulador de crédito», «tabla de amortización» a CONDUSEF y Banxico) y anotar el resultado en
`docs/decisiones.md`. La calculadora no depende de datos del gobierno, salvo la tasa de IVA
(R4), así que no bloquea el plan.

## R2. Método de cálculo

**Decisión**: amortización francesa (pago fijo). Tasa por periodo `r = tasa anual nominal / m`,
con `m` = 52 (semanal), 26 (catorcenal), 24 (quincenal) o 12 (mensual).
Pago `A = P·r / (1 − (1 + r)^−n)`; con `r = 0`, `A = P / n`.

**Razón**: reproduce exactamente la referencia ($83,032.77 sin redondear; verificado) y es el
método de los simuladores de crédito al consumo en México.

**Alternativas**: capital fijo (alemán), descartado por ahora (la persona no lo pidió y los
créditos al consumo casi siempre usan pago fijo); intereses por días naturales, descartado
(R5).

## R3. Redondeo y dinero

**Decisión**:
- Saldo, intereses, IVA y pagos se guardan en **centavos enteros**.
- El pago se calcula en flotante y se redondea a centavos con **medio hacia arriba**.
- En cada periodo: `interés = redondear(saldo · r)`, `IVA = redondear(interés · tasaIVA)`,
  `capital = pago − interés − IVA`.
- **El último pago absorbe la diferencia**: su capital es el saldo que quede, de modo que el
  saldo final es 0 y la suma de capital es igual al monto.
- El núcleo también expone el **costo sin redondear** (`A·n − P`) solo para comparar con otros
  simuladores y para la prueba contra la referencia.

**Razón**: los pagos reales son en centavos; así la tabla cuadra (FR-008). Verificado con el caso
de referencia: pago $6,626.37, último $6,626.10, intereses $83,032.61 (vs. $83,032.77 sin
redondear, 16 centavos de diferencia que la explicación del método aclara).

**Alternativas**: redondear solo al mostrar (la tabla no cuadra al centavo); repartir la
diferencia entre todos los pagos (pagos distintos, más difícil de explicar); aritmética decimal
con una biblioteca (dependencia innecesaria: los enteros en centavos son exactos hasta
$90 billones).

## R4. IVA sobre intereses y comisión por apertura

**Decisión**:
- Tasa de IVA editable, **16 % por defecto** (tasa general, art. 1 de la Ley del IVA), con fuente
  y fecha de revisión en `public/js/datos.js`.
- **Pago fijo con IVA**: el pago se calcula con `r' = r · (1 + tasaIVA)`, y en cada periodo se
  separan interés, IVA y capital (R3). Así el pago sigue siendo fijo (FR-009a) y el saldo termina
  en 0, porque `saldo · r'` es exactamente interés + IVA.
- **Aviso** junto al interruptor: los intereses de créditos hipotecarios para casa habitación
  están exentos (art. 15, fr. X, inciso d, según
  [IDC 2026](https://idconline.mx/fiscal-contable/2026/05/19/pagas-hipoteca-asi-funciona-la-exencion-de-iva-por-casa-habitacion));
  los préstamos personales causan IVA en general
  ([IDC 2021](https://idconline.mx/fiscal-contable/2021/11/29/cuando-los-intereses-de-prestamos-estan-exentos-de-iva)).
  Antes de publicar se verifica el texto vigente en diputados.gob.mx.
- **Comisión por apertura**: porcentaje del monto o cantidad fija, cobrada el día de la
  disposición, fuera de la tabla (no se financia). Causa IVA si el IVA está activo. El resumen
  muestra «Costo total del crédito = intereses + IVA de intereses + comisión + IVA de comisión».

**Alternativas**: IVA sumado a un pago base (pago variable, rara vez así en contratos de pago
fijo); comisión financiada dentro del monto (posible en una versión posterior como opción).

## R5. Fechas de pago

**Decisión**: semanal +7 días, catorcenal +14, quincenal +15, mensual = mismo día del mes
siguiente (si no existe, el último día de ese mes, sin «arrastrar» el ajuste a los meses
siguientes). Los intereses no dependen de las fechas (periodos iguales). Fechas en UTC
puro (sin horas) para evitar errores de horario de verano.

**Alternativas**: quincenas 15 y fin de mes (más realista para nómina, pero más casos raros;
posible después); intereses por días naturales (requiere convención 360/365 que la persona no
conoce).

## R6. Plazo libre

**Decisión**: número + unidad (pagos, meses o años). Número de pagos
`n = redondear(meses · m / 12)` para meses y años; mínimo 1 y máximo el equivalente a 40 años
(2,080 pagos semanales). La página muestra el `n` resultante cuando la conversión no es exacta.

## R7. Tecnología de la página

**Decisión**: HTML, CSS y JavaScript sin compilación ni dependencias, como openboard. Scripts
clásicos con patrón UMD (`window.X` en el navegador, `module.exports` en Node) para que la página
abra como `file://` (los módulos ES no cargan desde `file://`) y el núcleo se pruebe en Node 22
con `node --test`.

**Alternativas**: TypeScript + esbuild como ofertas-reales (paso de compilación que la
constitución pide justificar; no hace falta para este tamaño); un framework (innecesario).

## R8. Gráficas

**Decisión**: SVG generado por funciones propias y puras (`public/js/graficas.js`) que devuelven
una **geometría** (puntos normalizados, ejes y marcas) a partir de la tabla; la misma geometría
se dibuja en SVG en la página y en trazos en el PDF.
- Gráfica 1: área del saldo restante por periodo.
- Gráfica 2: áreas apiladas de interés (+IVA) y capital por pago, y línea del interés acumulado
  en un eje secundario.
- Con más de 360 puntos se muestrea para dibujar (sin perder el primero, el último ni los
  máximos); los valores exactos salen de la tabla.
- Interacción: puntero, toque y flechas del teclado mueven una guía y muestran los valores del
  periodo; `role="img"`, `<title>`/`<desc>` y un resumen en texto (FR-012).
- Colores: dos tonos con contraste suficiente en claro y oscuro, también distinguibles por
  patrón/etiqueta.

**Alternativas**: Chart.js o similar por CDN (dependencia; no funciona sin conexión y el PDF
necesitaría rasterizar el canvas); canvas propio (peor accesibilidad e imagen borrosa en PDF).

## R9. PDF

**Decisión**: generador de PDF propio y mínimo (`public/js/pdf.js`, ~400 líneas), sin
dependencias: PDF 1.4, fuente estándar Helvetica / Helvetica-Bold con `WinAnsiEncoding`
(incluye á é í ó ú ñ ü ¿ ¡ y $), tablas de anchos de Helvetica para alinear números a la
derecha, gráficas como trazos vectoriales desde la geometría de R8, tabla paginada con
encabezado repetido y «Página X de Y». Descarga con `Blob` + `<a download>`; nombre
`credito-AAAA-MM-DD.pdf`. Funciona sin conexión y como `file://`.

**Razón**: cumple «sin dependencias» y «nada sale del navegador»; el contenido es simple (texto,
tablas, líneas); es determinista y se puede probar en Node (estructura, tabla `xref`, textos
esperados). Rendimiento: 520 renglones ≈ 12 páginas, muy por debajo de SC-004.

**Alternativas**: `window.print()` con hoja de estilos de impresión (se mantiene como respaldo
«Imprimir», pero no descarga un archivo y el resultado varía por navegador); jsPDF
(~350 KB, otra dependencia que vigilar; descartada salvo que el generador propio se complique
más de lo previsto, en cuyo caso se anota en `docs/decisiones.md`).

## R10. Guardar y compartir

**Decisión**:
- `localStorage`, clave `calculadora-prestamos:simulacion`, con `{"v": 1, ...}`; botón «Borrar
  lo guardado» (FR-015).
- Enlace con los datos en el fragmento `#…` (formato en
  [contracts/enlace-y-guardado.md](contracts/enlace-y-guardado.md)); se genera solo al pulsar
  «Copiar enlace»; al abrir un enlace, sus datos tienen prioridad pero no se guardan hasta que la
  persona calcule.

## R11. Publicación

**Decisión**: Cloudflare Worker solo con archivos estáticos que sirve `public/`, con los
workflows de la organización (`release.yml`, `desplegar.yml`, `pr-titulo.yml`, vistas previas),
beacon de Web Analytics a mano y `og.png`. Dominio: `calculadora-prestamo.tocaltepetl.org`
(confirmado el 2026-12-07).
