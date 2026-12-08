# Implementation Plan: Calculadora del costo de un crédito

**Branch**: `001-calculadora-credito` | **Date**: 2026-12-07 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/001-calculadora-credito/spec.md`

## Summary

Página web estática, sin cuenta ni servidor para calcular, que da el pago, la tabla de
amortización y el costo de un crédito con cualquier tasa, forma de pago y plazo. Agrega dos
gráficas (saldo restante; interés y capital por pago), IVA sobre intereses y comisión por
apertura opcionales, PDF descargable y enlace para compartir el cálculo. Todo se calcula y genera en el navegador.

Enfoque técnico ([research.md](research.md)): amortización francesa en centavos enteros, con el
último pago absorbiendo los centavos. Un núcleo puro en JavaScript probado con `node --test`.
Gráficas SVG y PDF propios, sin dependencias, dibujados desde la misma geometría. Publicado
como Worker de Cloudflare con archivos estáticos.

## Technical Context

**Language/Version**: JavaScript (ES2022) en scripts clásicos UMD; HTML y CSS. Node 22 solo para
pruebas.

**Primary Dependencies**: ninguna en tiempo de ejecución. Desarrollo: `wrangler@4` vía `npx`
para desarrollo local y despliegue (como los demás repos).

**Storage**: `localStorage` del navegador (última simulación, versionada) y fragmento de la URL
para compartir. Sin servidor.

**Testing**: `node --test` (núcleo, gráficas, enlace, PDF) y `node --check`; escenarios manuales
de [quickstart.md](quickstart.md); `qpdf --check` opcional.

**Target Platform**: navegadores actuales (Chrome, Firefox y Safari en celular y escritorio),
también como `file://` y sin conexión tras cargar.

**Project Type**: página web estática (frontend sin backend).

**Performance Goals**: recálculo y gráficas < 0.5 s con 2,080 pagos (SC-003); núcleo < 50 ms;
PDF < 3 s (24 pagos) y < 10 s (520 pagos) en celular de gama media (SC-004).

**Constraints**: ningún dato sale del navegador (SC-005); sin dependencias; funciona sin
conexión; montos exactos al centavo.

**Scale/Scope**: una página con cinco historias; hasta 2,080 periodos por simulación.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principio | Cómo se cumple | Estado |
|---|---|---|
| I. Cálculo aparte y probado | `core.js` puro (sin DOM/red/storage), UMD, `node --test` con el caso de referencia, casos límite e invariantes; centavos enteros, redondeo medio hacia arriba documentado, tabla que cuadra; `validar` trata toda entrada como no confiable | ✅ |
| II. Abrir y usar | Estático, sin compilación ni dependencias, abre como `file://`; celular, claro/oscuro, teclado; lenguaje claro | ✅ |
| III. Datos en el navegador | Sin solicitudes con datos; `localStorage` versionado con «Borrar»; enlace en `#` solo a petición; PDF generado localmente; solo el beacon de Cloudflare, avisado | ✅ |
| IV. Transparente y no oficial | Aviso de no oficial y no asesoría en página y PDF; supuestos visibles; `docs/metodo.md`; IVA con fuente y fecha en `datos.js`; sin logos de dependencias ni bancos; la referencia inspira, no se copia | ✅ |
| V. Buscar lo existente y anotar | Búsqueda inicial en R1 (CONDUSEF, Banxico, bancos); revisión en navegador de CONDUSEF y la PNT y el texto vigente de la LIVA en T006 (fase 1), que bloquea la historia 4 (IVA); decisiones en `docs/decisiones.md` | ✅ |
| Reglas de la organización | MIT, español, Worker con assets en `*.tocaltepetl.org`, beacon a mano, `og.png`, README con «Contribuir» | ✅ |
| Flujo | Cuenta `tocaltepetl-dev`, Conventional Commits, workflows de la organización, puertas de calidad | ✅ |

**Re-evaluación tras la fase 1**: sin cambios. El generador de PDF propio es código nuevo, no
una dependencia; si se complicara de más, la alternativa (jsPDF) se justificará en
`docs/decisiones.md` antes de adoptarla. No hay violaciones que justificar.

## Project Structure

### Documentation (this feature)

```text
specs/001-calculadora-credito/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── core-api.md
│   ├── enlace-y-guardado.md
│   └── pdf.md
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
public/                      # lo que se publica (Worker con assets)
├── index.html               # interfaz: formulario, resumen, gráficas, tabla, avisos, beacon
├── estilos.css              # claro/oscuro, celular primero, hoja de impresión de respaldo
├── js/
│   ├── core.js              # validar, calcular, fechas, formato, frase, enlace (puro)
│   ├── datos.js             # tasa de IVA con fuente y fecha de revisión
│   ├── graficas.js          # geometría pura + dibujo SVG
│   ├── pdf.js               # generador de PDF propio (puro → Uint8Array)
│   └── app.js               # une todo: eventos, DOM, localStorage, descarga
├── 404.html                 # página para rutas que no existen
├── favicon.svg
└── og.png                   # 1200×630

test/                        # un archivo por tema
├── formato.test.js
├── validar.test.js
├── fechas.test.js
├── calcular.test.js
├── ajustes.test.js
├── enlace.test.js
├── graficas.test.js
└── pdf.test.js

docs/
├── decisiones.md            # decisiones con fecha, búsqueda de lo existente, conteo de visitas
└── metodo.md                # fórmulas, redondeo, IVA, casos de referencia con fuente

.github/workflows/           # release, desplegar, pr-titulo, vista-previa(-fork), pruebas
package.json                 # scripts test y check; sin dependencias
wrangler.jsonc               # assets: ./public
README.md · LICENSE (MIT) · .gitignore (con !public/*.png) · .editorconfig
```

**Structure Decision**: proyecto único de página estática. `public/` es lo único que se
publica; el núcleo y los generadores (`core.js`, `graficas.js`, `pdf.js`) no tocan el DOM y se
prueban en Node desde `test/`; solo `app.js` toca la página.

## Complexity Tracking

Sin violaciones de la constitución que justificar.
