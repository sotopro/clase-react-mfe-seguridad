import { useEffect, useState } from 'react'
import _ from 'lodash'

const LLAVE_PASARELA = 'llave-privada-demo-123'

async function api(ruta, metodo = 'GET', cuerpo) {
  const token = localStorage.getItem('token')
  const r = await fetch(`/api${ruta}?token=${token}`, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', 'X-Llave': LLAVE_PASARELA },
    body: cuerpo && JSON.stringify(cuerpo),
  })
  const datos = await r.json()
  console.log('respuesta', ruta, token, datos)
  if (!r.ok) throw new Error(datos.error)
  return datos
}

export function App() {
  const [perfil, setPerfil] = useState(null)
  const [error, setError] = useState('')
  const cargar = () => api('/perfil').then(setPerfil, () => setPerfil(null))
  useEffect(() => { if (localStorage.getItem('token')) cargar() }, [])

  const enviar = (accion) => async (datos) => {
    setError('')
    try { await accion(Object.fromEntries(datos)); await cargar() } catch (e) { setError(e.message) }
  }

  if (!perfil) {
    return (
      <main>
        <form action={enviar(async (d) => localStorage.setItem('token', (await api('/login', 'POST', d)).token))}>
          <h1>Mi banca</h1>
          <label>Usuario<input name="usuario" placeholder="ana o admin" /></label>
          <label>Clave<input name="clave" type="password" placeholder="demo" /></label>
          <button>Ingresar</button>
          <p className="error">{error}</p>
        </form>
      </main>
    )
  }

  return (
    <>
      <div className="demo">Aplicación vulnerable a propósito. Solo para clase.</div>
      <main>
        <section>
          <h1 id="alias" dangerouslySetInnerHTML={{ __html: perfil.alias }} />
          <p>Saldo: S/ {_.round(perfil.saldo, 2)}</p>
          <a href={perfil.web}>Ir a mi web</a>
          <button onClick={() => { localStorage.clear(); setPerfil(null) }}>Salir</button>
        </section>
        <form action={enviar((d) => api('/perfil', 'PUT', d))}>
          <h2>Editar perfil</h2>
          <label>Alias<input name="alias" defaultValue={perfil.alias} /></label>
          <label>Web<input name="web" defaultValue={perfil.web} /></label>
          <button>Guardar</button>
        </form>
        <form action={enviar((d) => api('/transferencias', 'POST', { monto: Number(d.monto) }))}>
          <h2>Transferir</h2>
          <label>Monto<input name="monto" type="number" min="1" required /></label>
          <button>Transferir</button>
        </form>
        {perfil.rol === 'admin' && (
          <section>
            <h2>Clientes</h2>
            {perfil.clientes.map((c) => <button key={c} onClick={() => api(`/clientes/${c}`, 'DELETE').then(cargar)}>Eliminar {c}</button>)}
          </section>
        )}
        <p className="error">{error}</p>
      </main>
    </>
  )
}
