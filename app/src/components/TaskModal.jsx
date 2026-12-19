import { useState } from 'react'
import Modal from './Modal'
import { PRIORIDADES } from '../lib/utils'

export default function TaskModal({ tarea, grupos, url, onGuardar, onClose }) {
  const [title, setTitle] = useState(tarea.title)
  const [notes, setNotes] = useState(tarea.notes || '')
  const [group_id, setGrupo] = useState(tarea.group_id ? String(tarea.group_id) : '')
  const [priority, setPrioridad] = useState(tarea.priority)
  const [due_date, setFecha] = useState(tarea.due_date || '')
  const [archivo, setArchivo] = useState(null)
  const [quitar, setQuitar] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const vista = archivo ? URL.createObjectURL(archivo) : !quitar && tarea.image_path ? url : null

  const guardar = async (e) => {
    e.preventDefault()
    setGuardando(true)
    const r = await onGuardar(tarea, { title: title.trim(), notes: notes.trim() || null, group_id: group_id ? Number(group_id) : null, priority: Number(priority), due_date: due_date || null }, { archivo, quitarImagen: quitar })
    setGuardando(false)
    if (r) onClose()
  }

  return (
    <Modal titulo="Editar tarea" onClose={onClose}>
      <form className="formulario" onSubmit={guardar}>
        <label>Título<input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} required autoFocus /></label>
        <label>Notas<textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} maxLength={4000} placeholder="Detalles, enlaces, lo que necesites…" /></label>
        <div className="dos">
          <label>Grupo
            <select value={group_id} onChange={(e) => setGrupo(e.target.value)}>
              <option value="">Sin grupo</option>
              {grupos.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
            </select>
          </label>
          <label>Prioridad
            <select value={priority} onChange={(e) => setPrioridad(e.target.value)}>
              {Object.entries(PRIORIDADES).map(([k, v]) => <option key={k} value={k}>{v.nombre}</option>)}
            </select>
          </label>
        </div>
        <label>Fecha límite<input type="date" value={due_date} onChange={(e) => setFecha(e.target.value)} /></label>
        <div className="imagen-edit">
          {vista ? <img src={vista} alt="Imagen de la tarea" /> : <span className="vacio">Sin imagen</span>}
          <div className="botones-fila">
            <label className="boton secundario">Cambiar imagen
              <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden onChange={(e) => { setArchivo(e.target.files[0] || null); setQuitar(false) }} />
            </label>
            {(tarea.image_path || archivo) && <button type="button" className="boton secundario" onClick={() => { setArchivo(null); setQuitar(true) }}>Quitar</button>}
          </div>
        </div>
        <footer className="modal-pie">
          <button type="button" className="boton secundario" onClick={onClose}>Cancelar</button>
          <button className="boton" disabled={guardando || !title.trim()}>{guardando ? 'Guardando…' : 'Guardar'}</button>
        </footer>
      </form>
    </Modal>
  )
}
