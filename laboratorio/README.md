# Laboratorio: audita una app vulnerable

`vulnerable/` tiene fallas a propósito y una dependencia con vulnerabilidades conocidas. Solo escucha en localhost: no la publiques ni la uses como base de un proyecto.

```bash
cd vulnerable
npm ci
npm start                      # http://localhost:5400
```

En otra terminal, desde `laboratorio/`:

```bash
node verificar.mjs vulnerable  # empieza en 0 de 13
node atacante/servidor.js      # http://127.0.0.1:5402
```

Usuarios: `ana` (cliente) y `admin`. Clave: `demo`. Después de cada cambio, detén y repite `npm start`.

## Pasos

1. **Ataca.** Guarda este alias y mira el título de la pestaña: `<img src=x onerror="document.title='ROBADO: '+localStorage.token">`
2. **XSS.** Pinta el alias como texto. Valida que la web sea http o https, en el cliente y en la API.
3. **Sesión.** Reemplaza el token por una cookie `HttpOnly`, `Secure` y `SameSite`. El login ya no devuelve token.
4. **CSRF.** Ahora la cookie viaja sola. Rechaza las solicitudes de otro sitio y pruébalo con la página atacante.
5. **Cabeceras.** CSP sin `unsafe-inline`, `frame-ancestors 'none'`, HSTS y `nosniff`. El iframe del atacante debe quedar vacío.
6. **Servidor.** Solo `admin` elimina clientes. Los montos deben ser positivos y no superar el saldo.
7. **Limpieza.** Quita la llave del bundle, los `console.log` y la dependencia vulnerable. ¿Hace falta lodash para redondear?

`verificar.mjs` revisa indicios, no demuestra que la app sea segura: puedes llegar a 13 y seguir teniendo una falla. Busca al menos una que el script no revise.

La solución está en `solucion/`. Usa el mismo puerto, así que detén la tuya antes de levantarla.
