// En el prototipo las cuentas viven en el navegador. La contraseña nunca se guarda en claro.
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('')
export const nuevaSal = () => hex(crypto.getRandomValues(new Uint8Array(16)))
export async function cifrar(clave, sal) {
  if (!crypto.subtle) throw new Error('Abre la tienda con https o en localhost para usar cuentas.')
  const e = new TextEncoder()
  const k = await crypto.subtle.importKey('raw', e.encode(clave), 'PBKDF2', false, ['deriveBits'])
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: e.encode(sal), iterations: 120000, hash: 'SHA-256' }, k, 256))
}
