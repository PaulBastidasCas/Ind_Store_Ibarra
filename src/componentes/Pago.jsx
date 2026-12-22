import { useEffect, useRef, useState } from 'react'
import { CreditCard, Landmark, Store, Truck, CheckCircle2, Paperclip, Loader2, Lock } from 'lucide-react'
import { BotonWhatsapp, Campo, Ventana, useUI } from './ui.jsx'
import { Desglose, Miniatura } from './Carrito.jsx'
import { PROVINCIAS } from '../data/provincias.js'
import { conPrecio, crearPedido, resumenCarrito, usuarioActual, useTienda } from '../lib/tienda.js'
import { procesarArchivo } from '../lib/imagenes.js'
import { NEGOCIO, PEDIDOS, CLUB } from '../config.js'
import { dinero, enlaceWhatsapp, soloDigitos } from '../lib/util.js'
import { permitirVer } from '../vistas/Seguimiento.jsx'
import { ir } from '../lib/ruta.js'

const PASOS = ['Entrega', 'Pago', 'Listo']
export const validarContacto = (d) => ({
  ...(d.nombre.trim().length < 3 && { nombre: 'Escribe tu nombre y apellido.' }),
  ...(!/^\S+@\S+\.\S{2,}$/.test(d.correo.trim()) && { correo: 'Escribe un correo válido, por ejemplo ana@correo.com.' }),
  ...(!/^(09\d{8}|5939\d{8})$/.test(soloDigitos(d.whatsapp)) && { whatsapp: 'Escribe un celular de 10 dígitos que empiece en 09.' }),
})

export default function Pago({ alCerrar }) {
  const e = useTienda()
  const u = usuarioActual(e)
  const { avisar, abrirCuenta, abrirCarrito } = useUI()
  const [paso, setPaso] = useState(0)
  const [d, setD] = useState({ nombre: u?.nombre || '', correo: u?.correo || '', whatsapp: u?.whatsapp || '', tipo: 'envio', provincia: 'Imbabura', ciudad: u?.ciudad || '', direccion: '', referencia: '' })
  const [errores, setErrores] = useState({})
  const [metodo, setMetodo] = useState('tarjeta')
  const [pagarTodo, setPagarTodo] = useState(false)
  const [acepta, setAcepta] = useState(false)
  const [comprobante, setComprobante] = useState(null)
  const [pasarela, setPasarela] = useState(null)
  const [codigo, setCodigo] = useState(null)
  const cuerpo = useRef()
  const lineas = conPrecio(e)
  const personalizado = lineas.some((l) => l.personalizado)
  const r = resumenCarrito(e, { entrega: d.tipo, pagarTodo })
  const parcial = resumenCarrito(e, { entrega: d.tipo })
  const pedido = codigo && e.pedidos.find((p) => p.codigo === codigo)
  useEffect(() => { cuerpo.current?.closest('.ventana-cuerpo')?.scrollTo(0, 0) }, [paso])
  const campo = (k) => ({ value: d[k], onChange: (x) => { setD({ ...d, [k]: x.target.value }); setErrores({ ...errores, [k]: undefined }) }, 'aria-invalid': !!errores[k] })

  const aPago = (ev) => {
    ev.preventDefault()
    const er = validarContacto(d)
    if (d.tipo === 'envio') {
      if (!d.ciudad.trim()) er.ciudad = 'Escribe la ciudad.'
      if (d.direccion.trim().length < 6) er.direccion = 'Escribe la calle, el número y una intersección.'
    }
    setErrores(er)
    if (Object.keys(er).length) return setTimeout(() => cuerpo.current?.querySelector('[aria-invalid=true]')?.focus())
    setPaso(1)
  }
  const confirmar = () => {
    const res = crearPedido({
      cliente: { nombre: d.nombre.trim(), correo: d.correo.trim().toLowerCase(), whatsapp: d.whatsapp.trim() },
      entrega: d.tipo === 'envio' ? { tipo: 'envio', provincia: d.provincia, ciudad: d.ciudad.trim(), direccion: d.direccion.trim(), referencia: d.referencia.trim() } : { tipo: 'retiro' },
      metodo, pagarTodo, comprobante: comprobante?.id,
    })
    setPasarela(null)
    if (res.error) { avisar(res.error, 'error'); alCerrar(); return abrirCarrito() }
    permitirVer(res.codigo)
    setCodigo(res.codigo)
    setPaso(2)
  }
  const pagar = () => {
    if (personalizado && !acepta) { setErrores({ acepta: true }); return document.getElementById('acepta')?.focus() }
    metodo === 'tarjeta' && r.hoy > 0 ? setPasarela('abierta') : confirmar()
  }
  const subirComprobante = async (f) => {
    if (!f) return
    try { setComprobante(await procesarArchivo(f)) } catch (x) { avisar(x.message, 'error') }
  }
  const verPedido = () => { alCerrar(); ir('pedido/' + codigo) }

  if (!lineas.length && !codigo) return <Ventana titulo="Finalizar compra" alCerrar={alCerrar} clase="pago"><div className="vacio"><h3>Tu carrito quedó vacío</h3><p>Agrega un producto para continuar.</p><button className="boton principal" onClick={alCerrar}>Volver a la tienda</button></div></Ventana>
  return (
    <Ventana titulo={paso === 2 ? 'Pedido recibido' : 'Finalizar compra'} alCerrar={alCerrar} clase="pago">
      <div ref={cuerpo}>
        <ol className="pasos">{PASOS.map((p, i) => <li key={p} className={i < paso ? 'hecho' : i === paso ? 'actual' : ''} aria-current={i === paso ? 'step' : undefined}>{p}</li>)}</ol>

        {paso === 0 && (
          <form onSubmit={aPago} noValidate className="formulario">
            <Campo etiqueta="Nombre y apellido" error={errores.nombre} ancho><input autoComplete="name" {...campo('nombre')} /></Campo>
            <Campo etiqueta="Correo" error={errores.correo}><input type="email" autoComplete="email" {...campo('correo')} /></Campo>
            <Campo etiqueta="WhatsApp" error={errores.whatsapp}><input type="tel" inputMode="tel" autoComplete="tel" placeholder="09" {...campo('whatsapp')} /></Campo>
            <fieldset className="tarjetas-opcion">
              <legend>¿Cómo lo recibes?</legend>
              <Opcion nombre="tipo" marcado={d.tipo === 'envio'} elegir={() => setD({ ...d, tipo: 'envio' })} icono={<Truck />} titulo="Envío a domicilio" detalle={resumenCarrito(e).envio ? `${dinero(resumenCarrito(e).envio)} a todo el país` : 'Gratis en este pedido'} />
              <Opcion nombre="tipo" marcado={d.tipo === 'retiro'} elegir={() => setD({ ...d, tipo: 'retiro' })} icono={<Store />} titulo="Retiro en el local" detalle={`Gratis. ${NEGOCIO.direccion}`} />
            </fieldset>
            {d.tipo === 'envio' && (
              <>
                <Campo etiqueta="Provincia"><select {...campo('provincia')}>{PROVINCIAS.map((p) => <option key={p}>{p}</option>)}</select></Campo>
                <Campo etiqueta="Ciudad" error={errores.ciudad}><input autoComplete="address-level2" {...campo('ciudad')} /></Campo>
                <Campo etiqueta="Dirección" error={errores.direccion} ancho><input autoComplete="street-address" {...campo('direccion')} /></Campo>
                <Campo etiqueta="Referencia (opcional)" ancho><input {...campo('referencia')} placeholder="Ej.: casa blanca, frente al parque" /></Campo>
              </>
            )}
            <button className="boton principal ancho">Continuar al pago</button>
          </form>
        )}

        {paso === 1 && !pasarela && (
          <div className="formulario">
            {parcial.saldo > 0 && (
              <fieldset className="tarjetas-opcion">
                <legend>¿Cuánto pagas hoy?</legend>
                <Opcion nombre="cuanto" marcado={!pagarTodo} elegir={() => setPagarTodo(false)} titulo={`Abono: ${dinero(parcial.hoy)}`} detalle={`El saldo de ${dinero(parcial.saldo)} se paga ${d.tipo === 'envio' ? 'antes del envío' : 'al retirar'}`} />
                <Opcion nombre="cuanto" marcado={pagarTodo} elegir={() => setPagarTodo(true)} titulo={`Todo: ${dinero(parcial.total)}`} detalle="No queda ningún saldo pendiente" />
              </fieldset>
            )}
            <fieldset className="tarjetas-opcion">
              <legend>¿Con qué pagas?</legend>
              <Opcion nombre="metodo" marcado={metodo === 'tarjeta'} elegir={() => setMetodo('tarjeta')} icono={<CreditCard />} titulo="Tarjeta" detalle="Crédito o débito. Se confirma al instante" />
              <Opcion nombre="metodo" marcado={metodo === 'transferencia'} elegir={() => setMetodo('transferencia')} icono={<Landmark />} titulo="Transferencia" detalle="Adjuntas el comprobante y lo confirmamos" />
            </fieldset>
            {metodo === 'transferencia' && (
              <div className="nota ancho">
                <p>Aquí aparecerán los datos de la cuenta de {NEGOCIO.nombre} en la versión final.</p>
                <label className="boton contorno"><Paperclip size={17} />{comprobante ? 'Cambiar comprobante' : 'Adjuntar comprobante'}<input type="file" accept="image/png,image/jpeg,image/webp" className="oculto" onChange={(x) => subirComprobante(x.target.files[0])} /></label>
                <p className="tenue">{comprobante ? `Listo: ${comprobante.nombre}` : 'También puedes enviarlo después por WhatsApp.'}</p>
              </div>
            )}
            <ul className="lineas resumen">{lineas.map((l) => <li key={l.lid}><Miniatura linea={l} /><div className="linea-datos"><strong>{l.cantidad} × talla {l.talla}</strong></div><strong className="precio">{dinero(l.precio * l.cantidad)}</strong></li>)}</ul>
            <Desglose r={r} pagarTodo={pagarTodo} />
            {personalizado && (
              <label className={`casilla ${errores.acepta ? 'con-error' : ''}`}><input id="acepta" type="checkbox" checked={acepta} onChange={(x) => { setAcepta(x.target.checked); setErrores({}) }} /><span>Revisé mi diseño, los colores y las tallas, y tengo permiso para usar las imágenes que subí.{errores.acepta && <em role="alert"> Marca esta casilla para continuar.</em>}</span></label>
            )}
            <div className="acciones"><button className="boton contorno" onClick={() => setPaso(0)}>Volver</button><button className="boton principal" onClick={pagar}>{metodo === 'tarjeta' ? `Pagar ${dinero(r.hoy)}` : 'Enviar pedido'}</button></div>
          </div>
        )}

        {pasarela && <Pasarela estado={pasarela} setEstado={setPasarela} monto={r.hoy} aprobar={confirmar} volver={() => setPasarela(null)} />}

        {paso === 2 && pedido && (
          <div className="listo">
            <CheckCircle2 size={48} strokeWidth={1.6} />
            <h3>{pedido.pagoConfirmado ? `Gracias, ${pedido.cliente.nombre.split(' ')[0]}. Tu pago está confirmado.` : `Gracias, ${pedido.cliente.nombre.split(' ')[0]}. Recibimos tu pedido.`}</h3>
            <p className="codigo">{pedido.codigo}</p>
            <p>{!pedido.pagoConfirmado ? (pedido.comprobante ? 'Revisaremos tu comprobante y te avisaremos cuando esté confirmado.' : 'Envíanos el comprobante para confirmar tu pedido.') : pedido.personalizado ? `Ahora revisamos tu diseño. Cuando lo aprobemos, lo producimos en ${PEDIDOS.diasProduccion}.` : 'Ya estamos preparando tu pedido.'}</p>
            {pedido.montos.saldo > 0 && <p>Queda un saldo de <strong>{dinero(pedido.montos.saldo)}</strong>, que se paga {pedido.entrega.tipo === 'envio' ? 'antes del envío' : 'al retirar'}.</p>}
            {pedido.usuarioId ? (pedido.puntosGanados > 0 && <p className="nota club">Sumaste {pedido.puntosGanados} puntos en el Club.</p>) : (
              <div className="nota club"><p>{pedido.pagoConfirmado ? <>Esta compra vale <strong>{pedido.montos.puntosHoy} puntos</strong>, y te regalamos {CLUB.bienvenida} más al crear tu cuenta.</> : <>Crea tu cuenta y recibe {CLUB.bienvenida} puntos ahora. Los de esta compra se suman al confirmar el pago.</>}</p><button className="boton neon" onClick={() => abrirCuenta({ modo: 'registro', reclamar: pedido.codigo, datos: { ...pedido.cliente, ciudad: pedido.entrega.ciudad || '' } })}>Reclamar mis puntos</button></div>
            )}
            <div className="acciones"><BotonWhatsapp href={enlaceWhatsapp(`Hola, Ind Store. Soy ${pedido.cliente.nombre} y acabo de hacer el pedido ${pedido.codigo}.${pedido.pagoConfirmado ? '' : ' Les envío el comprobante.'}`)}>{pedido.pagoConfirmado || pedido.comprobante ? 'Escribir por WhatsApp' : 'Enviar comprobante'}</BotonWhatsapp><button className="boton principal" onClick={verPedido}>Seguir mi pedido</button></div>
          </div>
        )}
      </div>
    </Ventana>
  )
}

function Opcion({ nombre, marcado, elegir, icono, titulo, detalle }) {
  return <label className="opcion"><input type="radio" name={nombre} checked={marcado} onChange={elegir} />{icono}<span><strong>{titulo}</strong><small>{detalle}</small></span></label>
}

function Pasarela({ estado, setEstado, monto, aprobar, volver }) {
  useEffect(() => {
    if (estado !== 'procesando') return
    const t = setTimeout(aprobar, 1100)
    return () => clearTimeout(t)
  }, [estado]) // eslint-disable-line
  return (
    <div className="pasarela">
      <p className="tenue"><Lock size={16} />Pago con tarjeta, modo demostración</p>
      <p className="monto">{dinero(monto)}</p>
      {estado === 'procesando' ? <p className="cargando"><Loader2 className="gira" size={20} />Procesando el pago…</p>
        : estado === 'rechazado' ? <><p className="texto-error" role="alert">El banco rechazó el pago. No se cobró nada y tu carrito sigue igual.</p><div className="acciones"><button className="boton contorno" onClick={volver}>Cambiar forma de pago</button><button className="boton principal" onClick={() => setEstado('abierta')}>Intentar de nuevo</button></div></>
          : <><p>No se cobra nada ni se piden datos de tarjeta. Elige qué quieres probar:</p><div className="acciones"><button className="boton contorno" onClick={() => setEstado('rechazado')}>Simular rechazo</button><button className="boton principal" onClick={() => setEstado('procesando')}>Simular pago aprobado</button></div><button className="enlace" onClick={volver}>Volver</button></>}
    </div>
  )
}
