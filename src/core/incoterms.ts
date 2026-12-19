/**
 * Incoterms 2020: hasta dónde paga el vendedor. Cada regla se describe aquí con nuestras propias
 * palabras como un reparto de los tramos del viaje; el texto oficial es de la Cámara de Comercio
 * Internacional (ICC) y no se reproduce.
 */

/** Los tramos del viaje, en orden, desde la bodega del vendedor hasta la tuya. */
export type Tramo =
  | 'embalaje'
  | 'origen'
  | 'exportacion'
  | 'terminalOrigen'
  | 'flete'
  | 'seguro'
  | 'terminalDestino'
  | 'despacho'
  | 'contribuciones'
  | 'nacional'
  | 'descarga';

export type Modo = 'maritimo' | 'terrestre' | 'aereo';

export type Incoterm = 'EXW' | 'FCA' | 'FAS' | 'FOB' | 'CFR' | 'CIF' | 'CPT' | 'CIP' | 'DAP' | 'DPU' | 'DDP';

/** En las reglas D el lugar convenido puede ser el puerto o la frontera de llegada, o tu bodega. */
export type LugarD = 'llegada' | 'bodega';

export interface Regla {
  nombre: string;
  /** Solo para transporte por mar o vías navegables (FAS, FOB, CFR, CIF). */
  soloMaritimo: boolean;
  /** Dónde pasa el riesgo del vendedor al comprador. */
  riesgo: string;
}

export const REGLAS: Record<Incoterm, Regla> = {
  EXW: { nombre: 'En fábrica', soloMaritimo: false, riesgo: 'en la bodega del vendedor, antes de cargar' },
  FCA: { nombre: 'Franco transportista', soloMaritimo: false, riesgo: 'al entregar al transportista en el lugar convenido del país de origen' },
  FAS: { nombre: 'Franco al costado del buque', soloMaritimo: true, riesgo: 'al dejar la mercancía al costado del buque en el puerto de embarque' },
  FOB: { nombre: 'Franco a bordo', soloMaritimo: true, riesgo: 'cuando la mercancía queda a bordo del buque en el puerto de embarque' },
  CFR: { nombre: 'Costo y flete', soloMaritimo: true, riesgo: 'a bordo en el puerto de embarque, aunque el vendedor paga el flete' },
  CIF: { nombre: 'Costo, seguro y flete', soloMaritimo: true, riesgo: 'a bordo en el puerto de embarque; el vendedor contrata un seguro mínimo' },
  CPT: { nombre: 'Transporte pagado hasta', soloMaritimo: false, riesgo: 'al entregar al primer transportista, aunque el vendedor paga el transporte' },
  CIP: { nombre: 'Transporte y seguro pagados hasta', soloMaritimo: false, riesgo: 'al entregar al primer transportista; el vendedor contrata un seguro amplio' },
  DAP: { nombre: 'Entregada en lugar', soloMaritimo: false, riesgo: 'en el lugar convenido, lista para descargar' },
  DPU: { nombre: 'Entregada en lugar descargada', soloMaritimo: false, riesgo: 'en el lugar convenido, ya descargada' },
  DDP: { nombre: 'Entregada con derechos pagados', soloMaritimo: false, riesgo: 'en el lugar convenido, con la importación ya despachada' },
};

export const LISTA_INCOTERMS = Object.keys(REGLAS) as Incoterm[];

const ANTES_DEL_FLETE: Tramo[] = ['embalaje', 'origen', 'exportacion'];

/** Los tramos que ya vienen en el precio del vendedor. */
export function pagaVendedor(i: Incoterm, lugar: LugarD = 'llegada'): Set<Tramo> {
  const s = new Set<Tramo>();
  const sumar = (...t: Tramo[]) => t.forEach((x) => s.add(x));
  switch (i) {
    case 'EXW':
      break;
    case 'FCA':
    case 'FAS':
      sumar(...ANTES_DEL_FLETE);
      break;
    case 'FOB':
      sumar(...ANTES_DEL_FLETE, 'terminalOrigen');
      break;
    case 'CFR':
    case 'CPT':
      sumar(...ANTES_DEL_FLETE, 'terminalOrigen', 'flete');
      break;
    case 'CIF':
    case 'CIP':
      sumar(...ANTES_DEL_FLETE, 'terminalOrigen', 'flete', 'seguro');
      break;
    case 'DAP':
    case 'DPU':
    case 'DDP':
      // En las reglas D el riesgo del viaje es del vendedor, así que el seguro corre por su cuenta.
      sumar(...ANTES_DEL_FLETE, 'terminalOrigen', 'flete', 'seguro');
      if (lugar === 'bodega') sumar('terminalDestino', 'nacional');
      if (i === 'DPU') sumar(lugar === 'bodega' ? 'descarga' : 'terminalDestino');
      if (i === 'DDP') sumar('despacho', 'contribuciones');
      break;
  }
  return s;
}

/** Avisos de uso de la regla: lo que la ICC recomienda y lo que suele salir caro. */
export function avisosRegla(i: Incoterm, modo: Modo, contenedor: boolean): string[] {
  const a: string[] = [];
  if (REGLAS[i].soloMaritimo && modo !== 'maritimo') a.push(`${i} es solo para transporte marítimo; para ${modo === 'aereo' ? 'avión' : 'camión o tren'} usa FCA, CPT o CIP.`);
  else if (REGLAS[i].soloMaritimo && contenedor && i !== 'FAS')
    a.push(`Con contenedor, la entrega real ocurre en la terminal y no a bordo: ${i === 'FOB' ? 'FCA' : i === 'CFR' ? 'CPT' : 'CIP'} refleja mejor quién corre el riesgo.`);
  if (i === 'EXW') a.push('Con EXW tú haces el despacho de exportación en el país de origen, y muchas veces no puedes como extranjero.');
  if (i === 'DDP') a.push('Con DDP el vendedor (o quien importe por él) paga el IVA de importación, y solo lo acredita quien aparece como importador en el pedimento.');
  return a;
}
