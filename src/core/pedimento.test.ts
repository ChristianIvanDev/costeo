import { describe, expect, it } from 'vitest';
import { CUOTAS_2026 } from './cuotas';
import { calcularDta, calcularPedimento, type Operacion, type Partida } from './pedimento';

const partida = (p: Partial<Partida> = {}): Partida => ({
  descripcion: 'Mercancía',
  fraccion: '8471.30.01.00',
  valorFactura: 10000,
  tasaIgi: 10,
  preferencial: false,
  tasaIeps: 0,
  iva: 'general',
  ...p,
});

const operacion = (partidas: Partida[], fletes = 500, seguros = 100): Operacion => ({
  conversion: { tipoCambio: 18.5, equivalencia: 1, enPesos: false },
  incrementables: { fletes, seguros, otros: 0 },
  partidas,
});

const pago = (r: ReturnType<typeof calcularPedimento>, clave: string) => r.liquidacion.find((c) => c.clave === clave)?.pago;

describe('calcularPedimento: un caso resuelto a mano', () => {
  // 10,000 dólares + 600 de flete y seguro, a 18.50 pesos por dólar, con IGI del 10 %.
  const r = calcularPedimento(operacion([partida()]));

  it('valor en aduana = factura + incrementables, en pesos', () => {
    expect(r.valorAduana).toBe(196100);
  });

  it('IGI = valor en aduana × tasa', () => {
    expect(r.partidas[0].igi).toBe(19610);
  });

  it('DTA = 8 al millar del valor en aduana', () => {
    expect(r.dta).toEqual({ importe: 1568.8, regla: 'ad-valorem', base: 196100 });
  });

  it('IVA = 16 % de (valor en aduana + IGI + DTA)', () => {
    expect(r.partidas[0].baseIva).toBe(217278.8);
    expect(r.partidas[0].iva).toBe(34764.61);
  });

  it('cuadro de liquidación ajustado a pesos completos', () => {
    expect(r.liquidacion.map((c) => [c.clave, c.pago])).toEqual([
      ['DTA', 1569],
      ['IGI', 19610],
      ['IVA', 34765],
      ['PRV', 330],
      ['IVA/PRV', 53],
    ]);
    expect(r.total).toBe(56327);
  });
});

describe('DTA', () => {
  it('si el 8 al millar da menos que la cuota fija, se paga la cuota fija', () => {
    // 1,000 dólares: 8 al millar de 18,500 pesos son 148 pesos.
    const r = calcularPedimento(operacion([partida({ valorFactura: 1000 })], 0, 0));
    expect(r.dta.regla).toBe('minimo');
    expect(pago(r, 'DTA')).toBe(462);
  });

  it('mercancía originaria con trato preferencial: solo la cuota fija', () => {
    const r = calcularPedimento(operacion([partida({ preferencial: true, tasaIgi: 0 })]));
    expect(r.dta.regla).toBe('cuota-fija');
    expect(r.dta.importe).toBe(CUOTAS_2026.dtaCuotaFija);
  });

  it('en un pedimento mixto, el 8 al millar solo se cobra sobre lo no originario', () => {
    const d = calcularDta(
      [
        { aduana: 100000, preferencial: true },
        { aduana: 200000, preferencial: false },
      ],
      CUOTAS_2026,
    );
    expect(d).toEqual({ importe: 1600, regla: 'ad-valorem', base: 200000 });
  });

  it('se reparte solo entre las partidas que lo generan', () => {
    const r = calcularPedimento(operacion([partida({ preferencial: true, tasaIgi: 0 }), partida()]));
    expect(r.partidas[0].dta).toBe(0);
    expect(r.partidas[1].dta).toBe(r.dta.importe);
  });
});

describe('IEPS e IVA', () => {
  it('el IEPS se calcula sobre valor en aduana + IGI + DTA y entra en la base del IVA', () => {
    const r = calcularPedimento(operacion([partida({ tasaIeps: 26.5, tasaIgi: 20 })], 0, 0));
    const p = r.partidas[0];
    // 185,000 + 37,000 de IGI + 1,480 de DTA = 223,480; × 26.5 % = 59,222.20
    expect(p.ieps).toBe(59222.2);
    expect(p.baseIva).toBe(282702.2);
    expect(pago(r, 'IEPS')).toBe(59222);
  });

  it('sin IEPS, el concepto no aparece en la liquidación', () => {
    const r = calcularPedimento(operacion([partida()]));
    expect(pago(r, 'IEPS')).toBeUndefined();
  });

  it('una partida a tasa 0 % o exenta no paga IVA', () => {
    const r = calcularPedimento(operacion([partida({ iva: 'cero' }), partida({ iva: 'exento' })]));
    expect(r.partidas.map((p) => p.iva)).toEqual([0, 0]);
    expect(pago(r, 'IVA')).toBe(0);
  });

  it('la prevalidación siempre lleva su IVA', () => {
    const r = calcularPedimento(operacion([partida({ iva: 'exento' })]));
    expect(pago(r, 'PRV')).toBe(330);
    expect(pago(r, 'IVA/PRV')).toBe(53);
  });
});

describe('varias partidas', () => {
  it('los totales son la suma de las partidas', () => {
    const r = calcularPedimento(operacion([partida({ valorFactura: 7000, tasaIgi: 15 }), partida({ valorFactura: 3000, tasaIgi: 5 })]));
    const igi = r.partidas.reduce((a, p) => a + p.igi, 0);
    expect(r.liquidacion.find((c) => c.clave === 'IGI')!.importe).toBeCloseTo(igi, 2);
    expect(r.valorAduana).toBe(196100);
    expect(r.partidas.reduce((a, p) => a + p.dta, 0)).toBeCloseTo(r.dta.importe, 2);
  });
});
