# Implementation Plan: Calculadora de interés compuesto

**Branch**: `002-interes-compuesto` | **Date**: 2026-12-07 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/002-interes-compuesto/spec.md`

## Summary

Agregar al sitio una segunda calculadora: cuánto crece un ahorro con capital inicial,
aportaciones periódicas, tasa nominal y capitalización elegidas, con gráfica aportado/ganado,
tabla, inflación e impuesto opcionales, PDF y enlace. El sitio pasa a llamarse «calculadoras»
(`calculadoras.tocaltepetl.org`, con el dominio anterior como segundo dominio) y se reorganiza
como openboard: portada en `/`, `credito/` e `interes-compuesto/`. Se reaprovecha el código del
crédito separando lo común (formatos, gráficas, PDF) sin cambiar sus resultados. Detalle de
decisiones en [research.md](research.md).

## Technical Context

**Language/Version**: JavaScript ES2017 en el navegador (scripts clásicos UMD, sin módulos ES,
para que funcione como `file://`); Node 22 para pruebas.

**Primary Dependencies**: ninguna (igual que la feature 001).

**Storage**: `localStorage` del navegador, clave propia por calculadora (R7).

**Testing**: `node --test test/*.test.js`; `npm run check` (`node --check` de cada script).

**Target Platform**: navegadores actuales en celular y escritorio; Cloudflare Worker con assets
estáticos.

**Project Type**: sitio web estático con varias páginas.

**Performance Goals**: recálculo < 200 ms con 100 años de capitalización diaria en celular de
gama media (SC-103). Con aportaciones semanales a 100 años son 5,200 renglones; la tabla se
muestra por año (≤ 100 renglones) salvo que se pida por periodo.

**Constraints**: sin red para calcular; datos solo en el navegador; enlaces de crédito ya
compartidos deben seguir funcionando (SC-104).

**Scale/Scope**: 2 calculadoras, 1 portada; ~1 núcleo nuevo, 1 página nueva, refactor de
`pdf.js`, `graficas.js` y `core.js`.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principio | Cómo se cumple | Estado |
|---|---|---|
| I. Cálculo aparte y probado | Núcleo `compuesto.js` sin DOM ni red, probado con casos de referencia citados (R8) y límites (tasa 0, 1 periodo, 100 años, montos extremos); regla de redondeo explícita (R4); entradas del formulario, fragmento y guardado validadas | ✅ |
| II. Abrir y usar | Estático, sin dependencias, funciona como `file://`; celular, claro/oscuro y teclado como la 001 | ✅ |
| III. Datos en el navegador | Enlace solo a petición y en el fragmento; guardado versionado (`c:1`) en clave propia; sin servicios nuevos | ✅ |
| IV. Transparente y no oficial | Mismos avisos; «Cómo se calcula» con fórmula y enlaces a CONDUSEF y Banxico; no hay cifras externas en el cálculo (inflación e impuesto los escribe la persona) | ✅ |
| V. Buscar y anotar | Herramientas oficiales revisadas (R1); decisiones (dominio, fórmula, redondeo, impuesto) a `docs/decisiones.md` | ✅ |
| Reglas de la organización | Beacon en las páginas nuevas, `og.png` regenerada, README actualizado, cuenta `tocaltepetl-dev`, PR `feat` | ✅ |

Re-evaluación tras la fase 1: sin cambios; el diseño no agrega dependencias ni servicios.

## Project Structure

### Documentation (this feature)

```text
specs/002-interes-compuesto/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── compuesto-api.md      # núcleo compuesto.js
│   ├── enlace-y-guardado.md  # fragmento c=1 y localStorage
│   └── sitio.md              # portada, rutas, dominios y enlaces viejos
├── checklists/requirements.md
└── tasks.md                  # /speckit-tasks
```

### Source Code (repository root)

```text
public/
├── index.html                # portada nueva: dos tarjetas + redirección de enlaces #v=1
├── credito/index.html        # la calculadora de crédito (antes public/index.html)
├── interes-compuesto/index.html
├── 404.html, og.png, favicon.svg, estilos.css
└── js/
    ├── comun.js              # nuevo: redondeo, formatos, lectura de números y fragmento
    ├── core.js               # crédito; usa comun.js, mismas exportaciones
    ├── compuesto.js          # nuevo: núcleo de interés compuesto
    ├── graficas.js           # + geometriaCrecimiento
    ├── pdf.js                # primitivas + generarPdf (crédito) + generarPdfCompuesto
    ├── datos.js              # crédito (IVA), sin cambios
    ├── app.js                # crédito (rutas relativas actualizadas)
    └── app-compuesto.js      # nuevo: interfaz de interés compuesto
test/
├── (pruebas actuales, sin cambiar valores esperados)
├── compuesto.test.js         # validación, cálculo y límites
├── compuesto-referencias.test.js  # casos externos con fuente
├── compuesto-ajustes.test.js # inflación e impuesto
├── compuesto-enlace.test.js  # fragmento y guardado
├── crecimiento.test.js       # geometría de la gráfica
├── pdf-compuesto.test.js     # estructura del PDF
└── sitio.test.js             # portada redirige #v=1, páginas con beacon y avisos
```

**Structure Decision**: varias páginas estáticas bajo `public/` con scripts compartidos en
`public/js/`, siguiendo openboard (portada + carpeta por herramienta). Infraestructura: repo
renombrado a `tocaltepetl/calculadoras` (GitHub redirige el nombre viejo; secretos y ambientes
se conservan), `wrangler.jsonc` con dos `custom_domain`, URL del ambiente y de los workflows a
`calculadoras.tocaltepetl.org`.

## Complexity Tracking

Sin violaciones de la constitución que justificar.
