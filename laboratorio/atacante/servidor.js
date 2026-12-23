// Página "atacante" de práctica. 127.0.0.1 y localhost son sitios distintos para el navegador.
import { createServer } from 'node:http'

const pagina = `<!doctype html><html lang="es"><meta charset="utf-8"><title>Página atacante (laboratorio)</title>
<body style="font:16px system-ui;padding:24px">
<h1>Página atacante (laboratorio)</h1>
<h2>1. Clickjacking: ¿se deja incrustar?</h2>
<iframe src="http://localhost:5400" width="600" height="320"></iframe>
<h2>2. CSRF: enviar una transferencia con la sesión de la víctima</h2>
<form action="http://localhost:5400/api/transferencias" method="post"><button>Reclama tu premio</button></form>`

createServer((_req, res) => res.setHeader('Content-Type', 'text/html; charset=utf-8').end(pagina))
  .listen(5402, '127.0.0.1', () => console.log('Atacante en http://127.0.0.1:5402'))
