<img src="public/favicon.svg" width="72" height="72" alt="">

# Costeo

**¿Cuánto te cuesta de verdad traerlo?** Costeo compara cotizaciones de importación con distintos Incoterms 2020 y te dice qué ya viene en cada precio, qué te toca pagar a ti, cuánto pagas de impuestos al importar a México y el costo de cada pieza puesta en tu bodega. Todo se calcula en tu navegador.

**Pruébalo:** https://christianivandev.github.io/costeo/

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/comparacion-oscuro.png">
  <img alt="Tres cotizaciones de 2,000 bocinas comparadas: FOB, CIF y DDP, con barras que separan el precio, el viaje y los impuestos, y una tabla con el valor en aduana, el IVA que recuperas y el costo por pieza" src="docs/comparacion-claro.png">
</picture>

## Qué hace

- **Compara hasta cuatro ofertas**, cada una con su Incoterm, y marca la más barata ya puesta en tu bodega, no la de precio más bajo.
- **Matriz de tramos:** capturas una sola vez cuánto cuesta cada tramo del viaje si lo contratas tú, y la matriz muestra en cada cotización si ese tramo lo paga el vendedor o tú.
- **Valor en aduana con la ley mexicana:** suma lo que pagas hasta la llegada a México y deja fuera lo que pasa después, como pide la Ley Aduanera.
- **Pedimento estimado** con IGI, DTA, IVA y prevalidación, ajustados a pesos completos.
- **IVA que recuperas:** separa lo que sale de tu bolsa del costo real cuando puedes acreditar el IVA, y avisa que en DDP ese IVA no es tuyo.
- **Avisos de uso:** FOB o CIF con avión o camión, reglas marítimas con contenedor, EXW cuando no puedes exportar desde el país de origen, y cuánto te ahorras si la factura separa los gastos posteriores a la llegada.
- **Enlace para compartir**, solo si lo pides: las cotizaciones viajan en el fragmento `#` de la dirección y nunca llegan a un servidor.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/tramos-oscuro.png">
  <img alt="La matriz de tramos: diez tramos del viaje con su costo, su moneda y si causan IVA, y para cada cotización quién paga cada uno; una franja marca la llegada a México" src="docs/tramos-claro.png">
</picture>

## Cómo se calcula

1. **Quién paga cada tramo.** Se parte de las reglas Incoterms 2020 tal cual: en FOB el vendedor paga hasta dejar la mercancía a bordo; en CIF también el flete y el seguro; en DAP, DPU y DDP el viaje es suyo hasta el lugar convenido (el puerto o tu bodega), y en DDP también el despacho y los impuestos.
2. **Valor en aduana** (Ley Aduanera, arts. 64 a 66):
   - Al precio se suma lo que pagas tú hasta la llegada a México: embalaje, transporte, seguro, carga y descarga (art. 65, fr. I).
   - La llegada es el fondeo o atraque del buque, el cruce de la frontera o el arribo del avión (art. 56, fr. I).
   - Lo que pasa después no se suma; si el vendedor lo incluye en su precio, se resta, pero solo si la factura lo separa (art. 66, fr. II).
   - En DDP con la factura desglosada, los impuestos que el vendedor metió en el precio tampoco son valor; como dependen del valor, se resuelve por aproximaciones.
3. **Impuestos:** IGI con la tasa que captures; DTA del 8 al millar con mínimo de $461.61, o cuota fija con trato preferencial; IVA del 16 % sobre el valor en aduana más el IGI y el DTA; prevalidación de $330 más IVA. El motor es el de [Arancel](https://github.com/ChristianIvanDev/arancel), con sus pruebas.
4. **Costo:** todo lo que sale de tu bolsa menos el IVA que puedes acreditar.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/detalle-oscuro.png">
  <img alt="El desglose de la cotización FOB: cada tramo con quién lo paga y su IVA, y el pedimento estimado con el valor en aduana, el DTA, el IGI, el IVA y la prevalidación" src="docs/detalle-claro.png">
</picture>

### Fuentes

Los artículos y los montos están en [FUENTES.md](FUENTES.md). Las reglas Incoterms son de la Cámara de Comercio Internacional; Costeo describe con sus propias palabras qué tramos paga cada parte, sin reproducir el texto oficial.

## Qué no hace

- No trae las tasas del IGI: la de tu fracción se captura desde la TIGIE (puedes buscarla en [Fracción](https://christianivandev.github.io/fraccion/)).
- No calcula cuotas compensatorias, IEPS, regulaciones no arancelarias, almacenaje por días de más ni el costo del dinero durante el viaje.
- En CFR y CPT las maniobras en el puerto de llegada a veces vienen en el contrato de transporte; Costeo las cuenta como tuyas.

## Descargo de responsabilidad

Al abrir Costeo por primera vez tienes que aceptar un descargo. Es una estimación para comparar ofertas, no un pedimento ni asesoría aduanera, y el reparto de cada tramo es el de la regla Incoterm tal cual: tu contrato puede cambiarlo. La aceptación se guarda en tu navegador (`localStorage`) con la fecha, y puedes volver a leer el descargo desde el pie de la página.

## Privacidad

Costeo no tiene servidor, cuentas, cookies ni analítica. Tus cotizaciones viven en la memoria de la pestaña; lo único que se guarda en tu navegador es que aceptaste el descargo. El enlace para compartir solo se crea si pulsas «Copiar enlace», y lleva tus cotizaciones: compártelo solo con quien quieras.

## Desarrollo

```sh
npm install
npm run dev        # servidor local
npm test           # pruebas
npm run typecheck
npm run build
npm run capturas   # capturas del README, con el servidor local encendido
```

Hecho con React, TypeScript y Vite. Las pruebas cubren el reparto de cada Incoterm, un caso FOB resuelto a mano peso por peso, los descuentos del artículo 66, el DDP desglosado, el IVA acreditable y el enlace.

## Licencia

[MIT](LICENSE)
