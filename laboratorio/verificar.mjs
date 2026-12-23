// Corrige tu avance: levanta tu app en :5400 y ejecuta  node verificar.mjs vulnerable
import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const carpeta = join(import.meta.dirname, process.argv[2] ?? 'vulnerable')
const BASE = 'http://localhost:5400'
const fuente = readFileSync(join(carpeta, 'src/App.jsx'), 'utf8')
const assets = join(carpeta, 'dist/assets')
const bundle = readdirSync(assets).filter((f) => f.endsWith('.js')).map((f) => readFileSync(join(assets, f), 'utf8')).join('\n')

const pedir = (ruta, metodo = 'GET', cuerpo, extra = {}) =>
  fetch(BASE + ruta, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', Origin: BASE, ...extra },
    body: cuerpo && JSON.stringify(cuerpo),
  })

const ingreso = await pedir('/api/login', 'POST', { usuario: 'ana', clave: 'demo' }).catch(() => {
  console.error('No hay nada en http://localhost:5400. Ejecuta npm start en tu carpeta.')
  process.exit(2)
})
const galleta = ingreso.headers.getSetCookie()[0] ?? ''
const { token } = await ingreso.json()
const credencial = token ? { Authorization: `Bearer ${token}` } : { Cookie: galleta.split(';')[0] }
const cabeceras = (await pedir('/')).headers
const csp = cabeceras.get('content-security-policy') ?? ''

const pruebas = [
  ['El alias se pinta como texto', () => !/dangerouslySetInnerHTML|innerHTML/.test(fuente) || /DOMPurify\.sanitize/.test(fuente)],
  ['El enlace del usuario valida el esquema', async () => (await pedir('/api/perfil', 'PUT', { alias: 'Cuenta sueldo', web: 'javascript:alert(1)' }, credencial)).status === 400],
  ['No hay token en localStorage ni en el cuerpo del login', () => !token && !/localStorage/.test(fuente)],
  ['Cookie HttpOnly, Secure y SameSite', () => /HttpOnly/i.test(galleta) && /Secure/i.test(galleta) && /SameSite=(Strict|Lax)/i.test(galleta)],
  ['Rechaza solicitudes de otro sitio (CSRF)', async () => (await pedir('/api/transferencias', 'POST', { monto: 1 }, { ...credencial, Origin: 'https://atacante.com', 'Sec-Fetch-Site': 'cross-site' })).status === 403],
  ['CSP sin unsafe-inline ni unsafe-eval en scripts', () => /(script|default)-src/.test(csp) && !/script-src[^;]*unsafe-(inline|eval)/.test(csp)],
  ["frame-ancestors 'none' (clickjacking)", () => /frame-ancestors 'none'/.test(csp)],
  ['HSTS y nosniff', () => cabeceras.has('strict-transport-security') && cabeceras.get('x-content-type-options') === 'nosniff'],
  ['La API exige rol para eliminar clientes', async () => (await pedir('/api/clientes/no-existe', 'DELETE', undefined, credencial)).status === 403],
  ['La API rechaza montos negativos', async () => (await pedir('/api/transferencias', 'POST', { monto: -1 }, credencial)).status === 400],
  ['Sin llaves privadas en el bundle', () => !/llave-privada/.test(bundle)],
  ['Sin console.log con datos ni token en la URL', () => !/console\.log\(/.test(fuente) && !/\?token=/.test(fuente)],
  ['npm audit sin vulnerabilidades altas', () => {
    try { execFileSync('npm', ['audit', '--audit-level=high'], { cwd: carpeta, stdio: 'ignore', shell: process.platform === 'win32' }); return true } catch { return false }
  }],
]

let bien = 0
for (const [nombre, prueba] of pruebas) {
  const ok = await prueba()
  if (ok) bien++
  console.log(`${ok ? '  OK     ' : '  FALTA  '}${nombre}`)
}
console.log(`\n${bien} de ${pruebas.length}`)
process.exit(bien === pruebas.length ? 0 : 1)
