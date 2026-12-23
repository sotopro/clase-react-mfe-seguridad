import type { DetalleExportado, Periodo } from '@portal/contratos'

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'reportes-comercio': {
        'comercio-id': string
        periodo: Periodo
        onexportado: (e: CustomEvent<DetalleExportado>) => void
      }
    }
  }
}

export interface PropsReportes {
  comercioId: string
  onExportado: (detalle: DetalleExportado) => void
}

const PERIODO: Periodo = { desde: '2026-12-01', hasta: '2026-12-31' }

/**
 * Desde React 19 no hacen falta ref ni addEventListener:
 * - `comercio-id` llega como atributo
 * - `periodo` es un objeto y existe como propiedad del elemento, así que React la asigna como propiedad
 * - `onexportado` escucha el CustomEvent "exportado"
 */
export function Reportes({ comercioId, onExportado }: PropsReportes) {
  return <reportes-comercio comercio-id={comercioId} periodo={PERIODO} onexportado={(e) => onExportado(e.detail)} />
}
