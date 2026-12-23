import { lazy, Suspense, useState, type ComponentType } from 'react'
import { LimiteDeError } from './LimiteDeError.tsx'
import type { Modulo } from './registro.ts'

interface Props<P> {
  nombre: string
  cargar: (intento: number) => Promise<Modulo<P>>
  props: P
}

/** Un límite de error y un Suspense por remoto: si uno cae, el resto del portal sigue funcionando. */
export function SeccionRemota<P extends object>({ nombre, cargar, props }: Props<P>) {
  const [{ Remoto, intento }, setCarga] = useState(() => ({ Remoto: crear(cargar, 0), intento: 0 }))

  return (
    <LimiteDeError
      // lazy() recuerda el rechazo: para reintentar hay que crear otro componente lazy
      onReintentar={() => setCarga({ Remoto: crear(cargar, intento + 1), intento: intento + 1 })}
      respaldo={(reintentar) => (
        <div role="alert" className="tarjeta caido">
          <h2>{nombre} no está disponible</h2>
          <p>El resto del portal funciona con normalidad.</p>
          <button type="button" onClick={reintentar}>Reintentar</button>
        </div>
      )}
    >
      <Suspense fallback={<div className="tarjeta esqueleto" aria-busy="true">Cargando {nombre}…</div>}>
        <Remoto {...props} />
      </Suspense>
    </LimiteDeError>
  )
}

function crear<P>(cargar: Props<P>['cargar'], intento: number): ComponentType<P> {
  return lazy(() => cargar(intento)) as unknown as ComponentType<P>
}
