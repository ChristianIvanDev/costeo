import type { Cotizacion, Datos } from '../core/costeo';
import { nuevaCotizacion } from '../core/enlace';
import { LISTA_INCOTERMS, REGLAS, type Incoterm } from '../core/incoterms';
import { Numero } from './Campo';

interface Props {
  datos: Datos;
  cambiar: (d: Partial<Datos>) => void;
}

const esD = (i: Incoterm) => i === 'DAP' || i === 'DPU' || i === 'DDP';

export function Cotizaciones({ datos, cambiar }: Props) {
  const set = (id: string, c: Partial<Cotizacion>) => cambiar({ cotizaciones: datos.cotizaciones.map((x) => (x.id === id ? { ...x, ...c } : x)) });
  return (
    <section className="bloque" aria-labelledby="cotizaciones-titulo">
      <h2 id="cotizaciones-titulo">Las cotizaciones</h2>
      <p className="bloque__nota">Hasta cuatro ofertas, cada una con su Incoterm. El precio es el total de la mercancía, en dólares.</p>
      <div className="cotizaciones">
        {datos.cotizaciones.map((c, i) => (
          <fieldset key={c.id} className="cotizacion">
            <legend className="oculto">Cotización {i + 1}</legend>
            <div className="cotizacion__cabeza">
              <span className="insignia" aria-hidden="true">{i + 1}</span>
              <label className="cotizacion__nombre">
                <span className="oculto">Nombre de la cotización {i + 1}</span>
                <input value={c.nombre} maxLength={60} placeholder={`Cotización ${i + 1}`} onChange={(e) => set(c.id, { nombre: e.target.value })} />
              </label>
              {datos.cotizaciones.length > 1 && (
                <button type="button" className="boton boton--quieto" onClick={() => cambiar({ cotizaciones: datos.cotizaciones.filter((x) => x.id !== c.id) })}>
                  Quitar
                </button>
              )}
            </div>
            <div className="rejilla">
              <label className="campo">
                <span className="campo__titulo">Incoterm</span>
                <select value={c.incoterm} onChange={(e) => set(c.id, { incoterm: e.target.value as Incoterm })}>
                  {LISTA_INCOTERMS.map((t) => (
                    <option key={t} value={t}>
                      {t} · {REGLAS[t].nombre}
                    </option>
                  ))}
                </select>
              </label>
              <Numero etiqueta="Precio total" prefijo="US$" valor={c.precio} alCambiar={(n) => set(c.id, { precio: n })} />
            </div>
            {esD(c.incoterm) && (
              <>
                <div className="campo">
                  <span className="campo__titulo" id={`lugar-${c.id}`}>Entrega en</span>
                  <div className="segmentos" role="group" aria-labelledby={`lugar-${c.id}`}>
                    <button type="button" className="segmento" aria-pressed={c.lugar === 'llegada'} onClick={() => set(c.id, { lugar: 'llegada' })}>
                      {datos.modo === 'maritimo' ? 'El puerto' : datos.modo === 'aereo' ? 'El aeropuerto' : 'La frontera'}
                    </button>
                    <button type="button" className="segmento" aria-pressed={c.lugar === 'bodega'} onClick={() => set(c.id, { lugar: 'bodega' })}>
                      Tu bodega
                    </button>
                  </div>
                </div>
                <label className="casilla">
                  <input type="checkbox" checked={c.desglosa} onChange={(e) => set(c.id, { desglosa: e.target.checked })} />
                  <span>La factura separa lo que se paga después de la llegada{c.incoterm === 'DDP' ? ' y los impuestos' : ''}</span>
                </label>
              </>
            )}
            <p className="cotizacion__riesgo">El riesgo pasa a ti {REGLAS[c.incoterm].riesgo}.</p>
          </fieldset>
        ))}
      </div>
      {datos.cotizaciones.length < 4 && (
        <button type="button" className="boton" onClick={() => cambiar({ cotizaciones: [...datos.cotizaciones, nuevaCotizacion('CIF', `Cotización ${datos.cotizaciones.length + 1}`)] })}>
          + Otra cotización
        </button>
      )}
    </section>
  );
}
