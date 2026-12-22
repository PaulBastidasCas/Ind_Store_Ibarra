import { useState } from 'react'
import { AlertTriangle, Check, Paperclip, Pencil } from 'lucide-react'
import Diseno from '../componentes/Diseno.jsx'
import { BotonWhatsapp, Campo, useUI } from '../componentes/ui.jsx'
import { COLORES, POR_ID } from '../data/productos.js'
import { adjuntarComprobante, buscarPedido, useTienda, usuarioActual } from '../lib/tienda.js'
import { etapasDe, nombreEtapa } from '../lib/calculo.js'
import { procesarArchivo } from '../lib/imagenes.js'
import { NEGOCIO, PEDIDOS } from '../config.js'
import { dinero, enlaceWhatsapp, fechaHora } from '../lib/util.js'
import { ir } from '../lib/ruta.js'

// Pedidos que esta visita ya demostró que puede ver (recién comprados o buscados con código + WhatsApp).
const vistos = new Set((() => { try { return JSON.parse(sessionStorage.getItem('indstore-vistos')) || [] } catch { return [] } })())
export const permitirVer = (c) => { vistos.add(c); try { sessionStorage.setItem('indstore-vistos', JSON.stringify([...vistos])) } catch { /* sin almacenamiento */ } }
export const puedeVer = (e, p) => vistos.has(p.codigo) || (p.usuarioId && p.usuarioId === e.sesion)

export default function Seguimiento({ codigo }) {
  const e = useTienda()
  const p = codigo && e.pedidos.find((x) => x.codigo === codigo)
  return <div className="contenedor seguimiento">{p && puedeVer(e, p) ? <Detalle p={p} /> : <Buscar codigo={codigo} e={e} />}</div>
}

function Buscar({ codigo, e }) {
  const [c, setC] = useState(codigo || '')
  const [t, setT] = useState('')
  const [error, setError] = useState('')
  const u = usuarioActual(e)
  const mios = e.pedidos.filter((p) => puedeVer(e, p))
  const buscar = (ev) => {
    ev.preventDefault()
    const p = buscarPedido(c, t)
    if (!p) return setError('No encontramos un pedido con esos datos. Revisa el código y los 4 últimos dígitos del WhatsApp con el que compraste.')
    permitirVer(p.codigo)
    ir('pedido/' + p.codigo)
    setError('')
  }
  return (
    <section className="buscar-pedido">
      <h1>Sigue tu pedido</h1>
      <p>Mira en qué va tu diseño, si hay algo que ajustar y cuándo está listo.</p>
      <form className="formulario" onSubmit={buscar}>
        <Campo etiqueta="Código del pedido"><input value={c} placeholder="IND-" onChange={(x) => setC(x.target.value)} autoCapitalize="characters" /></Campo>
        <Campo etiqueta="4 últimos dígitos de tu WhatsApp"><input value={t} inputMode="numeric" maxLength={4} onChange={(x) => setT(x.target.value)} /></Campo>
        {error && <p className="texto-error ancho" role="alert">{error}</p>}
        <button className="boton principal ancho">Ver mi pedido</button>
      </form>
      {mios.length > 0 && <><h2>{u ? 'Tus pedidos' : 'Tus compras de hoy'}</h2><ul className="filas">{mios.map((p) => <li key={p.codigo}><a href={`#/pedido/${p.codigo}`}><strong>{p.codigo}</strong></a><span className={`estado ${p.etapa}`}>{nombreEtapa(p)}</span><strong>{dinero(p.montos.total)}</strong></li>)}</ul></>}
    </section>
  )
}

function Detalle({ p }) {
  const { avisar } = useUI()
  const etapas = etapasDe(p)
  const cancelado = p.etapa === 'cancelado'
  const enPago = p.etapa === 'pago'
  // Las etapas "pago" y "revisión" se completan al pasar a la siguiente; el resto, al llegar.
  const actual = p.etapa === 'ajuste' ? 'revision' : p.etapa
  const i = etapas.findIndex((x) => x.id === actual)
  const hecha = (k) => (['pago', 'revision', 'produccion'].includes(etapas[k].id) ? k < i : k <= i)
  const cuando = (k) => { const sig = ['pago', 'revision'].includes(etapas[k].id) ? etapas[k + 1]?.id : etapas[k].id; return p.historial.findLast((h) => h.etapa === sig)?.fecha }
  const mensaje = {
    pago: p.comprobante ? 'Estamos revisando tu comprobante.' : 'Envíanos el comprobante de la transferencia para empezar.',
    revision: p.corregido ? 'Recibimos tu cambio y lo estamos revisando.' : 'Estamos revisando que tu diseño salga perfecto.',
    ajuste: 'Tu diseño necesita un ajuste antes de producirlo.',
    produccion: p.personalizado ? `Tu diseño está aprobado y en producción. Tarda ${PEDIDOS.diasProduccion}.` : 'Estamos preparando tu pedido.',
    listo: p.entrega.tipo === 'envio' ? `Tu pedido va en camino a ${p.entrega.ciudad}.` : `Tu pedido te espera en ${NEGOCIO.direccion}.`,
    entregado: 'Pedido entregado. ¡Que lo disfrutes!',
    cancelado: 'Este pedido fue cancelado.',
  }[p.etapa]
  const subir = async (f) => { if (!f) return; try { const im = await procesarArchivo(f); adjuntarComprobante(p.codigo, im.id); avisar('Comprobante enviado') } catch (x) { avisar(x.message, 'error') } }
  const grupos = Object.values(p.lineas.reduce((g, l) => ({ ...g, [l.grupo || l.lid]: [...(g[l.grupo || l.lid] || []), l] }), {}))
  return (
    <>
      <header className="pedido-cabeza"><div><h1>{p.codigo}</h1><p>{mensaje}</p></div>
        <BotonWhatsapp href={enlaceWhatsapp(`Hola, Ind Store. Tengo una pregunta sobre mi pedido ${p.codigo}.`)}>Preguntar por este pedido</BotonWhatsapp></header>
      {p.etapa === 'ajuste' && (
        <div className="nota-ajuste"><AlertTriangle size={22} /><div><strong>Lo que hay que cambiar</strong><p>{p.nota}</p>
          <div className="grupo">{grupos.filter((g) => g[0].diseno).map((g) => <button key={g[0].grupo} className="boton principal" onClick={() => ir(`disena?pedido=${p.codigo}&grupo=${g[0].grupo}`)}><Pencil size={16} />Corregir {grupos.filter((x) => x[0].diseno).length > 1 ? POR_ID[g[0].productoId].nombre.toLowerCase() : 'mi diseño'}</button>)}</div></div></div>
      )}
      {!cancelado && (
        <ol className="linea-tiempo">
          {etapas.map((x, k) => <li key={x.id} className={hecha(k) ? 'hecha' : k === i ? 'actual' : ''} aria-current={k === i ? 'step' : undefined}><i>{hecha(k) && <Check size={16} />}</i><div><strong>{x.nombre}</strong>{hecha(k) && cuando(k) && <span>{fechaHora(cuando(k))}</span>}{k === i && !hecha(k) && <span>{x.id === 'revision' ? (p.etapa === 'ajuste' ? 'Esperando tu cambio' : 'En revisión') : x.id === 'pago' ? 'Por confirmar' : 'Ahora'}</span>}</div></li>)}
        </ol>
      )}
      {enPago && <label className="boton contorno"><Paperclip size={17} />{p.comprobante ? 'Cambiar comprobante' : 'Adjuntar comprobante'}<input type="file" accept="image/png,image/jpeg,image/webp" className="oculto" onChange={(x) => subir(x.target.files[0])} /></label>}
      <div className="pedido-cuerpo">
        <section>
          <h2>Lo que pediste</h2>
          {grupos.map((g) => {
            const l = g[0], pr = POR_ID[l.productoId]
            const lados = l.diseno ? ['frente', 'espalda'].filter((x) => l.diseno[x]?.length) : ['frente']
            return (
              <article key={l.lid} className="pedido-item">
                <div className="vistas">{lados.map((x) => <Diseno key={x} producto={pr} color={l.color} lado={x} diseno={l.diseno} />)}</div>
                <div><strong>{l.nombre}</strong><p className="tenue">{COLORES[l.color].nombre}. {g.map((x) => (x.talla === 'Única' ? `${x.cantidad}` : `${x.cantidad} en talla ${x.talla}`)).join(', ')}</p>{l.nota && <p className="tenue">Tu nota: {l.nota}</p>}</div>
              </article>
            )
          })}
        </section>
        <section>
          <h2>Pago</h2>
          <dl className="desglose">
            <div><dt>Productos</dt><dd>{dinero(p.montos.subtotal)}</dd></div>
            {p.montos.descuento > 0 && <div className="a-favor"><dt>Cupón del Club</dt><dd>−{dinero(p.montos.descuento)}</dd></div>}
            <div><dt>Envío</dt><dd>{p.montos.envio ? dinero(p.montos.envio) : 'Gratis'}</dd></div>
            <div className="total"><dt>Total</dt><dd>{dinero(p.montos.total)}</dd></div>
            {p.montos.saldo > 0 && <><div><dt>Abono {p.pagoConfirmado ? 'pagado' : 'por confirmar'}</dt><dd>{dinero(p.montos.hoy)}</dd></div><div><dt>Saldo {p.saldoPagado ? 'pagado' : `por pagar ${p.entrega.tipo === 'envio' ? 'antes del envío' : 'al retirar'}`}</dt><dd>{dinero(p.montos.saldo)}</dd></div></>}
          </dl>
          <h2>Entrega</h2>
          <p>{p.entrega.tipo === 'envio' ? <>{p.entrega.direccion}<br />{p.entrega.ciudad}, {p.entrega.provincia}{p.entrega.referencia && <><br />{p.entrega.referencia}</>}</> : <>Retiro en el local<br />{NEGOCIO.direccion}</>}</p>
        </section>
      </div>
    </>
  )
}
