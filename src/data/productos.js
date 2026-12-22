// Catálogo. `precioConfirmado: true` = precio publicado por Ind Store en sus redes.
// Los demás precios, todas las tallas y todas las existencias son de EJEMPLO.

export const COLORES = {
  negro: { nombre: 'Negro', hex: '#27272A' },
  grafito: { nombre: 'Grafito', hex: '#55565B' },
  vino: { nombre: 'Vino', hex: '#5E2230' },
  marino: { nombre: 'Azul marino', hex: '#24304D' },
  crema: { nombre: 'Crema', hex: '#E6DAC3' },
  celeste: { nombre: 'Celeste', hex: '#8FB6DA' },
  blanco: { nombre: 'Blanco', hex: '#F3F3F1' },
  coral: { nombre: 'Coral', hex: '#EE6F57' },
  oliva: { nombre: 'Oliva', hex: '#66683F' },
  rosa: { nombre: 'Rosa', hex: '#E8C6D5', hex2: '#B98795' },
  hielo: { nombre: 'Blanco y azul', hex: '#F1F1F0', hex2: '#6C8DAF' },
}

const TALLAS = ['S', 'M', 'L', 'XL']
const matriz = (filas) =>
  Object.fromEntries(
    Object.entries(filas).flatMap(([color, cant]) => cant.map((n, i) => [`${color}|${TALLAS[i]}`, n])),
  )

const arte = (arteId, x, y, w, color, extra = {}) => ({ tipo: 'arte', arteId, x, y, w, rot: 0, color, ...extra })
const texto = (t, x, y, w, color, fuente) => ({ tipo: 'texto', texto: t, x, y, w, rot: 0, color, fuente })

export const PRODUCTOS = [
  {
    id: 'hoodie',
    nombre: 'Hoodie premium con estampado',
    categoria: 'hoodies',
    prenda: 'hoodie',
    tecnica: 'estampado',
    personalizable: true,
    precio: 20,
    precioConfirmado: true,
    descripcion: 'Sube tu imagen, escribe un texto o elige un diseño. El estampado de hasta 29 cm está incluido en el precio.',
    colores: ['negro', 'grafito', 'vino', 'marino', 'crema', 'celeste'],
    tallas: TALLAS,
    stock: matriz({ negro: [8, 14, 12, 6], grafito: [5, 9, 7, 3], vino: [4, 6, 5, 0], marino: [4, 7, 6, 2], crema: [6, 9, 6, 3], celeste: [3, 5, 2, 0] }),
    muestra: { color: 'negro', lado: 'frente', frente: [arte('inti', 14.5, 14, 22, '#F3F3F1')], espalda: [] },
  },
  {
    id: 'hoodie-bordado',
    nombre: 'Hoodie premium con bordado',
    categoria: 'hoodies',
    prenda: 'hoodie',
    tecnica: 'bordado',
    base: 'hoodie',
    personalizable: true,
    precio: 28,
    descripcion: 'El mismo hoodie, con tu diseño bordado en hilo. Ideal para nombres, iniciales y logos de hasta 12 cm.',
    colores: ['negro', 'grafito', 'vino', 'marino', 'crema', 'celeste'],
    tallas: TALLAS,
    muestra: { color: 'celeste', lado: 'frente', frente: [arte('margarita', 14.5, 9, 12, '#FFFFFF')], espalda: [] },
  },
  {
    id: 'camiseta',
    nombre: 'Camiseta personalizada',
    categoria: 'camisetas',
    prenda: 'camiseta',
    tecnica: 'estampado',
    personalizable: true,
    precio: 12,
    descripcion: 'Tu diseño adelante, atrás o en los dos lados. Buena opción para grupos, equipos y eventos.',
    colores: ['blanco', 'negro', 'crema', 'marino'],
    tallas: TALLAS,
    stock: matriz({ blanco: [10, 16, 14, 8], negro: [8, 14, 12, 6], crema: [4, 6, 5, 2], marino: [3, 5, 4, 1] }),
    muestra: { color: 'blanco', lado: 'frente', frente: [arte('ojo', 14.5, 13, 23, '#393834')], espalda: [] },
  },
  {
    id: 'colcha',
    nombre: 'Colcha personalizada',
    categoria: 'hogar',
    prenda: 'colcha',
    tecnica: 'sublimado',
    personalizable: true,
    precio: 35,
    descripcion: 'Tu foto o tu personaje a tamaño completo, con reverso afelpado. Un regalo que se usa todos los días.',
    colores: ['grafito', 'marino', 'crema', 'vino'],
    tallas: ['Única'],
    stock: { 'grafito|Única': 6, 'marino|Única': 4, 'crema|Única': 3, 'vino|Única': 2 },
    muestra: { color: 'marino', lado: 'frente', frente: [arte('luna', 65, 72, 104, '#EAD9A6'), texto('BUENAS NOCHES', 65, 150, 100, '#EAD9A6', 'Bebas Neue')], espalda: [] },
  },
  {
    id: 'listo-imbabura',
    nombre: 'Hoodie Taita Imbabura',
    categoria: 'listos',
    prenda: 'hoodie',
    tecnica: 'estampado',
    base: 'hoodie',
    personalizable: true,
    listo: true,
    precio: 20,
    descripcion: 'Diseño de la casa listo para pedir: el volcán y la laguna en la espalda. También puedes cambiarle lo que quieras.',
    colores: ['crema', 'negro', 'vino'],
    tallas: TALLAS,
    muestra: { color: 'crema', lado: 'espalda', frente: [arte('imbabura', 22, 6, 8, '#5E2230')], espalda: [arte('imbabura', 14.5, 13, 27, '#5E2230'), texto('IBARRA', 14.5, 31, 20, '#5E2230', 'Graduate')] },
    tintaPorColor: { negro: '#F3F3F1', vino: '#E6DAC3' },
  },
  {
    id: 'listo-noche',
    nombre: 'Hoodie Media Luna',
    categoria: 'listos',
    prenda: 'hoodie',
    tecnica: 'estampado',
    base: 'hoodie',
    personalizable: true,
    listo: true,
    precio: 20,
    descripcion: 'Diseño de la casa listo para pedir: media luna grande en la espalda y una pequeña en el pecho.',
    colores: ['marino', 'negro', 'grafito'],
    tallas: TALLAS,
    muestra: { color: 'marino', lado: 'espalda', frente: [arte('luna', 22, 6, 8, '#E6DAC3')], espalda: [arte('luna', 14.5, 16, 28, '#E6DAC3')] },
  },
  {
    id: 'activo-cierre',
    nombre: 'Conjunto activewear con cierre',
    categoria: 'activewear',
    prenda: 'conjunto-cierre',
    precio: 25,
    precioConfirmado: true,
    descripcion: 'Chaqueta de cierre completo y pantalón de bota ancha. El precio es por el conjunto.',
    colores: ['coral', 'oliva'],
    tallas: ['S', 'M', 'L'],
    stock: { 'coral|S': 4, 'coral|M': 6, 'coral|L': 3, 'oliva|S': 3, 'oliva|M': 5, 'oliva|L': 2 },
  },
  {
    id: 'activo-medio',
    nombre: 'Conjunto activewear medio cierre',
    categoria: 'activewear',
    prenda: 'conjunto-medio',
    precio: 25,
    precioConfirmado: true,
    descripcion: 'Buzo de medio cierre con cuello alto y pantalón recto. El precio es por el conjunto.',
    colores: ['vino'],
    tallas: ['S', 'M', 'L'],
    stock: { 'vino|S': 1, 'vino|M': 2, 'vino|L': 0 },
  },
  {
    id: 'activo-move',
    nombre: 'Conjunto Move',
    categoria: 'activewear',
    prenda: 'conjunto-move',
    precio: 25,
    descripcion: 'Chaqueta liviana con bolsillo frontal y pantalón de cintura alta en tono combinado.',
    colores: ['rosa', 'hielo'],
    tallas: ['S', 'M', 'L'],
    stock: { 'rosa|S': 4, 'rosa|M': 6, 'rosa|L': 4, 'hielo|S': 3, 'hielo|M': 5, 'hielo|L': 3 },
    nuevo: true,
  },
]

export const POR_ID = Object.fromEntries(PRODUCTOS.map((p) => [p.id, p]))
export const CON_STOCK = PRODUCTOS.filter((p) => p.stock)
export const idStock = (id) => POR_ID[id]?.base || id

export const CATEGORIAS = [
  { id: 'todo', nombre: 'Todo' },
  { id: 'hoodies', nombre: 'Hoodies' },
  { id: 'listos', nombre: 'Diseños de la casa' },
  { id: 'camisetas', nombre: 'Camisetas' },
  { id: 'hogar', nombre: 'Colchas' },
  { id: 'activewear', nombre: 'Activewear' },
]

// Diseño inicial de un producto con el color elegido (las capas reciben un id propio).
let n = 0
export const nuevoId = (pre = 'c') => `${pre}${Date.now().toString(36)}${(n++).toString(36)}`
export function disenoDeMuestra(producto, color) {
  const tinta = producto.tintaPorColor?.[color]
  const copiar = (capas) => capas.map((c) => ({ ...c, id: nuevoId(), color: tinta || c.color }))
  return { frente: copiar(producto.muestra.frente), espalda: copiar(producto.muestra.espalda) }
}
