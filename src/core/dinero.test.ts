import { describe, expect, it } from 'vitest';
import { ajustarPago, centavos, leerMonto, pesos, pesosEnteros } from './dinero';

describe('centavos', () => {
  it('redondea a dos decimales sin errores de punto flotante', () => {
    expect(centavos(1.005)).toBe(1.01);
    expect(centavos(0.1 + 0.2)).toBe(0.3);
    expect(centavos(1234.5678)).toBe(1234.57);
  });
});

describe('ajustarPago (CFF art. 20)', () => {
  it('de 1 a 50 centavos baja a la unidad anterior', () => {
    expect(ajustarPago(10.01)).toBe(10);
    expect(ajustarPago(10.5)).toBe(10);
  });

  it('de 51 a 99 centavos sube a la siguiente unidad', () => {
    expect(ajustarPago(10.51)).toBe(11);
    expect(ajustarPago(10.99)).toBe(11);
  });

  it('deja igual los pesos completos', () => {
    expect(ajustarPago(462)).toBe(462);
    expect(ajustarPago(0)).toBe(0);
  });

  it('no se confunde con fracciones de centavo', () => {
    expect(ajustarPago(461.61)).toBe(462);
    expect(ajustarPago(10.504)).toBe(10);
  });
});

describe('formato', () => {
  it('muestra pesos mexicanos', () => {
    expect(pesos(1234.5)).toBe('$1,234.50');
    expect(pesosEnteros(1235)).toBe('$1,235');
  });
});

describe('leerMonto', () => {
  it('acepta comas, signo de pesos y espacios', () => {
    expect(leerMonto('1,234.50')).toBe(1234.5);
    expect(leerMonto('$ 1234')).toBe(1234);
  });

  it('rechaza lo que no es un número', () => {
    expect(leerMonto('')).toBeNull();
    expect(leerMonto('12a')).toBeNull();
    expect(leerMonto('-5')).toBeNull();
  });
});
