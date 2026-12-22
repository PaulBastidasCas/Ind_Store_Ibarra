import { useState } from 'react'
import { Campo, Ventana, useUI } from './ui.jsx'
import { ingresar, obtener, registrar, usuarioActual } from '../lib/tienda.js'
import { validarContacto } from './Pago.jsx'
import { CLUB } from '../config.js'

export default function Cuenta({ modo: inicial = 'ingreso', reclamar, datos = {}, alCerrar }) {
  const { avisar } = useUI()
  const [modo, setModo] = useState(inicial)
  const [d, setD] = useState({ nombre: '', whatsapp: '', ciudad: '', correo: '', clave: '', ...datos })
  const [acepta, setAcepta] = useState(false)
  const [errores, setErrores] = useState({})
  const [ocupado, setOcupado] = useState(false)
  const registro = modo === 'registro'
  const campo = (k) => ({ value: d[k], onChange: (x) => { setD({ ...d, [k]: x.target.value }); setErrores({ ...errores, [k]: undefined, general: undefined }) }, 'aria-invalid': !!errores[k] })
  const enviar = async (ev) => {
    ev.preventDefault()
    const er = registro ? validarContacto(d) : {}
    if (registro && d.clave.length < 8) er.clave = 'Usa al menos 8 caracteres.'
    if (registro && !acepta) er.acepta = 'Acepta las reglas del Club para crear tu cuenta.'
    if (!registro && (!d.correo.trim() || !d.clave)) er.general = 'Escribe tu correo y tu contraseña.'
    setErrores(er)
    if (Object.keys(er).length) return
    setOcupado(true)
    try {
      if (registro) { await registrar({ ...d, reclamar }); avisar(`Cuenta creada. Ya tienes ${usuarioActual(obtener()).puntos} puntos${reclamar ? ' y tu pedido está en tu historial' : ''}`) }
      else { await ingresar(d); avisar('Ingresaste a tu cuenta') }
      alCerrar()
    } catch (x) { setErrores({ general: x.message }); setOcupado(false) }
  }
  return (
    <Ventana titulo={registro ? 'Crear mi cuenta' : 'Ingresar'} alCerrar={alCerrar} clase="cuenta">
      <form onSubmit={enviar} noValidate className="formulario">
        {registro && <p className="ancho">Entras al {CLUB.nombre} con {CLUB.bienvenida} puntos de bienvenida.</p>}
        {registro && <Campo etiqueta="Nombre y apellido" error={errores.nombre} ancho><input autoComplete="name" {...campo('nombre')} /></Campo>}
        {registro && <Campo etiqueta="WhatsApp" error={errores.whatsapp}><input type="tel" autoComplete="tel" placeholder="09" {...campo('whatsapp')} /></Campo>}
        {registro && <Campo etiqueta="Ciudad (opcional)"><input autoComplete="address-level2" {...campo('ciudad')} /></Campo>}
        <Campo etiqueta="Correo" error={errores.correo} ancho><input type="email" autoComplete="email" {...campo('correo')} /></Campo>
        <Campo etiqueta="Contraseña" error={errores.clave} ayuda={registro ? 'Mínimo 8 caracteres.' : undefined} ancho><input type="password" autoComplete={registro ? 'new-password' : 'current-password'} {...campo('clave')} /></Campo>
        {registro && <label className={`casilla ${errores.acepta ? 'con-error' : ''}`}><input type="checkbox" checked={acepta} onChange={(x) => { setAcepta(x.target.checked); setErrores({ ...errores, acepta: undefined }) }} /><span>Acepto las reglas del Club: los puntos son personales y se cambian solo por las recompensas publicadas.{errores.acepta && <em role="alert"> {errores.acepta}</em>}</span></label>}
        {errores.general && <p className="texto-error ancho" role="alert">{errores.general}</p>}
        <button className="boton principal ancho" disabled={ocupado}>{ocupado ? 'Un momento…' : registro ? 'Crear mi cuenta' : 'Ingresar'}</button>
        <p className="ancho centrado">{registro ? '¿Ya tienes cuenta?' : '¿Aún no tienes cuenta?'} <button type="button" className="enlace" onClick={() => { setModo(registro ? 'ingreso' : 'registro'); setErrores({}) }}>{registro ? 'Ingresar' : 'Crear mi cuenta'}</button></p>
      </form>
    </Ventana>
  )
}
