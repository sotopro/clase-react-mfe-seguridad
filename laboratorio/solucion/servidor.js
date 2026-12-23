import { randomBytes } from 'node:crypto'
import express from 'express'

const ORIGEN = 'http://localhost:5400'
const COOKIE = '__Host-sesion'
const OPCIONES = { httpOnly: true, secure: true, sameSite: 'strict', path: '/' }
const INACTIVIDAD_MS = 5 * 60_000

const usuarios = new Map([
  ['ana', { clave: 'demo', rol: 'cliente' }],
  ['admin', { clave: 'demo', rol: 'admin' }],
])
const sesiones = new Map()
const perfil = { alias: 'Cuenta sueldo', web: 'https://mibodega.pe' }
const clientes = ['C-1', 'C-2', 'C-3']
let saldo = 1000

const app = express()
app.disable('x-powered-by')

// Paso 4: cabeceras
app.use((_req, res, next) => {
  res.set({
    'Content-Security-Policy':
      "default-src 'self'; script-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; img-src 'self' data:; frame-ancestors 'none'; require-trusted-types-for 'script'; trusted-types 'none'",
    'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), geolocation=()',
  })
  next()
})

// Paso 3: CSRF. Ahora que la sesión viaja sola en la cookie, hay que comprobar quién inicia la solicitud
app.use('/api', (req, res, next) => {
  if (req.method === 'GET') return next()
  const sitio = req.get('sec-fetch-site')
  if (sitio ? sitio === 'same-origin' : req.get('origin') === ORIGEN) return next()
  res.status(403).json({ error: 'Solicitud de otro origen' })
}, express.json({ limit: '10kb' }))

const idDe = (req) => req.get('cookie')?.split('; ').find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1)

// Paso 2: la sesión va en una cookie HttpOnly y el cuerpo ya no lleva token
app.post('/api/login', (req, res) => {
  const { usuario, clave } = req.body ?? {}
  const u = usuarios.get(usuario)
  if (!u || u.clave !== clave) return res.status(401).json({ error: 'Datos incorrectos' })
  const id = randomBytes(32).toString('base64url')
  sesiones.set(id, { rol: u.rol, ultima: Date.now() })
  res.cookie(COOKIE, id, OPCIONES).json({ rol: u.rol })
})

app.use('/api', (req, res, next) => {
  const sesion = sesiones.get(idDe(req))
  if (!sesion || Date.now() - sesion.ultima > INACTIVIDAD_MS) {
    sesiones.delete(idDe(req))
    return res.status(401).json({ error: 'Sin sesión' })
  }
  sesion.ultima = Date.now()
  req.sesion = sesion
  next()
})

app.post('/api/salir', (req, res) => {
  sesiones.delete(idDe(req))
  res.clearCookie(COOKIE, OPCIONES).json({})
})

const vista = (rol) => ({ ...perfil, saldo, rol, clientes: rol === 'admin' ? clientes : [] })
app.get('/api/perfil', (req, res) => res.json(vista(req.sesion.rol)))

// Paso 5: el servidor valida todo y toma solo los campos que espera
app.put('/api/perfil', (req, res) => {
  const { alias, web } = req.body ?? {}
  const url = typeof web === 'string' ? URL.parse(web) : null
  if (typeof alias !== 'string' || !alias.trim() || alias.length > 80) return res.status(400).json({ error: 'Alias inválido' })
  if (!url || !['https:', 'http:'].includes(url.protocol)) return res.status(400).json({ error: 'La web debe usar http o https' })
  Object.assign(perfil, { alias: alias.trim(), web: url.href })
  res.json(vista(req.sesion.rol))
})
app.post('/api/transferencias', (req, res) => {
  const monto = req.body?.monto
  if (!Number.isFinite(monto) || monto <= 0 || monto > saldo) return res.status(400).json({ error: 'Monto inválido' })
  saldo = Math.round((saldo - monto) * 100) / 100
  res.json({ saldo })
})
app.delete('/api/clientes/:id', (req, res) => {
  if (req.sesion.rol !== 'admin') return res.status(403).json({ error: 'Tu rol no permite esta operación' })
  const i = clientes.indexOf(req.params.id)
  if (i < 0) return res.status(404).json({ error: 'No existe' })
  clientes.splice(i, 1)
  res.json({ clientes })
})

app.use(express.static('dist'))
app.listen(5400, 'localhost', () => console.log('Solución en http://localhost:5400'))
