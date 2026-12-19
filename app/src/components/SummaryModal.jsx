import { useEffect, useState } from 'react'
import Modal from './Modal'
import { supabase } from '../lib/supabase'
import { fechaCorta, mensajeError } from '../lib/utils'

// Llama a la Edge Function «resumen» (Deno, dentro del propio Supabase). Recibe tu sesión y la RLS sigue mandando.
export default function SummaryModal({ onClose }) {
  const [datos, setDatos] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    supabase.functions.invoke('resumen', { body: {} }).then(({ data, error }) => {
      if (error) setError(mensajeError(error)); else setDatos(data)
    })
  }, [])

  return (
    <Modal titulo="Resumen del día" onClose={onClose} ancho={460}>
      <div className="resumen">
        {error && <p className="alerta error">{error}</p>}
        {!datos && !error && <p className="apagado">Preguntando a la Edge Function…</p>}
        {datos && (
          <>
            <p className="mensaje-grande">{datos.mensaje}</p>
            <div className="cifras">
              <div><b>{datos.pendientes}</b><span>pendientes</span></div>
              <div className={datos.vencidas ? 'mal' : ''}><b>{datos.vencidas}</b><span>vencidas</span></div>
              <div><b>{datos.hoy}</b><span>para hoy</span></div>
              <div><b>{datos.prioridad_alta}</b><span>prioridad alta</span></div>
            </div>
            {datos.proximas.length > 0 && (
              <>
                <h3>Próximas</h3>
                <ul className="proximas">
                  {datos.proximas.map((p, i) => <li key={i}><span>{p.titulo}</span><small>{p.grupo ? p.grupo + ' · ' : ''}{fechaCorta(p.vence)}</small></li>)}
                </ul>
              </>
            )}
            <small className="apagado">Generado por la función <code>resumen</code> de Supabase Edge Functions.</small>
          </>
        )}
      </div>
    </Modal>
  )
}
