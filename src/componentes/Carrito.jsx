import { Pencil, Trash2, ShoppingBag, Truck } from 'lucide-react'
import Diseno from './Diseno.jsx'
import { Cantidad, Ventana, useUI } from './ui.jsx'
import { COLORES, POR_ID } from '../data/productos.js'
import { cambiarCantidad, conPrecio, elegirCupon, enCarrito, existencias, resumenCarrito, usuarioActual, useTienda } from '../lib/tienda.js'
import { CLUB, ENVIO, PEDIDOS } from '../config.js'
import { dinero } from '../lib/util.js'
import { ir } from '../lib/ruta.js'

export const Miniatura = ({ linea }) => {
  const lado = linea.diseno && linea.diseno.espalda?.length && (!linea.diseno.frente?.length || POR_ID[linea.productoId].muestra?.lado === 'espalda') ? 'espalda' : 'frente'
  return <div className="miniatura"><Diseno producto={POR_ID[linea.productoId]} color={linea.color} lado={lado} diseno={linea.diseno} /></div>
}

export function Desglose({ r, pagarTodo }) {
  return (
    <dl className="desglose">
      <div><dt>Productos</dt><dd>{dinero(r.subtotal)}</dd></div>
      {r.descuento > 0 && <div className="a-favor"><dt>Cupón del Club</dt><dd>−{dinero(r.descuento)}</dd></div>}
      <div><dt>Envío</dt><dd>{r.envio ? dinero(r.envio) : 'Gratis'}</dd></div>
      {r.saldo > 0 && !pagarTodo && <div><dt>Saldo por pagar después</dt><dd>−{dinero(r.saldo)}</dd></div>}
      <div className="total"><dt>{r.saldo > 0 ? 'Pagas hoy' : 'Total'}</dt><dd>{dinero(r.hoy)}</dd></div>
    </dl>
  )
}

export default function Carrito({ alCerrar }) {
  const e = useTienda()
  const { abrirCuenta, abrirPago } = useUI()
  const lineas = conPrecio(e)
  const r = resumenCarrito(e)
  const u = usuarioActual(e)
  const cupones = u?.cupones.filter((c) => !c.usado) || []
  const avance = Math.min(100, (r.neto / ENVIO.gratisDesde) * 100)
  return (
    <Ventana titulo="Tu carrito" alCerrar={alCerrar} clase="cajon" pie={lineas.length > 0 && (
      <>
        <Desglose r={r} />
        <button className="boton principal ancho" onClick={() => { alCerrar(); abrirPago() }}>Continuar con la compra</button>
      </>
    )}>
      {!lineas.length ? (
        <div className="vacio"><ShoppingBag size={34} strokeWidth={1.5} /><h3>Tu carrito está vacío</h3><p>Empieza por diseñar un hoodie o elige algo del catálogo.</p><button className="boton principal" onClick={() => { alCerrar(); ir('disena') }}>Diseñar mi hoodie</button></div>
      ) : (
        <>
          <div className="envio-gratis">
            <p><Truck size={18} />{r.envioGratis ? 'Tu envío es gratis' : <>Te faltan <strong>{dinero(r.faltaEnvioGratis)}</strong> para el envío gratis</>}</p>
            <div className="barra" role="progressbar" aria-label="Avance hacia el envío gratis" aria-valuenow={Math.round(avance)} aria-valuemin="0" aria-valuemax="100"><i style={{ width: `${r.envioGratis ? 100 : avance}%` }} /></div>
          </div>
          <ul className="lineas">
            {lineas.map((l) => {
              const max = existencias(e, l.productoId, l.color, l.talla) - enCarrito(e, l.productoId, l.color, l.talla, l.lid)
              return (
                <li key={l.lid}>
                  <Miniatura linea={l} />
                  <div className="linea-datos">
                    <strong>{POR_ID[l.productoId].nombre}</strong>
                    <span className="tenue">{COLORES[l.color].nombre}{l.talla !== 'Única' && `, talla ${l.talla}`}</span>
                    {l.personalizado && <button className="enlace" onClick={() => { alCerrar(); ir(`disena?grupo=${l.grupo}`) }}><Pencil size={14} />Editar diseño</button>}
                    <div className="linea-pie">
                      <Cantidad chico valor={l.cantidad} min={1} max={max} etiqueta={POR_ID[l.productoId].nombre} alCambiar={(n) => cambiarCantidad(l.lid, n)} />
                      <button className="icono" aria-label={`Quitar ${POR_ID[l.productoId].nombre}`} onClick={() => cambiarCantidad(l.lid, 0)}><Trash2 size={18} /></button>
                      <strong className="precio">{dinero(l.precio * l.cantidad)}</strong>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
          {r.saldo > 0 && <p className="nota">Lo personalizado empieza con un abono del {PEDIDOS.abono * 100} %. El resto se paga cuando esté listo. Si prefieres, puedes pagar todo de una vez en el siguiente paso.</p>}
          {cupones.length > 0 && (
            <label className="campo ancho"><span>Cupón del Club</span>
              <select value={e.cuponSel || ''} onChange={(x) => elegirCupon(x.target.value)}><option value="">No usar cupón</option>{cupones.map((c) => <option key={c.codigo} value={c.codigo}>{c.nombre} ({c.codigo})</option>)}</select>
            </label>
          )}
          {!u && <p className="nota club">Con una cuenta ganarías {r.puntosTotal} puntos con este pedido, más {CLUB.bienvenida} de bienvenida. <button className="enlace" onClick={() => abrirCuenta({ modo: 'registro' })}>Crear mi cuenta</button></p>}
        </>
      )}
    </Ventana>
  )
}
