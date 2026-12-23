# Portal de comercios

Host React 19.3 con dos remotos: **pagos** (React, Module Federation) y **reportes** (Angular 22, Web Component). Un servidor Express aplica sesión, CSRF y cabeceras.

| App | Ruta | Puerto | Rol |
| --- | --- | --- | --- |
| portal | `apps/portal` | 5300 | Host: sesión, navegación y carga de remotos |
| servidor | `apps/servidor` | 5300 | Sirve el portal, `/api` y `/remotos.json` con las cabeceras de seguridad |
| pagos 1.3.0 | `apps/pagos` | 5301 | Remoto. Expone `./App` en `remoteEntry.js` |
| reportes 2.1.0 | `apps/reportes` | 5302 | Remoto. Define `<reportes-comercio>` en `main.js` |
| contratos | `packages/contratos` | | Tipos que comparten el host y los remotos |

`reportes` tiene su propio `package.json` y lockfile: usa Angular y TypeScript 6, y no comparte dependencias con el resto.

## Empezar

Requisitos: Node 24 o superior y npm 11.

```bash
npm run preparar   # npm ci en el workspace y en reportes
npm run build
npm start          # http://localhost:5300
```

Usuarios: `ana` (comercio) y `luis` (supervisor). Clave: `demo`. Usa Chrome, Edge o Firefox: Safari no guarda cookies `Secure` en `http://localhost`.

## Durante la clase

```bash
npm run start:portal      # cada proceso en su terminal, para poder apagar uno
npm run start:pagos
npm run start:reportes
npm run watch             # recompila portal y pagos al guardar; recarga la página
npm run dev:pagos         # pagos solo, con datos de prueba, en http://localhost:5311
```

- **Caída real:** detén `start:pagos`, entra a Pagos, vuelve a levantarlo y usa Reintentar.
- **Caída simulada:** `http://localhost:5300/?caer=pagos` o `?caer=reportes`.
- **Publicar una versión:** cambia `version` en `apps/pagos/package.json`, ejecuta `npm run build -w pagos` y reinicia `start:pagos`. El host no se recompila. El CDN de demostración sirve solo la versión actual; uno real conserva las anteriores.
- **SRI:** en DevTools, usa Sources > Overrides para cambiar un carácter de `main.js` y recarga. El navegador lo descarta y aparece "Reportes no está disponible".
- **El servidor decide:** entra como `ana`, copia la cookie desde DevTools y prueba:

```bash
curl -i -X POST http://localhost:5300/api/pagos/P-1/anular \
  -H 'Origin: http://localhost:5300' -H 'Cookie: __Host-sesion=PEGA_AQUI'   # 403 por rol
curl -i -X POST http://localhost:5300/api/pagos/P-1/anular \
  -H 'Cookie: __Host-sesion=PEGA_AQUI'                                      # 403 por CSRF: falta Origin
```

## Comprobar

```bash
npm test
npm run typecheck
npm run auditar
```

## Dónde está cada cosa

| Tema | Archivo |
| --- | --- |
| Registro dinámico y SRI | `apps/portal/src/remotos/registro.ts` |
| Lista de orígenes y versión | `apps/portal/src/remotos/validar.ts` |
| Suspense, límite de error y reintento | `apps/portal/src/remotos/SeccionRemota.tsx` |
| Web Component en React 19 | `apps/portal/src/remotos/Reportes.tsx` |
| Trusted Types y DOMPurify | `apps/portal/src/seguridad/trustedTypes.ts` |
| CSP, cabeceras y CSRF | `apps/servidor/src/seguridad.ts` |
| Cookie, vencimiento y roles | `apps/servidor/src/sesiones.ts` |

## Límites de la demo

- Datos, usuarios y sesiones viven en memoria: se pierden al reiniciar.
- Todo corre en HTTP sobre localhost. En producción va con HTTPS, y HSTS recién ahí tiene efecto.
- El SRI cubre `reportes` porque es un solo archivo. `remoteEntry.js` importa más chunks que no quedan cubiertos.
