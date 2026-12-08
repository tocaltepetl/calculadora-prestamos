# Contrato: enlace y guardado (interés compuesto)

## Fragmento

`#c=1&i=<capital>&a=<aportación>&fa=<frecuencia>&ma=<i|f>&t=<tasa>&cap=<capitalización>&p=<plazo>&u=<meses|anios>[&inf=<inflación>][&imp=<impuesto>]`

- Montos en pesos con hasta 2 decimales, sin separadores (`i=10000&a=1000.50`).
- `fa`: `semanal|quincenal|mensual|trimestral|semestral|anual`; `cap`:
  `diaria|mensual|trimestral|semestral|anual`.
- Sin `inf`/`imp` = ajuste apagado.
- Cada campo inválido o ausente se reemplaza por el valor de ejemplo y se lista en `ignorados`;
  la página avisa con nombres en español.
- `c` distinto de `1` → todo se ignora y se avisa que el enlace es de una versión que no se
  reconoce. Fragmento con `v=` → `ajeno: true`, aviso con enlace a la calculadora de crédito.
- Al cargar, el fragmento se lee y se quita de la barra con `history.replaceState`
  (igual que crédito, FR-107).
- Ida y vuelta: `deFragmentoCompuesto(aFragmentoCompuesto(e))` reproduce `e` (prueba con 500
  escenarios aleatorios).

## localStorage

- Lo guardado vive por dominio (ver research R2); cada dominio conserva lo suyo.
- Clave `calculadoras:interes-compuesto`; valor `{"c":1,"escenario":{…}}`.
- Se guarda tras cada cambio válido (con espera de 120 ms), no en la carga inicial.
- Prioridad al cargar: fragmento > guardado > valores de ejemplo. Abrir un enlace no
  sobrescribe lo guardado hasta que la persona cambie algo.
- «Borrar lo guardado» elimina solo esta clave; la de crédito
  (`calculadora-prestamos:simulacion`) no se toca y no cambia de nombre.
