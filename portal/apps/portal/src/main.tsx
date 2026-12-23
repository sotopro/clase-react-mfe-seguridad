import { createRoot } from 'react-dom/client'
import { App } from './App.tsx'
import { api } from './api.ts'
import './estilos.css'

const reportar = (tipo: string) => (error: unknown) => {
  // Solo el mensaje: nada de props, formularios ni datos del cliente en la telemetría
  const mensaje = error instanceof Error ? error.message : 'Error desconocido'
  api('/api/telemetria', { metodo: 'POST', cuerpo: { tipo, mensaje } }).catch(() => {})
}

createRoot(document.getElementById('root')!, {
  onCaughtError: reportar('capturado'), // lo atrapó un LimiteDeError
  onUncaughtError: reportar('no capturado'), // tumbó toda la app
}).render(<App />)
