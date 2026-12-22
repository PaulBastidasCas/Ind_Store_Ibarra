// Estado compartido de la tienda. Se guarda en este navegador y se sincroniza entre pestañas.
// En la versión final estas mismas acciones pasan a una base de datos en la nube.
import { useSyncExternalStore } from 'react'
import { CON_STOCK, PRODUCTOS, POR_ID, idStock, nuevoId } from '../data/productos.js'
import { CLUB } from '../config.js'
import { calcular, nivelDe, siguienteEtapa, cobraSaldoAlPasarA, nombreEtapa } from './calculo.js'
import { nuevaSal, cifrar } from './seguridad.js'
import { borrarImagenes } from './imagenes.js'
import { soloDigitos } from './util.js'

const CLAVE = 'indstore-prototipo-v1'

const inicial = () => ({
  precios: Object.fromEntries(PRODUCTOS.map((p) => [p.id, p.precio])),
  stock: Object.fromEntries(CON_STOCK.map((p) => [p.id, { ...p.stock }])),
  carrito: [],
  cuponSel: null,
  usuarios: [],
  sesion: null,
  pedidos: [],
})

const leer = () => {
  try {
    const t = localStorage.getItem(CLAVE)
    return t ? { ...inicial(), ...JSON.parse(t) } : null
  } catch { return null }
}
let estado = leer() || inicial()
const oyentes = new Set()
const externos = new Set() // avisos de cambios hechos en otra pestaña
const avisar = () => oyentes.forEach((f) => f())

function cambiar(f) {
  const base = leer() || estado
  estado = ajustarCarrito(f(base))
  try { localStorage.setItem(CLAVE, JSON.stringify(estado)) } catch { /* sin almacenamiento: sigue en memoria */ }
  avisar()
  return estado
}
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key !== CLAVE && e.key !== null) return
    const antes = estado
    estado = leer() || inicial()
    avisar()
    externos.forEach((f) => f(antes, estado))
  })
}
export const obtener = () => estado
export const useTienda = () => useSyncExternalStore((f) => (oyentes.add(f), () => oyentes.delete(f)), obtener)
export const alCambiarAfuera = (f) => (externos.add(f), () => externos.delete(f))

// ── Existencias ─────────────────────────────────────────────────────────────
export const existencias = (e, productoId, color, talla) => e.stock[idStock(productoId)]?.[`${color}|${talla}`] ?? 0
export const totalProducto = (e, p) =>
  p.colores.reduce((t, c) => t + p.tallas.reduce((s, ta) => s + existencias(e, p.id, c, ta), 0), 0)
export const enCarrito = (e, productoId, color, talla, menos) =>
  e.carrito.filter((l) => idStock(l.productoId) === idStock(productoId) && l.color === color && l.talla === talla && l.lid !== menos && l.grupo !== menos)
    .reduce((t, l) => t + l.cantidad, 0)

function ajustarCarrito(e) {
  const usado = {}
  const carrito = e.carrito.flatMap((l) => {
    const k = `${idStock(l.productoId)}|${l.color}|${l.talla}`
    const libre = existencias(e, l.productoId, l.color, l.talla) - (usado[k] || 0)
    const cantidad = Math.min(l.cantidad, Math.max(0, libre))
    usado[k] = (usado[k] || 0) + cantidad
    return cantidad ? [cantidad === l.cantidad ? l : { ...l, cantidad }] : []
  })
  return { ...e, carrito }
}
const moverStock = (stock, lineas, signo) => {
  const s = structuredClone(stock)
  for (const l of lineas) {
    const id = idStock(l.productoId), k = `${l.color}|${l.talla}`
    if (s[id]) s[id][k] = Math.max(0, (s[id][k] || 0) + signo * l.cantidad)
  }
  return s
}
export const ajustarStock = (id, clave, valor) =>
  cambiar((e) => ({ ...e, stock: { ...e.stock, [id]: { ...e.stock[id], [clave]: Math.max(0, Math.min(999, Math.round(valor) || 0)) } } }))
export const cambiarPrecio = (id, valor) =>
  cambiar((e) => ({ ...e, precios: { ...e.precios, [id]: Math.max(0.5, Math.min(999, Math.round(valor * 100) / 100 || 0.5)) } }))

// ── Carrito ─────────────────────────────────────────────────────────────────
// Un diseño con varias tallas se guarda como varias líneas con el mismo `grupo`.
export const agregarDiseno = ({ productoId, color, tallas, diseno, nota, grupo }) =>
  cambiar((e) => {
    const g = grupo || nuevoId('d')
    const nuevas = Object.entries(tallas).filter(([, n]) => n > 0)
      .map(([talla, cantidad]) => ({ lid: nuevoId('l'), grupo: g, productoId, color, talla, cantidad, diseno, nota }))
    const i = e.carrito.findIndex((l) => l.grupo === g)
    const resto = e.carrito.filter((l) => l.grupo !== g)
    const pos = i < 0 ? resto.length : Math.min(i, resto.length)
    return { ...e, carrito: [...resto.slice(0, pos), ...nuevas, ...resto.slice(pos)] }
  })
export const agregarProducto = ({ productoId, color, talla, cantidad }) =>
  cambiar((e) => {
    const ya = e.carrito.find((l) => l.productoId === productoId && l.color === color && l.talla === talla && !l.diseno)
    return {
      ...e,
      carrito: ya
        ? e.carrito.map((l) => (l === ya ? { ...l, cantidad: l.cantidad + cantidad } : l))
        : [...e.carrito, { lid: nuevoId('l'), productoId, color, talla, cantidad }],
    }
  })
export const cambiarCantidad = (lid, cantidad) =>
  cambiar((e) => ({ ...e, carrito: cantidad < 1 ? e.carrito.filter((l) => l.lid !== lid) : e.carrito.map((l) => (l.lid === lid ? { ...l, cantidad } : l)) }))
export const elegirCupon = (codigo) => cambiar((e) => ({ ...e, cuponSel: codigo || null }))

export const conPrecio = (e, lineas = e.carrito) =>
  lineas.map((l) => ({ ...l, precio: e.precios[l.productoId], personalizado: !!l.diseno }))
export const usuarioActual = (e) => e.usuarios.find((u) => u.id === e.sesion) || null
export const cuponActual = (e) => usuarioActual(e)?.cupones.find((c) => c.codigo === e.cuponSel && !c.usado) || null
export const resumenCarrito = (e, opciones = {}) => {
  const u = usuarioActual(e)
  return calcular({ lineas: conPrecio(e), cupon: cuponActual(e), factor: u ? nivelDe(u.acumulado).factor : 1, ...opciones })
}

// ── Cuentas y Club ──────────────────────────────────────────────────────────
const letras = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const codigo = (n) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (x) => letras[x % letras.length]).join('')
const sumar = (u, puntos, concepto) => ({
  ...u,
  puntos: u.puntos + puntos,
  acumulado: u.acumulado + Math.max(0, puntos),
  movimientos: [{ id: nuevoId('m'), fecha: Date.now(), puntos, concepto }, ...u.movimientos],
})
const conUsuario = (e, id, f) => ({ ...e, usuarios: e.usuarios.map((u) => (u.id === id ? f(u) : u)) })

export async function registrar({ nombre, whatsapp, ciudad, correo, clave, reclamar }) {
  const c = correo.trim().toLowerCase()
  if (obtener().usuarios.some((u) => u.correo === c)) throw new Error('Ese correo ya tiene una cuenta. Ingresa con tu contraseña.')
  const sal = nuevaSal()
  const hash = await cifrar(clave, sal)
  cambiar((e) => {
    let u = { id: nuevoId('u'), nombre: nombre.trim(), whatsapp: whatsapp.trim(), ciudad: ciudad?.trim() || '', correo: c, sal, hash, puntos: 0, acumulado: 0, movimientos: [], cupones: [], desde: Date.now() }
    u = sumar(u, CLUB.bienvenida, 'Bono de bienvenida')
    const p = reclamar && e.pedidos.find((x) => x.codigo === reclamar && !x.usuarioId)
    let pedidos = e.pedidos
    if (p) {
      const pts = (p.pagoConfirmado ? p.montos.puntosHoy : 0) + (p.saldoPagado ? p.montos.puntosSaldo : 0)
      if (pts) u = sumar(u, pts, `Compra ${p.codigo}`)
      pedidos = pedidos.map((x) => (x === p ? { ...x, usuarioId: u.id, puntosGanados: pts } : x))
    }
    return { ...e, pedidos, usuarios: [...e.usuarios, u], sesion: u.id }
  })
}
export async function ingresar({ correo, clave }) {
  const u = obtener().usuarios.find((x) => x.correo === correo.trim().toLowerCase())
  if (!u || (await cifrar(clave, u.sal)) !== u.hash) throw new Error('El correo o la contraseña no coinciden.')
  cambiar((e) => ({ ...e, sesion: u.id }))
}
export const salir = () => cambiar((e) => ({ ...e, sesion: null, cuponSel: null }))
export function canjear(recompensa) {
  const cod = 'CLUB-' + codigo(5)
  let ok = false
  cambiar((e) => {
    const u = usuarioActual(e)
    if (!u || u.puntos < recompensa.puntos) return e
    ok = true
    return conUsuario(e, u.id, (x) => ({
      ...sumar(x, -recompensa.puntos, `Canje: ${recompensa.nombre}`),
      cupones: [{ codigo: cod, nombre: recompensa.nombre, tipo: recompensa.tipo, valor: recompensa.valor || 0, usado: false, fecha: Date.now() }, ...x.cupones],
    }))
  })
  return ok ? cod : null
}

// ── Pedidos ─────────────────────────────────────────────────────────────────
const paso = (p, etapa, extra = {}) => ({ ...p, ...extra, etapa, historial: [...p.historial, { etapa, fecha: Date.now() }] })
function acreditar(e, p, puntos, concepto) {
  if (!p.usuarioId || !puntos) return e
  const e2 = conUsuario(e, p.usuarioId, (u) => sumar(u, puntos, concepto))
  return { ...e2, pedidos: e2.pedidos.map((x) => (x.codigo === p.codigo ? { ...x, puntosGanados: x.puntosGanados + puntos } : x)) }
}

export function crearPedido({ cliente, entrega, metodo, pagarTodo, comprobante }) {
  let res = { error: 'El carrito está vacío.' }
  // Última revisión de existencias, con los datos más recientes de todas las pestañas.
  const fresco = leer() || estado
  const pedidas = fresco.carrito.reduce((t, l) => t + l.cantidad, 0)
  const revisado = ajustarCarrito(fresco)
  if (revisado.carrito.reduce((t, l) => t + l.cantidad, 0) !== pedidas) {
    cambiar(() => revisado)
    return { error: 'Alguna talla se agotó mientras comprabas. Ajustamos tu carrito: revísalo y vuelve a intentar.' }
  }
  cambiar((e) => {
    if (!e.carrito.length) return e
    const lineas = conPrecio(e).map((l) => ({ ...l, nombre: POR_ID[l.productoId].nombre }))
    const montos = resumenCarrito(e, { entrega: entrega.tipo, pagarTodo })
    const cupon = cuponActual(e)
    const personalizado = lineas.some((l) => l.diseno)
    const pagado = metodo === 'tarjeta'
    let p = {
      codigo: 'IND-' + codigo(5), fecha: Date.now(), cliente, entrega, metodo, lineas, montos, personalizado, comprobante: comprobante || null,
      cupon: cupon?.codigo || null, usuarioId: e.sesion, pagoConfirmado: pagado, saldoPagado: montos.saldo === 0 && pagado,
      puntosGanados: 0, nota: '', historial: [], etapa: 'pago',
    }
    p = paso(p, 'pago')
    if (pagado) p = paso(p, siguienteEtapa(p))
    let n = { ...e, stock: moverStock(e.stock, lineas, -1), carrito: [], cuponSel: null, pedidos: [p, ...e.pedidos] }
    if (cupon) n = conUsuario(n, e.sesion, (u) => ({ ...u, cupones: u.cupones.map((c) => (c.codigo === cupon.codigo ? { ...c, usado: true } : c)) }))
    if (pagado) n = acreditar(n, p, montos.puntosHoy, `Compra ${p.codigo}`)
    res = { codigo: p.codigo }
    return n
  })
  return res
}
const conPedido = (e, cod, f) => ({ ...e, pedidos: e.pedidos.map((p) => (p.codigo === cod ? f(p) : p)) })
export const avanzarPedido = (cod) =>
  cambiar((e) => {
    const p = e.pedidos.find((x) => x.codigo === cod)
    const sig = p && siguienteEtapa(p)
    if (!sig) return e
    const cobra = cobraSaldoAlPasarA(p, sig)
    const confirma = p.etapa === 'pago'
    let n = conPedido(e, cod, (x) => paso(x, sig, { nota: '', ...(confirma && { pagoConfirmado: true, saldoPagado: x.montos.saldo === 0 }), ...(cobra && { saldoPagado: true }) }))
    if (confirma) n = acreditar(n, p, p.montos.puntosHoy, `Compra ${cod}`)
    if (cobra) n = acreditar(n, p, p.montos.puntosSaldo, `Saldo de ${cod}`)
    return n
  })
export const pedirAjuste = (cod, nota) => cambiar((e) => conPedido(e, cod, (p) => paso(p, 'ajuste', { nota })))
export const cancelarPedido = (cod) =>
  cambiar((e) => {
    const p = e.pedidos.find((x) => x.codigo === cod)
    if (!p || p.etapa === 'cancelado' || p.etapa === 'entregado') return e
    let n = { ...conPedido(e, cod, (x) => paso(x, 'cancelado')), stock: moverStock(e.stock, p.lineas, 1) }
    if (p.usuarioId && p.puntosGanados) {
      n = conUsuario(n, p.usuarioId, (u) => ({ ...sumar(u, -Math.min(u.puntos, p.puntosGanados), `Pedido cancelado ${cod}`), acumulado: Math.max(0, u.acumulado - p.puntosGanados) }))
      n = conPedido(n, cod, (x) => ({ ...x, puntosGanados: 0 }))
    }
    if (p.usuarioId && p.cupon) n = conUsuario(n, p.usuarioId, (u) => ({ ...u, cupones: u.cupones.map((c) => (c.codigo === p.cupon ? { ...c, usado: false } : c)) }))
    return n
  })
export const reenviarDiseno = (cod, grupo, diseno, nota) =>
  cambiar((e) => conPedido(e, cod, (p) => paso({ ...p, lineas: p.lineas.map((l) => (l.grupo === grupo ? { ...l, diseno, nota } : l)) }, 'revision', { nota: '', corregido: true })))
export const adjuntarComprobante = (cod, comprobante) => cambiar((e) => conPedido(e, cod, (p) => ({ ...p, comprobante })))

export const buscarPedido = (cod, digitos) => {
  const c = cod.trim().toUpperCase()
  const p = obtener().pedidos.find((x) => x.codigo === c || x.codigo === 'IND-' + c)
  return p && soloDigitos(p.cliente.whatsapp).slice(-4) === soloDigitos(digitos) ? p : null
}
export const reiniciar = async () => { await borrarImagenes(); cambiar(() => inicial()) }
export { nombreEtapa }
