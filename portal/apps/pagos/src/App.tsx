import { useActionState, useEffect, useState } from 'react'
import type { Pago, PropsPagos } from '@portal/contratos'
import estilos from './pagos.module.css'

async function pedir<T>(ruta: string, cuerpo?: unknown): Promise<T> {
  const r = await fetch(ruta, cuerpo === undefined ? {} : {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(cuerpo),
  })
  const datos = await r.json()
  if (!r.ok) throw new Error(datos.error ?? 'No pudimos completar la operación')
  return datos
}

/** Remoto de pagos. Su estado es interno: el host solo le da props y recibe callbacks. */
export default function App({ sesion, idioma, onPagoRegistrado }: PropsPagos) {
  const [pagos, setPagos] = useState<Pago[]>([])
  const [error, setError] = useState('')
  const soles = new Intl.NumberFormat(idioma, { style: 'currency', currency: 'PEN' })

  useEffect(() => {
    let vigente = true
    pedir<Pago[]>('/api/pagos').then(
      (p) => vigente && setPagos(p),
      (e: Error) => vigente && setError(e.message),
    )
    return () => { vigente = false }
  }, [])

  const [errorForm, registrar, enviando] = useActionState(async (_previo: string, datos: FormData) => {
    try {
      const pago = await pedir<Pago>('/api/pagos', { concepto: datos.get('concepto'), monto: Number(datos.get('monto')) })
      setPagos((p) => [...p, pago])
      onPagoRegistrado(pago)
      return ''
    } catch (e) {
      return (e as Error).message
    }
  }, '')

  async function anular(id: string) {
    try {
      const anulado = await pedir<Pago>(`/api/pagos/${encodeURIComponent(id)}/anular`, {})
      setPagos((p) => p.map((x) => (x.id === id ? anulado : x)))
    } catch (e) {
      setError((e as Error).message)
    }
  }

  return (
    <div className={estilos.remoto}>
      <span className={estilos.etiqueta}>Remoto React · pagos 1.3.0</span>
      <h2>Pagos de {sesion.nombre}</h2>
      {error && <p role="alert" className="error">{error}</p>}
      <form action={registrar} className={estilos.formulario}>
        <label>Concepto<input name="concepto" maxLength={60} required /></label>
        <label>Monto<input name="monto" type="number" min="0.01" max="10000" step="0.01" required /></label>
        <button disabled={enviando}>{enviando ? 'Registrando…' : 'Registrar'}</button>
      </form>
      {errorForm && <p role="alert" className="error">{errorForm}</p>}
      <div className="tabla">
        <table>
          <thead><tr><th>Pago</th><th>Concepto</th><th className="num">Monto</th><th>Estado</th><th><span className={estilos.oculto}>Acciones</span></th></tr></thead>
          <tbody>
            {pagos.map((p) => (
              <tr key={p.id}>
                <td>{p.id}</td><td>{p.concepto}</td><td className="num">{soles.format(p.monto)}</td><td>{p.estado}</td>
                <td>
                  {/* Ocultar el botón es comodidad. Quien autoriza es la API, que responde 403 */}
                  {sesion.rol === 'supervisor' && p.estado === 'registrado' && (
                    <button type="button" onClick={() => anular(p.id)}>Anular</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
