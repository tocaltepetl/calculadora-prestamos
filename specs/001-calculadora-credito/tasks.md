---

description: "Tareas para implementar la calculadora del costo de un crédito"
---

# Tasks: Calculadora del costo de un crédito

**Input**: Design documents from `/specs/001-calculadora-credito/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: Incluidas. La constitución (principio I) exige pruebas `node --test` del núcleo, y
los contratos (`contracts/core-api.md`, `contracts/pdf.md`, `contracts/enlace-y-guardado.md`)
fijan los casos obligatorios. Escribe cada prueba primero y comprueba que falle.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US5 de spec.md)
- Include exact file paths in descriptions

## Path Conventions

Proyecto único de página estática (ver plan.md): `public/` se publica, `test/` y `docs/` en la
raíz. Scripts clásicos UMD (`window.X` + `module.exports`), sin dependencias ni compilación.
Un archivo de pruebas por tema, para que las tareas `[P]` no editen el mismo archivo.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Inicializar el repo con las reglas de la organización y revisar lo que ya existe

- [X] T001 Inicializar git (`git init`, rama `main`), configurar autor `tocaltepetl-dev` (`355582983+tocaltepetl-dev@users.noreply.github.com`) y crear las carpetas `public/js/`, `test/`, `docs/`, `.github/workflows/` según plan.md
- [X] T002 [P] Crear `package.json` sin dependencias, `"private": true`, `"license": "MIT"`, `engines.node >=22` y scripts `test` (`node --test test/*.test.js`) y `check` (`node --check` sobre cada `public/js/*.js`)
- [X] T003 [P] Crear `LICENSE` (MIT, tocaltepetl), `.editorconfig` y `.gitignore` con `node_modules/`, `.wrangler/`, `*.png` y las excepciones `!public/*.png` y `!assets/brand/*.png`; comprobar que `git check-ignore -v public/og.png` no imprime nada
- [X] T004 [P] Crear `wrangler.jsonc`: Worker solo con assets (`assets.directory: "./public"`, `not_found_handling: "404-page"`), nombre `calculadora-prestamos`, `compatibility_date` igual a la de openboard (`../openboard/wrangler.jsonc`)
- [X] T005 [P] Crear `docs/decisiones.md` con las decisiones de research.md R1–R11 fechadas 2026-12-07 (opciones, elegida y por qué), la búsqueda inicial de lo existente (R1) y la entrada «Conteo de visitas», siguiendo el formato de `../openboard/docs/decisiones.md`
- [ ] T006 Revisar en navegador el simulador de crédito de CONDUSEF, la calculadora del CAT de Banxico y el buscador de la PNT («simulador de crédito», «tabla de amortización» a CONDUSEF y Banxico); verificar el texto vigente del art. 1 y del art. 15, fr. X de la Ley del IVA en diputados.gob.mx; anotar qué se buscó, dónde y qué se encontró en `docs/decisiones.md`, también si no hubo nada (principio V; depende de T005) — **Parcial (2026-12-07)**: Ley del IVA (texto oficial) y simuladores de CONDUSEF revisados y anotados; el buscador de la PNT respondió 403 a la consulta automática, falta buscar a mano.
- [X] T007 [P] Crear `README.md`: qué es, que no es oficial ni asesoría financiera, uso local (quickstart.md), privacidad (datos en el navegador + viñeta de Cloudflare Web Analytics con enlace a la política común), sección «Contribuir» que enlaza al CONTRIBUTING común y licencia

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Esqueleto del núcleo y de la página que usan todas las historias

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T008 [P] Crear `public/js/datos.js` (UMD, `window.CreditoDatos`) con la estructura vacía para la tasa de IVA y el texto de exención (`{valor, fuente, revisado}`); los valores se llenan en la historia 4 (T043), tras la revisión de T006
- [X] T009 [P] Escribir pruebas de formato en `test/formato.test.js`: `formatoPesos` (7600000 → «$76,000.00», negativos con «−», 0, $1,000 millones) y `formatoFecha` («2026-11-15» → «15/11/2026») según contracts/core-api.md
- [X] T010 Crear `public/js/core.js` con el envoltorio UMD (`window.CreditoCore` / `module.exports`), constantes de periodos por año (52/26/24/12, data-model.md `Simulacion.periodicidad`), `formatoPesos`, `formatoFecha` y la función interna `redondear` (medio hacia arriba, a centavos enteros; research.md R3) hasta que pase T009
- [X] T011 [P] Crear `public/estilos.css`: celular primero (sin desplazamiento horizontal desde 320 px de ancho, salvo dentro de la tabla), modo claro y oscuro con `prefers-color-scheme`, foco visible, estilos de formulario, resumen y tabla con números alineados a la derecha
- [X] T012 Crear `public/index.html`: estructura semántica (encabezado «Calcula el costo de tu crédito», formulario vacío, regiones para resumen, gráficas y tabla con `aria-live` en el resumen), aviso de no oficial / no asesoría / no afiliado / «valen las condiciones de tu contrato» (FR-017), pie con versión (`class="ver"`, «dev» en local), aviso de conteo de visitas con enlace a «Cómo cuidamos tu privacidad» (FR-019) y el beacon de Cloudflare Web Analytics del CLAUDE.md antes de `</body>`; carga `datos.js`, `core.js`, `app.js` como scripts clásicos
- [X] T013 Crear `public/js/app.js` funcional pero vacío: espera `DOMContentLoaded`, obtiene referencias a las regiones de `public/index.html` y expone un punto `actualizar()` que las historias van llenando
- [X] T014 Crear `public/favicon.svg` con la marca de tocaltepetl (`../.github/brand/favicon.svg` como base) y enlazarlo en `public/index.html`

**Checkpoint**: `npm test` y `npm run check` pasan; la página abre como `file://` con avisos y sin errores en consola

---

## Phase 3: User Story 1 - Saber cuánto me cuesta un crédito (Priority: P1) 🎯 MVP

**Goal**: Capturar monto, tasa, forma de pago, plazo libre y fecha, y ver pago, total, costo
financiero, frase clara y tabla de amortización.

**Independent Test**: $76,000, 84 %, mensual, 24 meses, 15/11/2026 → pago $6,626.37, último
$6,626.10, intereses $83,032.61, total $159,032.61, 24 renglones, primer pago 15/12/2026,
saldo final $0.00 (quickstart.md escenarios 1–3).

### Tests for User Story 1 ⚠️

> Escríbelas primero y comprueba que fallan.

- [X] T015 [P] [US1] Pruebas de `validar` en `test/validar.test.js`: normaliza «$76,000.00», «84 %», «3.5»; rechaza con `{campo, mensaje}` en español los límites de data-model.md `Simulacion.monto`, `Simulacion.tasaAnual` (aviso, no error, desde 200 %), `Simulacion.periodicidad`, `Simulacion.plazo`, `Simulacion.unidadPlazo` (incluido `pagos` no entero) y `Simulacion.fechaDisposicion`; nunca lanza excepción con entradas basura (`null`, objetos vacíos, textos)
- [X] T016 [P] [US1] Pruebas de `numeroPagos` y `fechasDePago` en `test/fechas.test.js`: 3.5 años quincenal → 84; 7 meses semanal → 30 con `exacto: false`; límite de 40 años; 2027-01-31 mensual → 2027-02-28, 2027-03-31, 2027-04-30; 2028-02-29 mensual → 2028-03-29, y 2028-01-29 mensual → 2028-02-29 (año bisiesto) y 2029-01-29 → 2029-02-28; semanal/catorcenal/quincenal suman 7/14/15 días (research.md R5, R6)
- [X] T017 [P] [US1] Pruebas de `calcular` y `frase` en `test/calcular.test.js` con los casos de contracts/core-api.md: referencia (pago 662,637, último 662,610, intereses 8,303,261, `costoSinRedondeo` ≈ 83,032.77), tasa 0 % ($1,000, 3 pagos → 33,333/33,333/33,334), 1 pago, $50,000,000 a 30 % semanal 40 años; las invariantes de data-model.md `Resultado` (Σ `Periodo.capital` = `Simulacion.monto`, último `Periodo.saldo` = 0, `Resultado.totalPagado` = monto + `Resultado.intereses` + `Resultado.ivaIntereses`, `Resultado.costoTotal` = `Resultado.intereses` sin ajustes); y el texto de `frase` del caso de referencia
- [ ] T018 [P] [US1] Buscar y anotar en la sección «Casos de referencia» de `docs/metodo.md` al menos 5 casos con tabla de pagos y fuente citada: primero ejemplos de CONDUSEF o Banxico; si no hay, fichas o contratos de bancos con tabla de amortización. Para cada caso: monto, tasa, periodicidad, plazo, pago, intereses totales y enlace; si una fuente usa otro método (días naturales, IVA sumado aparte), anotarlo y excluirlo — **Parcial (2026-12-07)**: 2 casos coinciden (la captura y el primer interés de Perro Dinero); Yotepresto y BBVA (terceros) no cuadran y se descartaron. Faltan 3 casos; ver `docs/metodo.md`.

### Implementation for User Story 1

- [X] T019 [US1] Implementar `validar(entrada)` en `public/js/core.js`: normalización de texto, conversión del monto a centavos y reglas de data-model.md `Simulacion.monto`, `Simulacion.tasaAnual`, `Simulacion.periodicidad`, `Simulacion.plazo`, `Simulacion.unidadPlazo` y `Simulacion.fechaDisposicion`; valores por defecto de esa tabla para los ajustes ausentes (data-model.md `Simulacion.iva.activo` = false, `Simulacion.comision.tipo` = «ninguna»)
- [X] T020 [US1] Implementar `numeroPagos` y `fechasDePago` en `public/js/core.js` con fechas en UTC sin horas (research.md R5, R6)
- [X] T021 [US1] Implementar `calcular(simulacion)` en `public/js/core.js`: amortización francesa en centavos enteros (research.md R2, R3); un objeto por periodo con data-model.md `Periodo` (`numero`, `fecha`, `pago`, `interes`, `iva` = 0, `capital`, `saldo`, `interesAcumulado`) y último pago con el ajuste; los campos de data-model.md `Resultado.pago`, `Resultado.ultimoPago`, `Resultado.numeroPagos`, `Resultado.numeroPagosExacto`, `Resultado.totalPagado`, `Resultado.intereses`, `Resultado.costoSinRedondeo`, `Resultado.fechaUltimoPago`, `Resultado.supuestos`, `Resultado.avisos` y `Resultado.periodos`; los de ajustes (`Resultado.ivaIntereses`, `Resultado.comision`, `Resultado.ivaComision`) en 0 y `Resultado.costoTotal` = `Resultado.intereses` hasta la historia 4; `TypeError` si la entrada no viene de `validar`
- [X] T022 [US1] Implementar `frase(resultado, simulacion)` en `public/js/core.js` (contracts/core-api.md)
- [X] T023 [US1] Agregar el formulario a `public/index.html`: monto (prefijo $), tasa anual (sufijo %), forma de pago (semanal/catorcenal/quincenal/mensual), plazo (número + unidad pagos/meses/años), fecha de disposición, con etiquetas, `inputmode` numérico, mensajes de error junto a cada campo (`aria-describedby`) y valores de ejemplo de data-model.md `Simulacion`
- [X] T024 [US1] En `public/js/app.js`: leer el formulario, llamar `validar` y `calcular` en cada cambio (sin botón obligatorio; con «Calcular» para teclado), mostrar errores por campo y ocultar resultados si hay errores (FR-004)
- [X] T025 [US1] En `public/js/app.js` y `public/index.html`: dibujar el resumen (pago, último pago si difiere, número de pagos y aviso si `Resultado.numeroPagosExacto` es falso, total pagado, costo financiero, fecha del último pago, frase) y los `Resultado.avisos`
- [X] T026 [US1] En `public/js/app.js`: dibujar la tabla de amortización (No., Fecha, Pago, Interés, Capital, Saldo) con `<caption>` y encabezados `scope`, construida con un solo `DocumentFragment` para que 2,080 renglones no bloqueen la página (SC-003)
- [X] T027 [US1] Completar `docs/metodo.md` (depende de T018): fórmula, tasa por periodo, regla de redondeo y ajuste del último pago, fechas, y el caso de referencia con la diferencia $83,032.77 vs. $83,032.61; enlazarlo desde «Cómo se calcula» y la lista de `Resultado.supuestos` en `public/index.html` (FR-009)
- [ ] T028 [US1] Agregar a `test/calcular.test.js` los casos de T018 y comprobar que coinciden al centavo (SC-001; depende de T018 y T021) — **Parcial**: agregados los 2 casos encontrados en T018.

**Checkpoint**: la historia 1 funciona sola: caso de referencia, plazo libre, validación y tasa 0 % (quickstart.md 1–3)

---

## Phase 4: User Story 2 - Ver en gráficas cómo avanza el crédito (Priority: P2)

**Goal**: Gráfica de saldo restante y gráfica de interés/capital por pago con interés
acumulado, interactivas y accesibles.

**Independent Test**: con el caso de referencia, el saldo va de $76,000 a $0 y el interés baja
mientras el capital sube; tocar o usar flechas muestra los valores exactos (quickstart.md 4).

### Tests for User Story 2 ⚠️

- [X] T029 [P] [US2] Pruebas en `test/graficas.test.js`: la geometría cumple data-model.md `Geometria.series` (x e y en 0..1, ≤ 360 puntos, conserva primero, último y máximos), `Geometria.ejeY` y `Geometria.ejeX` (etiquetas «redondas» en pesos y años o pagos) y `Geometria.maximo`; 24 y 2,080 periodos; el SVG generado contiene `role="img"`, `<title>` y `<desc>`

### Implementation for User Story 2

- [X] T030 [US2] Crear `public/js/graficas.js` (UMD, `window.CreditoGraficas`, sin DOM): `geometriaSaldo(periodos)` y `geometriaPagos(periodos)` (áreas apiladas de interés+IVA y capital, línea de interés acumulado en eje secundario) que devuelven data-model.md `Geometria.series` (muestreada), `Geometria.ejeY`, `Geometria.ejeX` y `Geometria.maximo` (research.md R8)
- [X] T031 [US2] En `public/js/graficas.js`: `aSvg(geometria, opciones)` que devuelve el texto SVG con ejes, etiquetas, series distinguibles también por trama o etiqueta, colores vía variables CSS para claro/oscuro, `role="img"`, `<title>` y `<desc>` con un resumen en texto (FR-012)
- [X] T032 [US2] En `public/index.html` y `public/estilos.css`: contenedores de ambas gráficas con su título, leyenda y resumen en texto; cargar `graficas.js`; tamaño legible en celular en vertical
- [X] T033 [US2] En `public/js/app.js`: insertar ambas gráficas tras cada cálculo y agregar la interacción (puntero, toque y flechas izquierda/derecha cuando la gráfica tiene foco) que mueve una guía y muestra fecha, pago, interés, capital y saldo del periodo en una región `aria-live` (FR-012)

**Checkpoint**: historias 1 y 2 funcionan; con 40 años semanal las gráficas siguen legibles

---

## Phase 5: User Story 5 - Compartir un cálculo con la URL (Priority: P2)

**Goal**: «Copiar enlace» genera una dirección que reproduce la simulación (datos en el
fragmento `#`, nunca en el servidor); además se recuerda la última simulación en el navegador
(FR-015, FR-016). El formato ya incluye los ajustes de la historia 4.

**Independent Test**: con el caso de referencia, copiar el enlace, abrirlo en una ventana
privada y ver los mismos datos y $83,032.61 de intereses (quickstart.md 8).

### Tests for User Story 5 ⚠️

- [X] T034 [P] [US5] Pruebas en `test/enlace.test.js` según contracts/enlace-y-guardado.md: ida y vuelta `deFragmento(aFragmento(x)) == x` con cientos de simulaciones al azar (incluidos data-model.md `Simulacion.iva` y `Simulacion.comision`), claves desconocidas ignoradas, valores inválidos en `ignorados` con valor por defecto, `v` desconocido, fragmentos truncados o vacíos sin excepción

### Implementation for User Story 5

- [X] T035 [US5] Implementar `aFragmento` y `deFragmento` en `public/js/core.js` con las claves de contracts/enlace-y-guardado.md, incluidas `iva` y `com`
- [X] T036 [US5] En `public/js/app.js` y `public/index.html`: al cargar, usar el fragmento si existe (avisando lo ignorado) y quitarlo de la barra con `history.replaceState`, o si no, lo guardado en `localStorage` (`calculadora-prestamos:simulacion`, `{v: 1, simulacion}`; JSON roto o versión desconocida → valores por defecto); guardar tras cada cálculo válido, salvo el cálculo inicial que viene de un enlace, que no se guarda hasta que la persona cambie un campo o pulse «Calcular» (contracts/enlace-y-guardado.md); botón «Borrar lo guardado»; botón «Copiar enlace» que genera el fragmento solo al pulsarlo, lo copia con `navigator.clipboard` y confirma, o muestra el enlace en un campo seleccionable si no se puede copiar; calcular no cambia la dirección del navegador (FR-015, FR-016)

**Checkpoint**: un enlace copiado reproduce la simulación en otra ventana; nada viaja al servidor

---

## Phase 6: User Story 3 - Guardar o compartir el resultado en PDF (Priority: P3)

**Goal**: Descargar un PDF con datos, resumen, gráficas, tabla completa, supuestos y aviso,
generado en el dispositivo.

**Independent Test**: con el caso de referencia, el PDF contiene las cifras de la página, ambas
gráficas y 24 renglones; con 520 pagos se pagina con encabezados y «Página X de Y»
(quickstart.md 6). Depende de las historias 1 y 2.

### Tests for User Story 3 ⚠️

- [X] T037 [P] [US3] Pruebas en `test/pdf.test.js` según contracts/pdf.md: cabecera `%PDF-1.4` y `%%EOF`, desplazamientos de `xref` correctos, textos «$83,032.61» y «Página 1 de», 24 periodos en ≤ 2 páginas, 520 periodos sin renglones perdidos, caracteres fuera de WinAnsi reemplazados sin romper el archivo, salida idéntica con la misma entrada; si `qpdf` está instalado, `qpdf --check` sin errores

### Implementation for User Story 3

- [X] T038 [US3] Crear `public/js/pdf.js` (UMD, `window.CreditoPdf`, sin DOM): escritor PDF 1.4 mínimo (objetos, flujos de contenido, `xref`, `trailer`), fuentes Helvetica y Helvetica-Bold con `WinAnsiEncoding`, tabla de anchos de Helvetica para medir texto y alinear a la derecha, y conversión de texto a WinAnsi (research.md R9)
- [X] T039 [US3] En `public/js/pdf.js`: `generarPdf(simulacion, resultado, geometrias, {fechaElaboracion, version})` con el contenido y orden de contracts/pdf.md (encabezado, datos capturados de data-model.md `Simulacion`, resumen con los campos de data-model.md `Resultado`, gráficas vectoriales desde data-model.md `Geometria.series`, `Geometria.ejeY` y `Geometria.ejeX`, tabla paginada con encabezado repetido y columna IVA solo si data-model.md `Simulacion.iva.activo`, supuestos y aviso, pie «Página X de Y»), tamaño carta y márgenes de 40 pt
- [X] T040 [US3] En `public/index.html` y `public/js/app.js`: botón «Descargar PDF» (activo solo con resultado válido) que llama `generarPdf` con la fecha de hoy y la versión del pie, y descarga `credito-AAAA-MM-DD.pdf` con `Blob` + `<a download>`; respaldo «Imprimir» con `window.print()` y hoja `@media print` en `public/estilos.css`

**Checkpoint**: historias 1, 2, 5 y 3 funcionan; el PDF abre sin errores en un lector

---

## Phase 7: User Story 4 - Ajustar el crédito a su caso (Priority: P3)

**Goal**: IVA sobre intereses y comisión por apertura opcionales, con desglose y costo total.

**Independent Test**: con el caso de referencia, IVA activo → pago fijo, columna IVA, saldo
final $0; comisión 2 % → $1,520.00 + $243.20 de IVA; apagados → cifras de la historia 1
(quickstart.md 5).

### Tests for User Story 4 ⚠️

- [X] T041 [P] [US4] Pruebas en `test/ajustes.test.js`: validación de data-model.md `Simulacion.iva.activo`, `Simulacion.iva.tasa`, `Simulacion.comision.tipo` y `Simulacion.comision.valor` (porcentaje vs. monto, monto ≤ `Simulacion.monto`); caso de referencia con IVA 16 % (pago fijo en todos los renglones menos el último, `Periodo.iva` = redondear(`Periodo.interes`·0.16), saldo final 0); comisión 2 % con IVA (`Resultado.comision` 152,000, `Resultado.ivaComision` 24,320, `Resultado.costoTotal` = suma de los cuatro); con ajustes apagados, resultado idéntico al del caso de referencia de T017 (FR-009d)

### Implementation for User Story 4

- [X] T042 [US4] En `public/js/core.js`: validar data-model.md `Simulacion.iva.activo`, `Simulacion.iva.tasa`, `Simulacion.comision.tipo` y `Simulacion.comision.valor`; en `calcular`, pago con `r' = r·(1 + tasaIVA)` y separación interés/IVA/capital por periodo (research.md R4), comisión e IVA de comisión, y data-model.md `Resultado.ivaIntereses`, `Resultado.comision`, `Resultado.ivaComision` y `Resultado.costoTotal`; supuestos y `frase` con los ajustes
- [X] T043 [US4] Llenar `public/js/datos.js` con la tasa de IVA general y el texto de exención para créditos hipotecarios de casa habitación verificados en T006, cada uno con `fuente` y `revisado` (research.md R4; depende de T006). En `public/index.html`: sección «Ajustes opcionales» con interruptor «Incluir IVA sobre intereses» + tasa editable (por defecto de `public/js/datos.js`) y el aviso de exención hipotecaria, y comisión por apertura (ninguna / porcentaje / cantidad fija + valor)
- [X] T044 [US4] En `public/js/app.js`: leer los ajustes, mostrar en el resumen intereses, IVA de intereses, comisión, IVA de comisión y costo total del crédito (FR-009c), y la columna IVA en la tabla solo cuando `Simulacion.iva.activo`

**Checkpoint**: las cinco historias funcionan

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Publicación, transparencia y validación final

- [X] T045 [P] Crear `public/og.png` (1200×630) con el nombre y la marca, y las etiquetas Open Graph y `description` en `public/index.html`
- [X] T046 [P] Copiar y adaptar de `../openboard/.github/workflows/` los workflows `release.yml`, `desplegar.yml`, `pr-titulo.yml`, `vista-previa.yml`, `vista-previa-fork.yml` y `pruebas.yml` (este último con `npm run check`, `npm test` y `wrangler deploy --dry-run`) en `.github/workflows/`, y el script de versión que usen
- [X] T047 [P] Crear `public/404.html` sencillo con enlace a la calculadora, el aviso de visitas y el beacon
- [ ] T048 Revisión de accesibilidad y tamaños en `public/index.html`, `public/estilos.css` y `public/js/app.js`: todo con teclado, contraste en claro y oscuro, lector de pantalla lee resumen, gráficas (resumen en texto) y tabla, y sin desplazamiento horizontal desde 320 px fuera de la tabla (FR-018) — **Parcial**: revisados etiquetas, errores con `aria-describedby`, `aria-live`, tabla con `caption` y `scope`, gráficas con `role=img` y resumen en texto, contraste, y captura a 320 px sin desplazamiento horizontal. Falta probar con un lector de pantalla real y recorrer todo con teclado en un navegador.
- [ ] T049 Medir rendimiento en vista móvil con CPU reducida: recálculo con 2,080 pagos < 0.5 s (SC-003), PDF de 24 pagos < 3 s y de 520 pagos < 10 s (SC-004); optimizar `public/js/app.js` o `public/js/pdf.js` si no se cumple y anotar las cifras en `docs/decisiones.md` — **Parcial**: en escritorio (Chromium sin interfaz) recálculo con 2,080 pagos ≈ 82 ms (tabla 75 ms), PDF de 24 pagos 2.6 ms y de 520 pagos 7.3 ms. Falta medir en celular o con CPU reducida.
- [ ] T050 Prueba con 5 a 10 personas sin conocimientos financieros (con la versión de vista previa): cronometrar cuánto tardan en obtener su pago y costo total (SC-002, < 1 min) y pedirles que expliquen las gráficas (SC-006, 9 de cada 10); anotar resultados y cambios en `docs/decisiones.md`, sin datos personales — **Pendiente**: requiere personas; no se puede automatizar.
- [ ] T051 Ejecutar los escenarios de `specs/001-calculadora-credito/quickstart.md` (1–9), incluida la revisión de la pestaña Red (SC-005) y el modo sin conexión, y anotar el resultado en `docs/decisiones.md` — **Parcial**: automatizados o revisados con Chromium sin interfaz los escenarios 1–6 y 8 (cifras, plazo libre, validación, gráficas, ajustes, PDF, enlace alterado); el código no hace solicitudes de red. Falta a mano: copiar enlace al portapapeles, interacción con puntero y teclado, modo sin conexión y la pestaña Red.
- [X] T052 Tras el primer despliegue: confirmar el subdominio en `docs/decisiones.md` y verificar `curl -s <url> | grep cloudflareinsights` y que `curl -s -o /dev/null -w '%{http_code}' <url>/og.png` dé 200; agregar el proyecto a `../.github/profile/README.md` (en un PR aparte en `.github`) — Verificado el 2026-12-07 tras publicar v0.1.0: la página responde 200 con el beacon y la versión, `og.png` da 200 como `image/png`, la página 404 trae el beacon y el cálculo de referencia sale igual en el sitio publicado.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: sin dependencias. T006 (revisión de lo existente) depende de T005 y bloquea la historia 4 (T043 llena `datos.js` con lo verificado; principio V)
- **Foundational (Phase 2)**: depende de Setup; bloquea todas las historias
- **US1 (Phase 3)**: depende de Foundational
- **US2 (Phase 4)**, **US5 (Phase 5)**, **US4 (Phase 7)**: dependen solo de US1 (`calcular`, T021)
- **US3 (Phase 6)**: depende de US1 y US2 (dibuja `Geometria` de T030)
- **Polish (Phase 8)**: después de las historias que se quieran publicar

### User Story Dependencies

- **US1 (P1)**: solo Foundational
- **US2 (P2)**: usa `Resultado.periodos` de US1
- **US5 (P2)**: usa US1; el formato del enlace ya incluye los ajustes de US4, que se aplican cuando US4 exista
- **US3 (P3)**: usa US1 y US2; la columna IVA aparece sola cuando US4 está
- **US4 (P3)**: usa US1 y la revisión de T006

### Within Each User Story

- Pruebas primero (deben fallar), luego `core.js` / `graficas.js` / `pdf.js`, luego `index.html` y `app.js`
- `core.js`, `app.js`, `index.html` y `docs/metodo.md` los tocan varias tareas: hazlas en orden, no en paralelo

### Parallel Opportunities

- Setup: T002–T005 y T007 en paralelo tras T001
- Foundational: T008, T009, T011 en paralelo; T014 después de T012
- US1: T015–T018 en paralelo (archivos distintos)
- Tras US1: US2, US5 y US4 por personas distintas; US3 tras US2
- Polish: T045–T047 en paralelo

---

## Parallel Example: User Story 1

```bash
# Pruebas e investigación de la historia 1, cada una en su archivo:
Task: "Pruebas de validar en test/validar.test.js"
Task: "Pruebas de numeroPagos y fechasDePago en test/fechas.test.js"
Task: "Pruebas de calcular y frase en test/calcular.test.js"
Task: "Buscar casos de referencia en docs/metodo.md"
```

## Parallel Example: después de US1

```bash
Task: "Crear public/js/graficas.js (US2)"
Task: "Pruebas en test/enlace.test.js (US5)"
Task: "Pruebas de IVA y comisión en test/ajustes.test.js (US4)"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1: Setup (T006, la revisión de lo existente, puede seguir en paralelo: solo bloquea la historia 4)
2. Phase 2: Foundational
3. Phase 3: US1
4. **Parar y validar**: quickstart.md escenarios 1–3
5. Se puede publicar ya (con T045–T047 y T052) como `feat`

### Incremental Delivery

1. Setup + Foundational
2. US1 → validar → publicar (MVP)
3. US2 (gráficas) y US5 (compartir por URL) → validar → publicar
4. US3 (PDF) y US4 (ajustes) → validar → publicar
5. Cada PR con título `feat:` o `fix:` (cambia la página), squash merge, aprobación en `production`

---

## Notes

- [P] = archivos distintos, sin dependencias pendientes
- La etiqueta [Story] liga cada tarea con su historia
- Verifica que cada prueba falle antes de implementar
- Antes de cada PR: `npm test`, `npm run check`, vista móvil en claro y oscuro, consola sin errores
- Commits con la cuenta `tocaltepetl-dev`, mensajes en español
