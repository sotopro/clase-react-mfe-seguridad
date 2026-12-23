/** Orígenes propios desde los que aceptamos ejecutar código. Debe coincidir con script-src en la CSP. */
export const ORIGENES_PERMITIDOS: readonly string[] = ['http://localhost:5301', 'http://localhost:5302']

const RUTA_VERSIONADA = /^\/[a-z-]+\/\d+\.\d+\.\d+\/(remoteEntry|main)\.js$/

/** Un remoto corre con los mismos permisos que el host: si la URL no es exactamente lo esperado, no se carga. */
export function validarRemoto(entrada: string): string {
  const url = URL.parse(entrada)
  if (!url || !ORIGENES_PERMITIDOS.includes(url.origin)) throw new Error(`Origen no permitido: ${entrada}`)
  if (!RUTA_VERSIONADA.test(url.pathname)) throw new Error(`El remoto no usa una URL versionada: ${entrada}`)
  return url.href
}
