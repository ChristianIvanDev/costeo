import { centavos } from './dinero';

/**
 * Valor en aduana: la base de casi todas las contribuciones de una importación.
 *
 * Ley Aduanera art. 64: es el valor de transacción, el precio pagado por las mercancías.
 * Ley Aduanera art. 65: se le suman los «incrementables» que no estén ya en el precio, como los
 * fletes y seguros hasta el lugar de entrada al país y los gastos de carga y descarga.
 * Ley Aduanera art. 20, fr. VII y art. 56: los montos en moneda extranjera se convierten con el tipo
 * de cambio que publica el Banco de México en el DOF el día hábil anterior al pago.
 */

export interface Conversion {
  /** Pesos por dólar (tipo de cambio para solventar obligaciones, publicado en el DOF). */
  tipoCambio: number;
  /** Dólares por cada unidad de la moneda de la factura: 1 si factura en dólares. */
  equivalencia: number;
  /** Si la factura viene en pesos no se convierte nada. */
  enPesos: boolean;
}

export interface Incrementables {
  fletes: number;
  seguros: number;
  otros: number;
}

export interface ValorPartida {
  /** Valor comercial en pesos: lo que dice la factura, ya convertido. */
  comercial: number;
  /** Parte de los fletes, seguros y otros gastos que le toca a esta partida. */
  incrementables: number;
  /** comercial + incrementables. */
  aduana: number;
}

/** Convierte un monto de la moneda de la factura a pesos. */
export function aPesos(monto: number, c: Conversion): number {
  if (c.enPesos) return centavos(monto);
  return centavos(monto * c.equivalencia * c.tipoCambio);
}

/**
 * Reparte un monto entre partidas en proporción a sus pesos, al centavo y sin perder ninguno:
 * los centavos que sobran del redondeo van a las partidas con el residuo más grande.
 */
export function prorratear(total: number, pesos: number[]): number[] {
  const suma = pesos.reduce((a, b) => a + b, 0);
  if (pesos.length === 0) return [];
  if (suma <= 0) {
    // Sin valores para repartir proporcionalmente: todo a la primera partida.
    return pesos.map((_, i) => (i === 0 ? centavos(total) : 0));
  }
  const totalCent = Math.round(total * 100);
  const exactos = pesos.map((p) => (totalCent * p) / suma);
  const base = exactos.map(Math.floor);
  let faltan = totalCent - base.reduce((a, b) => a + b, 0);
  const orden = exactos.map((e, i) => ({ i, residuo: e - Math.floor(e) })).sort((a, b) => b.residuo - a.residuo || a.i - b.i);
  for (const { i } of orden) {
    if (faltan <= 0) break;
    base[i]++;
    faltan--;
  }
  return base.map((c) => c / 100);
}

/** Valor en aduana de cada partida: valor comercial más su parte de los incrementables. */
export function valoresEnAduana(valoresFactura: number[], incrementables: Incrementables, c: Conversion): ValorPartida[] {
  const comerciales = valoresFactura.map((v) => aPesos(v, c));
  const totalIncrementables = aPesos(incrementables.fletes + incrementables.seguros + incrementables.otros, c);
  const reparto = prorratear(totalIncrementables, comerciales);
  return comerciales.map((comercial, i) => ({
    comercial,
    incrementables: reparto[i],
    aduana: centavos(comercial + reparto[i]),
  }));
}
