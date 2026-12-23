import { useEffect, useState } from 'react'
import type { SesionPublica } from '@portal/contratos'
import { api } from './api.ts'
import { Login } from './secciones/Login.tsx'
import { Portal } from './Portal.tsx'

export function App() {
  const [sesion, setSesion] = useState<SesionPublica | null>()

  useEffect(() => {
    let vigente = true
    api<SesionPublica>('/api/sesion').then(
      (s) => vigente && setSesion(s),
      () => vigente && setSesion(null),
    )
    return () => { vigente = false }
  }, [])

  if (sesion === undefined) return <p className="centro">Cargando…</p>
  if (sesion === null) return <Login onIngreso={setSesion} />
  return <Portal sesion={sesion} onSalir={() => setSesion(null)} />
}
