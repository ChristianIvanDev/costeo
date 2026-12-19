import { centavos } from './dinero';
import { CUOTAS_VIGENTES, type Cuotas } from './cuotas';
import { calcularPedimento, type Resultado as Pedimento, type TratoIva } from './pedimento';
import { avisosRegla, pagaVendedor, type Incoterm, type LugarD, type Modo, type Tramo } from './incoterms';

/**
 * Costo puesto en destino: lo que de verdad te cuesta una mercancía importada, desde el precio del
 * proveedor hasta tu bodega.
 *
 * El valor en aduana es el precio más lo que pagas por tu cuenta hasta la llegada a México
 * (Ley Aduanera art. 65, fr. I: embalaje, transporte, seguro, carga y descarga «hasta que se den
 * los supuestos» del art. 56: fondeo o atraque del buque, cruce de la frontera o arribo del avión).
 * Lo que pasa después no se suma, y si el proveedor lo cobra dentro del precio se resta, siempre que
 * la factura lo separe (art. 66, fr. II, incisos b y c).
 */

export type Moneda = 'USD' | 'MXN';

/** Los tramos que tú capturas; las contribuciones se calculan. */
export type TramoCapturable = Exclude<Tramo, 'contribuciones'>;

export interface Gasto {
  monto: number;
  moneda: Moneda;
  /** Si al pagarlo te cobran IVA (servicios en México). */
  iva: boolean;
}

export interface Cotizacion {
  id: string;
  nombre: string;
  incoterm: Incoterm;
  /** Solo para DAP, DPU y DDP: dónde entrega el vendedor. */
  lugar: LugarD;
  /** Precio total de la mercancía en dólares, como viene en la cotización. */
  precio: number;
  /**
   * La factura separa del precio lo que se paga después de la llegada (y, en DDP, los impuestos).
   * Solo cambia algo en las reglas D.
   */
  desglosa: boolean;
}

export interface Datos {
  modo: Modo;
  contenedor: boolean;
  /** Pesos por dólar. */
  tipoCambio: number;
  cantidad: number;
  unidad: string;
  /** Tasa del IGI en porcentaje. */
  tasaIgi: number;
  /** Originaria con trato preferencial de un tratado: el DTA es cuota fija. */
  preferencial: boolean;
  iva: TratoIva;
  /** Si puedes acreditar el IVA (empresa o persona con actividad gravada). */
  acreditaIva: boolean;
  gastos: Record<TramoCapturable, Gasto>;
  cotizaciones: Cotizacion[];
}

export const TRAMOS: TramoCapturable[] = ['embalaje', 'origen', 'exportacion', 'terminalOrigen', 'flete', 'seguro', 'terminalDestino', 'despacho', 'nacional', 'descarga'];

/** Lo que se suma al valor en aduana si lo pagas tú (antes del momento del art. 56). */
export const INCREMENTABLES = new Set<Tramo>(['embalaje', 'origen', 'exportacion', 'terminalOrigen', 'flete', 'seguro']);

/** Lo que se paga después de la llegada a México y el vendedor puede incluir en el precio. */
const POSTERIORES = new Set<Tramo>(['terminalDestino', 'despacho', 'nacional', 'descarga']);

export function nombreTramo(t: Tramo, modo: Modo): string {
  const llegada = modo === 'maritimo' ? 'el puerto' : modo === 'aereo' ? 'el aeropuerto' : 'la frontera';
  return {
    embalaje: 'Embalaje y carga en la bodega del vendedor',
    origen: 'Transporte en el país de origen',
    exportacion: 'Despacho de exportación',
    terminalOrigen: `Maniobras y carga en ${modo === 'maritimo' ? 'el puerto' : modo === 'aereo' ? 'el aeropuerto' : 'la terminal'} de salida`,
    flete: modo === 'terrestre' ? 'Flete internacional hasta cruzar la frontera' : 'Flete internacional',
    seguro: 'Seguro de transporte',
    terminalDestino: `Maniobras, descarga y almacenaje en ${llegada} de llegada`,
    despacho: 'Agente aduanal y gastos del despacho',
    contribuciones: 'Impuestos y derechos de importación',
    nacional: 'Flete en México hasta tu bodega',
    descarga: 'Descarga en tu bodega',
  }[t];
}

export interface Renglon {
  tramo: Tramo;
  quien: 'vendedor' | 'tu';
  /** En pesos, sin IVA. Para los tramos del vendedor es lo que estimas que cuesta (ya va en el precio). */
  monto: number;
  iva: number;
  /** Se suma al valor en aduana (art. 65). */
  incrementa: boolean;
}

export interface ResultadoCotizacion {
  cotizacion: Cotizacion;
  precioPesos: number;
  renglones: Renglon[];
  /** Lo que se resta del precio porque la factura lo separa (art. 66). */
  deducido: number;
  incrementables: number;
  valorAduana: number;
  pedimento: Pedimento;
  /** Quién paga las contribuciones: tú, o el vendedor en DDP. */
  contribucionesTuyas: boolean;
  /** Total de contribuciones del pedimento, ya ajustadas a pesos. */
  contribuciones: number;
  ivaImportacion: number;
  ivaServicios: number;
  /** Todo lo que sale de tu bolsa. */
  desembolso: number;
  ivaAcreditable: number;
  /** Desembolso menos el IVA que recuperas. */
  costo: number;
  unitario: number;
  /** Cuánto sube el costo sobre el precio de la cotización. */
  sobrecosto: number;
  /** En reglas D: cuánto menos pagas de contribuciones si la factura separa los gastos posteriores. */
  ahorroPorDesglose: number;
  avisos: string[];
}

const aPesos = (g: Gasto, tc: number) => centavos(g.moneda === 'USD' ? g.monto * tc : g.monto);

function pedimentoDe(comercial: number, incrementables: number, d: Datos, cuotas: Cuotas) {
  return calcularPedimento(
    {
      conversion: { tipoCambio: 1, equivalencia: 1, enPesos: true },
      incrementables: { fletes: incrementables, seguros: 0, otros: 0 },
      partidas: [{ descripcion: '', fraccion: '', valorFactura: Math.max(0, comercial), tasaIgi: d.tasaIgi, preferencial: d.preferencial, tasaIeps: 0, iva: d.iva }],
    },
    cuotas,
  );
}

/**
 * En DDP con la factura desglosada, los impuestos que el vendedor metió en el precio no son parte del
 * valor (art. 66, fr. II, inciso c). Como los impuestos dependen del valor, se resuelve por
 * aproximaciones: valor = precio − impuestos(valor).
 */
function valorSinImpuestos(base: number, d: Datos, cuotas: Cuotas): { comercial: number; pedimento: Pedimento } {
  let comercial = base;
  let ped = pedimentoDe(comercial, 0, d, cuotas);
  for (let i = 0; i < 60; i++) {
    const siguiente = centavos(base - ped.total);
    if (Math.abs(siguiente - comercial) < 0.01) break;
    comercial = Math.max(0, siguiente);
    ped = pedimentoDe(comercial, 0, d, cuotas);
  }
  return { comercial, pedimento: ped };
}

export function costear(d: Datos, c: Cotizacion, cuotas: Cuotas = CUOTAS_VIGENTES): ResultadoCotizacion {
  const tc = d.tipoCambio > 0 ? d.tipoCambio : 0;
  const vendedor = pagaVendedor(c.incoterm, c.lugar);
  const precioPesos = centavos(c.precio * tc);
  const esD = c.incoterm === 'DAP' || c.incoterm === 'DPU' || c.incoterm === 'DDP';

  const renglones: Renglon[] = [];
  for (const t of TRAMOS) {
    const g = d.gastos[t];
    const monto = aPesos(g, tc);
    const quien = vendedor.has(t) ? 'vendedor' : 'tu';
    renglones.push({ tramo: t, quien, monto, iva: quien === 'tu' && g.iva ? centavos(monto * cuotas.ivaTasa) : 0, incrementa: quien === 'tu' && INCREMENTABLES.has(t) });
    if (t === 'despacho') renglones.push({ tramo: 'contribuciones', quien: vendedor.has('contribuciones') ? 'vendedor' : 'tu', monto: 0, iva: 0, incrementa: false });
  }

  const incrementables = centavos(renglones.filter((r) => r.incrementa).reduce((a, r) => a + r.monto, 0));
  // Lo posterior a la llegada que el vendedor cobra dentro del precio.
  const posterioresEnPrecio = centavos(renglones.filter((r) => r.quien === 'vendedor' && POSTERIORES.has(r.tramo)).reduce((a, r) => a + r.monto, 0));

  const calcular = (desglosa: boolean) => {
    const base = centavos(precioPesos - (esD && desglosa ? posterioresEnPrecio : 0));
    if (c.incoterm === 'DDP' && desglosa) {
      const r = valorSinImpuestos(base, d, cuotas);
      return { deducido: centavos(precioPesos - r.comercial), pedimento: r.pedimento };
    }
    return { deducido: centavos(precioPesos - base), pedimento: pedimentoDe(base, incrementables, d, cuotas) };
  };

  const { deducido, pedimento } = calcular(c.desglosa);
  const contribuciones = pedimento.total;
  const contribucionesTuyas = !vendedor.has('contribuciones');
  const conc = (k: string) => pedimento.liquidacion.find((x) => x.clave === k)?.pago ?? 0;
  const ivaImportacion = conc('IVA') + conc('IVA/PRV');

  const fila = renglones.find((r) => r.tramo === 'contribuciones')!;
  fila.monto = contribuciones;

  const tuyos = renglones.filter((r) => r.quien === 'tu');
  const ivaServicios = centavos(tuyos.reduce((a, r) => a + r.iva, 0));
  const desembolso = centavos(precioPesos + tuyos.reduce((a, r) => a + r.monto + r.iva, 0));
  const ivaAcreditable = d.acreditaIva ? centavos(ivaServicios + (contribucionesTuyas ? ivaImportacion : 0)) : 0;
  const costo = centavos(desembolso - ivaAcreditable);

  let ahorroPorDesglose = 0;
  if (esD && posterioresEnPrecio > 0 && !c.desglosa) {
    const otro = calcular(true).pedimento.total;
    ahorroPorDesglose = Math.max(0, contribuciones - otro);
  }

  const avisos = avisosRegla(c.incoterm, d.modo, d.contenedor);
  if (ahorroPorDesglose > 0)
    avisos.push(
      c.incoterm === 'DDP'
        ? 'Si la factura separa los impuestos y los gastos posteriores a la llegada, el valor en aduana baja y el vendedor paga menos impuestos: pídele que los desglose.'
        : 'El precio incluye gastos posteriores a la llegada que, si la factura no los separa, pagan IGI y DTA como si fueran mercancía: pide que los desglosen.',
    );

  return {
    cotizacion: c,
    precioPesos,
    renglones,
    deducido,
    incrementables,
    valorAduana: pedimento.valorAduana,
    pedimento,
    contribucionesTuyas,
    contribuciones,
    ivaImportacion,
    ivaServicios,
    desembolso,
    ivaAcreditable,
    costo,
    unitario: d.cantidad > 0 ? centavos(costo / d.cantidad) : 0,
    sobrecosto: precioPesos > 0 ? costo / precioPesos - 1 : 0,
    ahorroPorDesglose,
    avisos,
  };
}

/** Todas las cotizaciones, con el índice de la más barata. */
export function comparar(d: Datos, cuotas: Cuotas = CUOTAS_VIGENTES) {
  const resultados = d.cotizaciones.map((c) => costear(d, c, cuotas));
  let mejor = -1;
  resultados.forEach((r, i) => {
    if (r.cotizacion.precio > 0 && (mejor < 0 || r.costo < resultados[mejor].costo)) mejor = i;
  });
  return { resultados, mejor };
}
