# Feature Specification: Calculadora de interés compuesto

**Feature Branch**: `002-interes-compuesto`

**Created**: 2026-12-07

**Status**: Draft

**Input**: User description: "añadir calculadora de interés compuesto"

**Contexto**: complementa la calculadora del costo de un crédito (feature 001) en el mismo
sitio. Aquella responde «¿cuánto me cuesta pedir prestado?»; esta responde «¿cuánto crece mi
dinero si lo ahorro o invierto?». Comparten forma de trabajar: todo se calcula en el navegador,
con tabla, gráficas, PDF y enlace para compartir, y con el mismo cuidado de privacidad.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Saber cuánto tendré al final (Priority: P1)

Una persona quiere saber cuánto dinero tendrá si deposita una cantidad hoy, opcionalmente
agrega una cantidad fija cada cierto tiempo, y lo deja crecer a una tasa anual durante un
plazo. Escribe capital inicial, aportación periódica y su frecuencia, tasa de rendimiento
anual, frecuencia de capitalización y plazo, y ve de inmediato el saldo final, cuánto puso de
su bolsillo y cuánto ganó en intereses, explicado en una frase sencilla.

**Why this priority**: es la pregunta central de cualquier calculadora de interés compuesto;
sin ella no hay producto. Por sí sola ya sirve para comparar ahorros o inversiones.

**Independent Test**: con $10,000 iniciales, sin aportaciones, al 10 % anual capitalizable
anualmente por 3 años, el saldo final es $13,310.00 y los intereses $3,310.00; con
capitalización mensual el saldo es $13,481.82.

**Acceptance Scenarios**:

1. **Given** la página abierta, **When** la persona escribe capital, tasa, capitalización y
   plazo, **Then** ve saldo final, total aportado y total de intereses, sin pulsar nada más que
   cambiar los campos (o «Calcular»).
2. **Given** una aportación periódica (p. ej. $1,000 cada mes), **When** se calcula, **Then**
   el total aportado incluye el capital inicial más todas las aportaciones, y el saldo final
   incluye los intereses de cada aportación desde que se hizo.
3. **Given** la persona elige si las aportaciones se hacen al inicio o al final de cada
   periodo, **When** cambia esa opción, **Then** el saldo cambia (al inicio ganan un periodo
   más de intereses) y la frase lo dice.
4. **Given** un dato inválido (tasa negativa, plazo 0, monto vacío o con letras), **When** se
   intenta calcular, **Then** la página señala el campo y explica qué corregir, sin mostrar
   cifras viejas como si fueran nuevas.
5. **Given** capital inicial 0 y solo aportaciones, **When** se calcula, **Then** el resultado
   es válido (ahorro programado).

---

### User Story 2 - Ver cómo crece en el tiempo (Priority: P2)

La persona quiere ver cómo se acumula su dinero: una gráfica del saldo a lo largo del plazo
que distinga lo que ella aportó de lo que ganó en intereses, y una tabla por periodo (o por
año, en plazos largos) con aportación, intereses del periodo y saldo.

**Why this priority**: la gráfica es la forma más clara de entender el efecto del interés
compuesto («los intereses generan intereses»); la tabla permite comprobar cada cifra.

**Independent Test**: con el caso de US1 y aportación mensual, la gráfica muestra dos áreas
(aportado e intereses) cuya suma en el último punto es el saldo final, y la tabla suma lo
mismo.

**Acceptance Scenarios**:

1. **Given** un cálculo hecho, **When** la persona mira la gráfica, **Then** ve el saldo en el
   tiempo separado en «lo que pusiste» y «lo que ganaste», con un resumen en texto para
   lectores de pantalla.
2. **Given** la gráfica, **When** la persona la toca, pasa el puntero o usa las flechas del
   teclado, **Then** ve el año o periodo y sus cifras.
3. **Given** un plazo de más de 3 años, **When** se muestra la tabla, **Then** se presenta por
   año, con opción de verla por periodo.

---

### User Story 3 - Compartir y guardar el escenario (Priority: P2)

La persona quiere mandar su escenario a alguien o guardarlo: pulsa «Copiar enlace» y obtiene
una dirección que reproduce los mismos datos, y descarga un PDF con el resumen, la gráfica y
la tabla.

**Why this priority**: igual que en la calculadora de crédito, compartir y llevarse el
resultado es lo que la gente hace después de calcular.

**Independent Test**: copiar el enlace del caso de US1, abrirlo en una ventana privada y ver
las mismas cifras; descargar el PDF y comprobar que trae el resumen, la gráfica y la tabla
completa con «Página X de Y».

**Acceptance Scenarios**:

1. **Given** un cálculo hecho, **When** pulsa «Copiar enlace», **Then** se copia un enlace con
   los datos que, al abrirse, muestra el mismo resultado (si no se puede copiar, se muestra
   para copiarlo a mano).
2. **Given** un enlace con valores alterados, **When** se abre, **Then** se ignoran los
   inválidos, se usan valores de ejemplo para esos campos y se avisa.
3. **Given** un cálculo hecho, **When** pulsa «Descargar PDF», **Then** obtiene un archivo
   generado en su dispositivo con fecha de elaboración, datos, resultados, gráfica, tabla y el
   aviso de que es una estimación no oficial.
4. **Given** la persona vuelve a la página después, **When** la abre sin enlace, **Then** ve
   su último escenario (guardado solo en su navegador), con opción de borrarlo.

---

### User Story 4 - Ver el valor real y lo que queda después de impuestos (Priority: P3)

La persona quiere saber cuánto vale de verdad su dinero al final: puede activar una
**inflación anual estimada** para ver el saldo final en pesos de hoy, y una **tasa de
retención o impuesto sobre intereses** para ver los intereses y el saldo después de
impuestos.

**Why this priority**: sin inflación, un rendimiento del 5 % con inflación del 4.5 % parece
mucho mejor de lo que es; es una de las confusiones más comunes. Es opcional para no
complicar el caso básico.

**Independent Test**: $10,000 al 10 % anual por 3 años con inflación del 4 %: saldo nominal
$13,310.00 y en pesos de hoy $13,310.00 / 1.04³ = $11,832.54.

**Acceptance Scenarios**:

1. **Given** la inflación activada, **When** se calcula, **Then** la página muestra el saldo
   nominal y el saldo en pesos de hoy, y explica la diferencia en la frase.
2. **Given** la tasa de impuesto sobre intereses activada, **When** se calcula, **Then** los
   intereses y el saldo se muestran antes y después del impuesto, y la página explica que es
   una aproximación y no un cálculo fiscal.
3. **Given** los ajustes apagados (por defecto), **When** se calcula, **Then** no aparece
   ninguna cifra de inflación ni de impuestos.

---

### User Story 5 - Moverse entre las dos calculadoras (Priority: P3)

Quien llega a una calculadora puede pasar a la otra fácilmente: el sitio muestra claramente
que hay dos herramientas (crédito e interés compuesto) y cada una enlaza a la otra. Los
enlaces ya compartidos de la calculadora de crédito siguen funcionando igual.

**Why this priority**: sin navegación, la nueva calculadora sería invisible para quien llega
por la de crédito, y viceversa.

**Independent Test**: desde la calculadora de crédito llegar a la de interés compuesto en un
clic y volver; abrir un enlace de crédito compartido antes de este cambio y ver la misma
simulación.

**Acceptance Scenarios**:

1. **Given** cualquiera de las dos calculadoras, **When** la persona busca la otra, **Then**
   hay un enlace visible a ella en la parte superior.
2. **Given** un enlace de la calculadora de crédito creado antes de este cambio, **When** se
   abre, **Then** reproduce la misma simulación que antes.
3. **Given** lo guardado en el navegador de una calculadora, **When** se usa la otra, **Then**
   no se mezclan ni se borran entre sí.

---

### Edge Cases

- Tasa 0 %: el saldo final es igual a lo aportado y los intereses son $0.00.
- Plazos muy largos (hasta 100 años) y tasas altas: las cifras se muestran completas sin
  romper el diseño; si el saldo supera $10 billones, se rechaza con un mensaje que explica
  el límite.
- Frecuencia de aportación distinta de la de capitalización (p. ej. aportaciones mensuales con
  capitalización anual): se aplica la regla descrita en Supuestos y la página la explica en
  «Cómo se calcula».
- Plazo que no es múltiplo exacto de la frecuencia (p. ej. 2.5 años con capitalización
  anual): se calcula con la regla de Supuestos y se avisa.
- Capital inicial 0 y aportación 0: error que pide al menos uno de los dos.
- Inflación mayor que el rendimiento: el saldo en pesos de hoy es menor que lo aportado y la
  frase lo dice claramente («pierdes poder de compra»).
- Enlace de interés compuesto abierto en la calculadora de crédito o al revés: cada página
  reconoce solo sus propios enlaces y avisa si el enlace no es suyo.
- Sin conexión: abierta como archivo local (`file://`) o desde la caché del navegador,
  funciona igual que la de crédito.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-101**: La persona MUST poder capturar capital inicial (≥ $0), aportación periódica
  (≥ $0), frecuencia de aportación (semanal, quincenal, mensual, trimestral, semestral, anual),
  momento de la aportación (inicio o final del periodo), tasa de rendimiento anual nominal
  (0 %–100 %), frecuencia de capitalización (diaria, mensual, trimestral, semestral, anual) y
  plazo (en meses o años, hasta 100 años).
- **FR-102**: El sistema MUST mostrar saldo final, total aportado (capital + aportaciones) y
  total de intereses, al centavo, y una frase en español sencillo que los resuma.
- **FR-103**: El sistema MUST mostrar la tasa efectiva anual equivalente a la tasa nominal y
  capitalización elegidas, para que se pueda comparar con la GAT que publican los bancos.
- **FR-104**: El sistema MUST validar cada campo y explicar el error junto a él, sin mostrar
  resultados que no correspondan a los datos actuales.
- **FR-105**: El sistema MUST mostrar una gráfica del saldo en el tiempo que separe lo
  aportado de los intereses acumulados, con resumen en texto y exploración con puntero,
  toque y teclado.
- **FR-106**: El sistema MUST mostrar una tabla con aportación, intereses del periodo,
  intereses acumulados y saldo; por año cuando el plazo pase de 3 años, con opción por periodo.
- **FR-107**: La persona MUST poder copiar un enlace que reproduzca su escenario, con los datos
  después del `#` y solo cuando ella lo pida, igual que en la calculadora de crédito.
- **FR-108**: La persona MUST poder descargar un PDF generado en su dispositivo con datos,
  resultados, gráfica, tabla completa, fecha de elaboración, versión y aviso de que es una
  estimación no oficial.
- **FR-109**: El sistema MUST recordar el último escenario solo en el navegador de la persona,
  separado de lo guardado por la calculadora de crédito, con opción de borrarlo.
- **FR-110**: La persona MUST poder activar una inflación anual estimada (0 %–100 %) y ver el
  saldo final en pesos de hoy.
- **FR-111**: La persona MUST poder activar una tasa de impuesto o retención sobre intereses
  (0 %–100 %) y ver intereses y saldo después de impuestos, con la aclaración de que es una
  aproximación y no un cálculo fiscal.
- **FR-112**: El sitio MUST enlazar entre ambas calculadoras de forma visible, y los enlaces
  ya compartidos de la calculadora de crédito MUST seguir reproduciendo la misma simulación.
- **FR-113**: La página MUST incluir «Cómo se calcula» con la fórmula, la regla de redondeo y
  la regla para frecuencias distintas, y los avisos comunes del sitio (no oficial, privacidad,
  conteo de visitas).
- **FR-114**: Ningún dato del escenario MUST salir del navegador: sin cuentas, sin envío a
  servidores, sin servicios de terceros más allá del conteo de visitas ya existente.

### Key Entities *(include if feature involves data)*

- **Escenario**: capital inicial, aportación, frecuencia y momento de la aportación,
  tasa anual, capitalización, plazo, y ajustes opcionales (inflación, impuesto sobre
  intereses).
- **Resultado**: saldo final, total aportado, intereses, tasa efectiva anual, avisos, y, si
  aplica, saldo en pesos de hoy e intereses y saldo después de impuestos.
- **Periodo** (renglón de la tabla): número de periodo (o año, en la tabla anual), aportación, intereses del periodo,
  intereses acumulados, saldo.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-101**: El cálculo coincide al centavo con al menos 5 casos externos documentados con su
  fuente (libros de matemáticas financieras, simuladores oficiales o ejemplos publicados).
- **SC-102**: Una persona sin conocimientos financieros obtiene el saldo final de su escenario
  en menos de 1 minuto desde que abre la página.
- **SC-103**: Las cifras se actualizan en menos de 200 ms tras cambiar un dato, incluso con 100
  años de capitalización diaria, en un celular de gama media.
- **SC-104**: El 100 % de los enlaces compartidos reproduce exactamente el mismo escenario, y
  el 100 % de los enlaces de crédito existentes siguen funcionando.
- **SC-105**: La página se usa completa con teclado y lector de pantalla, y se ve sin
  desplazamiento horizontal a 320 px de ancho.
- **SC-106**: Al menos 4 de 5 personas en una prueba de uso explican correctamente, después de
  usarla, la diferencia entre «lo que pusiste» y «lo que ganaste».

## Assumptions

- **Mismo sitio y repo**: vive junto a la calculadora de crédito y comparte su forma de
  trabajar (formatos, gráficas, PDF, enlace, estilos, privacidad). El sitio pasa a llamarse
  «calculadoras» (decidido el 2026-12-07, ver plan); el dominio anterior sigue funcionando.
- **Tasa nominal anual**: la persona escribe la tasa anual nominal; la tasa por periodo es la
  anual entre los periodos de capitalización del año. Se muestra además la tasa efectiva anual.
- **Frecuencias distintas**: si aportación y capitalización tienen frecuencias distintas, cada
  aportación gana intereses compuestos con la tasa equivalente desde la fecha en que se hace
  (regla de tasa equivalente). Es la convención más común en libros de texto y evita que una
  aportación «espere» al siguiente periodo de capitalización.
- **Plazos no exactos**: el último periodo parcial se calcula con la tasa equivalente
  proporcional al tiempo, y se avisa.
- **Redondeo**: se calcula sin redondear y se redondea al centavo solo al mostrar. Los
  intereses de cada renglón se obtienen como diferencia de acumulados ya redondeados, para que
  la suma de la tabla cuadre al centavo con los totales.
- **Capitalización diaria**: 365 días por año.
- **Impuestos**: la tasa de impuesto la escribe la persona y se aplica sobre los intereses
  ganados; no se calcula el ISR real (retención sobre capital, deducciones, interés real), que
  depende de cada caso. Por defecto el ajuste está apagado.
- **Inflación**: constante durante todo el plazo; el saldo en pesos de hoy es el saldo final
  dividido entre (1 + inflación)^años.
- **Fuera de alcance**: retiros periódicos, aportaciones que crecen cada año, metas («¿cuánto
  debo ahorrar para llegar a X?»), comparar varios escenarios a la vez y tasas variables.
  Pueden ser features posteriores.
