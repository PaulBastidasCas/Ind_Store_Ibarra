// Las imágenes del cliente se guardan en IndexedDB (localStorage se queda corto para fotos).
// Si el navegador no lo permite, viven en memoria mientras la pestaña esté abierta.
import { useEffect, useState } from 'react'
import { nuevoId } from '../data/productos.js'

const cache = new Map()
let dbProm
function db() {
  dbProm ??= new Promise((ok, mal) => {
    const r = indexedDB.open('indstore-imagenes', 1)
    r.onupgradeneeded = () => r.result.createObjectStore('imagenes', { keyPath: 'id' })
    r.onsuccess = () => ok(r.result)
    r.onerror = () => mal(r.error)
  })
  return dbProm
}
async function operar(modo, f) {
  try {
    const d = await db()
    return await new Promise((ok, mal) => {
      const t = d.transaction('imagenes', modo)
      const r = f(t.objectStore('imagenes'))
      t.oncomplete = () => ok(r?.result)
      t.onerror = () => mal(t.error)
      t.onabort = () => mal(t.error)
    })
  } catch {
    return undefined
  }
}

export async function guardarImagen(img) {
  const reg = { id: nuevoId('img'), ...img }
  cache.set(reg.id, reg)
  await operar('readwrite', (s) => s.put(reg))
  return reg
}
export async function leerImagen(id) {
  if (!id) return null
  if (cache.has(id)) return cache.get(id)
  const reg = await operar('readonly', (s) => s.get(id))
  if (reg) cache.set(id, reg)
  return reg || null
}
export async function borrarImagenes() {
  cache.clear()
  await operar('readwrite', (s) => s.clear())
}
export function useImagen(id) {
  const [img, setImg] = useState(() => cache.get(id) || null)
  useEffect(() => {
    let vivo = true
    setImg(cache.get(id) || null)
    if (id && !cache.has(id)) leerImagen(id).then((r) => vivo && setImg(r))
    return () => { vivo = false }
  }, [id])
  return img
}

export const cargarElemento = (url) =>
  new Promise((ok, mal) => {
    const i = new Image()
    i.onload = () => ok(i)
    i.onerror = () => mal(new Error('No se pudo leer la imagen'))
    i.src = url
  })

const LADO_MAX = 3200 // suficiente para 29 cm a más de 250 dpi y para una colcha completa

export async function procesarArchivo(archivo) {
  if (!archivo) throw new Error('No se eligió ningún archivo.')
  if (!/^image\/(png|jpe?g|webp)$/.test(archivo.type)) throw new Error('Ese archivo no es compatible. Sube una imagen JPG, PNG o WebP.')
  if (archivo.size > 25 * 1024 * 1024) throw new Error('La imagen pesa más de 25 MB. Sube una versión más liviana.')
  const url = URL.createObjectURL(archivo)
  try {
    const el = await cargarElemento(url).catch(() => { throw new Error('No se pudo abrir la imagen. Prueba con otra o vuelve a guardarla como JPG o PNG.') })
    const f = Math.min(1, LADO_MAX / Math.max(el.naturalWidth, el.naturalHeight))
    const w = Math.max(1, Math.round(el.naturalWidth * f))
    const h = Math.max(1, Math.round(el.naturalHeight * f))
    const c = document.createElement('canvas')
    c.width = w; c.height = h
    c.getContext('2d').drawImage(el, 0, 0, w, h)
    const tipo = archivo.type === 'image/jpeg' || archivo.type === 'image/jpg' ? 'image/jpeg' : 'image/png'
    return await guardarImagen({ url: c.toDataURL(tipo, 0.92), w, h, nombre: archivo.name })
  } finally {
    URL.revokeObjectURL(url)
  }
}

// Borra el fondo claro conectado con los bordes; lo blanco que está dentro del dibujo se conserva.
export async function quitarFondo(id) {
  const orig = await leerImagen(id)
  if (!orig) throw new Error('No se encontró la imagen.')
  const el = await cargarElemento(orig.url)
  const { w, h } = orig
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  const ctx = c.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(el, 0, 0)
  const datos = ctx.getImageData(0, 0, w, h)
  const p = datos.data
  const claro = (i) => p[i * 4 + 3] < 12 || Math.min(p[i * 4], p[i * 4 + 1], p[i * 4 + 2]) > 228
  const visto = new Uint8Array(w * h)
  const pila = []
  const meter = (i) => { if (!visto[i] && claro(i)) { visto[i] = 1; pila.push(i) } }
  for (let x = 0; x < w; x++) { meter(x); meter((h - 1) * w + x) }
  for (let y = 0; y < h; y++) { meter(y * w); meter(y * w + w - 1) }
  let borrados = 0
  while (pila.length) {
    const i = pila.pop()
    if (p[i * 4 + 3] > 0) borrados++
    p[i * 4 + 3] = 0
    const x = i % w
    if (x > 0) meter(i - 1)
    if (x < w - 1) meter(i + 1)
    if (i >= w) meter(i - w)
    if (i < w * (h - 1)) meter(i + w)
  }
  if (borrados < w * h * 0.01) return null
  // Suaviza el borde del recorte
  for (let i = 0; i < w * h; i++) {
    if (visto[i]) continue
    const x = i % w
    if ((x > 0 && visto[i - 1]) || (x < w - 1 && visto[i + 1]) || (i >= w && visto[i - w]) || (i < w * (h - 1) && visto[i + w])) {
      const m = Math.min(p[i * 4], p[i * 4 + 1], p[i * 4 + 2])
      p[i * 4 + 3] = Math.min(p[i * 4 + 3], Math.max(60, Math.round((255 - m) * 3)))
    }
  }
  ctx.putImageData(datos, 0, 0)
  return guardarImagen({ url: c.toDataURL('image/png'), w, h, nombre: orig.nombre, original: id })
}
