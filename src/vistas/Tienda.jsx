import { useMemo, useState } from 'react'
import { Search, Pencil, ArrowDown } from 'lucide-react'
import Diseno from '../componentes/Diseno.jsx'
import { BotonWhatsapp, useUI } from '../componentes/ui.jsx'
import { CATEGORIAS, COLORES, POR_ID, PRODUCTOS, disenoDeMuestra, nuevoId } from '../data/productos.js'
import { AREAS, encajar, useFuentes } from '../lib/diseno.js'
import { totalProducto, usuarioActual, useTienda } from '../lib/tienda.js'
import { CLUB, PEDIDOS } from '../config.js'
import { dinero, enlaceWhatsapp, sinTildes } from '../lib/util.js'
import { guardarBorrador } from './Disenador.jsx'
import { ir } from '../lib/ruta.js'

export default function Tienda() {
  return (<><Portada /><Catalogo /><BandaClub /></>)
}

// La portada es una muestra real del diseñador: lo que se escribe aparece en el hoodie.
function Portada() {
  useFuentes()
  const e = useTienda()
  const p = POR_ID.hoodie
  const [texto, setTexto] = useState('')
  const [color, setColor] = useState('crema')
  const tinta = ['crema', 'celeste'].includes(color) ? '#27272A' : '#FFFFFF'
  const area = AREAS.hoodie.frente
  const capa = encajar({ id: 'portada', tipo: 'texto', texto: texto.trim() || 'Tu idea', fuente: 'Pacifico', color: tinta, x: 14.5, y: 11, w: Math.min(26, 9 + (texto.trim().length || 7) * 2), rot: 0 }, area)
  const seguir = (ev) => {
    ev?.preventDefault()
    guardarBorrador({ productoId: 'hoodie', color, frente: texto.trim() ? [{ ...capa, id: nuevoId() }] : [], espalda: [], tallas: {}, nota: '' })
    ir('disena')
  }
  return (
    <section className="portada"><div className="contenedor">
      <div className="portada-texto">
        <h1>Tu idea, en tu hoodie.</h1>
        <p>Sube tu imagen o escribe algo, ubícalo donde quieras y nosotros lo hacemos en Ibarra. Hoodie premium con estampado incluido por <strong>{dinero(e.precios.hoodie)}</strong>.</p>
        <form onSubmit={seguir}>
          <label htmlFor="pruebalo">Pruébalo: escribe algo en el hoodie</label>
          <div className="pruebalo">
            <input id="pruebalo" value={texto} maxLength={18} placeholder="Tu idea" onChange={(x) => setTexto(x.target.value)} autoComplete="off" />
            <button className="boton neon">Diseñar mi hoodie</button>
          </div>
        </form>
        <a className="enlace-claro" href="#/" onClick={(x) => { x.preventDefault(); document.getElementById('catalogo').scrollIntoView({ behavior: 'smooth' }) }}><ArrowDown size={17} />Ver todo el catálogo</a>
      </div>
      <div className="portada-prenda">
        <Diseno producto={p} color={color} lado="frente" diseno={{ frente: [capa] }} />
        <div className="muestras" role="group" aria-label="Color del hoodie">
          {p.colores.map((c) => <button key={c} className="muestra" aria-label={COLORES[c].nombre} title={COLORES[c].nombre} aria-pressed={c === color} style={{ '--c': COLORES[c].hex }} onClick={() => setColor(c)} />)}
        </div>
      </div>
    </div></section>
  )
}

export function Etiqueta({ n, nuevo }) {
  if (!n) return <span className="etiqueta agotado">Agotado</span>
  if (n <= PEDIDOS.pocasUnidades) return <span className="etiqueta pocas">{n === 1 ? 'Queda 1' : `Quedan ${n}`}</span>
  return nuevo ? <span className="etiqueta nuevo">Nuevo</span> : <span className="etiqueta">Disponible</span>
}

function Catalogo() {
  const e = useTienda()
  const { abrirFicha, resaltados } = useUI()
  const [busca, setBusca] = useState('')
  const [cat, setCat] = useState('todo')
  const [orden, setOrden] = useState('destacados')
  const lista = useMemo(() => {
    const b = sinTildes(busca.trim())
    const l = PRODUCTOS.filter((p) => (cat === 'todo' || p.categoria === cat) &&
      (!b || sinTildes([p.nombre, p.categoria, p.tecnica, p.descripcion, ...p.colores.map((c) => COLORES[c].nombre)].join(' ')).includes(b)))
    const v = { menor: (x, y) => e.precios[x.id] - e.precios[y.id], mayor: (x, y) => e.precios[y.id] - e.precios[x.id], destacados: () => 0 }[orden]
    return [...l].sort((x, y) => !totalProducto(e, x) - !totalProducto(e, y) || v(x, y))
  }, [busca, cat, orden, e])
  return (
    <section className="catalogo contenedor" id="catalogo">
      <div className="catalogo-cabeza">
        <h2>Catálogo</h2>
        <label className="buscador"><Search size={18} /><input type="search" value={busca} onChange={(x) => setBusca(x.target.value)} placeholder="Buscar prenda o color" aria-label="Buscar en el catálogo" /></label>
      </div>
      <div className="filtros">
        <div className="chips" role="group" aria-label="Categorías">
          {CATEGORIAS.map((c) => <button key={c.id} aria-pressed={cat === c.id} onClick={() => setCat(c.id)}>{c.nombre}</button>)}
        </div>
        <label className="orden"><span className="oculto">Ordenar por</span>
          <select value={orden} onChange={(x) => setOrden(x.target.value)}><option value="destacados">Destacados</option><option value="menor">Menor precio</option><option value="mayor">Mayor precio</option></select>
        </label>
      </div>
      {lista.length ? (
        <ul className="rejilla">{lista.map((p) => <Tarjeta key={p.id} p={p} e={e} abrir={abrirFicha} resaltado={resaltados.includes(p.id)} />)}</ul>
      ) : (
        <div className="vacio">
          <h3>No encontramos «{busca.trim()}»</h3>
          <p>Pregúntanos y te decimos si lo podemos hacer.</p>
          <BotonWhatsapp href={enlaceWhatsapp(`Hola, Ind Store. Busco "${busca.trim()}" y no lo encontré en la tienda. ¿Lo pueden hacer?`)}>Pedirlo por WhatsApp</BotonWhatsapp>
        </div>
      )}
    </section>
  )
}

function Tarjeta({ p, e, abrir, resaltado }) {
  const inicial = p.muestra?.color || p.colores[0]
  const [color, setColor] = useState(inicial)
  const diseno = useMemo(() => p.muestra && disenoDeMuestra(p, color), [p, color])
  const n = totalProducto(e, p)
  const deUna = p.personalizable && !p.listo
  return (
    <li className={`tarjeta ${n ? '' : 'sin-stock'} ${resaltado ? 'resaltada' : ''}`}>
      <button className="tarjeta-foto" onClick={() => abrir(p.id, color)} aria-label={`Ver ${p.nombre}`}>
        <Diseno producto={p} color={color} lado={p.muestra?.lado || 'frente'} diseno={diseno} />
        <Etiqueta n={n} nuevo={p.nuevo} />
      </button>
      <div className="tarjeta-datos">
        <h3><button onClick={() => abrir(p.id, color)}>{p.nombre}</button></h3>
        <div className="muestras mini" role="group" aria-label={`Colores de ${p.nombre}`}>
          {p.colores.map((c) => <button key={c} className="muestra" aria-label={COLORES[c].nombre} title={COLORES[c].nombre} aria-pressed={c === color} style={{ '--c': COLORES[c].hex, '--c2': COLORES[c].hex2 || COLORES[c].hex }} onClick={() => setColor(c)} />)}
        </div>
        <div className="tarjeta-pie">
          <strong className="precio">{dinero(e.precios[p.id])}</strong>
          {!n ? <button className="boton suave" onClick={() => abrir(p.id, color)}>Ver</button>
            : deUna ? <button className="boton principal" onClick={() => ir(`disena?p=${p.id}`)}><Pencil size={16} />Diseñar</button>
              : <button className="boton suave" onClick={() => abrir(p.id, color)}>Elegir talla</button>}
        </div>
      </div>
    </li>
  )
}

function BandaClub() {
  const e = useTienda()
  const { abrirCuenta } = useUI()
  if (usuarioActual(e)) return null
  return (
    <section className="banda-club contenedor">
      <div>
        <h2>Cada compra te acerca a la siguiente</h2>
        <p>Con el {CLUB.nombre} ganas {CLUB.puntosPorDolar} punto por cada dólar y los cambias por envíos, cupones o un hoodie. Empiezas con {CLUB.bienvenida} puntos.</p>
      </div>
      <div className="grupo"><button className="boton neon" onClick={() => abrirCuenta({ modo: 'registro' })}>Crear mi cuenta</button><a className="boton fantasma" href="#/club">Cómo funciona</a></div>
    </section>
  )
}
