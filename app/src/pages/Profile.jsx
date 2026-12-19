import { useRef, useState } from 'react'
import { supabase, BUCKET_AVATARES } from '../lib/supabase'
import { extension, iniciales, mensajeError, reducirImagen } from '../lib/utils'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

export default function Profile() {
  const { user, perfil, avatarUrl, recargarPerfil } = useAuth()
  const toast = useToast()
  const [borrador, setNombre] = useState(null)
  const nombre = borrador ?? perfil?.display_name ?? ''
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const [subiendo, setSubiendo] = useState(false)
  const fichero = useRef(null)

  const guardarNombre = async (e) => {
    e.preventDefault()
    const { error } = await supabase.from('profiles').update({ display_name: nombre.trim() || null }).eq('id', user.id)
    if (error) return toast.error(mensajeError(error))
    await recargarPerfil(); toast.ok('Nombre guardado.')
  }

  const cambiarAvatar = async (e) => {
    const archivo = e.target.files[0]
    if (!archivo) return
    setSubiendo(true)
    try {
      const f = await reducirImagen(archivo, 400, 0.85)
      const ruta = `${user.id}/avatar-${Date.now()}.${extension(f)}`
      const { error } = await supabase.storage.from(BUCKET_AVATARES).upload(ruta, f, { contentType: f.type, cacheControl: '3600' })
      if (error) throw error
      const anterior = perfil?.avatar_path
      const { error: e2 } = await supabase.from('profiles').update({ avatar_path: ruta }).eq('id', user.id)
      if (e2) throw e2
      if (anterior) supabase.storage.from(BUCKET_AVATARES).remove([anterior])
      await recargarPerfil(); toast.ok('Foto actualizada.')
    } catch (err) { toast.error(mensajeError(err)) }
    setSubiendo(false); if (fichero.current) fichero.current.value = ''
  }

  const cambiarPw = async (e) => {
    e.preventDefault()
    if (pw !== pw2) return toast.error('Las contraseñas no coinciden.')
    const { error } = await supabase.auth.updateUser({ password: pw })
    if (error) return toast.error(mensajeError(error))
    setPw(''); setPw2(''); toast.ok('Contraseña cambiada.')
  }

  return (
    <div className="pagina">
      <h1>Tu perfil</h1>
      <section className="caja perfil-cab">
        <div className="avatar grande">{avatarUrl ? <img src={avatarUrl} alt="Tu foto" /> : iniciales(perfil?.display_name || user.email)}</div>
        <div>
          <strong>{perfil?.display_name || user.email.split('@')[0]}</strong>
          <p className="apagado">{user.email} · cuenta creada el {new Date(user.created_at).toLocaleDateString('es-ES', { dateStyle: 'long' })}</p>
          <label className="boton secundario">{subiendo ? 'Subiendo…' : 'Cambiar foto'}
            <input ref={fichero} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={cambiarAvatar} disabled={subiendo} />
          </label>
          <p className="apagado">La foto de perfil es pública. Las imágenes de las tareas son privadas.</p>
        </div>
      </section>

      <section className="caja">
        <h2>Nombre</h2>
        <form className="formulario en-fila" onSubmit={guardarNombre}>
          <input value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={60} placeholder="Tu nombre" aria-label="Nombre" />
          <button className="boton">Guardar</button>
        </form>
      </section>

      <section className="caja">
        <h2>Contraseña</h2>
        <form className="formulario" onSubmit={cambiarPw}>
          <div className="dos">
            <label>Nueva contraseña<input type="password" value={pw} onChange={(e) => setPw(e.target.value)} minLength={6} required autoComplete="new-password" /></label>
            <label>Repítela<input type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} minLength={6} required autoComplete="new-password" /></label>
          </div>
          <div><button className="boton">Cambiar contraseña</button></div>
        </form>
      </section>
    </div>
  )
}
