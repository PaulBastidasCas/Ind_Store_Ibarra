import { useMemo, useState } from 'react'
import { Pencil, ShoppingBag, RefreshCw } from 'lucide-react'
import Diseno from './Diseno.jsx'
import { BotonWhatsapp, Cantidad, Ventana, useUI } from './ui.jsx'
import { COLORES, POR_ID, disenoDeMuestra } from '../data/productos.js'
import { LADOS } from '../lib/diseno.js'
import { agregarDiseno, agregarProducto, enCarrito, existencias, totalProducto, usuarioActual, useTienda } from '../lib/tienda.js'
import { nivelDe } from '../lib/calculo.js'
import { CLUB, GUIA_TALLAS, PEDIDOS } from '../config.js'
import { dinero, enlaceWhatsapp } from '../lib/util.js'
import { Etiqueta } from '../vistas/Tienda.jsx'
import { ir } from '../lib/ruta.js'

export default function Ficha({ id, colorInicial, alCerrar }) {
  const p = POR_ID[id]
  const e = useTienda()
  const { avisar, abrirCarrito } = useUI()
  const [color, setColor] = useState(colorInicial || p.colores[0])
  const [talla, setTalla] = useState(p.tallas.length === 1 ? p.tallas[0] : null)
  const [cantidad, setCantidad] = useState(1)
  const [lado, setLado] = useState(p.muestra?.lado || 'frente')
  const [error, setError] = useState(false)
  const diseno = useMemo(() => p.muestra && disenoDeMuestra(p, color), [p, color])
  const disena = p.personalizable && !p.listo
  const libre = talla ? Math.max(0, existencias(e, id, color, talla) - enCarrito(e, id, color, talla)) : 0
  const n = talla ? Math.min(Math.max(1, cantidad), Math.max(1, libre)) : 1
  const precio = e.precios[id]
  const u = usuarioActual(e)
  const puntos = Math.floor(precio * n * CLUB.puntosPorDolar * (u ? nivelDe(u.acumulado).factor : 1))
  const total = totalProducto(e, p)

  const agregar = () => {
    if (!talla) return setError(true)
    if (!libre) return
    if (p.listo) agregarDiseno({ productoId: id, color, tallas: { [talla]: n }, diseno, nota: '' })
    else agregarProducto({ productoId: id, color, talla, cantidad: n })
    avisar('Agregado al carrito')
    alCerrar()
    abrirCarrito()
  }
  return (
    <Ventana titulo={p.nombre} alCerrar={alCerrar} clase="ficha">
      <div className="ficha-foto">
        <Diseno producto={p} color={color} lado={lado} diseno={diseno} />
        <Etiqueta n={total} nuevo={p.nuevo} />
        {p.listo && <button className="boton claro girar" onClick={() => setLado(lado === 'frente' ? 'espalda' : 'frente')}><RefreshCw size={16} />Ver {LADOS[lado === 'frente' ? 'espalda' : 'frente'].toLowerCase()}</button>}
      </div>
      <div className="ficha-datos">
        <p className="precio grande">{dinero(precio)}{p.categoria === 'activewear' && <small> por conjunto</small>}</p>
        <p>{p.descripcion}</p>
        <div className="muestras" role="group" aria-label="Color">
          {p.colores.map((c) => <button key={c} className="muestra" aria-label={COLORES[c].nombre} title={COLORES[c].nombre} aria-pressed={c === color} style={{ '--c': COLORES[c].hex, '--c2': COLORES[c].hex2 || COLORES[c].hex }} onClick={() => setColor(c)} />)}
          <span className="muestra-nombre">{COLORES[color].nombre}</span>
        </div>
        {p.tallas.length > 1 && (
          <div>
            <div className="botones-talla" role="group" aria-label="Talla">
              {p.tallas.map((t) => {
                const hay = existencias(e, id, color, t)
                return disena
                  ? <span key={t} className={hay ? '' : 'no'}>{t}</span>
                  : <button key={t} disabled={!hay} aria-pressed={talla === t} onClick={() => { setTalla(t); setError(false) }}>{t}</button>
              })}
            </div>
            <p className={error ? 'texto-error' : 'tenue'} role={error ? 'alert' : undefined}>
              {error ? 'Elige una talla para continuar.' : disena ? 'Eliges las tallas al terminar tu diseño.' : !talla ? 'Elige tu talla.' : !libre ? 'Ya tienes en el carrito todas las unidades de esta talla.' : libre <= PEDIDOS.pocasUnidades ? (libre === 1 ? 'Queda 1 unidad en esta talla.' : `Quedan ${libre} unidades en esta talla.`) : `${libre} unidades en esta talla.`}
            </p>
          </div>
        )}
        {p.prenda === 'hoodie' && (
          <details className="guia"><summary>Guía de tallas</summary>
            <table><thead><tr><th>Talla</th><th>Ancho</th><th>Largo</th></tr></thead><tbody>{GUIA_TALLAS.map((g) => <tr key={g.talla}><th>{g.talla}</th><td>{g.ancho} cm</td><td>{g.largo} cm</td></tr>)}</tbody></table>
            <p className="tenue">Medidas de la prenda extendida. Compáralas con un hoodie que ya te quede bien.</p>
          </details>
        )}
        {disena ? (
          <button className="boton principal ancho" disabled={!total} onClick={() => { alCerrar(); ir(`disena?p=${id}`) }}><Pencil size={18} />{total ? 'Diseñar el mío' : 'Agotado por ahora'}</button>
        ) : (
          <div className="ficha-compra">
            <Cantidad valor={n} min={1} max={Math.max(1, libre)} alCambiar={setCantidad} etiqueta="cantidad" />
            <button className="boton principal" disabled={!total || (talla && !libre)} onClick={agregar}><ShoppingBag size={18} />{total ? `Agregar ${dinero(precio * n)}` : 'Agotado'}</button>
          </div>
        )}
        {p.listo && <button className="boton contorno ancho" onClick={() => { alCerrar(); ir(`disena?p=${id}&color=${color}`) }}><Pencil size={17} />Cambiarle algo</button>}
        <p className="puntos-nota">{u ? `Ganas ${puntos} puntos con esta compra.` : `Con una cuenta del Club ganarías ${puntos} puntos con esta compra.`}</p>
        <BotonWhatsapp clase="texto" href={enlaceWhatsapp(`Hola, Ind Store. Tengo una pregunta sobre: ${p.nombre}, color ${COLORES[color].nombre.toLowerCase()}${talla ? `, talla ${talla}` : ''}.`)}>Preguntar por WhatsApp</BotonWhatsapp>
      </div>
    </Ventana>
  )
}
