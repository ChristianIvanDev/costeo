import type { Datos } from '../core/costeo';
import type { Modo } from '../core/incoterms';
import { Numero } from './Campo';

interface Props {
  datos: Datos;
  cambiar: (d: Partial<Datos>) => void;
}

const MODOS: { id: Modo; nombre: string }[] = [
  { id: 'maritimo', nombre: 'Barco' },
  { id: 'terrestre', nombre: 'Camión o tren' },
  { id: 'aereo', nombre: 'Avión' },
];

export function Mercancia({ datos, cambiar }: Props) {
  return (
    <section className="bloque" aria-labelledby="mercancia-titulo">
      <h2 id="mercancia-titulo">La mercancía</h2>
      <div className="rejilla rejilla--cuatro">
        <Numero etiqueta="Cantidad" valor={datos.cantidad} alCambiar={(n) => cambiar({ cantidad: n })} decimales={false} />
        <label className="campo">
          <span className="campo__titulo">Unidad</span>
          <input className="texto" value={datos.unidad} maxLength={60} onChange={(e) => cambiar({ unidad: e.target.value })} />
        </label>
        <Numero etiqueta="Tipo de cambio" prefijo="$" sufijo="por dólar" valor={datos.tipoCambio} alCambiar={(n) => cambiar({ tipoCambio: n })} ayuda="El del DOF del día hábil anterior al pago del pedimento." />
        <Numero etiqueta="Tasa del IGI" sufijo="%" valor={datos.tasaIgi} alCambiar={(n) => cambiar({ tasaIgi: Math.min(n, 100) })} ayuda="La de tu fracción en la TIGIE, o la del tratado." />
      </div>

      <div className="opciones">
        <div className="campo">
          <span className="campo__titulo" id="modo-titulo">Transporte</span>
          <div className="segmentos" role="group" aria-labelledby="modo-titulo">
            {MODOS.map((m) => (
              <button key={m.id} type="button" className="segmento" aria-pressed={datos.modo === m.id} onClick={() => cambiar({ modo: m.id })}>
                {m.nombre}
              </button>
            ))}
          </div>
        </div>
        <label className="campo">
          <span className="campo__titulo">IVA de la mercancía</span>
          <select value={datos.iva} onChange={(e) => cambiar({ iva: e.target.value as Datos['iva'] })}>
            <option value="general">16 %</option>
            <option value="cero">Tasa 0 %</option>
            <option value="exento">Exenta</option>
          </select>
        </label>
      </div>

      <div className="casillas">
        {datos.modo === 'maritimo' && (
          <label className="casilla">
            <input type="checkbox" checked={datos.contenedor} onChange={(e) => cambiar({ contenedor: e.target.checked })} />
            <span>Viaja en contenedor</span>
          </label>
        )}
        <label className="casilla">
          <input type="checkbox" checked={datos.preferencial} onChange={(e) => cambiar({ preferencial: e.target.checked })} />
          <span>Es originaria y pides trato preferencial de un tratado (el DTA queda en cuota fija)</span>
        </label>
        <label className="casilla">
          <input type="checkbox" checked={datos.acreditaIva} onChange={(e) => cambiar({ acreditaIva: e.target.checked })} />
          <span>Puedo acreditar el IVA (empresa o persona con actividad gravada)</span>
        </label>
      </div>
    </section>
  );
}
