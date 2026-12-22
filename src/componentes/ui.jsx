import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { Minus, Plus, X, CheckCircle2, Info, AlertTriangle } from 'lucide-react'

// ── Avisos breves ───────────────────────────────────────────────────────────
const Ctx = createContext(null)
export const useUI = () => useContext(Ctx)
export const ProveedorUI = Ctx.Provider

export function Avisos({ avisos }) {
  const ref = useRef()
  // Se muestra como popover para quedar por encima de las ventanas abiertas.
  useEffect(() => {
    const el = ref.current
    if (!el?.showPopover) return
    const subir = () => {
      try { el.hidePopover() } catch { /* no estaba abierto */ }
      if (avisos.length) try { el.showPopover() } catch { /* sin soporte */ }
    }
    subir()
    window.addEventListener('ventana-abierta', subir)
    return () => window.removeEventListener('ventana-abierta', subir)
  }, [avisos])
  return (
    <div ref={ref} popover="manual" className="avisos" role="status" aria-live="polite">
      {avisos.map((a) => (
        <div key={a.id} className={`aviso ${a.tipo}`}>
          {a.tipo === 'error' ? <AlertTriangle size={18} /> : a.tipo === 'info' ? <Info size={18} /> : <CheckCircle2 size={18} />}
          <span>{a.texto}</span>
        </div>
      ))}
    </div>
  )
}
export function useAvisos() {
  const [avisos, setAvisos] = useState([])
  const avisar = useCallback((texto, tipo = 'ok') => {
    const id = Math.random()
    setAvisos([{ id, texto, tipo }])
    setTimeout(() => setAvisos((l) => l.filter((a) => a.id !== id)), tipo === 'error' ? 6000 : 3800)
  }, [])
  return [avisos, avisar]
}

// ── Ventanas ────────────────────────────────────────────────────────────────
export function Ventana({ titulo, alCerrar, clase = '', children, pie }) {
  const ref = useRef()
  useEffect(() => {
    const d = ref.current
    const antes = document.activeElement
    if (!d.open) d.showModal()
    window.dispatchEvent(new Event('ventana-abierta'))
    document.documentElement.classList.add('sin-desplazar')
    return () => {
      if (!document.querySelector('dialog[open]:not([data-saliendo])') || document.querySelectorAll('dialog[open]').length <= 1) document.documentElement.classList.remove('sin-desplazar')
      antes?.focus?.({ preventScroll: true })
    }
  }, [])
  const abajo = useRef(false)
  return (
    <dialog
      ref={ref} className={`ventana ${clase}`} aria-label={titulo}
      onCancel={(e) => { if (e.target !== ref.current) return; e.preventDefault(); alCerrar() }}
      onPointerDown={(e) => { abajo.current = e.target === ref.current }}
      onClick={(e) => { if (e.target === ref.current && abajo.current) alCerrar() }}
    >
      <div className="ventana-caja">
        <header className="ventana-cabeza">
          <h2>{titulo}</h2>
          <button type="button" className="icono" onClick={alCerrar} aria-label="Cerrar"><X size={20} /></button>
        </header>
        <div className="ventana-cuerpo">{children}</div>
        {pie && <footer className="ventana-pie">{pie}</footer>}
      </div>
    </dialog>
  )
}

export function Cantidad({ valor, alCambiar, min = 0, max = 99, etiqueta, chico }) {
  return (
    <div className={`cantidad ${chico ? 'chico' : ''}`} role="group" aria-label={etiqueta}>
      <button type="button" onClick={() => alCambiar(valor - 1)} disabled={valor <= min} aria-label={`Quitar uno, ${etiqueta}`}><Minus size={16} /></button>
      <output>{valor}</output>
      <button type="button" onClick={() => alCambiar(valor + 1)} disabled={valor >= max} aria-label={`Agregar uno, ${etiqueta}`}><Plus size={16} /></button>
    </div>
  )
}

export function Campo({ etiqueta, error, ayuda, children, ancho }) {
  return (
    <label className={`campo ${ancho ? 'ancho' : ''} ${error ? 'con-error' : ''}`}>
      <span>{etiqueta}</span>
      {children}
      {error ? <em role="alert">{error}</em> : ayuda ? <small>{ayuda}</small> : null}
    </label>
  )
}

export const LogoWhatsapp = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.600 15.100L2 22l5-1.300A10 10 0 1 0 12 2zm0 18.200a8.200 8.200 0 0 1-4.200-1.200l-.3-.2-3 .8.8-2.900-.2-.3A8.200 8.200 0 1 1 12 20.200zm4.500-6.100c-.2-.1-1.500-.7-1.700-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.700 6.700 0 0 1-3.300-2.900c-.3-.4.200-.4.700-1.300.1-.2 0-.3 0-.5l-.8-1.800c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.300-.8.8-1 1.700-.7 2.700.7 2.200 2.600 4.300 5.200 5.300 1.800.7 2.500.6 3.300.5.600-.1 1.500-.6 1.700-1.200.2-.6.2-1.100.2-1.200-.1-.1-.3-.2-.5-.3z" /></svg>
)
export const BotonWhatsapp = ({ href, children, clase = '' }) => (
  <a className={`boton contorno ${clase}`} href={href} target="_blank" rel="noreferrer"><LogoWhatsapp />{children}</a>
)
