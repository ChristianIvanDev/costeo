import type { Cotizacion, Datos, Gasto, TramoCapturable } from './costeo';
import { TRAMOS } from './costeo';
import { LISTA_INCOTERMS, type Incoterm } from './incoterms';

let contador = 0;
export const nuevoId = () => `c${Date.now().toString(36)}${(contador++).toString(36)}`;

const gasto = (monto: number, moneda: Gasto['moneda'] = 'USD', iva = false): Gasto => ({ monto, moneda, iva });

const IVA_POR_DEFECTO = new Set<TramoCapturable>(['terminalDestino', 'despacho', 'nacional', 'descarga']);
const MXN_POR_DEFECTO = IVA_POR_DEFECTO;

export function gastosVacios(): Record<TramoCapturable, Gasto> {
  return Object.fromEntries(TRAMOS.map((t) => [t, gasto(0, MXN_POR_DEFECTO.has(t) ? 'MXN' : 'USD', IVA_POR_DEFECTO.has(t))])) as Record<TramoCapturable, Gasto>;
}

export function nuevaCotizacion(incoterm: Incoterm = 'FOB', nombre = ''): Cotizacion {
  return { id: nuevoId(), nombre, incoterm, lugar: 'llegada', precio: 0, desglosa: true };
}

export function vacio(): Datos {
  return {
    modo: 'maritimo',
    contenedor: true,
    tipoCambio: 18.5,
    cantidad: 1,
    unidad: 'piezas',
    tasaIgi: 0,
    preferencial: false,
    iva: 'general',
    acreditaIva: true,
    gastos: gastosVacios(),
    cotizaciones: [nuevaCotizacion('FOB', 'Cotización 1')],
  };
}

/** Bocinas desde Shenzhen a Guadalajara por Manzanillo, en un contenedor de 40 pies. Montos ilustrativos. */
export function ejemplo(): Datos {
  const g = gastosVacios();
  g.origen = gasto(300);
  g.exportacion = gasto(150);
  g.terminalOrigen = gasto(350);
  g.flete = gasto(2_400);
  g.seguro = gasto(120);
  g.terminalDestino = gasto(9_800, 'MXN', true);
  g.despacho = gasto(7_500, 'MXN', true);
  g.nacional = gasto(28_000, 'MXN', true);
  g.descarga = gasto(1_500, 'MXN', true);
  return {
    modo: 'maritimo',
    contenedor: true,
    tipoCambio: 18.5,
    cantidad: 2_000,
    unidad: 'bocinas',
    tasaIgi: 15,
    preferencial: false,
    iva: 'general',
    acreditaIva: true,
    gastos: g,
    cotizaciones: [
      { id: nuevoId(), nombre: 'Fábrica en Shenzhen', incoterm: 'FOB', lugar: 'llegada', precio: 24_000, desglosa: true },
      { id: nuevoId(), nombre: 'Distribuidor, puesto en Manzanillo', incoterm: 'CIF', lugar: 'llegada', precio: 26_900, desglosa: true },
      { id: nuevoId(), nombre: 'Comercializadora, en tu bodega', incoterm: 'DDP', lugar: 'bodega', precio: 33_500, desglosa: false },
    ],
  };
}

// --- Enlace para compartir: JSON en base64url, después del # ---

const aBase64Url = (s: string) => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const deBase64Url = (s: string) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)));

export function aEnlace(d: Datos): string {
  return aBase64Url(JSON.stringify({ v: 1, ...d, cotizaciones: d.cotizaciones.map(({ id: _id, ...c }) => c) }));
}

const num = (x: unknown, max = 1e10) => (typeof x === 'number' && Number.isFinite(x) ? Math.min(Math.max(x, 0), max) : 0);
const txt = (x: unknown) => (typeof x === 'string' ? x.slice(0, 60) : '');
const de = <T extends string>(x: unknown, lista: readonly T[], def: T): T => (lista.includes(x as T) ? (x as T) : def);

/** Lee un enlace con todo validado; si algo no cuadra, devuelve null. */
export function deEnlace(s: string): Datos | null {
  try {
    const o = JSON.parse(deBase64Url(s));
    if (!o || o.v !== 1 || !Array.isArray(o.cotizaciones)) return null;
    const gastos = gastosVacios();
    for (const t of TRAMOS) {
      const g = o.gastos?.[t];
      if (g) gastos[t] = { monto: num(g.monto), moneda: de(g.moneda, ['USD', 'MXN'] as const, gastos[t].moneda), iva: g.iva === true };
    }
    const cotizaciones = (o.cotizaciones as unknown[]).slice(0, 4).map((x) => {
      const c = (x ?? {}) as Record<string, unknown>;
      return {
        id: nuevoId(),
        nombre: txt(c.nombre),
        incoterm: de(c.incoterm, LISTA_INCOTERMS, 'FOB'),
        lugar: de(c.lugar, ['llegada', 'bodega'] as const, 'llegada'),
        precio: num(c.precio),
        desglosa: c.desglosa !== false,
      };
    });
    if (cotizaciones.length === 0) return null;
    return {
      modo: de(o.modo, ['maritimo', 'terrestre', 'aereo'] as const, 'maritimo'),
      contenedor: o.contenedor === true,
      tipoCambio: num(o.tipoCambio, 1000),
      cantidad: num(o.cantidad, 1e9),
      unidad: txt(o.unidad) || 'piezas',
      tasaIgi: num(o.tasaIgi, 100),
      preferencial: o.preferencial === true,
      iva: de(o.iva, ['general', 'cero', 'exento'] as const, 'general'),
      acreditaIva: o.acreditaIva !== false,
      gastos,
      cotizaciones,
    };
  } catch {
    return null;
  }
}
