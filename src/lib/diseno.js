// Geometría del diseñador. Las posiciones y tamaños se guardan en centímetros reales,
// medidos desde la esquina superior izquierda del área de estampado.
import { useSyncExternalStore } from 'react'

export const LADOS = { frente: 'Frente', espalda: 'Espalda' }

// x, y: esquina del área dentro del dibujo de la prenda (600 × 620). k: unidades de dibujo por cm.
export const AREAS = {
  hoodie: {
    frente: { x: 220.3, y: 226, k: 5.5, ancho: 29, alto: 29, max: 29 },
    espalda: { x: 220.3, y: 226, k: 5.5, ancho: 29, alto: 38, max: 29 },
  },
  camiseta: {
    frente: { x: 219, y: 178, k: 5.6, ancho: 29, alto: 38, max: 29 },
    espalda: { x: 219, y: 160, k: 5.6, ancho: 29, alto: 38, max: 29 },
  },
  // La colcha se imprime completa: el diseño puede salirse del borde y se recorta.
  colcha: { frente: { x: 117.5, y: 44, k: 2.85, ancho: 128, alto: 186, max: 400, completo: true } },
}
export const MAX_BORDADO = 12
export const areaDe = (producto, lado) => {
  const a = AREAS[producto.prenda][lado] || AREAS[producto.prenda].frente
  return producto.tecnica === 'bordado' ? { ...a, max: MAX_BORDADO } : a
}
export const ladosDe = (producto) => Object.keys(AREAS[producto.prenda] || {})

export const FUENTES = [
  { id: 'Bebas Neue', nombre: 'Afiche' },
  { id: 'Graduate', nombre: 'Universitaria' },
  { id: 'Pacifico', nombre: 'Manuscrita' },
  { id: 'Permanent Marker', nombre: 'Marcador' },
  { id: 'UnifrakturCook', nombre: 'Gótica', peso: 700 },
]
export const pesoFuente = (id) => FUENTES.find((f) => f.id === id)?.peso || 400
export const TINTAS = ['#FFFFFF', '#1B1B1D', '#F0546C', '#D92B2B', '#F2B632', '#2F9E6E', '#3B82C4', '#E6DAC3', '#5E2230']

// ── Texto ───────────────────────────────────────────────────────────────────
let version = 0
const oyentes = new Set()
export function cargarFuentes() {
  if (!document.fonts) return
  Promise.all(FUENTES.map((f) => document.fonts.load(`${f.peso || 400} 40px "${f.id}"`, 'AÑáb'))).then(() => {
    medidas.clear()
    version++
    oyentes.forEach((f) => f())
  }).catch(() => {})
}
// Vuelve a dibujar los textos cuando terminan de cargar las tipografías.
export const useFuentes = () => useSyncExternalStore((f) => (oyentes.add(f), () => oyentes.delete(f)), () => version)

const medidas = new Map()
let ctxMedir
export const INTERLINEA = 104
export function medirTexto(texto, fuente) {
  const clave = fuente + '|' + texto
  if (medidas.has(clave)) return medidas.get(clave)
  ctxMedir ??= document.createElement('canvas').getContext('2d')
  ctxMedir.font = `${pesoFuente(fuente)} 100px "${fuente}"`
  const lineas = (texto || ' ').split('\n').map((l) => l || ' ')
  const ms = lineas.map((l) => ctxMedir.measureText(l))
  const w = Math.max(20, ...ms.map((m) => Math.max(m.width, m.actualBoundingBoxLeft + m.actualBoundingBoxRight)))
  const asc = ms[0].actualBoundingBoxAscent || 70
  const desc = Math.max(0, ms.at(-1).actualBoundingBoxDescent || 0)
  const h = Math.max(20, asc + desc + (lineas.length - 1) * INTERLINEA)
  const r = { lineas, w, h, asc }
  medidas.set(clave, r)
  return r
}
export const proporcion = (capa) => {
  if (capa.tipo === 'imagen') return capa.ih / capa.iw
  if (capa.tipo === 'texto') { const m = medirTexto(capa.texto, capa.fuente); return m.h / m.w }
  return 1
}
export const altoDe = (capa) => capa.w * proporcion(capa)

// Caja que ocupa la capa ya girada
export function caja(capa) {
  const a = (capa.rot * Math.PI) / 180
  const c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a))
  const h = altoDe(capa)
  return { w: capa.w * c + h * s, h: capa.w * s + h * c }
}
const limitar = (v, a, b) => Math.min(b, Math.max(a, v))

// Mantiene la capa dentro del área imprimible y del tamaño máximo de la técnica.
export function encajar(capa, area) {
  let w = Math.max(area.completo ? 10 : 1.5, capa.w)
  const b = caja({ ...capa, w })
  if (area.completo) {
    w *= Math.min(1, area.max / Math.max(b.w, b.h))
    return { ...capa, w, x: limitar(capa.x, 0, area.ancho), y: limitar(capa.y, 0, area.alto) }
  }
  w *= Math.min(1, Math.min(area.ancho, area.max) / b.w, Math.min(area.alto, Math.max(area.max, area.max === MAX_BORDADO ? 0 : area.alto)) / b.h)
  const f = caja({ ...capa, w })
  return { ...capa, w, x: limitar(capa.x, f.w / 2, area.ancho - f.w / 2), y: limitar(capa.y, f.h / 2, area.alto - f.h / 2) }
}

// Resolución con la que se imprimiría una imagen al tamaño elegido
export function calidad(capa, area) {
  if (capa.tipo !== 'imagen') return null
  const dpi = capa.iw / (capa.w / 2.54)
  const [buena, justa] = area.completo ? [40, 22] : [150, 100]
  return { dpi: Math.round(dpi), nivel: dpi >= buena ? 'buena' : dpi >= justa ? 'justa' : 'baja', maxCm: (capa.iw / justa) * 2.54 }
}
export const tieneDiseno = (d) => !!(d && (d.frente?.length || d.espalda?.length))
export const nombreCapa = (c, artes) => (c.tipo === 'imagen' ? 'Imagen' : c.tipo === 'texto' ? `«${c.texto.replace(/\n/g, ' ').slice(0, 16) || 'Texto'}»` : artes[c.arteId]?.nombre || 'Diseño')
