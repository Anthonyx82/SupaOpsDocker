import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase, BUCKET_TAREAS } from '../lib/supabase'
import { extension, mensajeError, reducirImagen } from '../lib/utils'
import { useToast } from '../context/ToastContext'

// inserta o actualiza una fila en una lista por id (las acciones propias y los eventos de tiempo real pueden llegar los dos: es idempotente)
const upsert = (lista, fila) => (lista.some((x) => x.id === fila.id) ? lista.map((x) => (x.id === fila.id ? { ...x, ...fila } : x)) : [fila, ...lista])
const porNombre = (a, b) => a.name.localeCompare(b.name, 'es')

export function useTaskData(user) {
  const toast = useToast()
  const [grupos, setGrupos] = useState([])
  const [tareas, setTareas] = useState([])
  const [cargando, setCargando] = useState(true)
  const [stats, setStats] = useState(null)
  const [estado, setEstado] = useState('conectando')
  const [urls, setUrls] = useState({})          // image_path -> URL firmada (el bucket es privado)
  const pidiendo = useRef(new Set())
  const temporizador = useRef(null)

  // Estadísticas calculadas en el servidor por la función RPC `task_stats` (la RLS las limita a tus tareas)
  const refrescarStats = useCallback(() => {
    clearTimeout(temporizador.current)
    temporizador.current = setTimeout(async () => {
      const { data, error } = await supabase.rpc('task_stats')
      if (error) return toast.error(mensajeError(error))
      setStats(data)
    }, 300)
  }, [])

  // ── carga inicial ──
  useEffect(() => {
    let vivo = true
    ;(async () => {
      const [g, t] = await Promise.all([
        supabase.from('groups').select('*').order('name'),
        supabase.from('tasks').select('*').order('created_at', { ascending: false }),
      ])
      if (!vivo) return
      if (g.error || t.error) toast.error(mensajeError(g.error || t.error))
      setGrupos(g.data || []); setTareas(t.data || []); setCargando(false); refrescarStats()
    })()
    return () => { vivo = false; clearTimeout(temporizador.current) }
  }, [user.id])  // eslint-disable-line react-hooks/exhaustive-deps

  // ── tiempo real: lo que cambie en otra pestaña o dispositivo aparece aquí al instante ──
  useEffect(() => {
    const canal = supabase.channel('datos-' + user.id)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tasks', filter: `user_id=eq.${user.id}` }, (p) => {
        if (p.eventType !== 'DELETE') { setTareas((l) => upsert(l, p.new)); refrescarStats() }
      })
      // los DELETE no se pueden filtrar por usuario (la fila ya no existe): solo llevan el id, y borrar un id ajeno no hace nada
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'tasks' }, (p) => {
        setTareas((l) => l.filter((x) => x.id !== p.old.id)); refrescarStats()
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'groups', filter: `user_id=eq.${user.id}` }, (p) => {
        if (p.eventType !== 'DELETE') setGrupos((l) => upsert(l, p.new).sort(porNombre))
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'groups' }, (p) => {
        setGrupos((l) => l.filter((x) => x.id !== p.old.id))
      })
      .subscribe((s) => setEstado(s === 'SUBSCRIBED' ? 'en vivo' : s === 'CLOSED' ? 'desconectado' : s === 'SUBSCRIBING' ? 'conectando' : 'sin conexión'))
    return () => { supabase.removeChannel(canal) }
  }, [user.id])  // eslint-disable-line react-hooks/exhaustive-deps

  // ── URLs firmadas de las imágenes (se piden de golpe para las que falten) ──
  useEffect(() => {
    const renovar = setInterval(() => setUrls({}), 50 * 60 * 1000)
    return () => clearInterval(renovar)
  }, [])

  useEffect(() => {
    const faltan = [...new Set(tareas.map((t) => t.image_path).filter((p) => p && !urls[p] && !pidiendo.current.has(p)))]
    if (!faltan.length) return
    faltan.forEach((p) => pidiendo.current.add(p))
    supabase.storage.from(BUCKET_TAREAS).createSignedUrls(faltan, 3600).then(({ data, error }) => {
      faltan.forEach((p) => pidiendo.current.delete(p))
      if (error) return toast.error(mensajeError(error))
      const firmadas = {}
      for (const d of data) {
        if (d.error) toast.error(mensajeError(d.error))
        else firmadas[d.path] = d.signedUrl
      }
      if (Object.keys(firmadas).length) setUrls((prev) => ({ ...prev, ...firmadas }))
    })
  }, [tareas, urls])  // eslint-disable-line react-hooks/exhaustive-deps

  // ── subir una imagen a la carpeta del usuario: <user_id>/<uuid>.<ext> ──
  const subirImagen = async (archivo) => {
    const f = await reducirImagen(archivo)
    const ruta = `${user.id}/${crypto.randomUUID()}.${extension(f)}`
    const { error } = await supabase.storage.from(BUCKET_TAREAS).upload(ruta, f, { contentType: f.type, cacheControl: '3600' })
    if (error) throw error
    return ruta
  }
  const borrarImagen = async (ruta) => {
    if (!ruta) return
    const { error } = await supabase.storage.from(BUCKET_TAREAS).remove([ruta])
    if (error) toast.error(mensajeError(error))
  }

  // ── tareas ──
  const anadirTarea = async ({ title, group_id, priority, due_date, notes, archivo }) => {
    let image_path = null
    try {
      if (archivo) image_path = await subirImagen(archivo)
      const { data, error } = await supabase.from('tasks')
        .insert({ title, group_id: group_id || null, priority, due_date: due_date || null, notes: notes || null, image_path })
        .select().single()
      if (error) { borrarImagen(image_path); throw error }
      setTareas((l) => upsert(l, data)); refrescarStats()
      return data
    } catch (e) { toast.error(mensajeError(e)); return null }
  }

  const actualizarTarea = async (t, cambios) => {
    setTareas((l) => l.map((x) => (x.id === t.id ? { ...x, ...cambios } : x)))        // optimista
    const { data, error } = await supabase.from('tasks').update(cambios).eq('id', t.id).select().single()
    if (error) { setTareas((l) => l.map((x) => (x.id === t.id ? t : x))); toast.error(mensajeError(error)); return null }
    setTareas((l) => upsert(l, data)); refrescarStats()
    return data
  }

  const editarTarea = async (t, cambios, { archivo, quitarImagen } = {}) => {
    try {
      const c = { ...cambios }
      let antigua = null
      if (archivo) { c.image_path = await subirImagen(archivo); antigua = t.image_path }
      else if (quitarImagen) { c.image_path = null; antigua = t.image_path }
      const r = await actualizarTarea(t, c)
      if (!r && archivo) await borrarImagen(c.image_path)
      if (r && antigua) borrarImagen(antigua)
      return r
    } catch (e) { toast.error(mensajeError(e)); return null }
  }

  const alternar = (t) => actualizarTarea(t, { done: !t.done })

  const borrarTarea = async (t) => {
    const { error } = await supabase.from('tasks').delete().eq('id', t.id)
    if (error) return toast.error(mensajeError(error))
    borrarImagen(t.image_path)
    setTareas((l) => l.filter((x) => x.id !== t.id)); refrescarStats()
  }

  // ── grupos ──
  const guardarGrupo = async ({ id, name, color }) => {
    const q = id ? supabase.from('groups').update({ name, color }).eq('id', id) : supabase.from('groups').insert({ name, color })
    const { data, error } = await q.select().single()
    if (error) { toast.error(mensajeError(error)); return null }
    setGrupos((l) => upsert(l, data).sort(porNombre))
    return data
  }

  const borrarGrupo = async (g) => {
    const { error } = await supabase.from('groups').delete().eq('id', g.id)
    if (error) return toast.error(mensajeError(error))
    setGrupos((l) => l.filter((x) => x.id !== g.id))
    setTareas((l) => l.map((t) => (t.group_id === g.id ? { ...t, group_id: null } : t)))   // la BD las deja «sin grupo» (ON DELETE SET NULL)
  }

  return { grupos, tareas, cargando, stats, estado, urls, anadirTarea, editarTarea, alternar, borrarTarea, guardarGrupo, borrarGrupo }
}
