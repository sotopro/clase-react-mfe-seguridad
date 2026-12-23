import DOMPurify from 'dompurify'
import { validarRemoto } from '../remotos/validar.ts'

interface Politica { createScriptURL(url: string): string }
interface FabricaTT { createPolicy(nombre: string, reglas: Politica): Politica }

const fabrica = (globalThis as { trustedTypes?: FabricaTT }).trustedTypes

/** Única puerta para asignar script.src. La CSP solo acepta las políticas de su lista `trusted-types`. */
const politica = fabrica?.createPolicy('portal-remotos', { createScriptURL: validarRemoto }) ?? { createScriptURL: validarRemoto }

export const scriptDeRemoto = (url: string) => politica.createScriptURL(url)

/**
 * HTML de terceros ya sanitizado. Con Trusted Types devuelve un TrustedHTML, y React 19.3
 * lo entrega al navegador sin convertirlo a string.
 */
export const htmlSeguro = (html: string): string =>
  DOMPurify.sanitize(html, { USE_PROFILES: { html: true }, RETURN_TRUSTED_TYPE: true }) as unknown as string
