import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { mensajeError } from '../lib/utils'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

// Se muestra al llegar desde el enlace del correo «recuperar contraseña» (evento PASSWORD_RECOVERY).
export default function Reset() {
  const { setRecovery } = useAuth()
  const toast = useToast()
  const navegar = useNavigate()
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const [error, setError] = useState(null)
  const [enviando, setEnviando] = useState(false)

  const enviar = async (e) => {
    e.preventDefault()
    if (pw !== pw2) return setError('Las contraseñas no coinciden.')
    setEnviando(true); setError(null)
    const { error } = await supabase.auth.updateUser({ password: pw })
    setEnviando(false)
    if (error) return setError(mensajeError(error))
    toast.ok('Contraseña cambiada. Ya estás dentro.')
    setRecovery(false); navegar('/', { replace: true })
  }

  return (
    <main className="acceso">
      <div className="acceso-caja">
        <div className="marca grande"><span className="logo">✓</span> Tareas 82</div>
        <h2 className="subtitulo">Elige una contraseña nueva</h2>
        <form className="formulario" onSubmit={enviar}>
          <label>Contraseña nueva<input type="password" value={pw} onChange={(e) => setPw(e.target.value)} required minLength={6} autoComplete="new-password" autoFocus /></label>
          <label>Repítela<input type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} required minLength={6} autoComplete="new-password" /></label>
          {error && <p className="alerta error" role="alert">{error}</p>}
          <button className="boton ancho" disabled={enviando}>{enviando ? 'Guardando…' : 'Guardar contraseña'}</button>
        </form>
      </div>
    </main>
  )
}
