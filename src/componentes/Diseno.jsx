// Dibuja las capas del cliente (imagen, texto, arte) sobre la prenda.
import { useId } from 'react'
import Prenda from './Prenda.jsx'
import { COLORES } from '../data/productos.js'
import { svgArte } from '../data/artes.js'
import { AREAS, medirTexto, pesoFuente, proporcion, useFuentes, INTERLINEA } from '../lib/diseno.js'
import { useImagen } from '../lib/imagenes.js'

function Imagen({ capa, w, h }) {
  const img = useImagen(capa.src)
  if (!img) return <rect x={-w / 2} y={-h / 2} width={w} height={h} fill="rgba(128,128,128,.25)" />
  return <image href={img.url} x={-w / 2} y={-h / 2} width={w} height={h} preserveAspectRatio="none" />
}

export function Capa({ capa, area, ...resto }) {
  useFuentes()
  const w = capa.w * area.k
  const h = w * proporcion(capa)
  let dentro
  if (capa.tipo === 'imagen') dentro = <Imagen capa={capa} w={w} h={h} />
  else if (capa.tipo === 'arte') dentro = <g transform={`translate(${-w / 2} ${-h / 2}) scale(${w / 100})`} dangerouslySetInnerHTML={{ __html: svgArte(capa.arteId, capa.color) }} />
  else {
    const m = medirTexto(capa.texto, capa.fuente)
    dentro = (
      <g transform={`scale(${w / m.w})`} fill={capa.color} fontFamily={`"${capa.fuente}"`} fontWeight={pesoFuente(capa.fuente)} fontSize="100" textAnchor="middle" style={{ userSelect: 'none' }}>
        {m.lineas.map((l, i) => <text key={i} x="0" y={-m.h / 2 + m.asc + i * INTERLINEA}>{l}</text>)}
      </g>
    )
  }
  return (
    <g transform={`translate(${area.x + capa.x * area.k} ${area.y + capa.y * area.k}) rotate(${capa.rot})`} {...resto}>
      {dentro}
      <rect x={-w / 2} y={-h / 2} width={w} height={h} fill="transparent" />
    </g>
  )
}

export default function Diseno({ producto, color, diseno, lado = 'frente', className, svgRef, vista, encima, ...resto }) {
  const id = 'r' + useId().replace(/[^a-zA-Z0-9]/g, '')
  const c = COLORES[color]
  const area = AREAS[producto.prenda]?.[lado]
  const capas = (area && diseno?.[lado]) || []
  return (
    <Prenda tipo={producto.prenda} lado={lado} hex={c.hex} hex2={c.hex2} className={className} svgRef={svgRef} vista={vista} encima={encima} {...resto} titulo={`${producto.nombre}, color ${c.nombre.toLowerCase()}${area ? `, ${lado}` : ''}`}>
      {capas.length > 0 && (
        <g data-capas="" filter={producto.tecnica === 'bordado' ? `url(#${id})` : undefined}>
          {producto.tecnica === 'bordado' && <Relieve id={id} />}
          {capas.map((capa) => <Capa key={capa.id} capa={capa} area={area} />)}
        </g>
      )}
    </Prenda>
  )
}

// Relieve sutil para que el bordado se distinga del estampado
export const Relieve = ({ id }) => (
  <filter id={id} x="-10%" y="-10%" width="120%" height="120%">
    <feTurbulence type="fractalNoise" baseFrequency=".09 .75" numOctaves="1" seed="4" result="hilo" />
    <feDisplacementMap in="SourceGraphic" in2="hilo" scale="1.400" result="d" />
    <feColorMatrix in="hilo" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1 0 0 0 -.42" result="v" />
    <feComposite in="v" in2="d" operator="in" result="veta" />
    <feDropShadow in="d" dx="0" dy="1.200" stdDeviation=".9" floodColor="#000" floodOpacity=".5" result="s" />
    <feMerge><feMergeNode in="s" /><feMergeNode in="veta" /></feMerge>
  </filter>
)
