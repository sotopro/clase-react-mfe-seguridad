const ESQUEMAS = new Set(['https:', 'http:'])

/** Devuelve la URL normalizada si es http(s) absoluta y sin credenciales; si no, null. */
export function urlSegura(texto: string): string | null {
  const url = URL.parse(texto.trim())
  return url && ESQUEMAS.has(url.protocol) && !url.username && !url.password ? url.href : null
}
