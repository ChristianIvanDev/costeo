import { describe, expect, it } from 'vitest';
import { aPesos, prorratear, valoresEnAduana } from './valor';

const dolares = { tipoCambio: 18.5, equivalencia: 1, enPesos: false };

describe('aPesos', () => {
  it('convierte dólares con el tipo de cambio', () => {
    expect(aPesos(1000, dolares)).toBe(18500);
  });

  it('convierte otras monedas pasando por su equivalencia en dólares', () => {
    // 1 euro = 1.08 dólares; 1 dólar = 18.50 pesos.
    expect(aPesos(1000, { tipoCambio: 18.5, equivalencia: 1.08, enPesos: false })).toBe(19980);
  });

  it('deja igual una factura en pesos', () => {
    expect(aPesos(1234.567, { tipoCambio: 18.5, equivalencia: 1, enPesos: true })).toBe(1234.57);
  });
});

describe('prorratear', () => {
  it('reparte en proporción al valor', () => {
    expect(prorratear(100, [3000, 1000])).toEqual([75, 25]);
  });

  it('no pierde ni inventa centavos al redondear', () => {
    const r = prorratear(100, [1, 1, 1]);
    expect(r).toEqual([33.34, 33.33, 33.33]);
    expect(Math.round(r.reduce((a, b) => a + b, 0) * 100)).toBe(10000);
  });

  it('cuadra al centavo con montos poco redondos', () => {
    const r = prorratear(4567.89, [1234.56, 7890.12, 333.33, 0.01]);
    expect(Math.round(r.reduce((a, b) => a + b, 0) * 100)).toBe(456789);
  });

  it('si no hay valores, todo va a la primera partida', () => {
    expect(prorratear(50, [0, 0])).toEqual([50, 0]);
    expect(prorratear(50, [])).toEqual([]);
  });
});

describe('valoresEnAduana', () => {
  it('suma a cada partida su parte de fletes y seguros', () => {
    const r = valoresEnAduana([3000, 1000], { fletes: 300, seguros: 50, otros: 50 }, dolares);
    // 400 dólares de incrementables = 7,400 pesos, repartidos 3 a 1.
    expect(r).toEqual([
      { comercial: 55500, incrementables: 5550, aduana: 61050 },
      { comercial: 18500, incrementables: 1850, aduana: 20350 },
    ]);
  });

  it('sin incrementables, el valor en aduana es el comercial', () => {
    const [p] = valoresEnAduana([100], { fletes: 0, seguros: 0, otros: 0 }, dolares);
    expect(p.aduana).toBe(1850);
  });
});
