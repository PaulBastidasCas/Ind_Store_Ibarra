// ─────────────────────────────────────────────────────────────────────────────
//  Todo lo que Ind Store puede querer cambiar está en este archivo.
//  Los valores marcados con  EJEMPLO  deben confirmarse con el negocio.
// ─────────────────────────────────────────────────────────────────────────────

export const NEGOCIO = {
  nombre: 'Ind Store Ibarra',
  direccion: 'Bolívar y Teodoro Gómez 13-104, Ibarra',
  whatsapp: '593983506774',
  whatsappVisible: '098 350 6774',
  instagram: 'https://www.instagram.com/indstore_ibarra/',
}

// Franja superior. La campaña se quita sola al pasar su último día.
export const MENSAJE_BASE = 'Hoodie premium con estampado incluido: $20'
export const CAMPANA = {
  texto: 'Esta Navidad regala su estilo: hoodies personalizados desde $20',
  hasta: '2026-12-24',
}

export const PEDIDOS = {
  abono: 0.5, //                                EJEMPLO: 50 % para empezar a producir
  diasProduccion: '3 a 5 días laborables', //   EJEMPLO
  pocasUnidades: 3, // a partir de cuántas unidades se avisa "Quedan N"
}

export const ENVIO = {
  costo: 5, //          EJEMPLO
  gratisDesde: 60, //   EJEMPLO (después de descuentos)
}

export const CLUB = {
  nombre: 'Club Ind Store',
  bienvenida: 50,
  puntosPorDolar: 1,
  niveles: [
    { id: 'hilo', nombre: 'Hilo', desde: 0, factor: 1 },
    { id: 'puntada', nombre: 'Puntada', desde: 200, factor: 1.25 },
    { id: 'bordado', nombre: 'Bordado', desde: 500, factor: 1.5 },
  ],
  recompensas: [
    { id: 'envio', nombre: 'Envío gratis', puntos: 80, tipo: 'envio' },
    { id: 'cinco', nombre: 'Cupón de $5', puntos: 100, tipo: 'monto', valor: 5 },
    { id: 'veinte', nombre: 'Un hoodie premium ($20)', puntos: 350, tipo: 'monto', valor: 20 },
  ],
}

// EJEMPLO: medidas de la prenda extendida, en centímetros.
export const GUIA_TALLAS = [
  { talla: 'S', ancho: 54, largo: 66 },
  { talla: 'M', ancho: 57, largo: 69 },
  { talla: 'L', ancho: 60, largo: 72 },
  { talla: 'XL', ancho: 63, largo: 75 },
]
