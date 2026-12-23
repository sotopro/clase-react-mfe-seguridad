import type { RequestHandler } from 'express'
import { ORIGENES } from './config.ts'

const remotos = Object.values(ORIGENES).join(' ')

export const CSP = [
  "default-src 'self'",
  `script-src 'self' ${remotos}`,
  `style-src 'self' ${remotos}`,
  "img-src 'self' data:",
  `connect-src 'self' ${remotos}`,
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  // Trusted Types: innerHTML y script.src ya no aceptan strings, solo valores creados por una política
  "require-trusted-types-for 'script'",
  'trusted-types portal-remotos dompurify angular',
  'report-uri /api/csp-reportes',
].join('; ')

export const cabeceras: RequestHandler = (_req, res, next) => {
  res.set({
    'Content-Security-Policy': CSP,
    'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), geolocation=(), microphone=()',
    'Cross-Origin-Opener-Policy': 'same-origin',
  })
  next()
}

const SEGUROS = new Set(['GET', 'HEAD', 'OPTIONS'])

/**
 * CSRF con Fetch Metadata: el navegador escribe Sec-Fetch-Site y una página atacante no puede falsificarla.
 * Si el navegador es antiguo y no la envía, se compara Origin. Si no hay ninguna de las dos, se rechaza.
 */
export function antiCsrf(origen: string): RequestHandler {
  return (req, res, next) => {
    if (SEGUROS.has(req.method)) return next()
    const sitio = req.get('sec-fetch-site')
    const permitido = sitio ? sitio === 'same-origin' : req.get('origin') === origen
    if (permitido) return next()
    res.status(403).json({ error: 'Solicitud de otro origen' })
  }
}
