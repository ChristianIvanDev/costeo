import { useMemo, useState } from 'react';
import { comparar, type Datos } from './core/costeo';
import { aEnlace, deEnlace, ejemplo, vacio } from './core/enlace';
import { CUOTAS_VIGENTES } from './core/cuotas';
import { pesos } from './formato';
import { Mercancia } from './components/Mercancia';
import { Cotizaciones } from './components/Cotizaciones';
import { Tramos } from './components/Tramos';
import { Comparacion } from './components/Comparacion';
import { Detalle } from './components/Detalle';
import { Aviso, abrirDescargo } from './components/Aviso';

function inicial(): { datos: Datos; esEjemplo: boolean } {
  const m = location.hash.match(/^#d=([\w-]+)$/);
  const d = m ? deEnlace(m[1]) : null;
  return d ? { datos: d, esEjemplo: false } : { datos: ejemplo(), esEjemplo: true };
}

export function App() {
  const [estado, setEstado] = useState(inicial);
  const [elegida, setElegida] = useState(0);
  const [copiado, setCopiado] = useState(false);
  const { datos, esEjemplo } = estado;
  const { resultados, mejor } = useMemo(() => comparar(datos), [datos]);
  const cambiar = (p: Partial<Datos>) => setEstado((e) => ({ ...e, datos: { ...e.datos, ...p } }));
  const sel = Math.min(elegida, resultados.length - 1);

  const copiar = async () => {
    const url = `${location.origin}${location.pathname}#d=${aEnlace(datos)}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // Sin permiso para el portapapeles: se muestra para copiarlo a mano, sin dejarlo en el historial.
      window.prompt('Copia este enlace:', url);
      return;
    }
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2200);
  };

  return (
    <div className="app">
      <header className="cabecera">
        <a className="marca" href="./">
          <span className="marca__icono" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 8l9-5 9 5v8l-9 5-9-5z" />
              <path d="M3 8l9 5 9-5M12 13v8" />
            </svg>
          </span>
          Costeo
        </a>
        <button type="button" className="boton" onClick={copiar} title="El enlace lleva tus cotizaciones: compártelo solo con quien quieras">
          {copiado ? 'Enlace copiado' : 'Copiar enlace'}
        </button>
      </header>

      <main className="contenido">
        <div className="intro">
          <h1>¿Cuánto te cuesta de verdad traerlo?</h1>
          <p>
            Compara cotizaciones con distintos Incoterms y ve qué ya viene en cada precio, qué te toca pagar a ti, cuánto pagas de impuestos al
            importar a México y el costo de cada pieza puesta en tu bodega. Nada sale de tu navegador.
          </p>
        </div>

        {esEjemplo && (
          <div className="ejemplo" role="status">
            <p>
              <strong>Estás viendo un ejemplo:</strong> 2,000 bocinas desde Shenzhen a Guadalajara por Manzanillo, con tres ofertas: FOB, CIF y DDP.
              Los montos y la tasa del IGI son ilustrativos.
            </p>
            <button type="button" className="boton boton--principal" onClick={() => { setEstado({ datos: vacio(), esEjemplo: false }); setElegida(0); }}>
              Empezar con mis datos
            </button>
          </div>
        )}

        <Mercancia datos={datos} cambiar={cambiar} />
        <Cotizaciones datos={datos} cambiar={cambiar} />
        <Tramos datos={datos} cambiar={cambiar} />
        <Comparacion datos={datos} resultados={resultados} mejor={mejor} elegida={sel} elegir={setElegida} />
        {resultados[sel] && <Detalle datos={datos} r={resultados[sel]} n={sel} />}

        <section className="notas" aria-labelledby="como-titulo">
          <h2 id="como-titulo">Cómo se calcula</h2>
          <ul>
            <li>
              <strong>Quién paga cada tramo</strong> sale de las reglas Incoterms 2020 de la Cámara de Comercio Internacional. En CFR y CPT las
              maniobras en el puerto de llegada pueden venir en el contrato de transporte; aquí se cuentan como tuyas.
            </li>
            <li>
              <strong>Valor en aduana (Ley Aduanera, arts. 64 a 66):</strong> el precio más lo que pagas tú hasta la llegada a México, que es el
              fondeo o atraque del buque, el cruce de la frontera o el arribo del avión (art. 56, fr. I). Lo que pasa después no se suma, y si el
              vendedor lo cobra dentro del precio se resta, pero solo si la factura lo separa.
            </li>
            <li>
              <strong>Impuestos:</strong> IGI con la tasa que captures; DTA del 8 al millar con mínimo de {pesos(CUOTAS_VIGENTES.dtaCuotaFija)}, o
              cuota fija con trato preferencial; IVA del 16 % sobre el valor en aduana más el IGI y el DTA; prevalidación de{' '}
              {pesos(CUOTAS_VIGENTES.prevalidacion)} más IVA. Cada uno se ajusta a pesos completos, como en el pedimento.
            </li>
            <li>
              <strong>Costo:</strong> todo lo que sale de tu bolsa menos el IVA que puedes acreditar: el de la importación, si el pedimento está a tu
              nombre, y el de los servicios en México. En DDP el importador es el vendedor (o quien importe por él), así que ese IVA no lo recuperas tú.
            </li>
            <li>
              <strong>No incluye:</strong> cuotas compensatorias, IEPS, regulaciones no arancelarias, almacenaje por días de más ni el costo del
              dinero mientras la mercancía viaja.
            </li>
          </ul>
        </section>
      </main>

      <footer className="pie">
        <p>
          Costeo no guarda ni envía tus datos: todo se calcula en este navegador. Es una estimación para comparar ofertas, no un pedimento:{' '}
          <button type="button" className="enlace-descargo" onClick={abrirDescargo}>
            descargo de responsabilidad
          </button>
          .{' '}
          <a href="https://github.com/ChristianIvanDev/costeo" rel="noopener" target="_blank">
            Código en GitHub
          </a>
        </p>
      </footer>
      <Aviso
        clave="costeo:descargo:v1"
        nombre="Costeo"
        fuenteOficial="tu agente aduanal, la TIGIE vigente y las condiciones de tu contrato de compraventa y de transporte"
        especificos={[
          <>
            <strong>Es una estimación, no un pedimento.</strong> El valor en aduana y los impuestos los determina el pedimento que presenta tu agente aduanal.
          </>,
          <>
            <strong>Los Incoterms se pueden modificar en el contrato.</strong> El reparto de cada tramo es el de la regla tal cual; revisa lo que diga tu contrato.
          </>,
        ]}
      />
    </div>
  );
}
