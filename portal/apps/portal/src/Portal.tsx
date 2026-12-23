import { Activity, startTransition, useState, ViewTransition, type ReactNode } from 'react'
import type { Pago, SesionPublica } from '@portal/contratos'
import { api } from './api.ts'
import { cargarPagos, cargarReportes } from './remotos/registro.ts'
import { SeccionRemota } from './remotos/SeccionRemota.tsx'
import { Inicio } from './secciones/Inicio.tsx'
import { useInactividad } from './seguridad/useInactividad.ts'

const SECCIONES = { inicio: 'Inicio', pagos: 'Pagos', reportes: 'Reportes' } as const
type Seccion = keyof typeof SECCIONES

export function Portal({ sesion, onSalir }: { sesion: SesionPublica; onSalir: () => void }) {
  const [actual, setActual] = useState<Seccion>('inicio')
  const [visitadas, setVisitadas] = useState<ReadonlySet<Seccion>>(new Set(['inicio']))
  const [aviso, setAviso] = useState('')

  async function salir() {
    await api('/api/sesion', { metodo: 'DELETE' }).catch(() => {})
    onSalir()
  }
  useInactividad(5 * 60_000, salir)

  function ir(seccion: Seccion) {
    startTransition(() => {
      setActual(seccion)
      setVisitadas((v) => new Set(v).add(seccion))
      setAviso('')
    })
  }

  const contenido: Record<Seccion, ReactNode> = {
    inicio: <Inicio />,
    pagos: (
      <SeccionRemota
        nombre="Pagos"
        cargar={cargarPagos}
        props={{
          sesion,
          idioma: 'es-PE' as const,
          onPagoRegistrado: (p: Pago) => setAviso(`El host recibió el pago ${p.id}: ${p.concepto}`),
        }}
      />
    ),
    reportes: (
      <SeccionRemota
        nombre="Reportes"
        cargar={cargarReportes}
        props={{
          comercioId: sesion.comercioId,
          onExportado: (d) => setAviso(`El host recibió "exportado": ${d.filas} filas en ${d.formato}`),
        }}
      />
    ),
  }

  return (
    <>
      <header className="barra">
        <strong>Portal de comercios</strong>
        <nav aria-label="Secciones">
          {(Object.keys(SECCIONES) as Seccion[]).map((s) => (
            <button key={s} type="button" aria-current={s === actual ? 'page' : undefined} onClick={() => ir(s)}>
              {SECCIONES[s]}
            </button>
          ))}
        </nav>
        <span>{sesion.nombre} · {sesion.rol}</span>
        <button type="button" onClick={salir}>Salir</button>
      </header>
      <main>
        <p role="status" className="aviso">{aviso}</p>
        {/* Un remoto se descarga recién al visitarlo; después Activity lo oculta sin perder su estado */}
        {[...visitadas].map((s) => (
          <Activity key={s} mode={s === actual ? 'visible' : 'hidden'}>
            <ViewTransition><section>{contenido[s]}</section></ViewTransition>
          </Activity>
        ))}
      </main>
    </>
  )
}
