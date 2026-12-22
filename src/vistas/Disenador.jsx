import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ImagePlus, Type, Shapes, Undo2, ZoomIn, ZoomOut, Trash2, Copy, AlignCenterHorizontal, Eraser, ArrowLeftRight, ShoppingBag, Shirt, Ruler, Send, Check, AlertTriangle } from 'lucide-react'
import Diseno from '../componentes/Diseno.jsx'
import { Cantidad, useUI } from '../componentes/ui.jsx'
import { COLORES, POR_ID, PRODUCTOS, disenoDeMuestra, nuevoId } from '../data/productos.js'
import { ARTES, svgArte } from '../data/artes.js'
import { FUENTES, LADOS, TINTAS, altoDe, areaDe, caja as cajaDe, calidad, encajar, ladosDe, nombreCapa, pesoFuente, tieneDiseno, useFuentes } from '../lib/diseno.js'
import { procesarArchivo, quitarFondo } from '../lib/imagenes.js'
import { agregarDiseno, enCarrito, existencias, obtener, reenviarDiseno, useTienda } from '../lib/tienda.js'
import { PEDIDOS } from '../config.js'
import { cm, dinero, plural } from '../lib/util.js'
import { ir } from '../lib/ruta.js'

const BORRADOR = 'indstore-borrador'
export const guardarBorrador = (d) => { try { d ? localStorage.setItem(BORRADOR, JSON.stringify(d)) : localStorage.removeItem(BORRADOR) } catch { /* sin almacenamiento */ } borradorMemoria = d }
let borradorMemoria = null
const leerBorrador = () => { try { return JSON.parse(localStorage.getItem(BORRADOR)) || borradorMemoria } catch { return borradorMemoria } }

const OPCIONES = PRODUCTOS.filter((p) => p.personalizable && !p.listo)
const vacio = (productoId = 'hoodie') => ({ productoId, color: POR_ID[productoId].colores[0], frente: [], espalda: [], tallas: {}, nota: '' })
const oscuro = (hex) => parseInt(hex.slice(1, 3), 16) * 0.3 + parseInt(hex.slice(3, 5), 16) * 0.59 + parseInt(hex.slice(5, 7), 16) * 0.11 < 140
const contraste = (color) => (oscuro(COLORES[color].hex) ? '#FFFFFF' : '#1B1B1D')

// Pasa un diseño a otra prenda conservando posición y proporción
function cambiarPrenda(d, productoId) {
  const a = POR_ID[d.productoId], b = POR_ID[productoId]
  const color = b.colores.includes(d.color) ? d.color : b.colores[0]
  const mover = (lado) => {
    if (!ladosDe(b).includes(lado)) return d[lado]
    const de = areaDe(a, ladosDe(a).includes(lado) ? lado : 'frente'), al = areaDe(b, lado)
    const f = al.ancho / de.ancho
    return d[lado].map((c) => encajar({ ...c, x: c.x * f, y: (c.y / de.alto) * al.alto, w: c.w * f }, al))
  }
  const mismas = a.tallas.join() === b.tallas.join()
  return { ...d, productoId, color, frente: mover('frente'), espalda: mover('espalda'), tallas: mismas ? d.tallas : {} }
}

function arranque(q) {
  const e = obtener()
  if (q.pedido) {
    const l = e.pedidos.find((p) => p.codigo === q.pedido && p.etapa === 'ajuste')?.lineas.find((x) => x.grupo === q.grupo)
    if (l) return { ...vacio('hoodie'), productoId: POR_ID[l.productoId].listo ? 'hoodie' : l.productoId, color: l.color, ...l.diseno, nota: l.nota || '' }
  }
  if (q.grupo) {
    const ls = e.carrito.filter((l) => l.grupo === q.grupo)
    if (ls.length) return { productoId: POR_ID[ls[0].productoId].listo ? 'hoodie' : ls[0].productoId, color: ls[0].color, ...ls[0].diseno, nota: ls[0].nota || '', tallas: Object.fromEntries(ls.map((l) => [l.talla, l.cantidad])) }
  }
  const p = POR_ID[q.p]
  if (p?.listo) { const c = q.color || p.muestra.color; return { ...vacio('hoodie'), color: c, ...disenoDeMuestra(p, c) } }
  const b = leerBorrador()
  if (b?.productoId) return p && p.id !== b.productoId ? cambiarPrenda(b, p.id) : b
  return vacio(p?.personalizable ? p.id : 'hoodie')
}

export default function Disenador({ q }) {
  useFuentes()
  const tienda = useTienda()
  const { avisar, abrirCarrito } = useUI()
  const [d, setD] = useState(() => arranque(q))
  const [lado, setLado] = useState(() => (!d.frente.length && d.espalda.length ? 'espalda' : POR_ID[q.p]?.listo ? POR_ID[q.p].muestra.lado : 'frente'))
  const [sel, setSel] = useState(null)
  const [historia, setHistoria] = useState([])
  const [cerca, setCerca] = useState(() => window.matchMedia('(max-width: 860px)').matches)
  const [pestana, setPestana] = useState('diseno')
  const [galeria, setGaleria] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const archivo = useRef()
  const ref = useRef(d)
  ref.current = d

  const ajuste = q.pedido ? tienda.pedidos.find((p) => p.codigo === q.pedido && p.etapa === 'ajuste') : null
  const producto = POR_ID[d.productoId]
  const lados = ladosDe(producto)
  const area = areaDe(producto, lado)
  const capas = d[lado]
  const capa = capas.find((c) => c.id === sel)
  useEffect(() => { if (!lados.includes(lado)) setLado('frente') }, [lados, lado])
  useEffect(() => { if (!q.pedido && !q.grupo) guardarBorrador(d) }, [d, q.pedido, q.grupo])

  const poner = useCallback((n, recordar = true) => {
    const antes = ref.current
    const sig = typeof n === 'function' ? n(antes) : n
    if (recordar) setHistoria((h) => [...h.slice(-39), antes])
    ref.current = sig
    setD(sig)
  }, [])
  const cambiarCapa = useCallback((id, f, recordar = true) =>
    poner((x) => ({ ...x, [lado]: x[lado].map((c) => (c.id === id ? encajar(typeof f === 'function' ? f(c) : { ...c, ...f }, areaDe(POR_ID[x.productoId], lado)) : c)) }), recordar), [lado, poner])
  const deshacer = () => {
    if (!historia.length) return
    ref.current = historia.at(-1); setD(historia.at(-1)); setHistoria((h) => h.slice(0, -1))
  }
  const agregarCapa = (c) => {
    let n = encajar({ id: nuevoId(), x: area.ancho / 2, y: area.completo ? area.alto / 2 : Math.min(area.alto / 2, 13), rot: 0, ...c }, area)
    // Si ya hay algo, lo nuevo se ubica debajo (cuando cabe) para que no se tapen.
    const fondo = Math.max(0, ...d[lado].map((x) => x.y + cajaDe(x).h / 2))
    const libre = area.alto - fondo - 1
    if (!area.completo && !c.id && fondo && libre >= 5) {
      n = { ...n, w: n.w * Math.min(1, libre / cajaDe(n).h) }
      n = { ...n, y: fondo + 1 + cajaDe(n).h / 2 }
    }
    poner((x) => ({ ...x, [lado]: [...x[lado], n] }))
    setSel(n.id)
  }
  const borrar = (id) => { poner((x) => ({ ...x, [lado]: x[lado].filter((c) => c.id !== id) })); setSel(null) }

  const subir = async (f) => {
    if (!f) return
    setOcupado(true)
    try {
      const img = await procesarArchivo(f)
      const r = img.h / img.w
      const w = area.completo ? Math.max(area.ancho, area.alto / r) : Math.min(area.ancho * 0.8, (area.alto * 0.75) / r)
      agregarCapa({ tipo: 'imagen', src: img.id, iw: img.w, ih: img.h, w, ...(area.completo && { y: area.alto / 2 }) })
      if (calidad({ tipo: 'imagen', iw: img.w, w }, area).nivel === 'baja') avisar('Tu imagen es pequeña y a este tamaño se vería pixelada. Redúcela o sube una más grande', 'error')
    } catch (e) { avisar(e.message, 'error') } finally { setOcupado(false); if (archivo.current) archivo.current.value = '' }
  }
  const alternarFondo = async () => {
    if (capa.srcOriginal) return cambiarCapa(capa.id, { src: capa.srcOriginal, srcOriginal: null })
    setOcupado(true)
    try {
      const n = await quitarFondo(capa.src)
      if (!n) avisar('Esta imagen no tiene un fondo blanco que quitar', 'info')
      else cambiarCapa(capa.id, { src: n.id, srcOriginal: capa.src })
    } catch (e) { avisar(e.message, 'error') } finally { setOcupado(false) }
  }

  // Tallas y precio
  const tallas = producto.tallas.map((t) => {
    const libre = Math.max(0, existencias(tienda, producto.id, d.color, t) - enCarrito(tienda, producto.id, d.color, t, q.grupo || '-'))
    return { t, libre, n: Math.min(d.tallas[t] || 0, libre) }
  })
  const unidades = tallas.reduce((s, x) => s + x.n, 0)
  const precio = tienda.precios[producto.id]
  const total = unidades * precio
  const falta = !tieneDiseno({ frente: d.frente, espalda: lados.includes('espalda') ? d.espalda : [] }) ? 'diseno' : !unidades ? 'tallas' : null
  const bajas = lados.flatMap((l) => d[l].filter((c) => calidad(c, areaDe(producto, l))?.nivel === 'baja'))

  const disenoFinal = () => ({ frente: d.frente, espalda: lados.includes('espalda') ? d.espalda : [] })
  const terminar = () => {
    if (ajuste) {
      if (falta === 'diseno') return avisar('Agrega una imagen, un texto o un diseño antes de enviarlo', 'error')
      reenviarDiseno(ajuste.codigo, q.grupo, disenoFinal(), d.nota)
      avisar('Diseño corregido enviado')
      return ir('pedido/' + ajuste.codigo)
    }
    if (falta === 'diseno') { setPestana('diseno'); return avisar('Primero agrega una imagen, un texto o un diseño', 'error') }
    if (falta === 'tallas') { setPestana('tallas'); document.getElementById('sec-tallas')?.scrollIntoView({ block: 'center', behavior: 'smooth' }); return avisar('Elige al menos una talla', 'error') }
    agregarDiseno({ productoId: d.productoId, color: d.color, tallas: Object.fromEntries(tallas.map((x) => [x.t, x.n])), diseno: disenoFinal(), nota: d.nota.trim(), grupo: q.grupo })
    guardarBorrador(null)
    ir('')
    avisar(q.grupo ? 'Diseño actualizado en tu carrito' : 'Diseño agregado al carrito')
    abrirCarrito()
  }

  return (
    <div className={`disenador ${ajuste ? 'en-ajuste' : ''}`}>
      <section className="escenario" aria-label="Vista de la prenda">
        <div className="escenario-barra">
          {lados.length > 1 ? (
            <div className="segmentos" role="group" aria-label="Lado de la prenda">
              {lados.map((l) => <button key={l} aria-pressed={lado === l} onClick={() => { setLado(l); setSel(null) }}>{LADOS[l]}{d[l].length > 0 && <i className="punto" aria-label="con diseño" />}</button>)}
            </div>
          ) : <span />}
          <div className="grupo">
            <button className="icono" onClick={deshacer} disabled={!historia.length} aria-label="Deshacer" title="Deshacer"><Undo2 size={20} /></button>
            <button className="icono" onClick={() => setCerca(!cerca)} aria-label={cerca ? 'Ver la prenda completa' : 'Acercar el área de diseño'} title={cerca ? 'Ver la prenda completa' : 'Acercar'}>{cerca ? <ZoomOut size={20} /> : <ZoomIn size={20} />}</button>
          </div>
        </div>
        <Lienzo {...{ producto, color: d.color, diseno: d, lado, area, capas, sel, setSel, cambiarCapa, poner, refD: ref, cerca, subir, borrar }} />
        {!capas.length && !ocupado && (
          <div className="escenario-vacio">
            <button className="boton claro" onClick={() => archivo.current.click()}><ImagePlus size={18} />Subir mi imagen</button>
          </div>
        )}
        {ocupado && <div className="escenario-vacio"><span className="cargando">Preparando tu imagen…</span></div>}
        <input ref={archivo} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => subir(e.target.files[0])} />
      </section>

      <section className="taller">
        {ajuste && <div className="nota-ajuste"><AlertTriangle size={20} /><div><strong>La tienda te pide un ajuste en el pedido {ajuste.codigo}</strong><p>{ajuste.nota}</p></div></div>}
        {!ajuste && (
          <nav className="pestanas solo-movil" aria-label="Pasos del diseño">
            {[['prenda', 'Prenda', Shirt], ['diseno', 'Diseño', Shapes], ['tallas', 'Tallas', Ruler]].map(([id, n, I]) => (
              <button key={id} aria-pressed={pestana === id} onClick={() => setPestana(id)}><I size={17} />{n}{id === 'tallas' && unidades > 0 && <b>{unidades}</b>}</button>
            ))}
          </nav>
        )}

        {!ajuste && (
          <div className={`paso ${pestana === 'prenda' ? 'activo' : ''}`}>
            <h2>Prenda y color</h2>
            <div className="opciones-prenda">
              {OPCIONES.map((p) => (
                <button key={p.id} aria-pressed={p.id === producto.id} onClick={() => { poner(cambiarPrenda(d, p.id)); setSel(null) }}>
                  <span>{{ hoodie: 'Hoodie estampado', 'hoodie-bordado': 'Hoodie bordado', camiseta: 'Camiseta', colcha: 'Colcha' }[p.id]}</span>
                  <b>{dinero(tienda.precios[p.id])}</b>
                </button>
              ))}
            </div>
            <div className="muestras" role="group" aria-label="Color de la prenda">
              {producto.colores.map((c) => (
                <button key={c} className="muestra" aria-pressed={d.color === c} aria-label={COLORES[c].nombre} title={COLORES[c].nombre} style={{ '--c': COLORES[c].hex }} onClick={() => poner({ ...d, color: c })}>{d.color === c && <Check size={18} color={contraste(c)} />}</button>
              ))}
              <span className="muestra-nombre">{COLORES[d.color].nombre}</span>
            </div>
          </div>
        )}

        <div className={`paso ${ajuste || pestana === 'diseno' ? 'activo' : ''}`}>
          <h2>Tu diseño{lados.length > 1 ? ` ${lado === 'frente' ? 'del frente' : 'de la espalda'}` : ''}</h2>
          <div className="agregar">
            <button onClick={() => archivo.current.click()} disabled={ocupado}><ImagePlus size={22} />Subir imagen</button>
            <button onClick={() => { setGaleria(false); agregarCapa({ tipo: 'texto', texto: 'TU TEXTO', fuente: 'Bebas Neue', color: contraste(d.color), w: area.ancho * 0.6, ...(!area.completo && { y: 6 }) }) }}><Type size={22} />Escribir texto</button>
            <button onClick={() => setGaleria(!galeria)} aria-expanded={galeria}><Shapes size={22} />Diseños</button>
          </div>
          {galeria && (
            <div className="galeria">
              {Object.entries(ARTES).map(([id, a]) => (
                <button key={id} title={a.nombre} aria-label={`Agregar ${a.nombre}`} onClick={() => { agregarCapa({ tipo: 'arte', arteId: id, color: contraste(d.color), w: area.ancho * 0.6 }); setGaleria(false) }}>
                  <svg viewBox="0 0 100 100" dangerouslySetInnerHTML={{ __html: svgArte(id, 'currentColor') }} />
                </button>
              ))}
            </div>
          )}
          {capas.length > 1 && (
            <div className="capas" role="group" aria-label="Elementos del diseño">
              {capas.map((c) => <button key={c.id} aria-pressed={sel === c.id} onClick={() => setSel(c.id)}>{nombreCapa(c, ARTES)}</button>)}
            </div>
          )}
          {capa ? (
            <ControlesCapa marcar={() => setHistoria((h) => (h.at(-1) === ref.current ? h : [...h.slice(-39), ref.current]))} {...{ capa, area, producto, lado, lados, ocupado, cambiarCapa, borrar, alternarFondo }}
              duplicar={() => agregarCapa({ ...capa, id: nuevoId(), x: capa.x + 1.5, y: capa.y + 1.5 })}
              pasar={() => {
                const otro = lado === 'frente' ? 'espalda' : 'frente'
                poner((x) => ({ ...x, [lado]: x[lado].filter((c) => c.id !== capa.id), [otro]: [...x[otro], encajar(capa, areaDe(producto, otro))] }))
                setLado(otro)
              }} />
          ) : (
            <p className="tenue">{capas.length ? 'Toca un elemento sobre la prenda para moverlo, cambiar su tamaño o girarlo.' : producto.tecnica === 'bordado' ? 'El bordado queda mejor con dibujos simples y pocos colores. Tamaño máximo: 12 cm.' : area.completo ? 'Tu imagen puede cubrir toda la colcha. Mientras más grande el archivo, mejor se verá.' : 'Sirve cualquier foto, logo o dibujo en JPG o PNG. Se imprime hasta 29 cm de ancho.'}</p>
          )}
        </div>

        {!ajuste && (
          <div className={`paso ${pestana === 'tallas' ? 'activo' : ''}`} id="sec-tallas">
            <h2>{producto.tallas.length > 1 ? 'Tallas y cantidad' : 'Cantidad'}</h2>
            <ul className="tallas">
              {tallas.map(({ t, libre, n }) => (
                <li key={t} className={libre ? '' : 'agotada'}>
                  <strong>{t}</strong>
                  <span className={libre <= PEDIDOS.pocasUnidades ? 'alerta' : ''}>{!libre ? 'Agotada en este color' : libre <= PEDIDOS.pocasUnidades ? (libre === 1 ? 'Queda 1' : `Quedan ${libre}`) : 'Disponible'}</span>
                  <Cantidad valor={n} max={libre} etiqueta={`talla ${t}`} alCambiar={(v) => poner({ ...d, tallas: { ...d.tallas, [t]: v } }, false)} />
                </li>
              ))}
            </ul>
            <label className="campo ancho"><span>Nota para el taller (opcional)</span>
              <textarea rows="2" maxLength="240" value={d.nota} placeholder="Ej.: es un regalo, lo necesito para el sábado" onChange={(e) => poner({ ...d, nota: e.target.value }, false)} />
            </label>
          </div>
        )}
        {bajas.length > 0 && <p className="linea-aviso"><AlertTriangle size={17} />Hay una imagen con poca resolución. Puedes pedir igual, pero conviene reducirla o cambiarla.</p>}

        <div className="cierre">
          {ajuste ? <p>Revisaremos el cambio y seguimos con tu pedido.</p> : (
            <p><strong>{dinero(total || precio)}</strong><span>{unidades ? `${plural(unidades, 'unidad', 'unidades')}. Empiezas con un abono de ${dinero(total * PEDIDOS.abono)}` : producto.tecnica === 'estampado' ? 'Estampado incluido' : producto.tecnica === 'bordado' ? 'Bordado incluido' : 'Impresión incluida'}</span></p>
          )}
          <button className="boton principal" onClick={terminar}>{ajuste ? <><Send size={18} />Enviar diseño corregido</> : <><ShoppingBag size={18} />{q.grupo ? 'Guardar cambios' : 'Agregar al carrito'}</>}</button>
        </div>
      </section>
    </div>
  )
}

function ControlesCapa({ capa, area, producto, lado, lados, ocupado, cambiarCapa, borrar, duplicar, pasar, alternarFondo, marcar }) {
  const c = calidad(capa, area)
  const tope = area.completo ? 260 : Math.min(area.max, area.ancho)
  return (
    <div className="controles">
      {capa.tipo === 'texto' && (
        <>
          <label className="campo ancho"><span>Texto</span><textarea rows="2" maxLength="80" value={capa.texto} autoFocus={capa.texto === 'TU TEXTO'} onFocus={(e) => { marcar(); if (capa.texto === 'TU TEXTO') e.target.select() }} onChange={(e) => cambiarCapa(capa.id, { texto: e.target.value }, false)} /></label>
          <div className="fuentes" role="group" aria-label="Tipo de letra">
            {FUENTES.map((f) => <button key={f.id} aria-pressed={capa.fuente === f.id} onClick={() => cambiarCapa(capa.id, { fuente: f.id })} style={{ fontFamily: `"${f.id}"`, fontWeight: pesoFuente(f.id) }}>{f.nombre}</button>)}
          </div>
        </>
      )}
      {capa.tipo !== 'imagen' && (
        <div className="muestras chicas" role="group" aria-label="Color del diseño">
          {TINTAS.map((t) => <button key={t} className="muestra" style={{ '--c': t }} aria-label={`Color ${t}`} aria-pressed={capa.color === t} onClick={() => cambiarCapa(capa.id, { color: t })}>{capa.color === t && <Check size={15} color={oscuro(t) ? '#fff' : '#111'} />}</button>)}
          <label className="muestra libre" title="Otro color"><input type="color" value={capa.color} aria-label="Otro color" onChange={(e) => cambiarCapa(capa.id, { color: e.target.value }, false)} /></label>
        </div>
      )}
      <label className="deslizador"><span>Tamaño</span><input type="range" onPointerDown={marcar} min={area.completo ? 15 : 2} max={tope} step={area.completo ? 1 : 0.1} value={capa.w} onChange={(e) => cambiarCapa(capa.id, { w: +e.target.value }, false)} /><output>{cm(capa.w)} × {cm(altoDe(capa))} cm</output></label>
      <label className="deslizador"><span>Giro</span><input type="range" onPointerDown={marcar} min="-180" max="180" step="1" value={capa.rot} onChange={(e) => cambiarCapa(capa.id, { rot: Math.abs(e.target.value) < 4 ? 0 : +e.target.value }, false)} /><output>{Math.round(capa.rot)}°</output></label>
      {c && (
        <p className={`calidad ${c.nivel}`}>
          {c.nivel === 'buena' ? <Check size={17} /> : <AlertTriangle size={17} />}
          {c.nivel === 'buena' ? 'Buena calidad a este tamaño' : c.nivel === 'justa' ? 'Calidad aceptable. Más pequeña se verá más nítida.' : `Se verá pixelada. Redúcela a ${cm(Math.max(2, c.maxCm))} cm o sube un archivo más grande.`}
        </p>
      )}
      <div className="herramientas">
        <button onClick={() => cambiarCapa(capa.id, { x: area.ancho / 2 })}><AlignCenterHorizontal size={18} />Centrar</button>
        {capa.tipo === 'imagen' && <button onClick={alternarFondo} disabled={ocupado} aria-pressed={!!capa.srcOriginal}><Eraser size={18} />{capa.srcOriginal ? 'Recuperar fondo' : 'Quitar fondo blanco'}</button>}
        <button onClick={duplicar}><Copy size={18} />Duplicar</button>
        {lados.length > 1 && <button onClick={pasar}><ArrowLeftRight size={18} />{lado === 'frente' ? 'A la espalda' : 'Al frente'}</button>}
        <button className="peligro" onClick={() => borrar(capa.id)}><Trash2 size={18} />Eliminar</button>
      </div>
    </div>
  )
}

// ── Lienzo: arrastrar, escalar y girar con mouse, dedos o teclado ───────────
function Lienzo({ producto, color, diseno, lado, area, capas, sel, setSel, cambiarCapa, poner, refD, cerca, subir, borrar }) {
  useFuentes()
  const caja = useRef()
  const svg = useRef()
  const punteros = useRef(new Map())
  const gesto = useRef(null)
  const [guia, setGuia] = useState(false)
  const [tam, setTam] = useState({ w: 600, h: 620 })
  const [encimaArchivo, setEncimaArchivo] = useState(false)
  useEffect(() => {
    const o = new ResizeObserver(([e]) => setTam({ w: e.contentRect.width || 1, h: e.contentRect.height || 1 }))
    o.observe(caja.current)
    return () => o.disconnect()
  }, [])
  const aw = area.ancho * area.k, ah = area.alto * area.k
  const vista = useMemo(() => (area.completo ? (cerca ? [area.x - 45, area.y - 40, aw + 90, ah + 104] : [0, -20, 600, 670]) : cerca ? [area.x - 34, area.y - 34, aw + 68, ah + 66] : [0, 0, 600, 620]), [cerca, area.completo, area.x, area.y, aw, ah])
  const u = Math.max(vista[2] / tam.w, vista[3] / tam.h) // unidades de dibujo por píxel

  const aCm = (x, y) => {
    const p = new DOMPoint(x, y).matrixTransform(svg.current.getScreenCTM().inverse())
    return { x: (p.x - area.x) / area.k, y: (p.y - area.y) / area.k }
  }
  const actual = (id) => refD.current[lado].find((c) => c.id === id)
  const iniciarPinza = (id) => {
    const [a, b] = [...punteros.current.values()].map((p) => aCm(p.x, p.y))
    gesto.current = { antes: refD.current, ...gesto.current, tipo: 'pinza', id, base: actual(id), dist: Math.hypot(b.x - a.x, b.y - a.y) || 1, ang: Math.atan2(b.y - a.y, b.x - a.x), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }
  }
  const bajar = (e) => {
    if (e.button) return
    e.currentTarget.setPointerCapture(e.pointerId)
    punteros.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (punteros.current.size === 2 && (gesto.current?.id || sel)) return iniciarPinza(gesto.current?.id || sel)
    if (punteros.current.size > 1) return
    const h = e.target.closest('[data-h]')?.dataset.h
    const id = e.target.closest('[data-id]')?.dataset.id
    const antes = refD.current
    const p = aCm(e.clientX, e.clientY)
    if (h) gesto.current = { tipo: h, id: sel, base: actual(sel), p, antes }
    else if (id) { setSel(id); gesto.current = { tipo: 'mover', id, base: actual(id), p, antes } }
    else if (sel && e.pointerType !== 'mouse') gesto.current = { tipo: 'mover', id: sel, base: actual(sel), p, antes, fuera: true }
    else { setSel(null); gesto.current = null }
  }
  const mover = (e) => {
    if (!punteros.current.has(e.pointerId)) return
    punteros.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const g = gesto.current
    if (!g?.base) return
    if (g.tipo === 'pinza') {
      if (punteros.current.size < 2) return
      const [a, b] = [...punteros.current.values()].map((p) => aCm(p.x, p.y))
      let rot = g.base.rot + ((Math.atan2(b.y - a.y, b.x - a.x) - g.ang) * 180) / Math.PI
      rot = ((rot + 540) % 360) - 180
      if (Math.abs(rot) < 5) rot = 0
      g.movido = true
      return cambiarCapa(g.id, { ...g.base, w: (g.base.w * Math.hypot(b.x - a.x, b.y - a.y)) / g.dist, rot, x: g.base.x + (a.x + b.x) / 2 - g.mx, y: g.base.y + (a.y + b.y) / 2 - g.my }, false)
    }
    const p = aCm(e.clientX, e.clientY)
    if (!g.movido && Math.hypot(p.x - g.p.x, p.y - g.p.y) * area.k < 3 * u) return
    g.movido = true
    if (g.tipo === 'mover') {
      let x = g.base.x + p.x - g.p.x
      const y = g.base.y + p.y - g.p.y
      const centro = Math.abs(x - area.ancho / 2) * area.k < 6 * u
      if (centro) x = area.ancho / 2
      setGuia(centro)
      cambiarCapa(g.id, { ...g.base, x, y }, false)
    } else if (g.tipo === 'escalar') {
      const d0 = Math.hypot(g.p.x - g.base.x, g.p.y - g.base.y) || 1
      cambiarCapa(g.id, { ...g.base, w: (g.base.w * Math.hypot(p.x - g.base.x, p.y - g.base.y)) / d0 }, false)
    } else {
      let rot = (Math.atan2(p.y - g.base.y, p.x - g.base.x) * 180) / Math.PI + 90
      rot = ((rot + 540) % 360) - 180
      const iman = Math.round(rot / 45) * 45
      cambiarCapa(g.id, { ...g.base, rot: Math.abs(rot - iman) < 4 ? iman : rot }, false)
    }
  }
  const soltar = (e) => {
    punteros.current.delete(e.pointerId)
    const g = gesto.current
    if (punteros.current.size) return // sigue un dedo apoyado: el gesto termina cuando se levante
    if (g?.movido) { const fin = refD.current; refD.current = g.antes; poner(fin) }
    else if (g?.fuera) setSel(null)
    gesto.current = null
    setGuia(false)
  }
  const tecla = (e) => {
    const c = actual(sel)
    if (!c) return
    const paso = (e.shiftKey ? 2 : 0.5) * (area.completo ? 4 : 1)
    const m = { ArrowLeft: { x: c.x - paso }, ArrowRight: { x: c.x + paso }, ArrowUp: { y: c.y - paso }, ArrowDown: { y: c.y + paso }, '+': { w: c.w * 1.05 }, '-': { w: c.w / 1.05 } }[e.key]
    if (m) { e.preventDefault(); cambiarCapa(sel, m) }
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); borrar(sel) }
    if (e.key === 'Escape') setSel(null)
  }

  const capa = capas.find((c) => c.id === sel)
  const neon = '#F0546C'
  const encima = (
    <g>
      <g pointerEvents="none">
        <rect x={area.x} y={area.y} width={aw} height={ah} fill="none" stroke={neon} strokeWidth={1.5 * u} strokeDasharray={`${6 * u} ${5 * u}`} opacity={capa || !capas.length ? 1 : 0.45} />
        {(capa || !capas.length) && (
          <g stroke={neon} strokeWidth={1.5 * u} fill={neon}>
            <path d={`M${area.x} ${area.y + ah + 13 * u}H${area.x + aw / 2 - 28 * u}M${area.x + aw / 2 + 28 * u} ${area.y + ah + 13 * u}H${area.x + aw}M${area.x} ${area.y + ah + 8 * u}v${10 * u}M${area.x + aw} ${area.y + ah + 8 * u}v${10 * u}`} />
            <text x={area.x + aw / 2} y={area.y + ah + 17.5 * u} fontSize={13 * u} fontWeight="650" stroke="none" textAnchor="middle" fontFamily='"Archivo Variable",sans-serif'>{area.ancho} cm</text>
          </g>
        )}
        {guia && <path d={`M${area.x + aw / 2} ${area.y}v${ah}`} stroke={neon} strokeWidth={1.2 * u} />}
      </g>
      {capas.map((c) => {
        const w = c.w * area.k, h = altoDe(c) * area.k
        const minimo = 34 * u
        return (
          <g key={c.id} transform={`translate(${area.x + c.x * area.k} ${area.y + c.y * area.k}) rotate(${c.rot})`}>
            <rect data-id={c.id} className="agarre" x={-Math.max(w, minimo) / 2} y={-Math.max(h, minimo) / 2} width={Math.max(w, minimo)} height={Math.max(h, minimo)} fill="transparent" />
            {c.id === sel && (
              <g>
                <rect x={-w / 2} y={-h / 2} width={w} height={h} fill="none" stroke="#fff" strokeWidth={3 * u} pointerEvents="none" /><rect x={-w / 2} y={-h / 2} width={w} height={h} fill="none" stroke={neon} strokeWidth={1.6 * u} pointerEvents="none" />
                <path d={`M0 ${-h / 2}v${-24 * u}`} stroke={neon} strokeWidth={1.6 * u} pointerEvents="none" />
                <g data-h="girar" className="giro"><circle cx="0" cy={-h / 2 - 24 * u} r={20 * u} fill="transparent" /><circle cx="0" cy={-h / 2 - 24 * u} r={8 * u} fill="#fff" stroke={neon} strokeWidth={2 * u} /></g>
                <g data-h="escalar" className="escala"><circle cx={w / 2} cy={h / 2} r={20 * u} fill="transparent" /><circle cx={w / 2} cy={h / 2} r={9 * u} fill={neon} stroke="#fff" strokeWidth={2 * u} /></g>
              </g>
            )}
          </g>
        )
      })}
    </g>
  )
  return (
    <div ref={caja} className={`lienzo ${encimaArchivo ? 'soltando' : ''}`} tabIndex={0} aria-label="Área de diseño. Con un elemento elegido, usa las flechas para moverlo y más o menos para cambiar su tamaño." onKeyDown={tecla}
      onDragOver={(e) => { e.preventDefault(); setEncimaArchivo(true) }} onDragLeave={() => setEncimaArchivo(false)}
      onDrop={(e) => { e.preventDefault(); setEncimaArchivo(false); subir(e.dataTransfer.files[0]) }}>
      <Diseno {...{ producto, color, diseno, lado, vista, encima }} svgRef={svg} onPointerDown={bajar} onPointerMove={mover} onPointerUp={soltar} onPointerCancel={soltar} />
    </div>
  )
}
