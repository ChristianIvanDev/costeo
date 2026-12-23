import { INCREMENTABLES, nombreTramo, TRAMOS, type Datos, type Gasto, type TramoCapturable } from '../core/costeo';
import { pagaVendedor } from '../core/incoterms';
import { Numero } from './Campo';
import { Deslizable } from './Deslizable';

interface Props {
  datos: Datos;
  cambiar: (d: Partial<Datos>) => void;
}

export function Tramos({ datos, cambiar }: Props) {
  const set = (t: TramoCapturable, g: Partial<Gasto>) => cambiar({ gastos: { ...datos.gastos, [t]: { ...datos.gastos[t], ...g } } });
  const reparto = datos.cotizaciones.map((c) => pagaVendedor(c.incoterm, c.lugar));
  const fila = (t: TramoCapturable | 'contribuciones') => (
    <td className="matriz__quien">
      {reparto.map((s, i) => (
        <span key={i} className={`quien ${s.has(t) ? 'quien--vendedor' : 'quien--tu'}`} title={datos.cotizaciones[i].nombre || `Cotización ${i + 1}`}>
          <span className="insignia" aria-hidden="true">{i + 1}</span>
          {s.has(t) ? 'Vendedor' : 'Tú'}
        </span>
      ))}
    </td>
  );

  return (
    <section className="bloque" aria-labelledby="tramos-titulo">
      <h2 id="tramos-titulo">Lo que cuesta cada tramo</h2>
      <p className="bloque__nota">
        Captura cuánto cuesta cada tramo si lo contratas tú. Se usa en las cotizaciones donde te toca pagarlo; donde lo paga el vendedor, ya
        viene en su precio.
      </p>
      <Deslizable nombre="Costo de cada tramo">
        <table className="tabla matriz">
          <thead>
            <tr>
              <th scope="col">Tramo</th>
              <th scope="col">Cuánto cuesta</th>
              <th scope="col">
                <abbr title="Se cobra con IVA">IVA</abbr>
              </th>
              <th scope="col">Quién lo paga</th>
            </tr>
          </thead>
          <tbody>
            {TRAMOS.map((t, n) => {
              const g = datos.gastos[t];
              return [
                t === 'terminalDestino' && (
                  <tr key="llegada" className="matriz__corte">
                    <td colSpan={4}>
                      Llegada a México: {datos.modo === 'maritimo' ? 'fondeo o atraque del buque' : datos.modo === 'aereo' ? 'arribo del avión' : 'cruce de la frontera'}. Lo de arriba
                      suma al valor en aduana si lo pagas tú; lo de abajo no.
                    </td>
                  </tr>
                ),
                <tr key={t}>
                  <th scope="row">
                    <span className="matriz__n" aria-hidden="true">{String(n + 1).padStart(2, '0')}</span>
                    {nombreTramo(t, datos.modo)}
                    {INCREMENTABLES.has(t) && <span className="sub">Incrementable (art. 65)</span>}
                  </th>
                  <td className="matriz__monto">
                    <Numero etiqueta={`Costo de ${nombreTramo(t, datos.modo).toLowerCase()}`} valor={g.monto} alCambiar={(x) => set(t, { monto: x })} etiquetaOculta />
                    <button
                      type="button"
                      className="moneda"
                      aria-label={`${g.moneda}, ${g.moneda === 'USD' ? 'dólares' : 'pesos'}. Cambiar moneda`}
                      onClick={() => set(t, { moneda: g.moneda === 'USD' ? 'MXN' : 'USD' })}
                    >
                      {g.moneda}
                    </button>
                  </td>
                  <td>
                    <input type="checkbox" aria-label={`${nombreTramo(t, datos.modo)} se cobra con IVA`} checked={g.iva} onChange={(e) => set(t, { iva: e.target.checked })} />
                  </td>
                  {fila(t)}
                </tr>,
                t === 'despacho' && (
                  <tr key="contribuciones" className="matriz__calculado">
                    <th scope="row">
                      <span className="matriz__n" aria-hidden="true">··</span>
                      Impuestos y derechos de importación
                      <span className="sub">IGI, DTA, IVA y prevalidación: se calculan</span>
                    </th>
                    <td className="tenue">Se calcula</td>
                    <td />
                    {fila('contribuciones')}
                  </tr>
                ),
              ];
            })}
          </tbody>
        </table>
      </Deslizable>
    </section>
  );
}
