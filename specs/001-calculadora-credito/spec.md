# Feature Specification: Calculadora del costo de un crédito

**Feature Branch**: `001-calculadora-credito`

**Created**: 2026-12-07

**Status**: Draft

**Input**: User description: "Pagina web para calcular prestamos. Similar a [Image #1] pero con un poco mas de personalizacion (plazo), con la posibilidad de exportar a PDF. Con gráficas de intereses y montos restantes"

**Referencia**: la imagen muestra un simulador «Calcula el costo de tu crédito» con fecha de
disposición, monto, forma de pago (mensual), plazo elegido de una lista (2 años) e interés anual
(84 %). Con $76,000 a 2 años, pagos mensuales y 84 %, informa un costo financiero de $83,032.77
y una tabla de evolución del crédito. Esa cifra coincide con pagos fijos (amortización francesa),
tasa mensual = tasa anual ÷ 12, sin IVA ni comisiones y sin redondear el pago a centavos
($6,626.3656 × 24 − $76,000). Con pagos en centavos, como se pagan de verdad, da $83,032.61.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Saber cuánto me cuesta un crédito (Priority: P1)

Una persona que va a pedir un préstamo captura el monto, la tasa de interés anual, la forma de
pago (semanal, catorcenal, quincenal o mensual), el plazo que ella quiera y la fecha en que
recibiría el dinero. La página le dice cuánto pagará en cada pago, cuánto pagará en total y
cuánto de eso son intereses (costo financiero), en una frase clara, y le muestra la tabla de
amortización con la fecha, el pago, el interés, el abono a capital y el saldo de cada periodo.

**Why this priority**: es el propósito de la página; sin esto no hay producto. Por sí solo ya
iguala a la referencia y la mejora con el plazo libre.

**Independent Test**: capturar $76,000, 84 %, mensual, 24 meses y comprobar que el costo
financiero es $83,032.61 (redondeado a centavos; $83,032.77 sin redondear, como la referencia) y que la tabla tiene 24 renglones que terminan en saldo $0.00.

**Acceptance Scenarios**:

1. **Given** la página abierta, **When** la persona captura $76,000, 84 % anual, pago mensual,
   plazo de 24 meses y fecha 15/11/2026, **Then** ve un pago de $6,626.37 (el último de
   $6,626.10, que absorbe los centavos), un costo financiero de $83,032.61, un total pagado de
   $159,032.61 y una tabla de 24 pagos, el primero el 15/12/2026, cuyo saldo final es $0.00. La
   explicación del método aclara que la referencia da $83,032.77 porque no redondea a centavos.
2. **Given** la página abierta, **When** la persona elige un plazo que no está en ninguna lista
   fija (p. ej. 17 meses, 30 quincenas o 3.5 años), **Then** el cálculo usa exactamente ese
   número de pagos.
3. **Given** un cálculo hecho, **When** la persona cambia cualquier dato, **Then** el resumen,
   la tabla y las gráficas se actualizan sin perder lo demás que capturó.
4. **Given** un dato inválido (monto vacío o negativo, tasa negativa, plazo cero), **When**
   intenta calcular, **Then** ve junto al campo qué está mal y no se muestra ningún resultado
   engañoso.
5. **Given** la tasa en 0 %, **When** calcula, **Then** el costo financiero es $0.00 y cada pago
   es el monto entre el número de pagos.

---

### User Story 2 - Ver en gráficas cómo avanza el crédito (Priority: P2)

Debajo del resumen, la persona ve una gráfica del saldo que le queda por pagar a lo largo del
tiempo y una gráfica de cuánto de cada pago se va a intereses y cuánto a capital, más el
acumulado de intereses pagados. Así entiende de un vistazo que al principio paga sobre todo
intereses.

**Why this priority**: es lo que la referencia no tiene y lo que pidió la persona usuaria;
depende del cálculo de la historia 1.

**Independent Test**: con el caso de referencia, verificar que la gráfica de saldo empieza en
$76,000 y termina en $0, y que en la de pagos la parte de interés baja y la de capital sube.

**Acceptance Scenarios**:

1. **Given** un cálculo hecho, **When** la persona mira las gráficas, **Then** ve el saldo
   restante por periodo y la división interés/capital de cada pago, con ejes en pesos y
   periodos o fechas.
2. **Given** las gráficas, **When** la persona señala (o toca) un periodo, **Then** ve sus
   valores exactos: fecha, pago, interés, capital y saldo.
3. **Given** un plazo largo (p. ej. 520 pagos semanales), **When** se dibujan las gráficas,
   **Then** siguen legibles en un celular en vertical.
4. **Given** una persona que no ve las gráficas, **When** usa un lector de pantalla, **Then**
   obtiene la misma información por la tabla y un resumen en texto.

---

### User Story 3 - Guardar o compartir el resultado en PDF (Priority: P3)

La persona descarga un PDF con los datos que capturó, el resumen, las gráficas y la tabla de
amortización completa, para llevarlo al banco, compararlo con otra oferta o guardarlo.

**Why this priority**: útil pero secundario.

**Depende de**: historias 1 y 2 (el PDF dibuja las mismas gráficas que la página).

**Independent Test**: con el caso de referencia, generar el PDF y comprobar que contiene los
datos capturados, las cifras del resumen idénticas a las de la página, ambas gráficas y los 24
renglones de la tabla.

**Acceptance Scenarios**:

1. **Given** un cálculo hecho, **When** la persona elige «Descargar PDF», **Then** obtiene un
   archivo con datos capturados, resumen, gráficas, tabla completa, fecha de elaboración,
   supuestos del cálculo y el aviso de que no es oficial ni asesoría financiera.
2. **Given** una tabla de cientos de renglones, **When** se genera el PDF, **Then** la tabla se
   reparte en varias páginas con encabezados repetidos y números de página.
3. **Given** la generación del PDF, **When** ocurre, **Then** ningún dato sale del dispositivo
   de la persona.

---

### User Story 4 - Ajustar el crédito a su caso (Priority: P3)

La persona puede activar dos ajustes opcionales para acercarse a lo que de verdad pagará: el IVA
sobre los intereses (16 % por defecto) y una comisión por apertura (porcentaje del monto o
cantidad fija, que también causa IVA). Con ambos apagados, el resultado es idéntico al de la
historia 1. Los pagos anticipados a capital quedan fuera de esta versión.

**Why this priority**: acerca el resultado al costo real sin mucha complejidad; la referencia no
lo ofrece. Depende de la historia 1.

**Independent Test**: con el caso de referencia, activar el IVA y comprobar que el costo
financiero sube, que la tabla muestra el IVA de cada periodo en su propia columna y que el saldo
termina en $0.00; activar una comisión de 2 % y comprobar que aparece $1,520.00 + IVA de $243.20
en el resumen.

**Acceptance Scenarios**:

1. **Given** el caso de referencia, **When** la persona activa «Incluir IVA sobre intereses»,
   **Then** el pago sigue siendo fijo, la tabla agrega la columna IVA, el resumen separa intereses
   e IVA, y el saldo final es $0.00.
2. **Given** el caso de referencia, **When** captura una comisión por apertura de 2 %, **Then** el
   resumen muestra comisión $1,520.00, su IVA $243.20 (si el IVA está activo) y la suma en el
   costo total del crédito.
3. **Given** ambos ajustes apagados, **When** calcula, **Then** las cifras son idénticas a las de
   la historia 1.
4. **Given** un ajuste activo, **When** descarga el PDF o copia el enlace, **Then** el ajuste y
   sus valores van incluidos.

---

### User Story 5 - Compartir un cálculo con la URL (Priority: P2)

La persona pulsa «Copiar enlace» y obtiene una dirección que, al abrirla otra persona (o ella
misma en otro dispositivo), muestra exactamente la misma simulación: datos capturados, ajustes y
resultados. Los datos van en la propia dirección, sin guardarse en ningún servidor.

**Why this priority**: compartir el cálculo con la pareja, la familia o quien asesora es tan
útil como el PDF y más rápido; depende solo de la historia 1.

**Independent Test**: con el caso de referencia, copiar el enlace, abrirlo en una ventana
privada y comprobar que aparecen los mismos datos y $83,032.61 de intereses.

**Acceptance Scenarios**:

1. **Given** un cálculo hecho, **When** la persona pulsa «Copiar enlace», **Then** el enlace
   queda en el portapapeles y la página confirma que se copió; si el navegador no permite
   copiar, muestra el enlace para copiarlo a mano.
2. **Given** un enlace compartido, **When** alguien lo abre, **Then** ve la misma simulación y
   los mismos resultados, incluidos IVA y comisión si estaban activos.
3. **Given** un enlace con valores alterados o inválidos, **When** se abre, **Then** la página
   usa valores por defecto para lo inválido y avisa qué no pudo leer.
4. **Given** la página sin cálculo copiado, **When** la persona solo calcula, **Then** la
   dirección del navegador no cambia (el enlace solo se genera a petición).
5. **Given** un enlace abierto, **When** la persona lo usa, **Then** ningún dato de la simulación
   se envía al servidor.

---

### Edge Cases

- Plazo que no da un número entero de pagos (p. ej. 7 meses en pagos semanales = 30.3): se redondea al
  número entero de pagos más cercano y la página muestra cuántos pagos resultaron.
- Tasas muy altas (p. ej. 200 % o más, comunes en créditos de nómina o de consumo): se calculan
  igual y se muestra un aviso de que la tasa es inusualmente alta, sin bloquear.
- Montos muy grandes (p. ej. $50,000,000) o muy pequeños ($1): sin errores de formato ni de
  redondeo; el saldo final es exactamente $0.00.
- Redondeo a centavos: el último pago se ajusta para absorber la diferencia de centavos, y la
  suma de abonos a capital es igual al monto prestado.
- Fechas que caen en día inexistente (31 en un mes de 30, 29 de febrero): el pago va al último
  día de ese mes.
- Números escritos con comas, espacios o signo de pesos («$76,000.00»): se aceptan.
- Enlace compartido con valores alterados o inválidos: se ignoran los inválidos y se avisa.
- Sin conexión tras cargar la página: el cálculo, las gráficas y el PDF siguen funcionando.

## Requirements *(mandatory)*

### Functional Requirements

**Captura**

- **FR-001**: La página MUST pedir monto del crédito, tasa de interés anual, forma de pago,
  plazo y fecha de disposición, con valores de ejemplo precargados.
- **FR-002**: La forma de pago MUST ofrecer semanal, catorcenal, quincenal y mensual.
- **FR-003**: El plazo MUST poderse capturar libremente como un número con unidad (pagos,
  meses o años), sin limitarse a una lista fija, de 1 hasta 40 años equivalentes.
- **FR-004**: La página MUST validar cada campo y mostrar junto a él un mensaje claro en
  español cuando es inválido.

**Cálculo**

- **FR-005**: El cálculo MUST usar pagos fijos (amortización francesa) con tasa por periodo =
  tasa anual nominal ÷ número de periodos en un año (52, 26, 24 o 12).
- **FR-006**: La página MUST mostrar el pago por periodo, el número de pagos, el total pagado,
  el costo financiero (total de intereses) y la fecha del último pago, también en una frase en
  lenguaje claro como la de la referencia.
- **FR-007**: La página MUST mostrar la tabla de amortización: número, fecha, pago, interés,
  abono a capital y saldo restante de cada periodo.
- **FR-008**: Los resultados MUST redondearse a centavos con una regla única y documentada; el
  saldo final MUST ser $0.00 y la suma de abonos a capital MUST igualar el monto.
- **FR-009**: La página MUST mostrar los supuestos del cálculo (tasa nominal fija, sin IVA ni
  comisiones salvo que se capturen) y enlazar a la explicación del método.

**Ajustes opcionales**

- **FR-009a**: La persona MUST poder activar el IVA sobre intereses, con tasa editable (16 % por
  defecto, con su fuente y fecha de revisión); el pago por periodo MUST seguir siendo fijo y la
  tabla MUST mostrar el IVA de cada periodo en una columna propia.
- **FR-009b**: La persona MUST poder capturar una comisión por apertura como porcentaje del monto
  o como cantidad fija, pagada al recibir el crédito; si el IVA está activo, la comisión también
  lo causa.
- **FR-009c**: Con ajustes activos, el resumen MUST separar intereses, IVA de intereses, comisión
  e IVA de comisión, y mostrar el costo total del crédito (todo lo que se paga además del monto).
- **FR-009d**: Con todos los ajustes apagados, los resultados MUST ser idénticos a los de FR-005.

**Gráficas**

- **FR-010**: La página MUST mostrar una gráfica del saldo restante por periodo.
- **FR-011**: La página MUST mostrar una gráfica de la parte de interés y de capital de cada
  pago, y el interés acumulado.
- **FR-012**: Las gráficas MUST mostrar los valores exactos de un periodo al señalarlo con
  ratón, dedo o teclado, y tener una alternativa en texto.

**PDF**

- **FR-013**: La persona MUST poder descargar un PDF con datos capturados, resumen, gráficas,
  tabla completa, supuestos, fecha de elaboración y aviso de no oficial / no asesoría.
- **FR-014**: El PDF MUST generarse en el dispositivo de la persona, sin enviar datos a ningún
  servidor.

**Privacidad, confianza y uso**

- **FR-015**: Ningún dato capturado MUST salir del navegador; la página MAY recordar la última
  simulación en el propio navegador y MUST ofrecer borrarla.
- **FR-016**: La persona MUST poder copiar un enlace que reproduzca su simulación, con los
  datos en el fragmento de la URL y solo cuando ella lo pida.
- **FR-017**: La página MUST decir que no es oficial, que no está afiliada a ningún banco ni
  dependencia, que no es asesoría financiera y que valen las condiciones del contrato.
- **FR-018**: La página MUST funcionar en celular en vertical (desde 320 px de ancho, sin
  desplazamiento horizontal salvo dentro de la tabla) y en escritorio, en modo claro y oscuro, y
  por completo con teclado.
- **FR-019**: La página MUST avisar del conteo de visitas sin cookies ni datos personales, con
  enlace a la política de privacidad común.

### Key Entities

- **Simulación**: lo que captura la persona: monto, tasa anual, forma de pago, plazo (número y
  unidad), fecha de disposición y ajustes opcionales (IVA sobre intereses y su tasa; comisión
  por apertura como porcentaje o cantidad fija).
- **Resultado**: pago por periodo, número de pagos, total pagado, costo financiero, fecha del
  último pago y supuestos aplicados.
- **Periodo de amortización**: número, fecha, pago, interés, abono a capital, saldo restante e
  interés acumulado. Una simulación produce un periodo por pago.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Con el caso de la referencia ($76,000, 84 %, mensual, 24 meses) el cálculo sin
  redondear da exactamente $83,032.77, como la referencia, y la tabla redondeada a centavos da
  $83,032.61 y cuadra al centavo; además coincide con al menos 5 casos de referencia más con
  fuente citada.
- **SC-002**: Una persona sin conocimientos financieros obtiene su pago y su costo total en
  menos de 1 minuto desde que abre la página.
- **SC-003**: Los resultados y las gráficas se actualizan en menos de medio segundo al cambiar
  un dato, incluso con 2,000 pagos.
- **SC-004**: El PDF de un crédito de 24 pagos se descarga en menos de 3 segundos, y uno de
  520 pagos en menos de 10, en un celular de gama media.
- **SC-005**: Cero solicitudes de red con datos de la simulación (verificable con las
  herramientas del navegador).
- **SC-006**: En 9 de cada 10 pruebas con personas usuarias, explican correctamente con sus
  palabras qué muestran las gráficas.

## Assumptions

- La tasa que captura la persona es anual, nominal y fija; no se calcula el CAT oficial, que
  requiere datos que la persona normalmente no tiene (queda para una versión posterior).
- La referencia no incluye IVA ni comisiones; por defecto los ajustes de la historia 4 están
  apagados, para que las cifras coincidan.
- Los pagos anticipados a capital quedan para una especificación posterior (decisión del
  2026-12-07).
- Las fechas de pago se calculan sumando periodos a la fecha de disposición (7, 14 o 15 días,
  o un mes); los intereses se calculan por periodo igual, no por días naturales.
- Es para personas en México: pesos mexicanos, formato $76,000.00 y fechas dd/mm/aaaa.
- No hay cuentas ni servidor que guarde simulaciones.
- Antes de implementar lo que dependa de reglas del gobierno (IVA) se revisarán (tarea T006) los simuladores oficiales existentes (CONDUSEF, Banxico) y la
  PNT, según la constitución (principio V); el proyecto debe aportar algo que ellos no den.
- La referencia de la imagen solo inspira la funcionalidad; la página no copia su diseño, marca
  ni textos institucionales.
