# Research: Calculadora de interés compuesto

Decisiones de la fase 0. Fecha de todas: 2026-12-07.

## R1. Lo que ya existe (principio V)

- **Decision**: seguir, y decir en la página qué aporta además.
- **Encontrado**:
  - [Simulador de Ahorro e Inversión de CONDUSEF](https://simulador.condusef.gob.mx/condusefahorro/)
    (citado en [guía de CONDUSEF publicada por Banorte](https://www.banorte.com/cms/CONDUSEF/2022/junio/Art-Compara-y-decide-mejor.pdf)):
    compara instrumentos con inversión inicial y aportaciones, con las tasas de las
    instituciones.
  - [Calculadora de la GAT de Banxico](https://www.banxico.org.mx/waGAT/): calcula la Ganancia
    Anual Total (nominal y real) de un producto, con o sin comisiones.
- **Qué aporta este proyecto**: cualquier tasa que la persona escriba (no solo productos del
  catálogo), gráfica de lo aportado contra lo ganado, tabla completa, inflación e impuesto
  opcionales, PDF y enlace, todo abierto y sin enviar datos. Se enlaza a ambas herramientas
  oficiales desde «Cómo se calcula».
- **PNT**: no aplica búsqueda nueva; la feature no depende de datos del gobierno (la persona
  escribe tasas, inflación e impuesto). Se anota en `docs/decisiones.md`.

## R2. Nombre, dominio y estructura del sitio

- **Decision** (elegida por el usuario): renombrar el repo a `tocaltepetl/calculadoras`; dominio
  principal `calculadoras.tocaltepetl.org`; `calculadora-prestamo.tocaltepetl.org` sigue como
  segundo dominio del mismo Worker. Estructura como openboard: portada en `/` con las dos
  calculadoras, `credito/` e `interes-compuesto/`.
- **Enlaces viejos**: los de crédito tienen la forma `/#v=1&…` en la raíz. La portada, si recibe
  un fragmento que empieza con `v=1`, hace `location.replace('credito/' + hash)` (en `file://`,
  `credito/index.html`). Los navegadores conservan el fragmento; nada llega al servidor.
- **Lo guardado por dominio**: `localStorage` es por dominio; lo guardado en
  `calculadora-prestamo.tocaltepetl.org` sigue abriéndose ahí. Por eso ese dominio **no se
  redirige** al nuevo: sirve las mismas páginas. No se migra entre dominios (obligaría a pasar
  los datos por la URL). La página de privacidad lo dice.
- **Worker**: se conserva el nombre interno `calculadora-prestamos` (no se ve). Renombrarlo
  crearía otro Worker y obligaría a mover el dominio ya publicado a mano en Cloudflare.
- **Alternatives considered**: mantener crédito en `/` y agregar `/interes-compuesto/` (sin
  portada; el dominio nuevo abriría directo en crédito); redirecciones `_redirects` por host
  (los assets estáticos no distinguen host sin código de Worker).

## R3. Fórmula y convención de tasas

- **Decision**: tasa anual nominal `j` con `m` capitalizaciones al año (diaria = 365). Tasa por
  capitalización `j/m`. Para aportaciones con `k` aportaciones al año se usa la **tasa
  equivalente** `r = (1 + j/m)^(m/k) − 1`, de modo que cada peso gana lo mismo que si
  estuviera depositado ese tiempo con la capitalización elegida.
- **Saldo por renglón** (periodo de aportación; si no hay aportaciones, periodo de
  capitalización, como máximo mensual para la tabla):
  - Al final del periodo: `S_t = S_{t−1}·(1 + r) + A`.
  - Al inicio del periodo: `S_t = (S_{t−1} + A)·(1 + r)`.
- **Tasa efectiva anual**: `(1 + j/m)^m − 1`, junto a la nominal, para comparar con la GAT.
- **Plazo no exacto**: `n` periodos completos más una fracción `f`; la fracción solo acumula
  intereses, `S·(1 + r)^f`, sin aportación, y se avisa.
- **Rationale**: es la convención de los libros de matemáticas financieras y la que reproduce
  las calculadoras comunes cuando aportación y capitalización coinciden (`r = j/m`).
- **Alternatives considered**: esperar al siguiente periodo de capitalización para que la
  aportación gane intereses (más realista para algunos bancos, pero depende del producto);
  interés simple entre capitalizaciones.

## R4. Redondeo

- **Decision**: cálculo en coma flotante sin redondeos intermedios; aportaciones en centavos
  enteros. Al mostrar: saldo y acumulados redondeados medio hacia arriba al centavo; intereses
  de cada renglón = diferencia de intereses acumulados ya redondeados, así la tabla cuadra al
  centavo con los totales. Los renglones anuales se agregan igual.
- **Rationale**: el interés compuesto no tiene «pago» que cuadrar como el crédito; redondear en
  cada periodo cambia el resultado según el banco. Mostrar el valor exacto es lo verificable.
- **Límite**: si el saldo pasa de $10 billones (10¹³ pesos) se rechaza con un mensaje; antes de
  eso los dobles conservan los centavos.

## R5. Inflación e impuesto

- **Inflación**: saldo en pesos de hoy = `S / (1 + π)^años`. También en la gráfica, como línea
  opcional.
- **Impuesto sobre intereses**: `intereses netos = intereses · (1 − t)`; `saldo neto = aportado +
  intereses netos`. Se aplica al final, sin componer el impuesto en cada periodo; se explica
  que es una aproximación (el ISR real en México se retiene sobre el capital y se ajusta por
  interés real en la declaración).
- **Rationale**: dar la idea correcta sin pretender un cálculo fiscal que depende de cada caso.

## R6. Código compartido

- **Decision**: sacar de `core.js` lo que no es del crédito a `public/js/comun.js`
  (`redondear`, formatos de pesos, número y fecha, lectura de números y de pares del
  fragmento). `core.js` lo usa y sigue exportando los mismos nombres para no romper pruebas ni
  `pdf.js`. Núcleo nuevo `public/js/compuesto.js` (UMD, sin DOM). `graficas.js` gana
  `geometriaCrecimiento` (áreas apiladas aportado/intereses y línea opcional de valor real).
  `pdf.js` se separa en primitivas (páginas, texto, tabla paginada, gráfica) más un armado por
  calculadora: `generarPdf` (crédito, sin cambios de salida) y `generarPdfCompuesto`.
- **Regresión**: las 49 pruebas actuales deben seguir pasando sin cambiar sus valores esperados.

## R7. Enlace y guardado

- **Fragmento**: `#c=1&i=…&a=…&fa=…&ma=i|f&t=…&cap=…&p=…&u=meses|anios[&inf=…][&imp=…]`.
  La clave de versión `c` distingue los enlaces de interés compuesto (`v` es de crédito); cada
  página avisa si recibe uno que no es suyo.
- **localStorage**: `calculadoras:interes-compuesto` con `{c:1, escenario}`. La clave de crédito
  (`calculadora-prestamos:simulacion`) no cambia, para no perder lo ya guardado.

## R8. Casos de referencia (SC-101)

Candidatos verificados a mano para las pruebas:

| # | Caso | Resultado |
|---|---|---|
| 1 | $10,000 al 10 % anual capitalizable anualmente, 3 años | $13,310.00 |
| 2 | Igual, capitalizable mensualmente | $13,481.82 |
| 3 | Ejemplo de prensa: $10,000 al 9.95 % mensual, 5 años ([ADN40](https://www.adn40.mx/finanzas/2025-01-12/condusef-cantidad-ahorro-que-obtendras-cinco-anos-si-depositas-10-mil-pesos/), atribuido al simulador de CONDUSEF) | Publicado $16,412.32; fórmula $16,412.35 (3 ¢; aproximado, no exacto) |
| 4 | GAT de Banxico: 9.95 % a 28 días con base 360 da 10.42 % anual | Coincide con `(1 + 0.0995·28/360)^(360/28) − 1` = 10.4195 % |

Faltan casos con aportaciones periódicas de fuente citada (libros de texto: anualidades
vencidas y anticipadas); se buscan en la implementación. Con el caso 4 se documenta además
cómo se relaciona la GAT con la tasa efectiva.
