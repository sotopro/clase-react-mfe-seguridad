import { useActionState } from 'react'
import type { SesionPublica } from '@portal/contratos'
import { api } from '../api.ts'

export function Login({ onIngreso }: { onIngreso: (s: SesionPublica) => void }) {
  const [error, ingresar, enviando] = useActionState(async (_previo: string, datos: FormData) => {
    try {
      onIngreso(await api<SesionPublica>('/api/sesion', {
        metodo: 'POST',
        cuerpo: { usuario: datos.get('usuario'), clave: datos.get('clave') },
      }))
      return ''
    } catch (e) {
      return (e as Error).message
    }
  }, '')

  return (
    <form action={ingresar} className="tarjeta login">
      <h1>Portal de comercios</h1>
      <label>Usuario<input name="usuario" autoComplete="username" required /></label>
      <label>Clave<input name="clave" type="password" autoComplete="current-password" required /></label>
      {error && <p role="alert" className="error">{error}</p>}
      <button disabled={enviando}>{enviando ? 'Ingresando…' : 'Ingresar'}</button>
      <small>Demo: ana (comercio) o luis (supervisor). Clave: demo</small>
    </form>
  )
}
