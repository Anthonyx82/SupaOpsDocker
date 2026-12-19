import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { supabase, BUCKET_AVATARES } from '../lib/supabase'

const AuthCtx = createContext(null)
export const useAuth = () => useContext(AuthCtx)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(undefined)      // undefined = comprobando la sesión
  const [recovery, setRecovery] = useState(false)        // true cuando se llega desde el enlace de «recuperar contraseña»
  const [perfil, setPerfil] = useState(null)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((evento, s) => {
      setSession(s)
      if (evento === 'PASSWORD_RECOVERY') setRecovery(true)
      if (evento === 'SIGNED_OUT') { setRecovery(false); setPerfil(null) }
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const userId = session?.user?.id
  const cargarPerfil = useCallback(async () => {
    if (!userId) return
    const { data } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle()
    setPerfil(data || { id: userId, display_name: session.user.email.split('@')[0] })
  }, [userId, session])
  useEffect(() => { cargarPerfil() }, [userId])  // eslint-disable-line react-hooks/exhaustive-deps

  const avatarUrl = useMemo(() => {
    if (!perfil?.avatar_path) return null
    return supabase.storage.from(BUCKET_AVATARES).getPublicUrl(perfil.avatar_path).data.publicUrl + '?v=' + encodeURIComponent(perfil.avatar_path)
  }, [perfil?.avatar_path])

  const value = useMemo(() => ({
    session, user: session?.user ?? null, perfil, avatarUrl, recovery, setRecovery, recargarPerfil: cargarPerfil,
    cargando: session === undefined,
    salir: () => supabase.auth.signOut(),
  }), [session, perfil, avatarUrl, recovery, cargarPerfil])

  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>
}
