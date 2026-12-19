/**
 * Montos que cambian cada año. Cada uno con el lugar exacto donde se publicó, para poder
 * revisarlo y actualizarlo cuando salga la Miscelánea del año siguiente.
 */
export interface Cuotas {
  anio: number;
  /** DTA, LFD art. 49 fr. I: 8 al millar sobre el valor en aduana. */
  dtaTasa: number;
  /**
   * DTA, cuota fija de las fracciones III y IV del art. 49 LFD. Es también el mínimo: si el 8 al
   * millar da menos, se paga esta cuota (último párrafo del art. 49).
   */
  dtaCuotaFija: number;
  /** Aprovechamiento por la prevalidación del pedimento (RGCE regla 1.8.3, fr. I), más su IVA. */
  prevalidacion: number;
  /** IVA general, Ley del IVA arts. 1 y 27. */
  ivaTasa: number;
  fuentes: { concepto: string; fuente: string }[];
}

export const CUOTAS_2026: Cuotas = {
  anio: 2026,
  dtaTasa: 0.008,
  dtaCuotaFija: 461.61,
  prevalidacion: 330,
  ivaTasa: 0.16,
  fuentes: [
    { concepto: 'DTA, 8 al millar', fuente: 'Ley Federal de Derechos, art. 49, fracción I' },
    {
      concepto: 'DTA, cuota fija y mínima de $461.61',
      fuente: 'LFD art. 49, fracciones III y IV, actualizada en el Anexo 4 de la Resolución Miscelánea Fiscal para 2026 (DOF 28/12/2025)',
    },
    {
      concepto: 'Prevalidación, $330 más IVA',
      fuente: 'Reglas Generales de Comercio Exterior para 2026, regla 1.8.3, fracción I (DOF 27/12/2025)',
    },
    { concepto: 'IVA del 16 %', fuente: 'Ley del IVA, artículos 1 y 27' },
  ],
};

export const CUOTAS_VIGENTES = CUOTAS_2026;
