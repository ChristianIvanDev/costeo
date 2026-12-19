import { describe, expect, test } from 'vitest';
import { comparar, costear, type Datos } from '../costeo';
import { aEnlace, deEnlace, ejemplo, vacio } from '../enlace';
import { avisosRegla, pagaVendedor, type Incoterm } from '../incoterms';

const lista = (i: Incoterm, lugar: 'llegada' | 'bodega' = 'llegada') => [...pagaVendedor(i, lugar)].sort();

describe('quién paga cada tramo', () => {
  test('EXW: el vendedor no paga nada del viaje', () => {
    expect(lista('EXW')).toEqual([]);
  });
  test('FOB: hasta dejarla a bordo', () => {
    expect(lista('FOB')).toEqual(['embalaje', 'exportacion', 'origen', 'terminalOrigen']);
  });
  test('CFR y CPT suman el flete; CIF y CIP también el seguro', () => {
    expect(pagaVendedor('CFR').has('flete')).toBe(true);
    expect(pagaVendedor('CFR').has('seguro')).toBe(false);
    expect(pagaVendedor('CIP').has('seguro')).toBe(true);
  });
  test('DAP en tu bodega incluye el flete nacional pero no la descarga ni el despacho', () => {
    const s = pagaVendedor('DAP', 'bodega');
    expect(s.has('nacional')).toBe(true);
    expect(s.has('descarga')).toBe(false);
    expect(s.has('despacho')).toBe(false);
  });
  test('DPU en el puerto incluye la descarga en la terminal; DDP también el despacho y los impuestos', () => {
    expect(pagaVendedor('DPU', 'llegada').has('terminalDestino')).toBe(true);
    const ddp = pagaVendedor('DDP', 'bodega');
    expect(ddp.has('despacho') && ddp.has('contribuciones')).toBe(true);
  });
  test('avisa cuando una regla marítima se usa en otro transporte o con contenedor', () => {
    expect(avisosRegla('FOB', 'aereo', false)[0]).toMatch(/solo para transporte marítimo/);
    expect(avisosRegla('FOB', 'maritimo', true)[0]).toMatch(/FCA/);
    expect(avisosRegla('FCA', 'maritimo', true)).toEqual([]);
  });
});

describe('costo puesto en destino', () => {
  const d = ejemplo();
  const fob = costear(d, d.cotizaciones[0]);

  test('FOB, resuelto a mano: valor en aduana con flete y seguro', () => {
    // 24,000 USD × 18.5 = 444,000; flete y seguro 2,520 USD = 46,620
    expect(fob.precioPesos).toBe(444_000);
    expect(fob.incrementables).toBe(46_620);
    expect(fob.valorAduana).toBe(490_620);
  });

  test('FOB: contribuciones ajustadas a pesos', () => {
    // IGI 15 % = 73,593; DTA 8 ‰ = 3,924.96 → 3,925; IVA 16 % de 568,137.96 = 90,902.07 → 90,902;
    // PRV 330 y su IVA 52.80 → 53
    expect(fob.contribuciones).toBe(73_593 + 3_925 + 90_902 + 330 + 53);
  });

  test('FOB: desembolso, IVA acreditable y costo por pieza', () => {
    // 444,000 + 46,620 + 46,800 de servicios + 7,488 de su IVA + 168,803 de contribuciones
    expect(fob.desembolso).toBe(713_711);
    expect(fob.ivaAcreditable).toBe(7_488 + 90_902 + 53);
    expect(fob.costo).toBe(615_268);
    expect(fob.unitario).toBe(307.63);
  });

  test('sin acreditar el IVA, el costo es todo lo que sale de tu bolsa', () => {
    const r = costear({ ...d, acreditaIva: false }, d.cotizaciones[0]);
    expect(r.costo).toBe(r.desembolso);
  });

  test('CIF: el flete y el seguro ya vienen en el precio y no se suman otra vez', () => {
    const cif = costear(d, d.cotizaciones[1]);
    expect(cif.incrementables).toBe(0);
    expect(cif.valorAduana).toBe(26_900 * 18.5);
    expect(cif.renglones.find((r) => r.tramo === 'flete')?.quien).toBe('vendedor');
  });

  test('DAP en tu bodega: si la factura separa el flete nacional, sale del valor', () => {
    const base = { ...d.cotizaciones[0], incoterm: 'DAP' as const, lugar: 'bodega' as const, precio: 30_000 };
    const separado = costear(d, { ...base, desglosa: true });
    const junto = costear(d, { ...base, desglosa: false });
    // 9,800 + 28,000 de los tramos posteriores a la llegada que el vendedor incluyó
    expect(separado.deducido).toBe(37_800);
    expect(separado.valorAduana).toBe(30_000 * 18.5 - 37_800);
    expect(junto.valorAduana).toBe(30_000 * 18.5);
    expect(junto.ahorroPorDesglose).toBeGreaterThan(0);
    expect(junto.contribuciones - separado.contribuciones).toBe(junto.ahorroPorDesglose);
  });

  test('DDP: tú no pagas impuestos ni acreditas su IVA', () => {
    const ddp = costear(d, d.cotizaciones[2]);
    expect(ddp.contribucionesTuyas).toBe(false);
    expect(ddp.renglones.filter((r) => r.quien === 'tu').map((r) => r.tramo)).toEqual(['descarga']);
    expect(ddp.desembolso).toBe(33_500 * 18.5 + 1_500 + 240);
    expect(ddp.ivaAcreditable).toBe(240);
  });

  test('DDP desglosado: valor en aduana más impuestos da lo que queda del precio', () => {
    const c = { ...d.cotizaciones[2], desglosa: true };
    const r = costear(d, c);
    const sinPosteriores = 33_500 * 18.5 - (9_800 + 7_500 + 28_000);
    expect(Math.abs(r.valorAduana + r.contribuciones - sinPosteriores)).toBeLessThan(1);
  });

  test('compara y elige la más barata', () => {
    const { resultados, mejor } = comparar(d);
    const costos = resultados.map((r) => r.costo);
    expect(costos[mejor]).toBe(Math.min(...costos));
  });

  test('una cotización sin precio no gana la comparación', () => {
    const v = vacio();
    expect(comparar(v).mejor).toBe(-1);
  });
});

describe('enlace', () => {
  test('ida y vuelta', () => {
    const d = ejemplo();
    const r = deEnlace(aEnlace(d)) as Datos;
    expect(r.cotizaciones.map((c) => [c.incoterm, c.precio, c.desglosa])).toEqual(d.cotizaciones.map((c) => [c.incoterm, c.precio, c.desglosa]));
    expect(r.gastos).toEqual(d.gastos);
    expect(r.tasaIgi).toBe(15);
  });
  test('un enlace dañado o con valores raros no rompe nada', () => {
    expect(deEnlace('%%%')).toBeNull();
    const raro = btoa(JSON.stringify({ v: 1, cotizaciones: [{ incoterm: 'XYZ', precio: -5, nombre: 'x'.repeat(500) }], tasaIgi: 900 }));
    const r = deEnlace(raro)!;
    expect(r.cotizaciones[0].incoterm).toBe('FOB');
    expect(r.cotizaciones[0].precio).toBe(0);
    expect(r.cotizaciones[0].nombre.length).toBe(60);
    expect(r.tasaIgi).toBe(100);
  });
});
