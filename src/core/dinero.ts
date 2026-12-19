/**
 * Dinero en pesos. Los cálculos se hacen con centavos y solo al final se ajusta cada contribución
 * a pesos completos para su pago, como pide el Código Fiscal de la Federación.
 */

/** Redondea a centavos sin los errores del punto flotante (1.005 → 1.01, no 1.00). */
export function centavos(monto: number): number {
  return Math.round((monto + Number.EPSILON) * 100) / 100;
}

/**
 * Ajuste para el pago (CFF art. 20, párrafo noveno): de 1 a 50 centavos se baja a la unidad
 * anterior y de 51 a 99 se sube a la siguiente. Por eso $10.50 se paga como $10 y $10.51 como $11.
 */
export function ajustarPago(monto: number): number {
  const total = Math.round(Math.abs(monto) * 100);
  const pesos = Math.floor(total / 100);
  const resto = total % 100;
  const ajustado = resto <= 50 ? pesos : pesos + 1;
  return monto < 0 ? -ajustado : ajustado;
}

const PESOS = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', minimumFractionDigits: 2 });
const PESOS_ENTEROS = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 });

/** $1,234.56 */
export function pesos(monto: number): string {
  return PESOS.format(centavos(monto));
}

/** $1,235 (para montos ya ajustados a pesos completos). */
export function pesosEnteros(monto: number): string {
  return PESOS_ENTEROS.format(monto);
}

/** Interpreta lo que escribe una persona: «1,234.50», «$ 1234.5», «1234». Devuelve null si no es un número. */
export function leerMonto(texto: string): number | null {
  const limpio = texto.replace(/[\s$,]/g, '');
  if (!/^\d+(\.\d+)?$/.test(limpio)) return null;
  return Number(limpio);
}
