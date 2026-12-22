import { useMemo, useRef, useState } from 'react'
import { ExternalLink, RotateCcw, Download, FileText, Check, MessageSquareWarning, Ban, ArrowLeft, Search, Image as IconoImagen, Inbox } from 'lucide-react'
import Diseno from '../componentes/Diseno.jsx'
import { Cantidad, LogoWhatsapp, useUI } from '../componentes/ui.jsx'
import { COLORES, CON_STOCK, POR_ID, PRODUCTOS } from '../data/productos.js'
import { avanzarPedido, ajustarStock, cambiarPrecio, cancelarPedido, pedirAjuste, reiniciar, useTienda } from '../lib/tienda.js'
import { cobraSaldoAlPasarA, nombreEtapa, siguienteEtapa } from '../lib/calculo.js'
import { LADOS, areaDe, calidad, useFuentes } from '../lib/diseno.js'
import { arteListo, describirCapa, fichaProduccion } from '../lib/render.js'
import { useImagen } from '../lib/imagenes.js'
import { descargar, dinero, enlaceWhatsapp, fechaHora, plural, sinTildes, whatsappInternacional } from '../lib/util.js'
import { PEDIDOS } from '../config.js'
import { guardarBorrador } from './Disenador.jsx'

const FILTROS = [['activos', 'Activos'], ['revisar', 'Por revisar'], ['produccion', 'En producción'], ['cerrados', 'Cerrados']]
const filtra = { activos: (p) => !['entregado', 'cancelado'].includes(p.etapa), revisar: (p) => ['pago', 'revision'].includes(p.etapa), produccion: (p) => p.etapa === 'produccion', cerrados: (p) => ['entregado', 'cancelado'].includes(p.etapa) }

export default function Panel() {
  const e = useTienda()
  const { avisar } = useUI()
  const [vista, setVista] = useState('pedidos')
  const [seguro, setSeguro] = useState(false)
  const pagado = (p) => (p.pagoConfirmado ? p.montos.hoy : 0) + (p.saldoPagado ? p.montos.saldo : 0)
  const vivos = e.pedidos.filter((p) => p.etapa !== 'cancelado')
  const datos = [
    ['Por revisar', e.pedidos.filter(filtra.revisar).length],
    ['En producción', e.pedidos.filter(filtra.produccion).length],
    ['Cobrado', dinero(vivos.reduce((t, p) => t + pagado(p), 0))],
    ['Saldos por cobrar', dinero(vivos.reduce((t, p) => t + (p.saldoPagado ? 0 : p.montos.saldo), 0))],
    ['Socios del Club', e.usuarios.length],
  ]
  const limpiar = async () => {
    if (!seguro) { setSeguro(true); return setTimeout(() => setSeguro(false), 4000) }
    guardarBorrador(null)
    await reiniciar()
    setSeguro(false)
    avisar('Demostración reiniciada')
  }
  return (
    <div className="panel contenedor">
      <header className="panel-cabeza">
        <h1>Panel de la tienda</h1>
        <div className="grupo">
          <a className="boton contorno" href={window.location.pathname + '#/'} target="_blank" rel="noreferrer"><ExternalLink size={17} />Abrir la tienda en otra pestaña</a>
          <button className={`boton contorno ${seguro ? 'peligro' : ''}`} onClick={limpiar}><RotateCcw size={17} />{seguro ? 'Toca otra vez para borrar todo' : 'Reiniciar demostración'}</button>
        </div>
      </header>
      <dl className="indicadores">{datos.map(([n, v]) => <div key={n}><dt>{n}</dt><dd>{v}</dd></div>)}</dl>
      <div className="segmentos" role="group" aria-label="Sección del panel">
        <button aria-pressed={vista === 'pedidos'} onClick={() => setVista('pedidos')}>Pedidos</button>
        <button aria-pressed={vista === 'inventario'} onClick={() => setVista('inventario')}>Precios e inventario</button>
      </div>
      {vista === 'pedidos' ? <Pedidos e={e} /> : <Inventario e={e} />}
    </div>
  )
}

function Pedidos({ e }) {
  const [filtro, setFiltro] = useState('activos')
  const [cod, setCod] = useState(null)
  const lista = e.pedidos.filter(filtra[filtro])
  const abierto = e.pedidos.find((p) => p.codigo === cod) || null
  const ancho = window.matchMedia('(min-width: 981px)').matches
  const mostrado = abierto || (ancho ? lista[0] : null)
  if (!e.pedidos.length) return <div className="vacio"><Inbox size={34} strokeWidth={1.5} /><h3>Aún no hay pedidos</h3><p>Haz una compra de prueba en la tienda: aparecerá aquí al instante, con el diseño, las medidas y el abono.</p></div>
  return (
    <div className={`pedidos ${abierto ? 'con-detalle' : ''}`}>
      <div className="pedidos-lista">
        <div className="chips" role="group" aria-label="Filtrar pedidos">{FILTROS.map(([id, n]) => <button key={id} aria-pressed={filtro === id} onClick={() => { setFiltro(id); setCod(null) }}>{n} <b>{e.pedidos.filter(filtra[id]).length}</b></button>)}</div>
        {lista.length ? (
          <ul>{lista.map((p) => <li key={p.codigo}><button aria-pressed={mostrado?.codigo === p.codigo} onClick={() => setCod(p.codigo)}><span><strong>{p.codigo}</strong><em className={`estado ${p.etapa}`}>{nombreEtapa(p)}</em></span><span>{p.cliente.nombre}</span><span className="tenue">{plural(p.montos.unidades, 'artículo', 'artículos')}, {dinero(p.montos.total)}. {fechaHora(p.fecha)}</span></button></li>)}</ul>
        ) : <p className="tenue">No hay pedidos en esta lista.</p>}
      </div>
      {mostrado && <Pedido key={mostrado.codigo} p={mostrado} e={e} volver={() => setCod(null)} />}
    </div>
  )
}

function textoAccion(p) {
  const s = siguienteEtapa(p)
  if (!s) return null
  const envio = p.entrega.tipo === 'envio'
  const cobro = cobraSaldoAlPasarA(p, s) ? `Cobré el saldo de ${dinero(p.montos.saldo)} y ` : ''
  if (p.etapa === 'pago') return `Confirmar ${p.montos.saldo > 0 ? 'abono' : 'pago'} de ${dinero(p.montos.hoy)}`
  if (p.etapa === 'revision') return 'Aprobar diseño y producir'
  if (p.etapa === 'ajuste') return 'Aprobar como está'
  if (s === 'listo') return envio ? (cobro ? cobro + 'lo envié' : 'Marcar como enviado') : 'Listo para retirar'
  return cobro ? cobro + 'lo entregué' : 'Marcar como entregado'
}

function Pedido({ p, e, volver }) {
  const { avisar } = useUI()
  const [ajuste, setAjuste] = useState(false)
  const [nota, setNota] = useState('')
  const [cancelar, setCancelar] = useState(false)
  const accion = textoAccion(p)
  const grupos = Object.values(p.lineas.reduce((g, l) => ({ ...g, [l.grupo || l.lid]: [...(g[l.grupo || l.lid] || []), l] }), {}))
  const u = e.usuarios.find((x) => x.id === p.usuarioId)
  const avanzar = () => { avanzarPedido(p.codigo); avisar(`${p.codigo} actualizado`) }
  const cerrado = ['entregado', 'cancelado'].includes(p.etapa)
  return (
    <article className="pedido-panel">
      <button className="enlace solo-movil volver" onClick={volver}><ArrowLeft size={17} />Todos los pedidos</button>
      <header><div><h2>{p.codigo}</h2><em className={`estado ${p.etapa}`}>{nombreEtapa(p)}</em></div><a className="boton contorno" href={enlaceWhatsapp(`Hola, ${p.cliente.nombre.split(' ')[0]}. Te escribimos de Ind Store por tu pedido ${p.codigo}.`, whatsappInternacional(p.cliente.whatsapp))} target="_blank" rel="noreferrer"><LogoWhatsapp />{p.cliente.whatsapp}</a></header>

      {p.etapa === 'ajuste' && <p className="nota">Le pediste al cliente: «{p.nota}»</p>}
      {p.etapa === 'revision' && p.corregido && <p className="nota">El cliente ya corrigió el diseño. Revísalo otra vez.</p>}
      {!cerrado && (
        <div className="acciones-panel">
          {accion && <button className={`boton ${p.etapa === 'ajuste' ? 'contorno' : 'principal'}`} onClick={avanzar}><Check size={18} />{accion}</button>}
          {p.etapa === 'revision' && <button className="boton contorno" onClick={() => setAjuste(!ajuste)} aria-expanded={ajuste}><MessageSquareWarning size={18} />Pedir un ajuste</button>}
          {['pago', 'revision', 'ajuste'].includes(p.etapa) && <button className="boton texto" onClick={() => { if (!cancelar) { setCancelar(true); return setTimeout(() => setCancelar(false), 4000) } cancelarPedido(p.codigo); avisar(`${p.codigo} cancelado. Las unidades volvieron al inventario`) }}><Ban size={17} />{cancelar ? 'Toca otra vez para cancelar' : 'Cancelar pedido'}</button>}
        </div>
      )}
      {ajuste && p.etapa === 'revision' && (
        <form className="pedir-ajuste" onSubmit={(x) => { x.preventDefault(); if (!nota.trim()) return; pedirAjuste(p.codigo, nota.trim()); setAjuste(false); avisar('El cliente ya puede ver tu mensaje y corregir el diseño') }}>
          <label className="campo ancho"><span>¿Qué debe cambiar el cliente?</span><textarea rows="2" autoFocus value={nota} onChange={(x) => setNota(x.target.value)} maxLength="300" /></label>
          <div className="chips">{['La imagen tiene poca resolución. Sube una más grande.', 'El texto queda muy pequeño para bordarlo. Hazlo más grande.', 'El color del diseño casi no se ve sobre la prenda. Prueba con otro.'].map((t) => <button type="button" key={t} onClick={() => setNota(t)}>{t}</button>)}</div>
          <button className="boton principal" disabled={!nota.trim()}>Enviar al cliente</button>
        </form>
      )}

      {grupos.map((g) => <Item key={g[0].lid} p={p} lineas={g} />)}

      <div className="panel-columnas">
        <section><h3>Cliente</h3><p>{p.cliente.nombre}<br />{p.cliente.correo}<br /><span className="tenue">{u ? 'Socio del Club' : 'Compró como invitado'}</span></p></section>
        <section><h3>Entrega</h3><p>{p.entrega.tipo === 'envio' ? <>{p.entrega.direccion}<br />{p.entrega.ciudad}, {p.entrega.provincia}{p.entrega.referencia && <><br /><span className="tenue">{p.entrega.referencia}</span></>}</> : 'Retira en el local'}</p></section>
        <section><h3>Pago</h3>
          <p>{p.metodo === 'tarjeta' ? 'Tarjeta' : 'Transferencia'}<br />Total {dinero(p.montos.total)}<br />{p.montos.saldo > 0 ? <>{p.pagoConfirmado ? 'Abono recibido' : 'Abono por confirmar'}: {dinero(p.montos.hoy)}<br />{p.saldoPagado ? 'Saldo cobrado' : 'Saldo pendiente'}: {dinero(p.montos.saldo)}</> : p.pagoConfirmado ? 'Pagado completo' : 'Por confirmar'}</p>
          {p.metodo === 'transferencia' && <Comprobante id={p.comprobante} codigo={p.codigo} />}
        </section>
      </div>
    </article>
  )
}

function Comprobante({ id, codigo }) {
  const img = useImagen(id)
  if (!id) return <p className="tenue">Sin comprobante adjunto.</p>
  if (!img) return null
  return <button className="comprobante" onClick={() => descargar(img.url, `${codigo}-comprobante.jpg`)}><img src={img.url} alt={`Comprobante de ${codigo}`} /><span><Download size={15} />Descargar comprobante</span></button>
}

function Original({ capa, codigo }) {
  const img = useImagen(capa.srcOriginal || capa.src)
  if (!img) return null
  return <button className="enlace" onClick={() => descargar(img.url, `${codigo}-original-${img.nombre || 'imagen'}`)}><IconoImagen size={15} />Archivo original ({img.w} × {img.h} px)</button>
}

function Item({ p, lineas }) {
  useFuentes() // las medidas de los textos dependen de la tipografía ya cargada
  const { avisar } = useUI()
  const l = lineas[0]
  const pr = POR_ID[l.productoId]
  const refs = { frente: useRef(), espalda: useRef() }
  const [ocupado, setOcupado] = useState(false)
  const lados = l.diseno ? (pr.prenda === 'colcha' ? ['frente'] : ['frente', 'espalda']) : ['frente']
  const hacer = async (f) => { setOcupado(true); try { await f() } catch { avisar('No se pudo generar el archivo. Vuelve a intentar.', 'error') } finally { setOcupado(false) } }
  const ficha = () => hacer(async () => { await document.fonts?.load('700 20px "Archivo Variable"'); descargar(await fichaProduccion(p, lineas, { frente: refs.frente.current, espalda: refs.espalda.current }), `${p.codigo}-ficha.png`) })
  const arte = (lado) => hacer(async () => { const a = areaDe(pr, lado); descargar(await arteListo(l, lado), `${p.codigo}-${lado}-${a.ancho}x${a.alto}cm.png`) })
  return (
    <section className="item">
      <div className="item-cabeza"><div><h3>{l.nombre}</h3><p>{COLORES[l.color].nombre}. {lineas.map((x) => <b key={x.lid} className="talla-pedida">{x.cantidad} × {x.talla}</b>)}</p></div>{l.diseno && <button className="boton suave" disabled={ocupado} onClick={ficha}><FileText size={17} />Descargar ficha</button>}</div>
      <div className="item-lados">
        {lados.map((lado) => {
          const capas = l.diseno?.[lado] || []
          return (
            <div key={lado}>
              <Diseno producto={pr} color={l.color} lado={lado} diseno={l.diseno} svgRef={refs[lado]} />
              {l.diseno && (
                <div className="medidas">
                  <strong>{LADOS[lado]}</strong>
                  {!capas.length ? <p className="tenue">Sin diseño</p> : (
                    <>
                      <ul>{capas.map((c) => { const q = calidad(c, areaDe(pr, lado)); return <li key={c.id}>{describirCapa(c)}{c.tipo === 'texto' && `. Letra ${c.fuente}`}{c.tipo !== 'imagen' && <i className="tinta" style={{ background: c.color }} title={c.color} />}{q && <span className={`calidad ${q.nivel}`}>{q.dpi} dpi{q.nivel === 'baja' ? ', poca resolución' : ''}</span>}{c.tipo === 'imagen' && <Original capa={c} codigo={p.codigo} />}</li> })}</ul>
                      <button className="enlace" disabled={ocupado} onClick={() => arte(lado)}><Download size={16} />Arte listo para imprimir (PNG)</button>
                    </>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>
      {l.nota && <p className="nota">Nota del cliente: {l.nota}</p>}
    </section>
  )
}

function Inventario({ e }) {
  const [busca, setBusca] = useState('')
  const lista = useMemo(() => PRODUCTOS.filter((p) => sinTildes(p.nombre).includes(sinTildes(busca.trim()))), [busca])
  return (
    <div className="inventario">
      <label className="buscador"><Search size={18} /><input type="search" value={busca} onChange={(x) => setBusca(x.target.value)} placeholder="Buscar producto" aria-label="Buscar producto" /></label>
      {!lista.length && <p className="tenue">Ningún producto coincide con esa búsqueda.</p>}
      {lista.map((p) => {
        const propio = CON_STOCK.includes(p)
        return (
          <section key={p.id} className="inv">
            <div className="inv-cabeza"><h3>{p.nombre}</h3>
              <label className="precio-campo"><span>Precio</span><span className="signo">$</span><input type="number" min="0.5" step="0.5" key={e.precios[p.id]} defaultValue={e.precios[p.id]} onBlur={(x) => +x.target.value !== e.precios[p.id] && cambiarPrecio(p.id, +x.target.value)} onKeyDown={(x) => x.key === 'Enter' && x.target.blur()} aria-label={`Precio de ${p.nombre}`} /></label>
              {!p.precioConfirmado && <span className="tenue">Precio de ejemplo</span>}
            </div>
            {propio ? (
              <div className="tabla"><table><thead><tr><th>Color</th>{p.tallas.map((t) => <th key={t}>{t}</th>)}</tr></thead>
                <tbody>{p.colores.map((c) => <tr key={c}><th><i className="tinta" style={{ background: COLORES[c].hex }} />{COLORES[c].nombre}</th>{p.tallas.map((t) => { const n = e.stock[p.id][`${c}|${t}`] ?? 0; return <td key={t} className={!n ? 'cero' : n <= PEDIDOS.pocasUnidades ? 'poco' : ''}><Cantidad chico valor={n} max={999} etiqueta={`${p.nombre}, ${COLORES[c].nombre}, ${t}`} alCambiar={(v) => ajustarStock(p.id, `${c}|${t}`, v)} /></td> })}</tr>)}</tbody></table></div>
            ) : <p className="tenue">Usa las mismas unidades de {POR_ID[p.base].nombre}.</p>}
          </section>
        )
      })}
    </div>
  )
}
