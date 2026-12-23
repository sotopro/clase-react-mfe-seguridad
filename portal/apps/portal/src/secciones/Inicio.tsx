import { useActionState, useEffect, useState } from 'react'
import { api } from '../api.ts'
import { htmlSeguro } from '../seguridad/trustedTypes.ts'
import { urlSegura } from '../seguridad/urlSegura.ts'

export function Inicio() {
  const [alias, setAlias] = useState('')
  const [campana, setCampana] = useState('')
  const [web, setWeb] = useState('')
  const enlace = urlSegura(web)

  useEffect(() => {
    let vigente = true
    api<{ alias: string }>('/api/alias').then((r) => vigente && setAlias(r.alias), () => {})
    // Se sanitiza una vez, al llegar. Hacerlo en el render crea otro TrustedHTML y React reescribe el DOM cada vez
    api<{ html: string }>('/api/campana').then((r) => vigente && setCampana(htmlSeguro(r.html)), () => {})
    return () => { vigente = false }
  }, [])

  const [error, guardar, guardando] = useActionState(async (_previo: string, datos: FormData) => {
    try {
      const r = await api<{ alias: string }>('/api/alias', { metodo: 'PUT', cuerpo: { alias: datos.get('alias') } })
      setAlias(r.alias)
      return ''
    } catch (e) {
      return (e as Error).message
    }
  }, '')

  return (
    <div className="rejilla">
      <article className="tarjeta">
        <h2>Alias de la cuenta</h2>
        {/* React escapa el texto: un alias con etiquetas se ve como texto y no se ejecuta */}
        <p className="alias">{alias}</p>
        <form action={guardar}>
          <label>Nuevo alias<input name="alias" maxLength={80} required /></label>
          {error && <p role="alert" className="error">{error}</p>}
          <button disabled={guardando}>Guardar alias</button>
        </form>
      </article>
      <article className="tarjeta">
        <h2>Campaña (HTML del CMS)</h2>
        {campana && <div className="campana" dangerouslySetInnerHTML={{ __html: campana }} />}
      </article>
      <article className="tarjeta">
        <h2>Web del comercio</h2>
        <label>Dirección<input value={web} onChange={(e) => setWeb(e.target.value)} placeholder="https://mibodega.pe" /></label>
        {enlace
          ? <a href={enlace} target="_blank" rel="noopener noreferrer">{enlace}</a>
          : web && <p className="error">Usa una dirección que empiece con http:// o https://</p>}
      </article>
    </div>
  )
}
