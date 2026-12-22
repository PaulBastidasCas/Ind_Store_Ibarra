import { NEGOCIO, CAMPANA } from '../config.js'

export const dinero = (n) => {
  const v = Math.round((Number(n) || 0) * 100) / 100
  return '$' + (Number.isInteger(v) ? String(v) : v.toFixed(2).replace('.', ','))
}
export const cm = (n) => (Math.round(n * 10) / 10).toString().replace('.', ',')
export const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`
export const fecha = (t) => new Date(t).toLocaleDateString('es-EC', { day: 'numeric', month: 'short', year: 'numeric' })
export const fechaHora = (t) => new Date(t).toLocaleString('es-EC', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
export const sinTildes = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
export const soloDigitos = (s) => String(s || '').replace(/\D/g, '')
export const enlaceWhatsapp = (mensaje, numero = NEGOCIO.whatsapp) => `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`
export const whatsappInternacional = (n) => {
  const d = soloDigitos(n)
  return d.startsWith('593') ? d : '593' + d.replace(/^0/, '')
}

// Días que le quedan a la campaña contando hoy (0 = ya terminó).
export function diasCampana(ahora = new Date()) {
  const fin = new Date(CAMPANA.hasta + 'T23:59:59')
  return Math.max(0, Math.ceil((fin - ahora) / 86400000))
}

export function descargar(url, nombre) {
  const a = document.createElement('a')
  a.href = url
  a.download = nombre
  document.body.appendChild(a)
  a.click()
  a.remove()
}
