# Contrato: sitio, rutas y dominios

| Ruta | Contenido |
|---|---|
| `/` | Portada: nombre del sitio, aviso no oficial, dos tarjetas (Crédito, Interés compuesto), privacidad y conteo de visitas. |
| `/credito/` | Calculadora de crédito (la de la 001, sin cambios de comportamiento). |
| `/interes-compuesto/` | Calculadora nueva. |
| otra | `404.html` con enlaces a las tres. |

- **Navegación**: cada calculadora tiene arriba un enlace «Ver también: …» a la otra y al
  inicio. Los enlaces son relativos y apuntan a `…/index.html` para funcionar en `file://`
  (como openboard); en el Worker, `auto-trailing-slash` los sirve sin `index.html`.
- **Enlaces viejos de crédito**: `/#v=…` en la portada → `location.replace` a
  `credito/#v=…` antes de dibujar. Sin fragmento, o con `c=…`, la portada no redirige
  (con `c=` lleva a `interes-compuesto/`).
- **Dominios**: `calculadoras.tocaltepetl.org` (principal, `og:url`, ambiente `production`) y
  `calculadora-prestamo.tocaltepetl.org` (mismo Worker; sigue sirviendo todo y **no redirige**,
  para que lo guardado en ese dominio siga abriéndose; ver research R2).
- **Repo**: `tocaltepetl/calculadoras`; los enlaces a GitHub en páginas y docs se actualizan.
- Cada página: beacon antes de `</body>`, `og:image` con la `og.png` nueva, versión al pie
  (`<span class="ver">` en las tres; los workflows la reemplazan en todas).
