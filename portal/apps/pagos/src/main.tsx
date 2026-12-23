// Modo aislado: el equipo de pagos trabaja sin levantar el portal. No se publica en el remoto.
import { createRoot } from 'react-dom/client'
import type { Pago } from '@portal/contratos'
import App from './App.tsx'

const pagos: Pago[] = [{ id: 'P-1', comercioId: 'C-100', concepto: 'Pago de prueba', monto: 50, estado: 'registrado' }]
window.fetch = async (ruta, opciones) => {
  if (!opciones?.body) return Response.json(pagos)
  const id = String(ruta).match(/pagos\/(.+)\/anular/)?.[1]
  if (id) return Response.json({ ...pagos.find((p) => p.id === id), estado: 'anulado' })
  const pago: Pago = { ...JSON.parse(String(opciones.body)), id: `P-${pagos.length + 1}`, comercioId: 'C-100', estado: 'registrado' }
  pagos.push(pago)
  return Response.json(pago)
}

createRoot(document.getElementById('root')!).render(
  <App
    sesion={{ nombre: 'Equipo Pagos', comercioId: 'C-100', rol: 'supervisor' }}
    idioma="es-PE"
    onPagoRegistrado={(p) => console.info('onPagoRegistrado', p.id)}
  />,
)
