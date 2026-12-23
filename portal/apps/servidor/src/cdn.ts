// CDN de demostración: un proceso por remoto, para poder apagar uno y ver que el portal sigue vivo.
import express from 'express'
import { distDe, ORIGEN_PORTAL, ORIGENES, version, type NombreRemoto } from './config.ts'

const nombre = process.argv[2] as NombreRemoto
if (!(nombre in ORIGENES)) throw new Error('Uso: node cdn.ts <pagos|reportes> <puerto>')
const ruta = `/${nombre}/${version(nombre)}`

const app = express()
app.disable('x-powered-by')
app.use((_req, res, next) => {
  res.set({
    'Access-Control-Allow-Origin': ORIGEN_PORTAL, // solo el portal puede importar estos módulos
    'Cross-Origin-Resource-Policy': 'cross-origin',
    'X-Content-Type-Options': 'nosniff',
  })
  next()
})
// En un CDN real la URL versionada es inmutable. Aquí no se guarda en caché para poder recompilar en clase.
app.use(ruta, express.static(distDe(nombre), { cacheControl: false, setHeaders: (res) => { res.setHeader('Cache-Control', 'no-cache') } }))
app.listen(Number(process.argv[3]), 'localhost', (error) => {
  if (error) throw error
  console.log(`${nombre} en ${ORIGENES[nombre]}${ruta}/`)
})
