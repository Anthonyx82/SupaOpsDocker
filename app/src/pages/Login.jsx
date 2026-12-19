import { useState } from 'react'
import { supabase, configurado } from '../lib/supabase'
import { mensajeError } from '../lib/utils'

const MODOS = {
  entrar: { titulo: 'Entrar', boton: 'Entrar' },
  crear: { titulo: 'Crear cuenta', boton: 'Crear cuenta' },
  enlace: { titulo: 'Enlace mágico', boton: 'Enviarme el enlace' },
  olvido: { titulo: 'Recuperar contraseña', boton: 'Enviar instrucciones' },
  confirmar: { titulo: 'Reenviar confirmación', boton: 'Enviar un nuevo enlace' },
}

export default function Login() {
  const [modo, setModo] = useState('entrar')
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [nombre, setNombre] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [aviso, setAviso] = useState(null)
  const origen = window.location.origin

  const cambiar = (m) => { setModo(m); setAviso(null) }

  const enviar = async (e) => {
    e.preventDefault()
    setEnviando(true); setAviso(null)
    try {
      if (modo === 'entrar') {
        const { error } = await supabase.auth.signInWithPassword({ email, password: pw })
        if (error) throw error
      } else if (modo === 'crear') {
        const { data, error } = await supabase.auth.signUp({ email, password: pw, options: { emailRedirectTo: origen, data: { display_name: nombre.trim() } } })
        if (error) throw error
        if (data.user && data.user.identities && data.user.identities.length === 0) throw new Error('User already registered')
        setAviso({ tipo: 'ok', texto: `Te hemos enviado un correo a ${email}. Pulsa el enlace que contiene para confirmar tu cuenta y entrar.` })
      } else if (modo === 'enlace') {
        const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: origen } })
        if (error) throw error
        setAviso({ tipo: 'ok', texto: `Listo: revisa ${email}. El enlace te dejará dentro sin contraseña (y crea la cuenta si no existía).` })
      } else if (modo === 'confirmar') {
        const { error } = await supabase.auth.resend({ type: 'signup', email, options: { emailRedirectTo: origen } })
        if (error) throw error
        setAviso({ tipo: 'ok', texto: 'Si tu cuenta está pendiente de confirmar, recibirás un nuevo enlace. Utiliza el más reciente.' })
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: origen + '/reset' })
        if (error) throw error
        setAviso({ tipo: 'ok', texto: 'Si ese correo tiene cuenta, recibirás en unos segundos un enlace para elegir una contraseña nueva.' })
      }
    } catch (err) {
      setAviso({ tipo: 'error', texto: mensajeError(err) })
    } finally { setEnviando(false) }
  }

  return (
    <main className="acceso portada">
      <section className="presentacion">
        <div className="marca grande"><span className="logo">✓</span> Tareas 82</div>
        <h1>Tu día, <br />tarea a tarea.</h1>
        <p>Ordena tus pendientes por grupos y fechas. Sigue donde lo dejaste desde cualquier dispositivo.</p>
        <div className="muestra" aria-hidden="true">
          <div><strong>Hoy</strong><small>1 de 3</small></div>
          <div><i>✓</i><s>Preparar la presentación</s><small>DAM</small></div>
          <div><i />Revisar la demo<small>Alta</small></div>
          <div><i />Compartir el PDF<small>Equipo</small></div>
        </div>
        <p className="recursos">PFC de DAM · <a href="https://www.web82.es/html/programacion/supabaseReact/supabaseReact.html">Cómo funciona</a> · <a href="https://github.com/Anthonyx82/SupaOpsDocker">GitHub</a></p>
      </section>
      <div className="acceso-caja">
        <h2 className="subtitulo">{modo === 'entrar' ? 'Accede a tu espacio' : MODOS[modo].titulo}</h2>
        <p className="lema">Proyecto de demostración con Supabase autoalojado. No guardes información sensible.</p>

        {!configurado && <p className="alerta error">Falta la configuración (SUPABASE_URL y SUPABASE_ANON_KEY).</p>}

        <div className="pestanas" role="group" aria-label="Método de acceso">
          {['entrar', 'crear', 'enlace'].map((m) => (
            <button key={m} aria-pressed={modo === m} className={modo === m ? 'activa' : ''} onClick={() => cambiar(m)}>{MODOS[m].titulo}</button>
          ))}
        </div>

        <form className="formulario" onSubmit={enviar}>
          {modo === 'crear' && <label>Nombre<input value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={60} autoComplete="name" placeholder="Cómo quieres que te llamemos" /></label>}
          <label>Correo electrónico<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" placeholder="tu@correo.com" /></label>
          {(modo === 'entrar' || modo === 'crear') && (
            <label>Contraseña<input type="password" value={pw} onChange={(e) => setPw(e.target.value)} required minLength={6} autoComplete={modo === 'crear' ? 'new-password' : 'current-password'} placeholder={modo === 'crear' ? 'Mínimo 6 caracteres' : '••••••••'} /></label>
          )}
          {aviso && <p className={'alerta ' + aviso.tipo} role="alert">{aviso.texto}</p>}
          <button className="boton ancho" disabled={enviando || !configurado}>{enviando ? 'Un momento…' : MODOS[modo].boton}</button>
        </form>

        <p className="enlaces">
          {modo === 'entrar' && <button className="enlace" onClick={() => cambiar('olvido')}>He olvidado mi contraseña</button>}
          {(modo === 'entrar' || modo === 'crear') && <button className="enlace" onClick={() => cambiar('confirmar')}>Reenviar confirmación</button>}
          {(modo === 'olvido' || modo === 'confirmar') && <button className="enlace" onClick={() => cambiar('entrar')}>← Volver a entrar</button>}
        </p>
      </div>
    </main>
  )
}
