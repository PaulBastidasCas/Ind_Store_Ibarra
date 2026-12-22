// Convierte un diseño en archivos para el taller: arte transparente a tamaño real y ficha de producción.
import { svgArte } from '../data/artes.js'
import { COLORES, POR_ID } from '../data/productos.js'
import { AREAS, LADOS, altoDe, medirTexto, pesoFuente, INTERLINEA, ladosDe, nombreCapa } from './diseno.js'
import { ARTES } from '../data/artes.js'
import { cargarElemento, leerImagen } from './imagenes.js'
import { cm } from './util.js'

// Dibuja las capas de un lado; `k` = píxeles por centímetro.
async function dibujarCapas(ctx, capas, k) {
  for (const capa of capas) {
    const w = capa.w * k, h = altoDe(capa) * k
    ctx.save()
    ctx.translate(capa.x * k, capa.y * k)
    ctx.rotate((capa.rot * Math.PI) / 180)
    if (capa.tipo === 'imagen') {
      const img = await leerImagen(capa.src)
      if (img) ctx.drawImage(await cargarElemento(img.url), -w / 2, -h / 2, w, h)
    } else if (capa.tipo === 'arte') {
      const px = Math.max(64, Math.round(w))
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 100 100">${svgArte(capa.arteId, capa.color)}</svg>`
      ctx.drawImage(await cargarElemento('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)), -w / 2, -h / 2, w, h)
    } else {
      const m = medirTexto(capa.texto, capa.fuente)
      ctx.scale(w / m.w, w / m.w)
      ctx.font = `${pesoFuente(capa.fuente)} 100px "${capa.fuente}"`
      ctx.textAlign = 'center'
      ctx.fillStyle = capa.color
      m.lineas.forEach((l, i) => ctx.fillText(l, 0, -m.h / 2 + m.asc + i * INTERLINEA))
    }
    ctx.restore()
  }
}

// PNG transparente del área completa, listo para imprimir (200 dpi; la colcha se limita a 4.000 px de alto).
export async function arteListo(linea, lado) {
  const area = AREAS[POR_ID[linea.productoId].prenda][lado]
  const k = Math.min(200 / 2.54, 4000 / Math.max(area.ancho, area.alto))
  const c = document.createElement('canvas')
  c.width = Math.round(area.ancho * k); c.height = Math.round(area.alto * k)
  await dibujarCapas(c.getContext('2d'), linea.diseno[lado], k)
  return c.toDataURL('image/png')
}

async function prendaEnCanvas(ctx, svg, linea, lado, x, y, ancho) {
  const copia = svg.cloneNode(true)
  copia.querySelectorAll('[data-capas]').forEach((n) => n.remove())
  copia.setAttribute('width', ancho * 2); copia.setAttribute('height', (ancho * 2 * 620) / 600)
  const el = await cargarElemento('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(copia)))
  ctx.drawImage(el, x, y, ancho, (ancho * 620) / 600)
  const f = ancho / 600
  const area = AREAS[POR_ID[linea.productoId].prenda][lado]
  ctx.save()
  ctx.translate(x + area.x * f, y + area.y * f)
  ctx.beginPath(); ctx.rect(0, 0, area.ancho * area.k * f, area.alto * area.k * f); ctx.clip()
  await dibujarCapas(ctx, linea.diseno[lado], area.k * f)
  ctx.restore()
}

export const describirCapa = (capa) =>
  `${nombreCapa(capa, ARTES)}: ${cm(capa.w)} × ${cm(altoDe(capa))} cm, a ${cm(capa.y - altoDe(capa) / 2)} cm del borde superior del área${Math.round(capa.rot) ? `, girado ${Math.round(capa.rot)}°` : ''}`

// Ficha de una página con las dos vistas, las medidas y las cantidades por talla.
export async function fichaProduccion(pedido, lineas, svgs) {
  const l = lineas[0]
  const p = POR_ID[l.productoId]
  const c = document.createElement('canvas')
  c.width = 1600; c.height = 1200
  const x = c.getContext('2d')
  const letra = (t, px, py, tam, peso = 400, color = '#232320') => { x.font = `${peso} ${tam}px "Archivo Variable", sans-serif`; x.fillStyle = color; x.fillText(t, px, py) }
  x.fillStyle = '#fff'; x.fillRect(0, 0, 1600, 1200)
  x.fillStyle = '#393834'; x.fillRect(0, 0, 1600, 96)
  letra(`Ficha de producción ${pedido.codigo}`, 48, 62, 38, 700, '#fff')
  letra(p.nombre, 48, 156, 34, 700)
  letra(`Color ${COLORES[l.color].nombre.toLowerCase()}. Técnica: ${p.tecnica}. Cantidad: ${lineas.map((i) => `${i.cantidad} en ${i.talla}`).join(', ')}`, 48, 200, 24)
  const lados = ladosDe(p)
  for (let i = 0; i < lados.length; i++) {
    const px = 48 + i * 560
    letra(LADOS[lados[i]], px, 262, 24, 700)
    await prendaEnCanvas(x, svgs[lados[i]], l, lados[i], px, 280, 520)
    let y = 860
    const capas = l.diseno[lados[i]] || []
    if (!capas.length) letra('Sin diseño', px, y, 20, 400, '#77766F')
    for (const capa of capas) {
      const partes = describirCapa(capa).split(/(?<=:) |, /)
      letra(partes[0], px, y, 20, 700); y += 27
      for (const t of partes.slice(1)) { letra(t, px, y, 20); y += 27 }
      y += 8
    }
  }
  letra('Cliente', 1200, 262, 24, 700)
  letra(pedido.cliente.nombre, 1200, 300, 22); letra(pedido.cliente.whatsapp, 1200, 330, 22)
  letra('Entrega', 1200, 390, 24, 700)
  letra(pedido.entrega.tipo === 'envio' ? `${pedido.entrega.ciudad}, ${pedido.entrega.provincia}` : 'Retira en el local', 1200, 428, 22)
  if (l.nota) {
    letra('Nota del cliente', 1200, 488, 24, 700)
    let fila = '', y = 526
    for (const pal of l.nota.split(/\s+/)) { if ((fila + pal).length > 32) { letra(fila, 1200, y, 22); y += 30; fila = '' } fila += pal + ' ' }
    letra(fila, 1200, y, 22)
  }
  return c.toDataURL('image/png')
}
