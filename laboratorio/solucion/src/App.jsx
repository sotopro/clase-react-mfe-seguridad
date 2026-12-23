import { useEffect, useState } from 'react'

const soles = new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' })

// Sin token, sin llave privada y sin console.log: la cookie HttpOnly viaja sola
async function api(ruta, metodo = 'GET', cuerpo) {
  const r = await fetch(`/api${ruta}`, {
    method: metodo,
    headers: { 'Content-Type': 'application/json' },
    body: cuerpo && JSON.stringify(cuerpo),
  })
  const datos = await r.json()
  if (!r.ok) throw new Error(datos.error)
  return datos
}

function urlSegura(texto) {
  const url = URL.parse(texto)
  return url && ['https:', 'http:'].includes(url.protocol) ? url.href : null
}

export function App() {
  const [perfil, setPerfil] = useState(null)
  const [error, setError] = useState('')
  const cargar = () => api('/perfil').then(setPerfil, () => setPerfil(null))
  useEffect(() => { cargar() }, [])

  const enviar = (accion) => async (datos) => {
    setError('')
    try { await accion(Object.fromEntries(datos)); await cargar() } catch (e) { setError(e.message) }
  }

  if (!perfil) {
    return (
      <main>
        <form action={enviar((d) => api('/login', 'POST', d))}>
          <h1>Mi banca</h1>
          <label>Usuario<input name="usuario" placeholder="ana o admin" /></label>
          <label>Clave<input name="clave" type="password" placeholder="demo" /></label>
          <button>Ingresar</button>
          <p className="error">{error}</p>
        </form>
      </main>
    )
  }

  const web = urlSegura(perfil.web)
  return (
    <main>
      <section>
        {/* Paso 1: React escapa el texto */}
        <h1 id="alias">{perfil.alias}</h1>
        <p>Saldo: {soles.format(perfil.saldo)}</p>
        {web && <a href={web} rel="noopener noreferrer">Ir a mi web</a>}
        <button onClick={() => api('/salir', 'POST', {}).finally(() => setPerfil(null))}>Salir</button>
      </section>
      <form action={enviar((d) => api('/perfil', 'PUT', d))}>
        <h2>Editar perfil</h2>
        <label>Alias<input name="alias" defaultValue={perfil.alias} maxLength={80} required /></label>
        <label>Web<input name="web" type="url" defaultValue={perfil.web} required /></label>
        <button>Guardar</button>
      </form>
      <form action={enviar((d) => api('/transferencias', 'POST', { monto: Number(d.monto) }))}>
        <h2>Transferir</h2>
        <label>Monto<input name="monto" type="number" min="0.01" step="0.01" required /></label>
        <button>Transferir</button>
      </form>
      {perfil.rol === 'admin' && (
        <section>
          <h2>Clientes</h2>
          {perfil.clientes.map((c) => <button key={c} onClick={() => enviar(() => api(`/clientes/${c}`, 'DELETE'))([])}>Eliminar {c}</button>)}
        </section>
      )}
      <p role="alert" className="error">{error}</p>
    </main>
  )
}
