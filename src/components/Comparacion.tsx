import { useState } from 'react';
import type { Datos, ResultadoCotizacion } from '../core/costeo';
import { pesos, porciento } from '../formato';
import { Deslizable } from './Deslizable';

interface Props {
  datos: Datos;
  resultados: ResultadoCotizacion[];
  mejor: number;
  elegida: number;
  elegir: (i: number) => void;
}

interface Partes {
  precio: number;
  logistica: number;
  impuestos: number;
}

/** El costo partido en tres: lo que pagas al vendedor, lo que pagas del viaje y lo que se queda en impuestos. */
export function partes(r: ResultadoCotizacion, acredita: boolean): Partes {
  const tuyos = r.renglones.filter((x) => x.quien === 'tu' && x.tramo !== 'contribuciones');
  const logistica = tuyos.reduce((a, x) => a + x.monto + (acredita ? 0 : x.iva), 0);
  return { precio: r.precioPesos, logistica, impuestos: Math.max(0, r.costo - r.precioPesos - logistica) };
}

const SERIES = [
  { k: 'precio', nombre: 'Precio de la mercancía' },
  { k: 'logistica', nombre: 'Viaje y despacho que pagas tú' },
  { k: 'impuestos', nombre: 'Impuestos que no recuperas' },
] as const;

export function Comparacion({ datos, resultados, mejor, elegida, elegir }: Props) {
  const [tip, setTip] = useState<{ i: number; k: string; x: number } | null>(null);
  const tope = Math.max(1, ...resultados.map((r) => r.costo));
  const unidad = datos.unidad || 'pieza';

  return (
    <section className="bloque comparacion" aria-labelledby="comparacion-titulo">
      <h2 id="comparacion-titulo">Cuánto te cuesta cada una, puesta en tu bodega</h2>
      <ul className="leyenda" aria-label="Partes del costo">
        {SERIES.map((s, n) => (
          <li key={s.k}>
            <span className={`muestra muestra--${n}`} aria-hidden="true" />
            {s.nombre}
          </li>
        ))}
      </ul>

      <div className="barras" onMouseLeave={() => setTip(null)}>
        {resultados.map((r, i) => {
          const p = partes(r, datos.acreditaIva);
          const nombre = r.cotizacion.nombre || `Cotización ${i + 1}`;
          return (
            <button key={r.cotizacion.id} type="button" className="barra" aria-pressed={elegida === i} onClick={() => elegir(i)}>
              <span className="barra__nombre">
                <span className="insignia" aria-hidden="true">{i + 1}</span>
                <span className="barra__texto">
                  {nombre} <span className="tenue">· {r.cotizacion.incoterm}</span>
                </span>
                {i === mejor && resultados.length > 1 && <span className="etiqueta-mejor">La más barata</span>}
              </span>
              <span className="barra__pista" aria-hidden="true">
                {SERIES.map((s, n) => {
                  const v = p[s.k];
                  if (v <= 0) return null;
                  return (
                    <span
                      key={s.k}
                      className={`barra__tramo muestra--${n}`}
                      style={{ width: `${(v / tope) * 100}%` }}
                      onMouseMove={(e) => setTip({ i, k: s.k, x: e.nativeEvent.offsetX + (e.currentTarget.offsetLeft ?? 0) })}
                    />
                  );
                })}
                {tip && tip.i === i && (
                  <span className="tip" style={{ left: tip.x }}>
                    {SERIES.find((s) => s.k === tip.k)!.nombre}: <strong>{pesos(p[tip.k as keyof Partes])}</strong>
                  </span>
                )}
              </span>
              <span className="barra__total">
                <strong>{pesos(r.costo)}</strong>
                <span className="tenue">{pesos(r.unitario)} por {unidad.replace(/s$/, '')}</span>
              </span>
              <span className="oculto">Ver el desglose</span>
            </button>
          );
        })}
      </div>

      <Deslizable nombre="Resumen de cada cotización">
        <table className="tabla tabla--resumen">
          <caption className="oculto">Resumen de cada cotización</caption>
          <thead>
            <tr>
              <th scope="col">Cotización</th>
              <th scope="col" className="num">Precio</th>
              <th scope="col" className="num">Valor en aduana</th>
              <th scope="col" className="num">Impuestos</th>
              <th scope="col" className="num">Sale de tu bolsa</th>
              <th scope="col" className="num">IVA que recuperas</th>
              <th scope="col" className="num">Costo</th>
              <th scope="col" className="num">Sobre el precio</th>
            </tr>
          </thead>
          <tbody>
            {resultados.map((r, i) => (
              <tr key={r.cotizacion.id} className={i === mejor && resultados.length > 1 ? 'fila-mejor' : undefined}>
                <th scope="row">
                  <span className="insignia" aria-hidden="true">{i + 1}</span> {r.cotizacion.incoterm}
                </th>
                <td className="num">{pesos(r.precioPesos)}</td>
                <td className="num">{pesos(r.valorAduana)}</td>
                <td className="num">{r.contribucionesTuyas ? pesos(r.contribuciones) : <span className="tenue">En el precio</span>}</td>
                <td className="num">{pesos(r.desembolso)}</td>
                <td className="num">{pesos(r.ivaAcreditable)}</td>
                <td className="num"><strong>{pesos(r.costo)}</strong></td>
                <td className="num">+{porciento(r.sobrecosto * 100)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Deslizable>
    </section>
  );
}
