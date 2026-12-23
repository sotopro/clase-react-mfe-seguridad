import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { ConfigRemotos } from '@portal/contratos'

export const APPS = join(import.meta.dirname, '../..')
export const ORIGEN_PORTAL = 'http://localhost:5300'
export const ORIGENES = { pagos: 'http://localhost:5301', reportes: 'http://localhost:5302' } as const
export type NombreRemoto = keyof typeof ORIGENES

export function version(app: NombreRemoto): string {
  return JSON.parse(readFileSync(join(APPS, app, 'package.json'), 'utf8')).version
}

export function distDe(app: NombreRemoto): string {
  return app === 'pagos' ? join(APPS, 'pagos/dist') : join(APPS, 'reportes/dist/browser')
}

/** URLs versionadas: publicar pagos 1.4.0 no pisa la 1.3.0, y volver atrás es cambiar esta URL. */
export function configRemotos(): ConfigRemotos {
  const main = join(distDe('reportes'), 'main.js')
  const integridad = existsSync(main)
    ? 'sha384-' + createHash('sha384').update(readFileSync(main)).digest('base64')
    : ''
  return {
    pagos: { entrada: `${ORIGENES.pagos}/pagos/${version('pagos')}/remoteEntry.js` },
    reportes: { entrada: `${ORIGENES.reportes}/reportes/${version('reportes')}/main.js`, integridad },
  }
}
