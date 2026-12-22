import { useEffect, useMemo, useRef, useState } from 'react'
import { ShoppingBag, User, Home, Pencil, PackageSearch, Star } from 'lucide-react'
import { Avisos, ProveedorUI, useAvisos, LogoWhatsapp } from './componentes/ui.jsx'
import Tienda from './vistas/Tienda.jsx'
import Disenador from './vistas/Disenador.jsx'
import Club from './vistas/Club.jsx'
import Seguimiento, { puedeVer } from './vistas/Seguimiento.jsx'
import Panel from './vistas/Panel.jsx'
import Ficha from './componentes/Ficha.jsx'
import Carrito from './componentes/Carrito.jsx'
import Pago from './componentes/Pago.jsx'
import Cuenta from './componentes/Cuenta.jsx'
import { PRODUCTOS, POR_ID, idStock } from './data/productos.js'
import { alCambiarAfuera, totalProducto, useTienda, usuarioActual } from './lib/tienda.js'
import { nombreEtapa } from './lib/calculo.js'
import { cargarFuentes } from './lib/diseno.js'
import { useRuta, ir } from './lib/ruta.js'
import { CAMPANA, MENSAJE_BASE, NEGOCIO } from './config.js'
import { diasCampana, dinero, enlaceWhatsapp } from './lib/util.js'
import logo from './assets/logo.png'
import logoCompleto from './assets/logo-completo.png'

export default function App() {
  const { ruta, parte, q, clave } = useRuta()
  const [avisos, avisar] = useAvisos()
  const [ficha, setFicha] = useState(null)
  const [carrito, setCarrito] = useState(false)
  const [pago, setPago] = useState(false)
  const [cuenta, setCuenta] = useState(null)
  const [resaltados, setResaltados] = useState([])
  const rutaRef = useRef(ruta)
  rutaRef.current = ruta
  useEffect(cargarFuentes, [])
  useEffect(() => { window.scrollTo(0, 0) }, [ruta, parte])

  // Avisos de lo que pasa en otra pestaña (en la versión final: en otro dispositivo)
  useEffect(() => alCambiarAfuera((antes, ahora) => {
    if (rutaRef.current === 'panel') {
      const nuevos = ahora.pedidos.filter((p) => !antes.pedidos.some((x) => x.codigo === p.codigo))
      if (nuevos.length) return avisar(`Nuevo pedido ${nuevos[0].codigo} de ${nuevos[0].cliente.nombre}`)
      const corregido = ahora.pedidos.find((p) => p.corregido && p.etapa === 'revision' && antes.pedidos.find((x) => x.codigo === p.codigo)?.etapa === 'ajuste')
      if (corregido) avisar(`El cliente corrigió el diseño de ${corregido.codigo}`)
      return
    }
    const p = ahora.pedidos.find((x) => puedeVer(ahora, x) && antes.pedidos.find((y) => y.codigo === x.codigo)?.etapa !== x.etapa && antes.pedidos.some((y) => y.codigo === x.codigo))
    if (p) return avisar(p.etapa === 'ajuste' ? `Tu diseño del pedido ${p.codigo} necesita un ajuste` : `Tu pedido ${p.codigo}: ${nombreEtapa(p).toLowerCase()}`, p.etapa === 'ajuste' ? 'error' : 'info')
    const cambiados = PRODUCTOS.filter((x) => antes.precios[x.id] !== ahora.precios[x.id] || JSON.stringify(antes.stock[idStock(x.id)]) !== JSON.stringify(ahora.stock[idStock(x.id)])).map((x) => x.id)
    if (!cambiados.length) return
    setResaltados(cambiados)
    setTimeout(() => setResaltados([]), 1800)
    const c = cambiados[0]
    if (antes.carrito.reduce((t, l) => t + l.cantidad, 0) > ahora.carrito.reduce((t, l) => t + l.cantidad, 0) && ahora.pedidos.length === antes.pedidos.length) avisar('Una talla de tu carrito se agotó. Ajustamos la cantidad', 'error')
    else if (antes.precios[c] !== ahora.precios[c]) avisar(`Nuevo precio de ${POR_ID[c].nombre}: ${dinero(ahora.precios[c])}`, 'info')
    else avisar(totalProducto(ahora, POR_ID[c]) ? `Disponibilidad actualizada: ${POR_ID[c].nombre}` : `Se agotó: ${POR_ID[c].nombre}`, 'info')
  }), [avisar])

  const ui = useMemo(() => ({
    avisar, resaltados,
    abrirFicha: (id, color) => setFicha({ id, color }),
    abrirCarrito: () => setCarrito(true),
    abrirPago: () => setPago(true),
    abrirCuenta: (o) => setCuenta(o),
  }), [avisar, resaltados])

  const Vista = { disena: <Disenador key={clave} q={q} />, club: <Club />, pedido: <Seguimiento codigo={parte} />, panel: <Panel /> }[ruta] || <Tienda />
  return (
    <ProveedorUI value={ui}>
      <a className="saltar" href="#principal" onClick={(e) => { e.preventDefault(); document.getElementById('principal').focus() }}>Ir al contenido</a>
      {ruta !== 'disena' && ruta !== 'panel' && <Franja />}
      <Encabezado ruta={ruta} abrirCarrito={() => setCarrito(true)} abrirCuenta={setCuenta} />
      <main id="principal" tabIndex={-1} className={`vista-${ruta || 'inicio'}`}>{Vista}</main>
      {ruta !== 'disena' && <Pie />}
      {ruta !== 'disena' && ruta !== 'panel' && <BarraMovil ruta={ruta} />}
      {ficha && <Ficha key={ficha.id} id={ficha.id} colorInicial={ficha.color} alCerrar={() => setFicha(null)} />}
      {carrito && <Carrito alCerrar={() => setCarrito(false)} />}
      {pago && <Pago alCerrar={() => setPago(false)} />}
      {cuenta && <Cuenta {...cuenta} alCerrar={() => setCuenta(null)} />}
      <Avisos avisos={avisos} />
    </ProveedorUI>
  )
}

function Franja() {
  const dias = diasCampana()
  return <p className="franja">{dias ? <>{CAMPANA.texto}. <strong>{dias === 1 ? 'Último día' : `Quedan ${dias} días`}</strong></> : MENSAJE_BASE}</p>
}

const ENLACES = [['', 'Inicio', Home], ['disena', 'Diseñar', Pencil], ['pedido', 'Mi pedido', PackageSearch], ['club', 'Club', Star]]
function Encabezado({ ruta, abrirCarrito, abrirCuenta }) {
  const e = useTienda()
  const u = usuarioActual(e)
  const n = e.carrito.reduce((t, l) => t + l.cantidad, 0)
  return (
    <header className="encabezado">
      <div className="contenedor">
        <a href="#/" className="logo" aria-label="Ind Store Ibarra, inicio"><img src={logo} alt="Ind Store" /></a>
        <nav aria-label="Principal">{ENLACES.slice(1).map(([r, t]) => <a key={r} href={`#/${r}`} aria-current={ruta === r ? 'page' : undefined}>{t}</a>)}</nav>
        <div className="grupo">
          {u ? <button className="cuenta-boton" onClick={() => ir('club')} aria-label={`Mi cuenta, ${u.puntos} puntos`}><b>{u.nombre[0].toUpperCase()}</b><span>{u.puntos} puntos</span></button>
            : <button className="cuenta-boton" onClick={() => abrirCuenta({ modo: 'ingreso' })} aria-label="Ingresar"><User size={21} /><span>Ingresar</span></button>}
          <button className="carrito-boton" onClick={abrirCarrito} aria-label={`Carrito, ${n} artículos`}><ShoppingBag size={21} />{n > 0 && <b>{n}</b>}</button>
        </div>
      </div>
    </header>
  )
}
const BarraMovil = ({ ruta }) => <nav className="barra-movil" aria-label="Secciones">{ENLACES.map(([r, t, I]) => <a key={r} href={`#/${r}`} aria-current={ruta === r ? 'page' : undefined}><I size={21} />{t}</a>)}</nav>

function Pie() {
  return (
    <footer className="pie">
      <div className="contenedor">
        <img src={logoCompleto} alt="Ind Store, prendas personalizadas, Ibarra" />
        <div>
          <p>{NEGOCIO.direccion}</p>
          <p><a href={enlaceWhatsapp('Hola, Ind Store. Vi su tienda web y tengo una pregunta.')} target="_blank" rel="noreferrer"><LogoWhatsapp size={17} />{NEGOCIO.whatsappVisible}</a></p>
          <p><a href={NEGOCIO.instagram} target="_blank" rel="noreferrer">Instagram</a></p>
        </div>
        <div><p>Prototipo de demostración. No es la tienda oficial: los pagos son simulados y algunos precios son de ejemplo.</p><p><a href="#/panel">Panel de la tienda</a></p></div>
      </div>
    </footer>
  )
}
