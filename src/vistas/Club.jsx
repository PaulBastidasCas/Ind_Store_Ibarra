import { Ticket, LogOut, Gift } from 'lucide-react'
import { useUI } from '../componentes/ui.jsx'
import { canjear, salir, useTienda, usuarioActual } from '../lib/tienda.js'
import { nivelDe, nombreEtapa, siguienteNivel } from '../lib/calculo.js'
import { CLUB } from '../config.js'
import { dinero, fecha, plural } from '../lib/util.js'
import logo from '../assets/logo.png'

const factor = (f) => `×${String(f).replace('.', ',')}`
function Tarjeta({ u }) {
  const n = nivelDe(u?.acumulado || 0)
  return (
    <div className="socio">
      <img src={logo} alt="Ind Store" />
      <div><span>{u ? u.nombre : 'Tu nombre aquí'}</span><strong>{u ? `Nivel ${n.nombre}` : CLUB.nombre}</strong></div>
      <p><b>{u ? u.puntos : CLUB.bienvenida}</b> {u ? 'puntos disponibles' : 'puntos al crear tu cuenta'}</p>
    </div>
  )
}

export default function Club() {
  const e = useTienda()
  const u = usuarioActual(e)
  const { avisar, abrirCuenta, abrirCarrito } = useUI()
  const nivel = nivelDe(u?.acumulado || 0)
  const sig = siguienteNivel(u?.acumulado || 0)
  const pedidos = u ? e.pedidos.filter((p) => p.usuarioId === u.id) : []
  const cupones = u?.cupones.filter((c) => !c.usado) || []
  const cambiar = (r) => { const c = canjear(r); avisar(c ? `Listo: tu cupón ${c} ya se puede usar en el carrito` : 'No tienes puntos suficientes', c ? 'ok' : 'error') }
  return (
    <div className="contenedor club-pagina">
      <section className="club-cabeza">
        <div>
          <h1>{u ? `Hola, ${u.nombre.split(' ')[0]}` : 'Compra, suma y cámbialo por más prendas'}</h1>
          {u ? (
            <>
              {sig ? (
                <>
                  <p>Te faltan <strong>{sig.desde - u.acumulado} puntos</strong> para el nivel {sig.nombre}, donde cada compra suma {factor(sig.factor)}.</p>
                  <div className="barra" role="progressbar" aria-label={`Avance al nivel ${sig.nombre}`} aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.round(((u.acumulado - nivel.desde) / (sig.desde - nivel.desde)) * 100)}><i style={{ width: `${((u.acumulado - nivel.desde) / (sig.desde - nivel.desde)) * 100}%` }} /></div>
                </>
              ) : <p>Estás en el nivel más alto: cada compra suma {factor(nivel.factor)}.</p>}
              <button className="enlace" onClick={() => { salir(); avisar('Cerraste tu sesión', 'info') }}><LogOut size={16} />Cerrar sesión</button>
            </>
          ) : (
            <>
              <ol className="tres-pasos">
                <li><strong>Crea tu cuenta</strong> y recibe {CLUB.bienvenida} puntos.</li>
                <li><strong>Compra</strong> y gana {CLUB.puntosPorDolar} punto por cada dólar pagado en productos.</li>
                <li><strong>Cambia tus puntos</strong> por envíos, cupones o un hoodie.</li>
              </ol>
              <div className="grupo"><button className="boton principal" onClick={() => abrirCuenta({ modo: 'registro' })}>Crear mi cuenta</button><button className="boton contorno" onClick={() => abrirCuenta({ modo: 'ingreso' })}>Ya tengo cuenta</button></div>
            </>
          )}
        </div>
        <Tarjeta u={u} />
      </section>

      <section>
        <h2>Recompensas</h2>
        <ul className="recompensas">
          {CLUB.recompensas.map((r) => {
            const falta = u ? r.puntos - u.puntos : 0
            return (
              <li key={r.id}><Gift size={22} strokeWidth={1.7} /><div><strong>{r.nombre}</strong><span className="tenue">{r.puntos} puntos</span></div>
                {u ? <button className="boton suave" disabled={falta > 0} onClick={() => cambiar(r)}>{falta > 0 ? `Te faltan ${falta}` : 'Canjear'}</button> : null}
              </li>
            )
          })}
        </ul>
      </section>

      {u ? (
        <>
          {cupones.length > 0 && <section><h2>Mis cupones</h2><ul className="cupones">{cupones.map((c) => <li key={c.codigo}><Ticket size={20} /><strong>{c.nombre}</strong><code>{c.codigo}</code><button className="enlace" onClick={abrirCarrito}>Usar en el carrito</button></li>)}</ul></section>}
          <section>
            <h2>Mis pedidos</h2>
            {pedidos.length ? (
              <ul className="filas">{pedidos.map((p) => <li key={p.codigo}><a href={`#/pedido/${p.codigo}`}><strong>{p.codigo}</strong></a><span>{fecha(p.fecha)}</span><span>{plural(p.montos.unidades, 'artículo', 'artículos')}</span><span className={`estado ${p.etapa}`}>{nombreEtapa(p)}</span><strong>{dinero(p.montos.total)}</strong><span className="tenue">{p.puntosGanados} puntos</span></li>)}</ul>
            ) : <p className="tenue">Todavía no tienes pedidos. <a href="#/disena">Diseña tu primer hoodie</a>.</p>}
          </section>
          <section><h2>Movimientos de puntos</h2><ul className="filas movimientos">{u.movimientos.map((m) => <li key={m.id}><span>{m.concepto}</span><span className="tenue">{fecha(m.fecha)}</span><strong className={m.puntos > 0 ? 'mas' : ''}>{m.puntos > 0 ? '+' : '−'}{Math.abs(m.puntos)}</strong></li>)}</ul></section>
        </>
      ) : (
        <section>
          <h2>Niveles</h2>
          <ul className="niveles">{CLUB.niveles.map((n) => <li key={n.id}><strong>{n.nombre}</strong><span>{n.desde ? `Desde ${n.desde} puntos acumulados` : 'Desde el registro'}</span><b>{n.factor === 1 ? 'Puntos normales' : `Cada compra suma ${factor(n.factor)}`}</b></li>)}</ul>
        </section>
      )}
    </div>
  )
}
