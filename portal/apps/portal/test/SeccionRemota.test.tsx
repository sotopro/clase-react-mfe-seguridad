import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { SeccionRemota } from '../src/remotos/SeccionRemota.tsx'

const Remoto = ({ texto }: { texto: string }) => <p>{texto}</p>

beforeEach(() => { vi.spyOn(console, 'error').mockImplementation(() => {}) })
afterEach(() => { cleanup(); vi.restoreAllMocks() })

it('muestra el esqueleto y después el remoto', async () => {
  render(<SeccionRemota nombre="Pagos" cargar={async () => ({ default: Remoto })} props={{ texto: 'listo' }} />)
  expect(screen.getByText('Cargando Pagos…')).toBeTruthy()
  expect(await screen.findByText('listo')).toBeTruthy()
})

it('aísla la falla: lo que está fuera del límite sigue en pantalla', async () => {
  render(<><h1>Portal</h1><SeccionRemota nombre="Pagos" cargar={async () => { throw new Error('404') }} props={{}} /></>)
  expect((await screen.findByRole('alert')).textContent).toContain('Pagos no está disponible')
  expect(screen.getByText('Portal')).toBeTruthy()
})

it('reintenta con un lazy nuevo y se recupera', async () => {
  const cargar = vi.fn(async (intento: number) => {
    if (intento === 0) throw new Error('caído')
    return { default: Remoto }
  })
  render(<SeccionRemota nombre="Pagos" cargar={cargar} props={{ texto: 'recuperado' }} />)
  fireEvent.click(await screen.findByText('Reintentar'))
  expect(await screen.findByText('recuperado')).toBeTruthy()
  expect(cargar.mock.calls).toEqual([[0], [1]])
})
