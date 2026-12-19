import { useEffect } from 'react'

// Ventana modal accesible: se cierra con Escape o pulsando fuera.
export default function Modal({ titulo, onClose, children, ancho = 520 }) {
  useEffect(() => {
    const tecla = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', tecla)
    const previo = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', tecla); document.body.style.overflow = previo }
  }, [onClose])

  return (
    <div className="modal-fondo" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={titulo} style={{ maxWidth: ancho }}>
        <header className="modal-cab">
          <h2>{titulo}</h2>
          <button className="icono" onClick={onClose} aria-label="Cerrar">✕</button>
        </header>
        {children}
      </div>
    </div>
  )
}
