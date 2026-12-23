import type { ComponentType } from 'react'
import { loadRemote, registerRemotes } from '@module-federation/runtime'
import type { ConfigRemotos, PropsPagos } from '@portal/contratos'
import { api } from '../api.ts'
import { scriptDeRemoto } from '../seguridad/trustedTypes.ts'
import { Reportes, type PropsReportes } from './Reportes.tsx'
import { validarRemoto } from './validar.ts'

export type Modulo<P> = { default: ComponentType<P> }

/** Para la clase: ?caer=pagos apunta ese remoto a una versión que no existe (404). */
const simularCaida = (nombre: string, entrada: string) =>
  new URLSearchParams(location.search).get('caer') === nombre ? entrada.replace(/\d+\.\d+\.\d+/, '0.0.0') : entrada

/** Remoto React con Module Federation. */
export async function cargarPagos(intento: number): Promise<Modulo<PropsPagos>> {
  const { pagos } = await api<ConfigRemotos>('/remotos.json')
  const entrada = validarRemoto(simularCaida('pagos', pagos.entrada))
  // En un reintento la URL cambia: el navegador puede recordar que el módulo anterior falló
  const entry = intento === 0 ? entrada : `${entrada}?intento=${intento}`
  registerRemotes([{ name: 'pagos', entry, type: 'module' }], { force: intento > 0 })
  const modulo = await loadRemote<Modulo<PropsPagos>>('pagos/App')
  if (!modulo) throw new Error('El remoto de pagos no expone ./App')
  return modulo
}

/** Remoto Angular publicado como Web Component. */
export async function cargarReportes(intento: number): Promise<Modulo<PropsReportes>> {
  if (!customElements.get('reportes-comercio')) {
    const { reportes } = await api<ConfigRemotos>('/remotos.json')
    const entrada = simularCaida('reportes', reportes.entrada)
    await new Promise<void>((resolve, reject) => {
      const script = document.createElement('script')
      script.type = 'module'
      script.crossOrigin = 'anonymous'
      script.integrity = reportes.integridad // SRI: si el archivo cambió, el navegador no lo ejecuta
      script.src = scriptDeRemoto(intento === 0 ? entrada : `${entrada}?intento=${intento}`)
      script.onload = () => resolve()
      script.onerror = () => { script.remove(); reject(new Error('No se pudo cargar reportes')) }
      document.head.append(script)
    })
    await conLimite(customElements.whenDefined('reportes-comercio'), 8000)
  }
  return { default: Reportes }
}

function conLimite<T>(promesa: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    promesa,
    new Promise<never>((_, reject) => { setTimeout(() => reject(new Error('El remoto tardó demasiado')), ms) }),
  ])
}
