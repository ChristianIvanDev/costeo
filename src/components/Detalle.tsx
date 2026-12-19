import { nombreTramo, type Datos, type ResultadoCotizacion } from '../core/costeo';
import { REGLAS } from '../core/incoterms';
import { pesos } from '../formato';

const REGLA_DTA = { 'ad-valorem': '8 al millar del valor en aduana', minimo: 'cuota mínima: el 8 al millar daba menos', 'cuota-fija': 'cuota fija por trato preferencial' };

export function Detalle({ datos, r, n }: { datos: Datos; r: ResultadoCotizacion; n: number }) {
  const c = r.cotizacion;
  const nombre = c.nombre || `Cotización ${n + 1}`;
  return (
    <section className="bloque detalle" aria-labelledby="detalle-titulo">
      <h2 id="detalle-titulo">
        <span className="insignia" aria-hidden="true">{n + 1}</span> {nombre}: {c.incoterm}, {REGLAS[c.incoterm].nombre.toLowerCase()}
      </h2>

      {r.avisos.length > 0 && (
        <ul className="avisos">
          {r.avisos.map((a, i) => (
            <li key={i}>{a}</li>
          ))}
        </ul>
      )}

      <div className="dos-columnas">
        <div>
          <h3>Del precio a tu bodega</h3>
          <table className="tabla tabla--cuentas">
            <caption className="oculto">Cada tramo, quién lo paga y cuánto</caption>
            <tbody>
              <tr>
                <th scope="row">Precio de la mercancía</th>
                <td className="num">{pesos(r.precioPesos)}</td>
              </tr>
              {r.renglones.map((x) =>
                x.quien === 'vendedor' ? (
                  <tr key={x.tramo} className="fila-incluida">
                    <th scope="row">
                      {nombreTramo(x.tramo, datos.modo)}
                      <span className="sub">Ya viene en el precio</span>
                    </th>
                    <td className="num tenue">—</td>
                  </tr>
                ) : x.monto > 0 ? (
                  <tr key={x.tramo}>
                    <th scope="row">
                      + {nombreTramo(x.tramo, datos.modo)}
                      {x.iva > 0 && <span className="sub">Más {pesos(x.iva)} de IVA</span>}
                    </th>
                    <td className="num">{pesos(x.monto + x.iva)}</td>
                  </tr>
                ) : null,
              )}
              <tr className="fila-total">
                <th scope="row">Sale de tu bolsa</th>
                <td className="num">{pesos(r.desembolso)}</td>
              </tr>
              {r.ivaAcreditable > 0 && (
                <tr>
                  <th scope="row">− IVA que acreditas</th>
                  <td className="num">{pesos(r.ivaAcreditable)}</td>
                </tr>
              )}
              <tr className="fila-total">
                <th scope="row">
                  Costo puesto en tu bodega
                  <span className="sub">{pesos(r.unitario)} por cada una de {datos.cantidad.toLocaleString('es-MX')} {datos.unidad}</span>
                </th>
                <td className="num">{pesos(r.costo)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div>
          <h3>Pedimento estimado</h3>
          <table className="tabla tabla--cuentas">
            <caption className="oculto">Valor en aduana y contribuciones</caption>
            <tbody>
              <tr>
                <th scope="row">Precio en pesos</th>
                <td className="num">{pesos(r.precioPesos)}</td>
              </tr>
              {r.incrementables > 0 && (
                <tr>
                  <th scope="row">
                    + Incrementables que pagas tú
                    <span className="sub">Ley Aduanera art. 65, fr. I</span>
                  </th>
                  <td className="num">{pesos(r.incrementables)}</td>
                </tr>
              )}
              {r.deducido > 0 && (
                <tr>
                  <th scope="row">
                    − Lo que la factura separa del precio
                    <span className="sub">Ley Aduanera art. 66, fr. II</span>
                  </th>
                  <td className="num">{pesos(r.deducido)}</td>
                </tr>
              )}
              <tr className="fila-total">
                <th scope="row">Valor en aduana</th>
                <td className="num">{pesos(r.valorAduana)}</td>
              </tr>
              {r.pedimento.liquidacion.map((x) => (
                <tr key={x.clave}>
                  <th scope="row">
                    {x.nombre}
                    {x.clave === 'DTA' && <span className="sub">{REGLA_DTA[r.pedimento.dta.regla]}</span>}
                  </th>
                  <td className="num">{pesos(x.pago)}</td>
                </tr>
              ))}
              <tr className="fila-total">
                <th scope="row">
                  Total del pedimento
                  {!r.contribucionesTuyas && <span className="sub">Lo paga el vendedor: va dentro de su precio</span>}
                </th>
                <td className="num">{pesos(r.contribuciones)}</td>
              </tr>
            </tbody>
          </table>
          {r.ahorroPorDesglose > 0 && (
            <p className="ahorro">
              Si la factura separara los gastos posteriores a la llegada, los impuestos bajarían <strong>{pesos(r.ahorroPorDesglose)}</strong>.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
