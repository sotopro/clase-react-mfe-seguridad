/**
 * Contrato entre el host y los remotos. Es lo ÚNICO que comparten los equipos.
 * Solo tipos: no llega código al bundle. Un cambio incompatible sube la versión mayor.
 */
export type Rol = 'comercio' | 'supervisor'

/** Sesión sin token: el token vive en una cookie HttpOnly que JavaScript no puede leer. */
export interface SesionPublica {
  readonly nombre: string
  readonly comercioId: string
  readonly rol: Rol
}

export interface Pago {
  readonly id: string
  readonly comercioId: string
  readonly concepto: string
  readonly monto: number
  readonly estado: 'registrado' | 'anulado'
}

/** Props de entrada y callbacks de salida del remoto de pagos (./App). */
export interface PropsPagos {
  readonly sesion: SesionPublica
  readonly idioma: 'es-PE' | 'en-US'
  readonly onPagoRegistrado: (pago: Pago) => void
}

/** Detalle del evento `exportado` de <reportes-comercio>. */
export interface DetalleExportado {
  readonly comercioId: string
  readonly formato: 'csv'
  readonly filas: number
}

export interface Periodo {
  readonly desde: string
  readonly hasta: string
}

/** Lo que publica /remotos.json. Se cambia sin recompilar el host. */
export interface ConfigRemotos {
  readonly pagos: { readonly entrada: string }
  readonly reportes: { readonly entrada: string; readonly integridad: string }
}
