# Calculadora de préstamos

Calcula el costo de un crédito: cuánto pagarás en cada pago, cuánto en total y cuánto de eso son
intereses, con la tabla de amortización, gráficas del saldo y de los intereses, PDF descargable
y un enlace para compartir el cálculo.

Proyecto cívico, **no oficial**, de [tocaltepetl](https://github.com/tocaltepetl). No está
afiliado a ningún banco, financiera, CONDUSEF ni Banxico, y **no es asesoría financiera**: las
condiciones de tu contrato son las que valen.

## Qué hace

- Cualquier monto, tasa anual y plazo (en pagos, meses o años), con pagos semanales,
  catorcenales, quincenales o mensuales.
- Pago fijo (amortización francesa) en centavos: la tabla cuadra al centavo. Cómo se calcula:
  [`docs/metodo.md`](docs/metodo.md).
- Gráficas del saldo restante y de cuánto de cada pago se va a intereses y a capital.
- Ajustes opcionales: IVA sobre intereses y comisión por apertura.
- PDF con los datos, el resumen, las gráficas y la tabla completa, generado en tu dispositivo.
- Enlace para compartir tu cálculo.

## Privacidad

- Lo que escribes se queda en tu navegador: no se envía a ningún servidor. La última simulación
  se guarda solo en tu navegador y puedes borrarla.
- El enlace para compartir lleva los datos después de `#`, una parte de la dirección que el
  navegador no envía al servidor, y solo se genera cuando lo pides.
- Contamos visitas con Cloudflare Web Analytics, sin cookies ni datos personales. Ver la
  [política de privacidad común](https://github.com/tocaltepetl/.github/blob/main/docs/privacidad.md).

## Uso local

No necesita instalar nada: abre `public/index.html` en el navegador. Para las pruebas hace falta
Node 22 o más reciente.

```sh
npm test                               # pruebas del cálculo, gráficas, enlace y PDF
npm run check                          # revisa la sintaxis de cada script
python3 -m http.server -d public 8770  # o sírvela en http://localhost:8770
npx wrangler@4 dev                     # o como en producción (Worker con archivos estáticos)
```

Escenarios para probar a mano: [`specs/001-calculadora-credito/quickstart.md`](specs/001-calculadora-credito/quickstart.md).

## Documentación

- [`docs/decisiones.md`](docs/decisiones.md): qué se decidió y por qué.
- [`docs/metodo.md`](docs/metodo.md): fórmulas, redondeo, IVA y casos de referencia.
- [`specs/001-calculadora-credito/`](specs/001-calculadora-credito/): especificación, plan y tareas.

## Contribuir

Issues y PRs bienvenidos. Lee el
[CONTRIBUTING común](https://github.com/tocaltepetl/.github/blob/main/CONTRIBUTING.md) y el
[código de conducta](https://github.com/tocaltepetl/.github/blob/main/CODE_OF_CONDUCT.md). Antes
de abrir un PR corre `npm test` y `npm run check`, y revisa la página en celular en modo claro y
oscuro.

## Licencia

[MIT](LICENSE).
