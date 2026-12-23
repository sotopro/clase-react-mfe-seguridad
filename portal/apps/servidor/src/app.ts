import { existsSync } from 'node:fs'
import { join } from 'node:path'
import express, { type Express, type Response } from 'express'
import type { Pago, SesionPublica } from '@portal/contratos'
import { APPS, configRemotos, ORIGEN_PORTAL } from './config.ts'
import { antiCsrf, cabeceras } from './seguridad.ts'
import { autenticar, COOKIE, exigirRol, exigirSesion, idDeCookie, OPCIONES_COOKIE, Sesiones } from './sesiones.ts'

const sesionDe = (res: Response) => res.locals.sesion as SesionPublica

// HTML que llega de un CMS externo. Trae un onerror a propósito: el portal debe sanitizarlo.
const CAMPANA = `<h3>Campaña de fin de año</h3>
<p>Cobra con QR y paga <strong>0 % de comisión</strong> hasta el 31 de enero.</p>
<img src="x" onerror="document.title='XSS desde el CMS'">`

export function crearApp({ sesiones = new Sesiones(), origen = ORIGEN_PORTAL } = {}): Express {
  const app = express()
  app.disable('x-powered-by')
  app.use(cabeceras)

  // Los reportes de CSP los envía el navegador, sin cookie útil: van antes del control de CSRF
  app.post('/api/csp-reportes', express.json({ type: ['application/csp-report', 'application/json'], limit: '16kb' }), (req, res) => {
    const r = req.body?.['csp-report'] ?? {}
    console.warn('[csp]', JSON.stringify({ directiva: r['violated-directive'], bloqueado: r['blocked-uri'] }))
    res.sendStatus(204)
  })

  app.use('/api', antiCsrf(origen), express.json({ limit: '16kb' }), (_req, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
  })

  const alias = new Map([['C-100', 'Bodega Ana']])
  const pagos: Pago[] = [
    { id: 'P-1', comercioId: 'C-100', concepto: 'Venta mostrador', monto: 120.5, estado: 'registrado' },
    { id: 'P-2', comercioId: 'C-100', concepto: 'Pedido web 881', monto: 89.9, estado: 'registrado' },
    { id: 'P-3', comercioId: 'C-200', concepto: 'Venta de otro comercio', monto: 999, estado: 'registrado' },
  ]
  const fallos = new Map<string, { n: number; hasta: number }>()

  app.post('/api/sesion', (req, res) => {
    const { usuario, clave } = req.body ?? {}
    const llave = String(usuario).slice(0, 64)
    const previo = fallos.get(llave)
    const f = previo && previo.hasta > Date.now() ? previo : { n: 0, hasta: Date.now() + 60_000 }
    if (f.n >= 5) { res.status(429).json({ error: 'Demasiados intentos. Espera un minuto.' }); return }
    const sesion = autenticar(usuario, clave)
    if (!sesion) {
      fallos.set(llave, { n: f.n + 1, hasta: f.hasta })
      res.status(401).json({ error: 'Usuario o clave incorrectos' })
      return
    }
    fallos.delete(llave)
    sesiones.cerrar(idDeCookie(req))
    // El id de sesión solo viaja en la cookie; el cuerpo lleva la sesión pública, sin token
    res.cookie(COOKIE, sesiones.crear(sesion), OPCIONES_COOKIE).json(sesion)
  })

  app.delete('/api/sesion', (req, res) => {
    sesiones.cerrar(idDeCookie(req))
    res.clearCookie(COOKIE, OPCIONES_COOKIE).sendStatus(204)
  })

  app.post('/api/telemetria', (req, res) => {
    console.warn('[telemetria]', JSON.stringify(req.body).slice(0, 500))
    res.sendStatus(204)
  })

  app.use('/api', exigirSesion(sesiones))
  app.get('/api/sesion', (_req, res) => { res.json(sesionDe(res)) })
  app.get('/api/campana', (_req, res) => { res.json({ html: CAMPANA }) })

  app.get('/api/alias', (_req, res) => { res.json({ alias: alias.get(sesionDe(res).comercioId) ?? '' }) })
  app.put('/api/alias', (req, res) => {
    const nuevo = req.body?.alias
    if (typeof nuevo !== 'string' || !nuevo.trim() || nuevo.length > 80) {
      res.status(400).json({ error: 'El alias debe tener entre 1 y 80 caracteres' })
      return
    }
    // Se guarda tal cual. Escapar es tarea de quien pinta, según el contexto (HTML, URL, CSV)
    alias.set(sesionDe(res).comercioId, nuevo.trim())
    res.json({ alias: nuevo.trim() })
  })

  app.get('/api/pagos', (_req, res) => { res.json(pagos.filter((p) => p.comercioId === sesionDe(res).comercioId)) })
  app.post('/api/pagos', (req, res) => {
    const { concepto, monto } = req.body ?? {}
    if (typeof concepto !== 'string' || !concepto.trim() || concepto.length > 60) {
      res.status(400).json({ error: 'Escribe un concepto de hasta 60 caracteres' })
      return
    }
    if (typeof monto !== 'number' || !Number.isFinite(monto) || monto <= 0 || monto > 10_000) {
      res.status(400).json({ error: 'El monto debe estar entre 0.01 y 10 000' })
      return
    }
    // comercioId sale de la sesión, nunca del cuerpo de la solicitud
    const pago: Pago = { id: `P-${pagos.length + 1}`, comercioId: sesionDe(res).comercioId, concepto: concepto.trim(), monto, estado: 'registrado' }
    pagos.push(pago)
    res.status(201).json(pago)
  })
  app.post('/api/pagos/:id/anular', exigirRol('supervisor'), (req, res) => {
    const i = pagos.findIndex((p) => p.id === req.params.id && p.comercioId === sesionDe(res).comercioId)
    const pago = pagos[i]
    if (!pago) { res.status(404).json({ error: 'Pago no encontrado' }); return }
    pagos[i] = { ...pago, estado: 'anulado' }
    res.json(pagos[i])
  })
  app.use('/api', (_req, res) => { res.status(404).json({ error: 'Ruta no encontrada' }) })

  app.get('/remotos.json', (_req, res) => { res.set('Cache-Control', 'no-cache').json(configRemotos()) })

  const dist = join(APPS, 'portal/dist')
  if (existsSync(dist)) {
    app.use('/assets', express.static(join(dist, 'assets'), { immutable: true, maxAge: '1y', fallthrough: false }))
    app.use(express.static(dist, { cacheControl: false, setHeaders: (res) => { res.setHeader('Cache-Control', 'no-cache') } }))
  }
  return app
}
