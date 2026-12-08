# Contrato: enlace para compartir y estado guardado

## Fragmento de la URL

Solo se genera cuando la persona pulsa «Copiar enlace». Va después de `#`, que el navegador no
envía al servidor. Formato `clave=valor` separado por `&`, valores con `encodeURIComponent`.

```text
https://calculadora-prestamo.tocaltepetl.org/#v=1&m=76000&t=84&f=mensual&p=24&u=meses&d=2026-11-15&iva=16&com=p2
```

| Clave | Campo | Valores |
|---|---|---|
| `v` | versión del formato | `1` (obligatorio) |
| `m` | monto en pesos | número con hasta 2 decimales |
| `t` | tasa anual % | número |
| `f` | periodicidad | `semanal`, `catorcenal`, `quincenal`, `mensual` |
| `p` | plazo | número |
| `u` | unidad | `pagos`, `meses`, `anios` |
| `d` | fecha de disposición | `AAAA-MM-DD` |
| `iva` | tasa de IVA si está activo | número; ausente = IVA apagado |
| `com` | comisión | `p<número>` porcentaje o `m<número>` monto en pesos; ausente = sin comisión |

Reglas:
- Claves desconocidas se ignoran. Valores inválidos se ignoran, se usa el valor por defecto y la
  página avisa qué no se pudo leer.
- Un `v` mayor que el que entiende la página: avisa y usa valores por defecto.
- Abrir un enlace no borra lo guardado hasta que la persona calcule con esos datos.

## `localStorage`

Clave `calculadora-prestamos:simulacion`, valor JSON:

```json
{ "v": 1, "simulacion": { "monto": 7600000, "tasaAnual": 84, "periodicidad": "mensual",
  "plazo": 24, "unidadPlazo": "meses", "fechaDisposicion": "2026-11-15",
  "iva": { "activo": false, "tasa": 16 }, "comision": { "tipo": "ninguna", "valor": 0 } } }
```

- Se guarda tras cada cálculo válido; «Borrar lo guardado» elimina la clave.
- JSON roto o versión desconocida: se ignora sin error y se usan valores por defecto.
- Una versión nueva del formato debe migrar la anterior (prueba de ida y vuelta en
  `test/enlace.test.js`: `deFragmento(aFragmento(x)) == x` con cientos de simulaciones al azar).
