---

description: "Tareas de la calculadora de interés compuesto"
---

# Tasks: Calculadora de interés compuesto

**Input**: Design documents from `/specs/002-interes-compuesto/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: obligatorias para el núcleo y lo compartido (constitución, principio I). Se escriben
antes de la implementación y deben fallar primero.

**Organization**: por historia de usuario; cada fase es un incremento que se puede probar solo.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: se puede hacer en paralelo (archivos distintos, sin dependencias pendientes)
- **[Story]**: historia de la spec (US1…US5)

## Path Conventions

Sitio estático en `public/`, scripts en `public/js/`, pruebas en `test/`, documentación en
`docs/`. Rutas relativas a la raíz del repo.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: dejar lista la rama y la base de regresión antes de mover código.

- [X] T001 Guardar la huella SHA-256 del PDF de crédito con su texto actual (caso de referencia, fecha fija) en `test/pdf.test.js` para comparar durante el refactor de T005 (contrato `compuesto-api.md`, sección `pdf.js`)
- [X] T002 [P] Agregar en `docs/decisiones.md` la sección «Interés compuesto (2026-12-07)» con lo de research R1 (herramientas oficiales revisadas, PNT no aplica) y R2 (nombre, dominio, Worker)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: código compartido y nueva estructura de carpetas. Ninguna historia empieza antes.

**⚠️ CRITICAL**: al terminar la fase, las 49 pruebas de crédito pasan sin cambiar sus valores esperados.

- [X] T003 [P] Escribir `test/comun.test.js` con `redondear`, `formatoPesos`, `formatoNumero`, `formatoFecha`, `leerNumero` («10,000», «10 000», «$10,000.50», «abc» → NaN) y `leerPares` (contrato `compuesto-api.md`, sección `comun.js`)
- [X] T004 Crear `public/js/comun.js` (UMD, `window.CalculoComun`) moviendo esas funciones desde `public/js/core.js`; `core.js` las importa y las sigue exportando con los mismos nombres
- [X] T005 Separar `public/js/pdf.js` en primitivas reutilizables (página, texto con WinAnsi, tabla paginada con encabezado repetido, dibujo de geometría de gráfica, «Página X de Y») y armado de crédito `generarPdf`; el hash de T001 no cambia
- [X] T006 Mover `public/index.html` a `public/credito/index.html` con rutas `../js/…`, `../estilos.css`, `../favicon.svg`; `og:url` a `https://calculadoras.tocaltepetl.org/credito/`; cargar `../js/comun.js` antes de `core.js`
- [X] T007 Actualizar los workflows `.github/workflows/release.yml` y `.github/workflows/desplegar.yml` para que el marcador de versión se reemplace en todos los `public/**/index.html` (y falle si alguno no lo tiene), y `package.json` (`check`) para revisar también scripts nuevos
- [X] T008 Comprobar `npm test` y `npm run check` en verde, y abrir `public/credito/index.html#v=1&m=76000&t=84&f=mensual&p=24&u=meses&d=2026-11-15` en Chromium sin interfaz con pago $6,626.37

**Checkpoint**: crédito funciona igual desde `credito/`; lo común está en `comun.js` y `pdf.js`.

---

## Phase 3: User Story 1 - Saber cuánto tendré al final (Priority: P1) 🎯 MVP

**Goal**: con capital, aportación, tasa, capitalización y plazo, ver saldo final, aportado, intereses, tasa efectiva y frase.

**Independent Test**: $10,000 al 10 % anual, 3 años, sin aportación: $13,310.00 (anual) y $13,481.82 (mensual).

### Tests for User Story 1 ⚠️

- [X] T009 [P] [US1] Escribir `test/compuesto.test.js`: validación de cada campo de data-model.md `Escenario.capitalInicial`, `Escenario.aportacion`, `Escenario.frecuenciaAportacion`, `Escenario.momentoAportacion`, `Escenario.tasaAnual`, `Escenario.capitalizacion`, `Escenario.plazo` y `Escenario.unidadPlazo` (incluida la regla `capitalInicial + aportacion > 0`), sin lanzar nunca
- [X] T010 [P] [US1] En `test/compuesto-referencias.test.js`, casos de referencia de research R8 (1, 2, 4 exactos; 3 con tolerancia de 5 ¢ y nota), al menos 2 casos de anualidad vencida y anticipada de fuente citada (si no se encuentran, documentarlo como pendiente en `docs/metodo-compuesto.md`, como en la 001), y las invariantes de data-model.md `Periodo` (sumas de aportación e interés, último saldo) para periodos y años
- [X] T011 [US1] En `test/compuesto.test.js` (después de T009, mismo archivo), límites: tasa 0, un solo periodo, plazo no exacto (aviso y fracción final sin aportación), 100 años con capitalización diaria y aportación semanal (< 200 ms en Node), saldo mayor a 10¹³ pesos (error), capital 0 con aportación

### Implementation for User Story 1

- [X] T012 [US1] Crear `public/js/compuesto.js` (UMD, `window.CalculoCompuesto`) con `validarEscenario` según data-model.md `Escenario.capitalInicial`, `Escenario.aportacion`, `Escenario.frecuenciaAportacion`, `Escenario.momentoAportacion`, `Escenario.tasaAnual`, `Escenario.capitalizacion`, `Escenario.plazo`, `Escenario.unidadPlazo`, `Escenario.inflacion` y `Escenario.impuesto` (los dos últimos aceptan `null`)
- [X] T013 [US1] Implementar `calcularCompuesto` en `public/js/compuesto.js`: tasa equivalente, inicio/final, fracción final (research R3), redondeo por diferencia de acumulados (R4), `periodos` y `anios`, `tasaEfectivaAnual`, avisos (data-model.md `Resultado`)
- [X] T014 [US1] Implementar `fraseCompuesto` y `escenarioPorDefecto` en `public/js/compuesto.js`
- [X] T015 [US1] Crear `public/interes-compuesto/index.html`: aviso no oficial, formulario (campos de US1), resumen (saldo, aportado, intereses, tasa efectiva), frase con `aria-live`, «Cómo se calcula» (fórmula, redondeo, frecuencias distintas, enlaces a CONDUSEF y Banxico), privacidad, pie con `<span class="ver">dev</span>` y beacon antes de `</body>`
- [X] T016 [US1] Crear `public/js/app-compuesto.js`: leer y validar el formulario, errores con `aria-invalid`/`aria-describedby`, recálculo al cambiar, sin cifras viejas cuando hay error
- [X] T017 [P] [US1] Agregar a `public/estilos.css` lo que falte para la nueva página (reusar clases de crédito)
- [X] T018 [US1] Escribir `docs/metodo-compuesto.md` con fórmula, tasa equivalente, redondeo, fracción final, relación con la GAT y tabla de casos de referencia con fuentes

**Checkpoint**: la calculadora nueva da saldo correcto abriendo `public/interes-compuesto/index.html`.

---

## Phase 4: User Story 2 - Ver cómo crece en el tiempo (Priority: P2)

**Goal**: gráfica aportado/intereses y tabla por año o periodo.

**Independent Test**: con aportación mensual, las dos áreas suman el saldo final en el último punto y la tabla cuadra con los totales.

### Tests for User Story 2 ⚠️

- [X] T019 [P] [US2] Escribir `test/crecimiento.test.js`: `geometriaCrecimiento` con ≤ 360 puntos, áreas apiladas que suman el saldo, ejes, línea de valor real solo si hay inflación

### Implementation for User Story 2

- [X] T020 [US2] Implementar `geometriaCrecimiento` en `public/js/graficas.js` y, si hace falta, soporte de áreas apiladas en `aSvg` sin cambiar el SVG de crédito (pruebas de `test/graficas.test.js` intactas)
- [X] T021 [US2] En `public/interes-compuesto/index.html` y `public/js/app-compuesto.js`: gráfica al ancho real, descripción en texto, guía con puntero, toque y flechas, zona `aria-live` de detalle
- [X] T022 [US2] Tabla en `public/interes-compuesto/index.html` y `public/js/app-compuesto.js`: por año si el plazo pasa de 3 años con botón «Ver por periodo», `caption`, `scope`, cifras con `formatoPesos`

**Checkpoint**: US1 + US2 funcionan juntas.

---

## Phase 5: User Story 3 - Compartir y guardar el escenario (Priority: P2)

**Goal**: enlace, PDF y último escenario guardado.

**Independent Test**: copiar el enlace del caso base, abrirlo en ventana privada y ver lo mismo; PDF con resumen, gráfica, tabla y «Página X de Y».

### Tests for User Story 3 ⚠️

- [X] T023 [P] [US3] Escribir `test/compuesto-enlace.test.js`: ida y vuelta con 500 escenarios aleatorios, campos inválidos → `ignorados`, `c` desconocido, enlace de crédito → `ajeno`, guardado `{c:1}` válido e inválido (contrato `enlace-y-guardado.md`)
- [X] T024 [P] [US3] Escribir `test/pdf-compuesto.test.js`: estructura (xref, `Length`), páginas con 100 años por periodo, encabezados repetidos, determinismo, texto con acentos

### Implementation for User Story 3

- [X] T025 [US3] Implementar `aFragmentoCompuesto`, `deFragmentoCompuesto`, `aGuardadoCompuesto` y `desdeGuardadoCompuesto` en `public/js/compuesto.js`
- [X] T026 [US3] Implementar `generarPdfCompuesto` en `public/js/pdf.js` con las primitivas de T005
- [X] T027 [US3] En `public/js/app-compuesto.js`: carga con prioridad fragmento > guardado > ejemplo y `history.replaceState`, avisos con nombres en español, guardado con espera de 120 ms (no en la carga), «Copiar enlace» con respaldo manual, «Descargar PDF», «Imprimir», «Borrar lo guardado» solo de su clave

**Checkpoint**: US1–US3 completas.

---

## Phase 6: User Story 4 - Valor real y después de impuestos (Priority: P3)

**Goal**: inflación y impuesto opcionales.

**Independent Test**: caso base con inflación 4 % → $11,832.54 en pesos de hoy.

### Tests for User Story 4 ⚠️

- [X] T028 [P] [US4] En `test/compuesto-ajustes.test.js`: data-model.md `Resultado.saldoReal`, `Resultado.interesesNetos` y `Resultado.saldoNeto` con y sin ajustes, inflación mayor que la tasa (aviso), impuesto 0 y 100 %

### Implementation for User Story 4

- [X] T029 [US4] Calcular `saldoReal`, `interesesNetos`, `saldoNeto` y su frase en `public/js/compuesto.js` (research R5)
- [X] T030 [US4] `<details>` «Ajustes opcionales» en `public/interes-compuesto/index.html` y `public/js/app-compuesto.js` con inflación e impuesto, cifras extra en el resumen, línea de valor real en la gráfica, aclaración de aproximación fiscal; incluirlos en enlace, guardado y PDF

**Checkpoint**: todas las historias de la calculadora completas.

---

## Phase 7: User Story 5 - Moverse entre las dos calculadoras (Priority: P3)

**Goal**: portada, navegación, enlaces viejos y dominio nuevo.

**Independent Test**: de crédito a interés compuesto en un clic y de vuelta; un enlace `/#v=1…` abre crédito con los mismos datos.

### Tests for User Story 5 ⚠️

- [X] T031 [P] [US5] Escribir `test/sitio.test.js`: cada `public/**/index.html` tiene beacon, aviso no oficial, `<span class="ver">` y `og:image`, y `public/404.html` tiene beacon y aviso; ningún `public/js/*.js` usa `fetch`, `XMLHttpRequest`, `sendBeacon` ni `WebSocket` (FR-114); la portada contiene la redirección de `#v=` a `credito/` y de `#c=` a `interes-compuesto/` (contrato `sitio.md`)

### Implementation for User Story 5

- [X] T032 [US5] Crear la portada `public/index.html` con dos tarjetas, avisos, privacidad, beacon y el script en línea de redirección de enlaces viejos (antes de dibujar; `index.html` en `file://`)
- [X] T033 [US5] Navegación «Inicio · Crédito · Interés compuesto» en `public/credito/index.html` y `public/interes-compuesto/index.html`, y enlaces en `public/404.html`
- [X] T034 [US5] Aviso en `public/js/app.js` cuando un enlace de interés compuesto (`#c=`) llega a crédito, con enlace a la otra calculadora
- [X] T035 [US5] `wrangler.jsonc`: agregar `calculadoras.tocaltepetl.org` como segundo `custom_domain` (el principal), conservar `calculadora-prestamo.tocaltepetl.org` **sin redirección** (research R2) y el nombre del Worker; cambiar `SITIO` en `public/js/pdf.js` al dominio nuevo y actualizar la huella de T001 en el mismo commit, con nota de que el único cambio es el dominio; URL del ambiente en `.github/workflows/release.yml` y `.github/workflows/desplegar.yml`
- [X] T036 [US5] Regenerar `public/og.png` desde `assets/brand/og.svg` con «Calculadoras: crédito e interés compuesto» y el dominio nuevo; verificar que no la ignore git
- [ ] T037 [US5] Renombrar el repo a `tocaltepetl/calculadoras` con `gh repo rename` (cuenta `tocaltepetl-dev`), actualizar el remoto, la página principal del repo, y los enlaces a GitHub en `public/**/*.html`, `README.md`, `docs/*.md`, `.github/scripts/siguiente-version.sh`

**Checkpoint**: sitio completo con dos calculadoras.

---

## Phase 8: Polish & Cross-Cutting Concerns

- [X] T038 [P] Actualizar `README.md` (dos calculadoras, estructura, privacidad), `docs/decisiones.md` (lo guardado por dominio R2, fórmula R3, redondeo R4, impuesto R5, código compartido R6, rendimiento medido) y la sección de privacidad de las páginas («lo que guardas queda en tu navegador y en la dirección donde lo guardaste»)
- [X] T039 Revisión visual con Chromium sin interfaz de las tres páginas en 390 px y 320 px, claro y oscuro, sin errores de consola; corregir lo que se vea mal
- [X] T040 Medir rendimiento en Chromium (100 años diaria + semanal) y anotar en `docs/decisiones.md`; SC-103 se cumple si el recálculo tarda < 200 ms con la reducción de CPU 4× de Chromium como referencia de celular de gama media
- [X] T041 Recorrer `specs/002-interes-compuesto/quickstart.md` escenarios 1–11 y anotar resultados
- [ ] T042 PR `feat: calculadora de interés compuesto y sitio «calculadoras»` con la cuenta `tocaltepetl-dev`; tras aprobar el despliegue, correr las comprobaciones de «Tras desplegar» del quickstart en ambos dominios
- [ ] T043 Prueba de uso con 5 personas (SC-106) — requiere personas; queda pendiente si no se puede hacer

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (1)** → **Foundational (2)** → historias.
- **US1 (3)** bloquea US2–US4 (todas usan el núcleo y la página).
- **US2, US3** pueden ir en paralelo después de US1 (US3 usa la geometría de US2 solo para el PDF: T026 después de T020).
- **US4** después de US1; toca la gráfica (después de T021) y el enlace/PDF (después de T025–T027).
- **US5** solo depende de Foundational para T032–T035; T037 (renombrar) al final, antes del PR.
- **Polish (8)** al final.

### Within Each User Story

Pruebas primero (deben fallar), luego núcleo, luego página.

### Parallel Opportunities

- T002 junto a T001.
- T003 mientras se planea el refactor de `pdf.js`.
- T009 y T010 juntas (archivos distintos); T011 después de T009 (mismo archivo).
- T028 en paralelo con T019/T023 (archivo propio).
- T019, T023, T024, T031 en paralelo tras US1.
- T017 y T018 en paralelo con T015–T016.

## Parallel Example: User Story 1

```text
T009 → T011        (test/compuesto.test.js)   ‖   T010 (test/compuesto-referencias.test.js)
T017                (estilos)   ‖   T018 (docs/metodo-compuesto.md)
```

## Parallel Example: después de US1

```text
T019 → T020 → T021 → T022      (US2)
T023 → T025 ; T024 → T026      (US3, T026 tras T020)
T031 → T032 → T033 → T034      (US5)
```

## Implementation Strategy

### MVP First (User Story 1 Only)

Fases 1–3: crédito sigue igual en `credito/` y la calculadora nueva da el saldo correcto.
Validar con el Independent Test de US1 antes de seguir.

### Incremental Delivery

US1 → US2 (gráfica y tabla) → US3 (enlace, PDF, guardado) → US4 (ajustes) → US5 (portada,
dominio, renombre) → Polish. Todo sale en un solo PR `feat` (una versión, v0.2.0), porque
publicar la calculadora sin portada ni navegación la dejaría escondida.
