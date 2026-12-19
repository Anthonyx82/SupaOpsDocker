import { useEffect, useRef, useState } from 'react'
import { PRIORIDADES } from '../lib/utils'

export default function TaskForm({ grupos, grupoPorDefecto, onAnadir }) {
  const [title, setTitle] = useState('')
  const [group_id, setGrupo] = useState(null)
  const [priority, setPrioridad] = useState(2)
  const [due_date, setFecha] = useState('')
  const [archivo, setArchivo] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const fichero = useRef(null)

  useEffect(() => { setGrupo(null) }, [grupoPorDefecto])
  const elegido = group_id ?? grupoPorDefecto
  const grupoActual = grupos.some((g) => g.id === Number(elegido)) ? String(elegido) : ''

  const enviar = async (e) => {
    e.preventDefault()
    if (!title.trim()) return
    setEnviando(true)
    const r = await onAnadir({ title: title.trim(), group_id: grupoActual ? Number(grupoActual) : null, priority: Number(priority), due_date, archivo })
    setEnviando(false)
    if (r) { setTitle(''); setFecha(''); setArchivo(null); if (fichero.current) fichero.current.value = '' }
  }

  return (
    <form className="nueva" onSubmit={enviar}>
      <input className="titulo" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="¿Qué hay que hacer?" maxLength={200} aria-label="Título de la tarea" required />
      <div className="fila-opciones">
        <select value={grupoActual} onChange={(e) => setGrupo(e.target.value)} aria-label="Grupo">
          <option value="">Sin grupo</option>
          {grupos.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </select>
        <select value={priority} onChange={(e) => setPrioridad(e.target.value)} aria-label="Prioridad">
          {Object.entries(PRIORIDADES).map(([k, v]) => <option key={k} value={k}>Prioridad {v.nombre.toLowerCase()}</option>)}
        </select>
        <input type="date" value={due_date} onChange={(e) => setFecha(e.target.value)} aria-label="Fecha límite" />
        <label className={'boton secundario adjuntar' + (archivo ? ' con' : '')} title="Adjuntar una imagen">
          📎 {archivo ? archivo.name.slice(0, 18) : 'Imagen'}
          <input ref={fichero} type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden onChange={(e) => setArchivo(e.target.files[0] || null)} />
        </label>
        <button className="boton" disabled={enviando || !title.trim()}>{enviando ? 'Añadiendo…' : 'Añadir'}</button>
      </div>
    </form>
  )
}
