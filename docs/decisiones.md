# Decisiones

Registro de decisiones de calculadoras (antes calculadora-prestamos): qué se decidió, por qué y qué se descartó. Lo
más nuevo va al final. El detalle técnico está en
[`specs/001-calculadora-credito/research.md`](../specs/001-calculadora-credito/research.md).

## Por qué en tocaltepetl (2026-12-07)

- Una calculadora abierta del costo de un crédito, sin cuenta y con los datos solo en el
  navegador, como los demás proyectos de la organización. Sigue la
  [constitución](../.specify/memory/constitution.md) y las reglas comunes de `.github`.
- Inspiración: un simulador «Calcula el costo de tu crédito» con plazos fijos, sin gráficas ni
  PDF. La página no copia su diseño, marca ni textos.

## Lo que ya existe (búsqueda del 2026-12-07)

- **CONDUSEF**: [simuladores](https://www.condusef.gob.mx/?p=simuladores) de crédito personal y
  de nómina, hipotecario y automotriz. El de crédito personal y de nómina
  (`phpapps.condusef.gob.mx/condusef_personalnomina/`) pide monto, plazo, periodicidad e
  ingreso, y **compara productos de las instituciones**; no permite capturar una tasa libre.
- **Banxico**: [Calculadora del CAT](https://www.banxico.org.mx/CAT/Explicaciones.html)
  (Circular 21/2009), para conocer el Costo Anual Total con los flujos de un crédito.
- **Bancos**: simuladores de sus propios productos (p. ej. Banamex, tabla de amortización).
- **Plataforma Nacional de Transparencia**: el
  [buscador](https://buscador.plataformadetransparencia.org.mx/) respondió 403 a la consulta
  automática. **Pendiente**: buscar a mano «simulador de crédito» y «tabla de amortización»
  (solicitudes a CONDUSEF y Banxico) y anotar el resultado aquí.

Qué aporta este proyecto frente a lo anterior: cualquier tasa y cualquier plazo (no solo un
catálogo de productos), gráficas de saldo e intereses, PDF descargable, IVA y comisión
separados y explicados, enlace para compartir, código abierto y datos solo en el navegador.

## IVA sobre intereses (2026-12-07)

Texto vigente revisado en la
[Ley del IVA de la Cámara de Diputados](https://www.diputados.gob.mx/LeyesBiblio/pdf/LIVA.pdf)
(«Última reforma publicada DOF 12-11-2021»):

- **Art. 1**: «El impuesto se calculará aplicando a los valores que señala esta Ley, la tasa del
  16%». Es el valor por defecto en `public/js/datos.js`.
- **Art. 15, fr. X, inciso b)**: los intereses de bancos y otras entidades financieras están
  exentos, pero «no será aplicable … tratándose de créditos otorgados a personas físicas que no
  desarrollen actividades empresariales» ni a créditos con tarjeta de crédito. Es decir, un
  préstamo personal o de nómina a una persona física **sí** causa IVA sobre los intereses.
- **Art. 15, fr. X, inciso d)**: están exentos los intereses que «provengan de créditos
  hipotecarios o con garantía fiduciaria para la adquisición, ampliación, construcción o
  reparación de bienes inmuebles destinados a casa habitación».

Por eso el IVA es un ajuste opcional, apagado por defecto (para coincidir con la referencia), con
un aviso de la exención hipotecaria. No es asesoría fiscal.

## Método de cálculo (2026-12-07)

- **Pago fijo (amortización francesa)**, tasa por periodo = tasa anual ÷ 52, 26, 24 o 12.
  Reproduce la referencia ($83,032.77 de intereses sin redondear). Se descartó capital fijo
  (nadie lo pidió) e intereses por días naturales (exige una convención 360/365 que la persona
  no conoce).
- **Centavos enteros** con redondeo medio hacia arriba; el **último pago absorbe los centavos**
  para que la tabla cuadre. Con el caso de referencia da $83,032.61 (16 centavos menos que la
  referencia, que no redondea); la página lo explica en `docs/metodo.md`.
- **Con IVA el pago sigue fijo**: se calcula con `r·(1 + IVA)` y cada renglón separa interés, IVA
  y capital. Se descartó sumar el IVA a un pago base (pago variable).
- **Comisión por apertura** como porcentaje o cantidad fija, cobrada al disponer, fuera de la
  tabla; causa IVA si el IVA está activo.
- **Fechas**: +7, +14 o +15 días, o el mismo día del mes siguiente (si no existe, el último día
  de ese mes, sin arrastrar). Los intereses no dependen de las fechas.
- **Plazo libre**: número + unidad (pagos, meses o años), de 1 pago a 40 años.

## Tecnología (2026-12-07)

- **HTML, CSS y JavaScript sin compilación ni dependencias**, scripts clásicos UMD
  (`window.X` en el navegador, `module.exports` en Node) para que abra como `file://` y el
  núcleo se pruebe con `node --test`. Se descartó TypeScript + esbuild (paso de compilación
  innecesario para este tamaño).
- **Gráficas SVG propias** desde una «geometría» pura que también usa el PDF. Se descartó
  Chart.js (dependencia, no funciona sin conexión y el PDF tendría que rasterizar).
- **PDF propio y mínimo** (PDF 1.4, Helvetica, WinAnsi) generado en el navegador. Se descartó
  jsPDF (~350 KB de dependencia) y se conserva «Imprimir» como respaldo.
- **Guardado** en `localStorage` versionado; **enlace** con los datos en el fragmento `#`, solo
  cuando la persona lo pide.

## Despliegue (2026-12-07)

- Worker de Cloudflare solo con archivos estáticos (`wrangler.jsonc`, `public/`), con los
  workflows de la organización (versión por títulos de PR, aprobación en `production`, vistas
  previas por PR). Dominio: `calculadora-prestamo.tocaltepetl.org`
  (elegido el 2026-12-07).

## Conteo de visitas (2026-12-07)

- Beacon de Cloudflare Web Analytics, con el token del sitio tocaltepetl.org, antes de `</body>`
  en `public/index.html` y `public/404.html`. Es regla de la organización.
- Va a mano porque los Workers con archivos estáticos no reciben la inyección automática.
- Sin cookies ni datos personales. Se avisa al pie de la página y en el README, con enlace a la
  [política de privacidad común](https://github.com/tocaltepetl/.github/blob/main/docs/privacidad.md).
- No hay CSP. Si se agrega, debe permitir `script-src static.cloudflareinsights.com` y
  `connect-src cloudflareinsights.com`.

## Licencia MIT (2026-12-07)

- Como los demás proyectos de la organización.

## Implementación (2026-12-07)

- **Redondeo en plazos extremos.** Con pago fijo en centavos, un centavo de diferencia en el
  pago se multiplica por `((1 + r)^n − 1) / r` al final del plazo: unos $17 en una hipoteca a 30
  años al 12 %, pero millones de centavos a 40 años en pagos semanales al 30 % o más. No se puede
  evitar sin que los pagos dejen de ser iguales. Se eligió: probar el pago redondeado hacia abajo
  y hacia arriba, descartar el que liquida el crédito antes del último pago (dejaría pagos de
  $0) y quedarse con el que deja el ajuste final más chico. Si el último pago difiere más de 1 %,
  la página lo avisa. Se descartó repartir la diferencia entre todos los pagos (pagos distintos
  por centavos, contra la especificación).
- **Gráficas al ancho real.** El SVG se dibuja con el ancho del contenedor (300–640 px) para que
  las letras no se encojan en celular, y se vuelve a dibujar al cambiar el ancho de la ventana.
- **Escapes en expresiones regulares.** `pdf.js` usa `̀-ͯ` escrito con escapes y no
  con los caracteres combinantes, para que funcione aunque una página cargue el script sin
  `charset`.
- **Imagen para compartir.** `public/og.png` (1200×630) se genera con Inkscape desde
  `assets/brand/og.svg`.
- **Rendimiento** (Chromium sin interfaz, escritorio): recálculo con 2,080 pagos ≈ 82 ms (75 ms
  son la tabla), PDF de 24 pagos 2.6 ms y de 520 pagos 7.3 ms. Falta medir en celular.
- **Casos de referencia.** Solo 2 casos externos coinciden por ahora (ver
  [`metodo.md`](metodo.md#casos-de-referencia)); faltan 3 para cumplir el principio I.

## Interés compuesto (2026-12-07)

Segunda calculadora en el mismo sitio (feature `specs/002-interes-compuesto/`).

- **Lo que ya existe** (búsqueda del 2026-12-07): el
  [Simulador de Ahorro e Inversión de CONDUSEF](https://simulador.condusef.gob.mx/condusefahorro/)
  compara productos del catálogo de las instituciones, y la
  [calculadora de la GAT de Banxico](https://www.banxico.org.mx/waGAT/) calcula la Ganancia Anual
  Total de un producto. Esta calculadora acepta cualquier tasa, separa lo aportado de lo ganado,
  da la tabla completa, inflación e impuesto opcionales, PDF y enlace, y no envía datos. Enlaza a
  ambas desde «Cómo se calcula». No se buscó en la PNT: la función no usa datos del gobierno
  (tasa, inflación e impuesto los escribe la persona).
- **Mismo repo y sitio «calculadoras».** Se comparten formatos, gráficas, PDF, enlace, estilos y
  avisos (como openboard con sus juegos). El repo pasa a `tocaltepetl/calculadoras` y el dominio
  principal a `calculadoras.tocaltepetl.org`. Descartado: repo aparte (duplicaría el código) y
  mantener el nombre `calculadora-prestamo` (ya no describe el sitio).
- **El dominio anterior no redirige.** `localStorage` es por dominio: lo guardado en
  `calculadora-prestamo.tocaltepetl.org` solo se abre ahí, así que ese dominio sigue sirviendo
  las mismas páginas. No se migra entre dominios porque obligaría a pasar los datos por la URL.
  Los enlaces viejos (`/#v=1…`) los lleva la portada a `credito/`.
- **Worker con el mismo nombre interno** (`calculadora-prestamos`): renombrarlo crea otro Worker
  y obliga a mover a mano el dominio ya publicado. No se ve en ningún lado.

## Buscadores (2026-12-08)

El sitio no aparecía en buscadores: no había `noindex` ni `Disallow`, pero faltaban
`sitemap.xml` y `<link rel="canonical">`.

- **`robots.txt` y `sitemap.xml`** en `public/`, con las tres páginas (portada, crédito e interés
  compuesto). Sin `<lastmod>` para que no se quede viejo. Cloudflare antepone sus comentarios de
  «content signals» al `robots.txt`.
- **Canonical en `calculadoras.tocaltepetl.org`**, igual que `og:url`. El dominio anterior sigue
  sirviendo las mismas páginas (no redirige, ver «Interés compuesto»), así que el canonical evita
  que los buscadores las cuenten dos veces.
- **Alta en Search Console y Bing Webmaster Tools**: la hace el mantenedor con su cuenta, como
  propiedad de dominio `tocaltepetl.org`.
