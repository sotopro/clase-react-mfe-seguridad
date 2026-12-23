import { useEffect, useEffectEvent } from 'react'

const EVENTOS = ['pointerdown', 'keydown'] as const

/** Cierra la sesión en pantalla. El servidor aplica su propio límite: este hook es solo experiencia. */
export function useInactividad(ms: number, onInactivo: () => void) {
  // useEffectEvent (19.2) siempre ve el último onInactivo sin reiniciar el efecto
  const avisar = useEffectEvent(onInactivo)

  useEffect(() => {
    let reloj = setTimeout(() => avisar(), ms)
    const reiniciar = () => {
      clearTimeout(reloj)
      reloj = setTimeout(() => avisar(), ms)
    }
    for (const e of EVENTOS) window.addEventListener(e, reiniciar)
    return () => {
      clearTimeout(reloj)
      for (const e of EVENTOS) window.removeEventListener(e, reiniciar)
    }
  }, [ms])
}
