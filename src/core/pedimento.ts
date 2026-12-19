import { ajustarPago, centavos } from './dinero';
import { CUOTAS_VIGENTES, type Cuotas } from './cuotas';
import { prorratear, valoresEnAduana, type Conversion, type Incrementables, type ValorPartida } from './valor';

/** Cómo se trata la partida para el IVA (Ley del IVA arts. 2-A, 25 y 27). */
export type TratoIva = 'general' | 'cero' | 'exento';

export interface Partida {
  descripcion: string;
  /** Fracción arancelaria de la TIGIE con su NICO, solo informativa para el cálculo. */
  fraccion: string;
  /** Valor en la factura, en su moneda. */
  valorFactura: number;
  /** Tasa del IGI en porcentaje (la de la TIGIE o la preferencial del tratado). */
  tasaIgi: number;
  /** Mercancía originaria con trato preferencial de un tratado (por ejemplo, el T-MEC). */
  preferencial: boolean;
  /** Tasa del IEPS en porcentaje; 0 si la mercancía no lo causa. */
  tasaIeps: number;
  iva: TratoIva;
}

export interface Operacion {
  conversion: Conversion;
  incrementables: Incrementables;
  partidas: Partida[];
}

export interface ResultadoPartida extends ValorPartida {
  igi: number;
  /** Parte del DTA que le toca a esta partida: forma parte de la base del IEPS y del IVA. */
  dta: number;
  ieps: number;
  baseIva: number;
  iva: number;
}

export type ReglaDta = 'ad-valorem' | 'minimo' | 'cuota-fija';

export interface Concepto {
  clave: 'DTA' | 'IGI' | 'IEPS' | 'IVA' | 'PRV' | 'IVA/PRV';
  nombre: string;
  /** Con centavos, antes del ajuste. */
  importe: number;
  /** Ajustado a pesos completos para el pago (CFF art. 20). */
  pago: number;
}

export interface Resultado {
  partidas: ResultadoPartida[];
  valorAduana: number;
  dta: { importe: number; regla: ReglaDta; base: number };
  /** El cuadro de liquidación: cada contribución con su importe y lo que se paga. */
  liquidacion: Concepto[];
  total: number;
  cuotas: Cuotas;
}

const IVA_POR_TRATO = (t: TratoIva, cuotas: Cuotas) => (t === 'general' ? cuotas.ivaTasa : 0);

/**
 * DTA de una importación definitiva (LFD art. 49):
 * - 8 al millar sobre el valor en aduana de lo que no tiene trato preferencial (fr. I);
 * - si eso da menos que la cuota fija, se paga la cuota fija (último párrafo);
 * - si todo es originario con trato preferencial de un tratado que prohíbe cobrar sobre el
 *   valor, solo la cuota fija (fr. IV).
 */
export function calcularDta(partidas: { aduana: number; preferencial: boolean }[], cuotas: Cuotas) {
  const base = centavos(partidas.filter((p) => !p.preferencial).reduce((a, p) => a + p.aduana, 0));
  if (base === 0) return { importe: cuotas.dtaCuotaFija, regla: 'cuota-fija' as ReglaDta, base };
  const adValorem = centavos(base * cuotas.dtaTasa);
  if (adValorem < cuotas.dtaCuotaFija) return { importe: cuotas.dtaCuotaFija, regla: 'minimo' as ReglaDta, base };
  return { importe: adValorem, regla: 'ad-valorem' as ReglaDta, base };
}

export function calcularPedimento(op: Operacion, cuotas: Cuotas = CUOTAS_VIGENTES): Resultado {
  const valores = valoresEnAduana(
    op.partidas.map((p) => p.valorFactura),
    op.incrementables,
    op.conversion,
  );
  const conTrato = valores.map((v, i) => ({ aduana: v.aduana, preferencial: op.partidas[i].preferencial }));
  const dta = calcularDta(conTrato, cuotas);

  // El DTA se reparte entre las partidas que lo generan, en proporción a su valor en aduana.
  const generan = conTrato.map((p) => (dta.regla === 'cuota-fija' || !p.preferencial ? p.aduana : 0));
  const dtaPorPartida = prorratear(dta.importe, generan);

  const partidas: ResultadoPartida[] = valores.map((v, i) => {
    const p = op.partidas[i];
    const igi = centavos(v.aduana * (p.tasaIgi / 100));
    const dtaParte = dtaPorPartida[i];
    // LIEPS art. 14: valor en aduana más el IGI y los demás gravámenes de la importación, sin el IVA.
    const ieps = centavos((v.aduana + igi + dtaParte) * (p.tasaIeps / 100));
    // LIVA art. 27: valor en aduana más el IGI y los demás gravámenes, incluido el IEPS.
    const baseIva = centavos(v.aduana + igi + dtaParte + ieps);
    const iva = centavos(baseIva * IVA_POR_TRATO(p.iva, cuotas));
    return { ...v, igi, dta: dtaParte, ieps, baseIva, iva };
  });

  const suma = (k: 'igi' | 'ieps' | 'iva') => centavos(partidas.reduce((a, p) => a + p[k], 0));
  const ivaPrv = centavos(cuotas.prevalidacion * cuotas.ivaTasa);
  const conceptos: Omit<Concepto, 'pago'>[] = [
    { clave: 'DTA', nombre: 'Derecho de trámite aduanero', importe: dta.importe },
    { clave: 'IGI', nombre: 'Impuesto general de importación', importe: suma('igi') },
    { clave: 'IEPS', nombre: 'Impuesto especial sobre producción y servicios', importe: suma('ieps') },
    { clave: 'IVA', nombre: 'Impuesto al valor agregado', importe: suma('iva') },
    { clave: 'PRV', nombre: 'Prevalidación del pedimento', importe: cuotas.prevalidacion },
    { clave: 'IVA/PRV', nombre: 'IVA de la prevalidación', importe: ivaPrv },
  ];
  // El IEPS solo aparece si alguna partida lo causa.
  const liquidacion = conceptos
    .filter((c) => c.clave !== 'IEPS' || c.importe > 0)
    .map((c) => ({ ...c, pago: ajustarPago(c.importe) }));

  return {
    partidas,
    valorAduana: centavos(valores.reduce((a, v) => a + v.aduana, 0)),
    dta,
    liquidacion,
    total: liquidacion.reduce((a, c) => a + c.pago, 0),
    cuotas,
  };
}
