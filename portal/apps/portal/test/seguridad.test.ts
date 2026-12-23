import { describe, expect, it } from 'vitest'
import { validarRemoto } from '../src/remotos/validar.ts'
import { htmlSeguro } from '../src/seguridad/trustedTypes.ts'
import { urlSegura } from '../src/seguridad/urlSegura.ts'

describe('validarRemoto', () => {
  it('acepta un origen propio con URL versionada', () => {
    const url = 'http://localhost:5301/pagos/1.3.0/remoteEntry.js'
    expect(validarRemoto(url)).toBe(url)
  })
  it.each([
    'https://cdn-atacante.com/pagos/1.3.0/remoteEntry.js',
    'http://localhost:5301.atacante.com/pagos/1.3.0/remoteEntry.js',
    'http://localhost:5301@atacante.com/pagos/1.3.0/remoteEntry.js',
    'http://localhost:5301/pagos/latest/remoteEntry.js',
    'data:text/javascript,alert(1)',
    'no es una url',
  ])('rechaza %s', (url) => expect(() => validarRemoto(url)).toThrow())
})

describe('urlSegura', () => {
  it('normaliza http y https', () => {
    expect(urlSegura(' https://mibodega.pe ')).toBe('https://mibodega.pe/')
    expect(urlSegura('http://mibodega.pe/a')).toBe('http://mibodega.pe/a')
  })
  it.each(['javascript:alert(1)', 'JaVaScRiPt:alert(1)', ' java\nscript:alert(1)', 'data:text/html,<script>1</script>', '//sin-esquema.pe', 'https://banco.pe@atacante.com', ''])(
    'rechaza %j', (url) => expect(urlSegura(url)).toBeNull(),
  )
})

describe('htmlSeguro', () => {
  it('conserva el formato y quita el código', () => {
    const html = String(htmlSeguro('<p>Hola <strong>Ana</strong></p><img src="x" onerror="alert(1)"><script>alert(2)</script>'))
    expect(html).toContain('<strong>Ana</strong>')
    expect(html).not.toMatch(/onerror|script/)
  })
})
