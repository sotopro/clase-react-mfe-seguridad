# Clase: microfrontends con React y desarrollo seguro

Material de los temas 4 y 5: diapositivas, un proyecto completo y un laboratorio de seguridad.

| Carpeta | Contenido |
| --- | --- |
| [`presentacion/`](presentacion/) | 29 diapositivas con demos interactivas y cuestionario |
| [`portal/`](portal/README.md) | Portal en React 19 con un remoto de React (Module Federation) y otro de Angular |
| [`laboratorio/`](laboratorio/README.md) | Una app vulnerable, su versión corregida y un sitio atacante |
| [`diagramas/`](diagramas/) | Diagramas de carga de remotos y de sesión segura |

## Diapositivas

Clona el repo y abre `presentacion/index.html` en Chrome. Flechas para avanzar, F para pantalla completa.

## Portal

```bash
cd portal
npm run preparar
npm run build
npm start
```

Abre http://localhost:5300 y entra con `ana` (comercio) o `luis` (supervisor), clave `demo`.

## Laboratorio

Los pasos están en [`laboratorio/README.md`](laboratorio/README.md).

> `laboratorio/vulnerable` tiene fallos de seguridad y una dependencia desactualizada a propósito. Úsalo solo en tu máquina y no lo despliegues.
