// @vitest-environment node
import type { Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterAll, beforeAll, expect, it } from 'vitest'
import { crearApp } from '../src/app.ts'
import { INACTIVIDAD_MS, MAXIMO_MS, Sesiones } from '../src/sesiones.ts'

const ORIGEN = 'http://localhost:5300'
let ahora = 0
let servidor: Server
let base = ''

beforeAll(async () => {
  servidor = crearApp({ sesiones: new Sesiones(() => ahora), origen: ORIGEN }).listen(0, 'localhost')
  await new Promise((r) => servidor.once('listening', r))
  base = `http://localhost:${(servidor.address() as AddressInfo).port}`
})
afterAll(() => { servidor.close() })

function pedir(ruta: string, metodo = 'GET', cuerpo?: unknown, cabeceras: Record<string, string> = {}) {
  return fetch(base + ruta, {
    method: metodo,
    headers: { 'content-type': 'application/json', origin: ORIGEN, ...cabeceras },
    ...(cuerpo !== undefined && { body: JSON.stringify(cuerpo) }),
  })
}
async function ingresar(usuario: string) {
  const r = await pedir('/api/sesion', 'POST', { usuario, clave: 'demo' })
  return { r, cookie: r.headers.getSetCookie()[0]!.split(';')[0]! }
}

it('envía las cabeceras de seguridad', async () => {
  const h = (await pedir('/remotos.json')).headers
  expect(h.get('content-security-policy')).toContain("frame-ancestors 'none'")
  expect(h.get('content-security-policy')).not.toMatch(/unsafe-(inline|eval)/)
  expect(h.get('strict-transport-security')).toContain('max-age=31536000')
  expect(h.get('x-content-type-options')).toBe('nosniff')
})

it('la sesión viaja en una cookie HttpOnly y no en el cuerpo', async () => {
  const { r, cookie } = await ingresar('ana')
  expect(r.headers.getSetCookie()[0]).toMatch(/^__Host-sesion=.*Path=\/; HttpOnly; Secure; SameSite=Strict$/)
  expect(await r.text()).not.toContain(cookie.split('=')[1])
})

it('bloquea CSRF por Sec-Fetch-Site y, sin esa cabecera, por Origin', async () => {
  const { cookie } = await ingresar('ana')
  const alias = (h: Record<string, string>) => pedir('/api/alias', 'PUT', { alias: 'x' }, { cookie, ...h }).then((r) => r.status)
  expect(await alias({ 'sec-fetch-site': 'cross-site' })).toBe(403)
  expect(await alias({ 'sec-fetch-site': 'same-site' })).toBe(403)
  expect(await alias({ origin: 'https://atacante.com' })).toBe(403)
  expect(await alias({ 'sec-fetch-site': 'same-origin' })).toBe(200)
})

it('la autorización vive en el servidor: comercio 403, supervisor 200, otro comercio 404', async () => {
  const ana = await ingresar('ana')
  const luis = await ingresar('luis')
  expect((await pedir('/api/pagos/P-1/anular', 'POST', {}, { cookie: ana.cookie })).status).toBe(403)
  expect((await pedir('/api/pagos/P-1/anular', 'POST', {}, { cookie: luis.cookie })).status).toBe(200)
  expect((await pedir('/api/pagos/P-3/anular', 'POST', {}, { cookie: luis.cookie })).status).toBe(404)
})

it('repite las validaciones del formulario e ignora el comercioId del cliente', async () => {
  const { cookie } = await ingresar('ana')
  for (const monto of [-5, 0, 10_001, '50', null]) {
    expect((await pedir('/api/pagos', 'POST', { concepto: 'x', monto }, { cookie })).status).toBe(400)
  }
  const r = await pedir('/api/pagos', 'POST', { concepto: 'x', monto: 5, comercioId: 'C-200' }, { cookie })
  expect((await r.json()).comercioId).toBe('C-100')
})

it('vence por inactividad y por tiempo máximo', async () => {
  const { cookie } = await ingresar('ana')
  const estado = () => pedir('/api/sesion', 'GET', undefined, { cookie }).then((r) => r.status)
  ahora += INACTIVIDAD_MS - 1
  expect(await estado()).toBe(200)
  ahora += INACTIVIDAD_MS + 1
  expect(await estado()).toBe(401)

  const otra = await ingresar('ana')
  const pasos = Math.ceil(MAXIMO_MS / (INACTIVIDAD_MS - 1))
  let ultimo = 200
  for (let i = 0; i < pasos; i++) {
    ahora += INACTIVIDAD_MS - 1
    ultimo = (await pedir('/api/sesion', 'GET', undefined, { cookie: otra.cookie })).status
  }
  expect(ultimo).toBe(401)
})

it('frena la fuerza bruta', async () => {
  for (let i = 0; i < 5; i++) expect((await pedir('/api/sesion', 'POST', { usuario: 'eva', clave: 'no' })).status).toBe(401)
  expect((await pedir('/api/sesion', 'POST', { usuario: 'eva', clave: 'no' })).status).toBe(429)
})
