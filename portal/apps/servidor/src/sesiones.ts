import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import type { CookieOptions, Request, RequestHandler } from 'express'
import type { Rol, SesionPublica } from '@portal/contratos'

export const COOKIE = '__Host-sesion'
export const INACTIVIDAD_MS = 5 * 60_000
export const MAXIMO_MS = 30 * 60_000

export const OPCIONES_COOKIE: CookieOptions = {
  httpOnly: true, // JavaScript no la puede leer: un XSS no se lleva la sesión
  secure: true, // solo HTTPS (los navegadores tratan localhost como seguro)
  sameSite: 'strict', // no viaja en solicitudes iniciadas por otro sitio
  path: '/', // requisito del prefijo __Host-, igual que no declarar Domain
}

const sal = randomBytes(16)
const hash = (clave: string) => scryptSync(clave, sal, 32)

// Usuarios de demostración. En un sistema real viven en el proveedor de identidad.
const usuarios = new Map<string, SesionPublica & { clave: Buffer }>([
  ['ana', { nombre: 'Ana', comercioId: 'C-100', rol: 'comercio', clave: hash('demo') }],
  ['luis', { nombre: 'Luis', comercioId: 'C-100', rol: 'supervisor', clave: hash('demo') }],
])
const señuelo = hash(randomBytes(16).toString('hex'))

export function autenticar(usuario: unknown, clave: unknown): SesionPublica | null {
  if (typeof usuario !== 'string' || typeof clave !== 'string' || clave.length > 128) return null
  const u = usuarios.get(usuario)
  // Siempre se calcula el hash: el tiempo de respuesta no revela si el usuario existe
  const coincide = timingSafeEqual(hash(clave), u?.clave ?? señuelo)
  return u && coincide ? { nombre: u.nombre, comercioId: u.comercioId, rol: u.rol } : null
}

interface Registro { sesion: SesionPublica; creada: number; ultima: number }

export class Sesiones {
  #activas = new Map<string, Registro>()
  #ahora: () => number
  constructor(ahora: () => number = Date.now) { this.#ahora = ahora }

  crear(sesion: SesionPublica): string {
    const id = randomBytes(32).toString('base64url')
    const t = this.#ahora()
    this.#activas.set(id, { sesion, creada: t, ultima: t })
    return id
  }

  leer(id: string | undefined): SesionPublica | null {
    const r = id ? this.#activas.get(id) : undefined
    if (!id || !r) return null
    const t = this.#ahora()
    if (t - r.ultima > INACTIVIDAD_MS || t - r.creada > MAXIMO_MS) {
      this.#activas.delete(id)
      return null
    }
    r.ultima = t
    return r.sesion
  }

  cerrar(id: string | undefined): void { if (id) this.#activas.delete(id) }
}

export function idDeCookie(req: Request): string | undefined {
  for (const parte of (req.get('cookie') ?? '').split(';')) {
    const [nombre, valor] = parte.trim().split('=')
    if (nombre === COOKIE) return valor
  }
}

export function exigirSesion(sesiones: Sesiones): RequestHandler {
  return (req, res, next) => {
    const sesion = sesiones.leer(idDeCookie(req))
    if (!sesion) { res.status(401).json({ error: 'Sesión vencida' }); return }
    res.locals.sesion = sesion
    next()
  }
}

export function exigirRol(rol: Rol): RequestHandler {
  return (_req, res, next) => {
    if ((res.locals.sesion as SesionPublica).rol === rol) return next()
    res.status(403).json({ error: 'Tu rol no permite esta operación' })
  }
}
