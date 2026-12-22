// Diseños originales de la galería. Cada uno se dibuja en un cuadro de 100 × 100
// y usa {c} donde va el color que elige el cliente.
const rayos = (n, r1, r2, extra = '') =>
  Array.from({ length: n }, (_, i) => {
    const a = (i * 2 * Math.PI) / n
    const p = (r) => `${(50 + r * Math.cos(a)).toFixed(2)} ${(50 + r * Math.sin(a)).toFixed(2)}`
    return `<path d="M${p(r1)}L${p(r2)}" ${extra}/>`
  }).join('')

const petalos = (n, d) =>
  Array.from({ length: n }, (_, i) => `<path transform="rotate(${(i * 360) / n} 50 50)" d="${d}"/>`).join('')

export const ARTES = {
  imbabura: {
    nombre: 'Taita Imbabura',
    svg: `<g fill="{c}"><path d="M27 41a23 23 0 0 1 46 0z"/></g>
      <g fill="none" stroke="{c}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">
      <path d="M4 70 24 49l8 7 15-20 5 5 4-4 16 20 7-6 17 19"/>
      <path d="M36 51l5 8 6-9 6 11 5-9 5 7" stroke-width="1.6"/>
      <path d="M4 75.500h92M12 81h76M22 86.500h56M34 92h32"/></g>`,
  },
  luna: {
    nombre: 'Media luna',
    svg: `<path fill="{c}" d="M62 20A32 32 0 1 0 80 66 27 27 0 1 1 62 20z"/>
      <g fill="{c}"><path d="M72 28l2.400 6.600L81 37l-6.600 2.400L72 46l-2.400-6.600L63 37l6.600-2.400z"/><path d="M58 47l1.500 4 4 1.500-4 1.500-1.500 4-1.500-4-4-1.500 4-1.500z"/><circle cx="84" cy="22" r="1.800"/><circle cx="87" cy="50" r="1.500"/></g>
      <circle cx="50" cy="50" r="47" fill="none" stroke="{c}" stroke-width="1.400" stroke-dasharray="1.500 4.500" stroke-linecap="round"/>`,
  },
  inti: {
    nombre: 'Sol andino',
    svg: `<g fill="none" stroke="{c}" stroke-width="2.600"><circle cx="50" cy="50" r="24"/><circle cx="50" cy="50" r="18" stroke-width="1.400"/></g>
      <g fill="{c}">${petalos(8, 'M50 2 56 22H44z')}${petalos(8, 'M50 2 56 22H44z').replaceAll('rotate(', 'rotate(22.5 50 50) scale(1) rotate(').replaceAll('M50 2 56 22H44z', 'M50 11 53 22H47z')}
      <path d="M50 38l3.500 8.500L62 50l-8.500 3.500L50 62l-3.500-8.500L38 50l8.500-3.500z"/></g>`,
  },
  margarita: {
    nombre: 'Margarita',
    svg: `<g fill="{c}">${petalos(10, 'M50 40C42 30 42 12 50 6c8 6 8 24 0 34z')}</g><circle cx="50" cy="50" r="9.500" fill="#F2B632"/>`,
  },
  rayo: {
    nombre: 'Rayo',
    svg: `<circle cx="50" cy="50" r="45" fill="none" stroke="{c}" stroke-width="3"/><path fill="{c}" d="M58 10 27 55h19l-7 35 34-48H53z"/>`,
  },
  ojo: {
    nombre: 'Ojo abierto',
    svg: `<g fill="none" stroke="{c}" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"><path d="M8 50c22-27 62-27 84 0-22 27-62 27-84 0z"/><circle cx="50" cy="50" r="15"/>
      ${rayos(24, 37, 46).replace(/<path d="M(\S+) (\S+)L[^>]*>/g, (m, x, y) => (Math.abs(y - 50) > 24 ? m : ''))}</g><circle cx="50" cy="50" r="7" fill="{c}"/>`,
  },
  corazon: {
    nombre: 'Corazón cosido',
    svg: `<path fill="{c}" d="M50 90C18 66 6 50 6 32 6 18 16 9 28 9c10 0 18 6 22 15C54 15 62 9 72 9c12 0 22 9 22 23 0 18-12 34-44 58z"/>
      <path fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="1.800" stroke-dasharray="4 3" stroke-linecap="round" d="M50 82C23 61 12 47 12 32c0-10 7-17 16-17 10 0 17 7 22 19 5-12 12-19 22-19 9 0 16 7 16 17 0 15-11 29-38 50z"/>`,
  },
  casete: {
    nombre: 'Casete',
    svg: `<g fill="none" stroke="{c}" stroke-width="2.600" stroke-linejoin="round"><rect x="5" y="20" width="90" height="60" rx="5"/><rect x="15" y="29" width="70" height="32" rx="3"/><path d="M24 80l5-12h42l5 12"/><circle cx="34" cy="47" r="7.500"/><circle cx="66" cy="47" r="7.500"/><path d="M46 42h8v10h-8z"/></g>
      <path stroke="{c}" stroke-width="2" d="M20 34h60"/><g fill="{c}"><circle cx="34" cy="47" r="2.500"/><circle cx="66" cy="47" r="2.500"/><circle cx="40" cy="74" r="1.800"/><circle cx="60" cy="74" r="1.800"/></g>`,
  },
}

export const svgArte = (id, color) => (ARTES[id]?.svg || '').replaceAll('{c}', color)
