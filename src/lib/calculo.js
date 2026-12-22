// Reglas de dinero y puntos. Sin dependencias de React ni del navegador (ver /pruebas).
import { PEDIDOS, ENVIO, CLUB } from '../config.js'

const r2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100

export const nivelDe = (acumulado) => [...CLUB.niveles].reverse().find((n) => acumulado >= n.desde)
export const siguienteNivel = (acumulado) => CLUB.niveles.find((n) => n.desde > acumulado)

/**
 * lineas: [{ precio, cantidad, personalizado }]
 * cupon:  { tipo: 'monto' | 'envio', valor } | null
 * entrega: 'envio' | 'retiro'
 * pagarTodo: si es true no se deja saldo
 */
export function calcular({ lineas, cupon = null, entrega = 'envio', pagarTodo = false, factor = 1 }) {
  const suma = (f) => r2(lineas.filter(f).reduce((t, l) => t + l.precio * l.cantidad, 0))
  const subtotal = suma(() => true)
  const personalizado = suma((l) => l.personalizado)
  const descuento = cupon?.tipo === 'monto' ? Math.min(cupon.valor, subtotal) : 0
  const neto = r2(subtotal - descuento)

  // El descuento se reparte en proporción entre lo personalizado y lo de entrega inmediata.
  const netoPersonalizado = subtotal ? r2((personalizado / subtotal) * neto) : 0
  const hoyProductos = pagarTodo ? neto : r2(neto - netoPersonalizado + netoPersonalizado * PEDIDOS.abono)
  const saldo = r2(neto - hoyProductos)

  const faltaEnvioGratis = r2(Math.max(0, ENVIO.gratisDesde - neto))
  const envioGratis = faltaEnvioGratis === 0 || cupon?.tipo === 'envio'
  const envio = !lineas.length || entrega === 'retiro' || envioGratis ? 0 : ENVIO.costo

  const puntosTotal = Math.floor(neto * CLUB.puntosPorDolar * factor)
  const puntosHoy = Math.floor(hoyProductos * CLUB.puntosPorDolar * factor)
  return {
    unidades: lineas.reduce((t, l) => t + l.cantidad, 0),
    subtotal, personalizado, descuento, neto, envio, envioGratis, faltaEnvioGratis,
    hoyProductos, saldo,
    hoy: r2(hoyProductos + envio),
    total: r2(neto + envio),
    puntosHoy, puntosSaldo: puntosTotal - puntosHoy, puntosTotal,
  }
}

// ── Etapas del pedido ───────────────────────────────────────────────────────
export function etapasDe(pedido) {
  const envio = pedido.entrega.tipo === 'envio'
  return [
    { id: 'pago', nombre: pedido.montos.saldo > 0 ? 'Abono confirmado' : 'Pago confirmado' },
    ...(pedido.personalizado ? [{ id: 'revision', nombre: 'Diseño aprobado' }] : []),
    { id: 'produccion', nombre: pedido.personalizado ? 'En producción' : 'En preparación' },
    { id: 'listo', nombre: envio ? 'Enviado' : 'Listo para retirar' },
    { id: 'entregado', nombre: 'Entregado' },
  ]
}

export function nombreEtapa(pedido) {
  const { etapa, personalizado, entrega } = pedido
  return {
    pago: 'Por confirmar pago',
    revision: 'Diseño por revisar',
    ajuste: 'Esperando ajuste del cliente',
    produccion: personalizado ? 'En producción' : 'En preparación',
    listo: entrega.tipo === 'envio' ? 'Enviado' : 'Listo para retirar',
    entregado: 'Entregado',
    cancelado: 'Cancelado',
  }[etapa]
}

export function siguienteEtapa(pedido) {
  const orden = etapasDe(pedido).map((e) => e.id)
  if (pedido.etapa === 'ajuste') return 'produccion'
  if (pedido.etapa === 'pago') return orden[1]
  const i = orden.indexOf(pedido.etapa)
  return i < 0 ? null : orden[i + 1] || null
}

// El saldo se cobra antes de despachar un envío, o al entregar si el cliente retira en el local.
export const cobraSaldoAlPasarA = (pedido, etapa) =>
  pedido.montos.saldo > 0 && !pedido.saldoPagado && etapa === (pedido.entrega.tipo === 'envio' ? 'listo' : 'entregado')
