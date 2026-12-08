# Constitución de calculadora-prestamos

Proyecto cívico, **no oficial**, de la organización
[tocaltepetl](https://github.com/tocaltepetl). Hereda las reglas comunes de
[`.github`](https://github.com/tocaltepetl/.github): el
[CONTRIBUTING común](https://github.com/tocaltepetl/.github/blob/main/CONTRIBUTING.md),
el [código de conducta](https://github.com/tocaltepetl/.github/blob/main/CODE_OF_CONDUCT.md)
y la [política de privacidad](https://github.com/tocaltepetl/.github/blob/main/docs/privacidad.md).
Esta constitución no las repite: las aplica a una calculadora de préstamos y
agrega lo propio del proyecto. Si algo aquí contradice a `.github`, gana `.github`
y esta constitución se corrige.

## Principios fundamentales

### I. El cálculo vive aparte de la pantalla y se prueba

- Todo cálculo financiero (pago periódico, tabla de amortización, intereses,
  IVA sobre intereses, comisiones, CAT, pagos anticipados) MUST vivir en un
  módulo núcleo sin DOM, sin red y sin `localStorage`, que funcione igual en el
  navegador y en Node. La interfaz solo le pide resultados y los dibuja; MUST NOT
  calcular por su cuenta.
- El núcleo MUST tener pruebas con `node --test` que incluyan casos de
  referencia con resultado conocido de una fuente citada (p. ej. un ejemplo
  publicado por Banxico o CONDUSEF, o un contrato de ejemplo), además de casos
  límite: tasa 0 %, plazo de 1 periodo, montos muy grandes y muy pequeños.
- El dinero MUST manejarse con una regla de redondeo explícita y documentada
  (a centavos, en qué paso y con qué método), y la suma de la tabla de
  amortización MUST cuadrar con el monto prestado al centavo.
- Todo lo que llega de fuera (campos del formulario, parámetros de la URL,
  archivos importados, lo guardado en `localStorage`) es dato no confiable: se
  valida y lo inválido se rechaza con un mensaje claro, sin romper la página.

Razón: un error de centavos en una calculadora de préstamos es un error de
confianza. Separar el núcleo (como `core.js` en openboard o `src/motor.ts` en
ofertas-reales) permite probarlo desde la terminal y revisarlo sin la interfaz.

### II. Abrir y usar

- La calculadora MUST funcionar como página estática: sin cuenta, sin backend
  propio para calcular y, en lo posible, abriendo el `index.html` como `file://`.
  Si hace falta un paso de compilación, MUST justificarse en `docs/decisiones.md`.
- Las dependencias se evitan; cada una que entre MUST justificarse en
  `docs/decisiones.md`. Los servicios del sitio (p. ej. un formulario de
  reportes en un Worker) son opcionales: si fallan, la calculadora sigue.
- MUST funcionar en un celular en vertical y en pantalla grande, en modo claro
  y oscuro según el sistema, y con teclado. Los resultados MUST entenderse sin
  saber de finanzas: lenguaje claro y en español.

Razón: es la forma de todos los proyectos de la organización (camiones-basura-gdl,
openboard, ofertas-reales) y lo que permite que cualquiera la use y la revise.

### III. Los datos de la persona no salen de su navegador

- Montos, ingresos, tasas, nombres de bancos que la persona escriba y cualquier
  simulación MUST quedarse en su navegador. MUST NOT enviarse a ningún servidor
  ni a terceros.
- Lo guardado en `localStorage` MUST llevar número de versión de formato, y lo
  guardado con versiones anteriores MUST seguir abriéndose o migrarse.
- Compartir una simulación por enlace solo ocurre cuando la persona lo pide, y
  los datos MUST ir en el fragmento (`#…`) de la URL, que no llega al servidor.
- La única analítica permitida es el beacon de Cloudflare Web Analytics de la
  organización (sin cookies ni datos personales), avisado en la página con
  enlace a «Cómo cuidamos tu privacidad», en el README y en `docs/decisiones.md`.

Razón: la política de privacidad común lo exige y los datos de una deuda son
sensibles; así lo hace ofertas-reales con la cartera de tarjetas.

### IV. Transparente, verificable y no oficial

- La página MUST decir que el proyecto no es oficial, no está afiliado a ningún
  banco, financiera, CONDUSEF ni Banxico, y **no es asesoría financiera**; que
  las condiciones del contrato son las que valen.
- Cada resultado MUST poder explicarse: la página muestra los supuestos
  (tipo de tasa, periodicidad, si incluye IVA y comisiones) y enlaza a la
  fórmula o método en la documentación.
- Toda cifra externa que use el cálculo (tasa de IVA, definición y método del
  CAT, tasas de referencia) MUST llevar su fuente oficial y la fecha en que se
  revisó, en el código o en un archivo de datos, nunca como número suelto.
- MUST NOT usarse logos, nombres ni imágenes de dependencias, bancos o sus apps
  de forma que haga parecer oficial la página. La marca es la de tocaltepetl
  (`.github/brand`).

Razón: la calculadora compite con simuladores oficiales y de bancos; su valor
es ser abierta y comprobable, no parecer uno de ellos.

### V. Buscar lo que ya existe y anotar cada decisión

- Antes de avanzar con una función que dependa de datos o reglas del gobierno
  (CAT, simuladores y registros de CONDUSEF, tasas de Banxico, obligaciones de
  transparencia), MUST revisarse la publicación oficial (datos abiertos, sitio
  de la dependencia, SIPOT) y las solicitudes previas en el
  [buscador de la PNT](https://buscador.plataformadetransparencia.org.mx/), y
  anotarse qué se buscó, dónde y qué se encontró en `docs/decisiones.md`, también
  si no hubo nada.
- Si hace falta una solicitud de transparencia, primero va la prueba en seco
  (*dry-run*) de la [guía común](https://github.com/tocaltepetl/.github/blob/main/docs/solicitudes/README.md).
  Claude MUST NOT enviar solicitudes; solo las redacta.
- Cada decisión de diseño (fórmula elegida, redondeo, alcance, dependencias,
  despliegue) MUST quedar en `docs/decisiones.md` con fecha ISO, opciones
  consideradas, la elegida y por qué.

Razón: es regla de la organización y evita repetir lo que ya hacen CONDUSEF o
Banxico; si ya existe algo oficial, el proyecto debe explicar qué aporta además.

## Reglas de la organización

- **Licencia:** MIT, como los demás proyectos.
- **Idioma:** español en interfaz, documentación, comentarios, commits, issues y
  PRs (en issues y PRs también se vale inglés); inglés en nombres del código.
- **Publicación:** Cloudflare Worker con archivos estáticos y dominio propio
  bajo `tocaltepetl.org`. El beacon va a mano antes de `</body>` (los Workers
  con assets no lo inyectan); se verifica con
  `curl -s <url> | grep cloudflareinsights`. Si hay CSP, permite
  `script-src static.cloudflareinsights.com` y `connect-src cloudflareinsights.com`.
- **Imagen para compartir:** `og.png` (1200×630) y `favicon.svg`. Si el
  `.gitignore` excluye `*.png`, agrega `!public/*.png` y `!assets/brand/*.png`;
  `git check-ignore -v public/og.png` no debe imprimir nada, y tras desplegar
  `curl -s -o /dev/null -w '%{http_code}' <url>/og.png` debe dar 200.
- **Repo:** README con sección «Contribuir» que enlaza al CONTRIBUTING común; no
  se copian `CODE_OF_CONDUCT.md` ni un `CONTRIBUTING.md` genérico. Lo que aplique
  a todos los proyectos va en `.github`, no aquí.

## Flujo de trabajo y publicación

- **Cuenta:** commits, push y PRs con `tocaltepetl-dev`, nunca con la de
  trabajo; revisar `gh auth status` antes de push o PR.
- **PRs:** título en Conventional Commits, en español, minúscula, sin punto
  final; *squash merge*. `feat`/`fix`/`perf` publican versión; `docs`, `chore`,
  etc. no. Un cambio visible en la página (incluso solo texto) usa `fix` o `feat`.
- **Despliegue:** solo desde GitHub Actions, con los workflows de la
  organización (`release.yml` con aprobación en el ambiente `production`,
  `desplegar.yml` para publicar a mano `main` o un tag, `pr-titulo.yml`, vistas
  previas por PR). La versión se ve al pie de la página.
- **Puertas de calidad antes de abrir un PR:** pruebas del núcleo en verde,
  `node --check` en cada script, revisión en celular (o vista móvil) en modo
  claro y oscuro, y sin errores en la consola.

## Gobierno

- Esta constitución rige sobre las demás prácticas del repo, con la excepción
  de las reglas comunes de `.github` y el `CLAUDE.md` de la organización, que
  prevalecen.
- **Enmiendas:** por PR (tipo `docs`) que cambie este archivo, explique el
  motivo y, si afecta código existente, incluya o enlace el plan para ajustarlo.
  La enmienda se anota también en `docs/decisiones.md`.
- **Versiones:** SemVer. MAJOR al quitar o redefinir un principio de forma
  incompatible; MINOR al agregar un principio o sección, o ampliar una regla de
  forma material; PATCH para aclaraciones y redacción.
- **Cumplimiento:** cada plan (`/speckit-plan`) pasa la verificación contra
  estos principios, y cada PR la revisa. Una excepción MUST justificarse en el
  plan (sección de complejidad) y en `docs/decisiones.md`.

**Versión**: 1.0.0 | **Ratificada**: 2026-12-07 | **Última enmienda**: 2026-12-07
