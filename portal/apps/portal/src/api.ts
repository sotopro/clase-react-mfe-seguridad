export class ErrorApi extends Error {
  readonly estado: number
  constructor(estado: number, mensaje: string) { super(mensaje); this.estado = estado }
}

/** La cookie de sesión viaja sola: aquí no hay token ni cabecera Authorization. */
export async function api<T>(ruta: string, opciones: { metodo?: string; cuerpo?: unknown } = {}): Promise<T> {
  const r = await fetch(ruta, {
    method: opciones.metodo ?? 'GET',
    ...(opciones.cuerpo !== undefined && {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(opciones.cuerpo),
    }),
  })
  if (!r.ok) {
    const { error } = await r.json().catch(() => ({ error: '' }))
    throw new ErrorApi(r.status, error || 'No pudimos completar la operación')
  }
  return r.status === 204 ? (undefined as T) : r.json()
}
