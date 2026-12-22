import { useSyncExternalStore } from 'react'
// Rutas con # para que funcione en cualquier alojamiento sin configurar redirecciones.
const leer = () => window.location.hash
export function useRuta() {
  const h = useSyncExternalStore((f) => { window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f) }, leer)
  const [camino, consulta = ''] = h.replace(/^#\/?/, '').split('?')
  const [ruta = '', parte = ''] = camino.split('/')
  return { ruta, parte, q: Object.fromEntries(new URLSearchParams(consulta)), clave: h }
}
export const ir = (a) => { window.location.hash = '#/' + a }
