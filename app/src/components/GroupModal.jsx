import { useState } from 'react'
import Modal from './Modal'
import { COLORES } from '../lib/utils'

export default function GroupModal({ grupo, onGuardar, onBorrar, onClose }) {
  const [name, setName] = useState(grupo?.name || '')
  const [color, setColor] = useState(grupo?.color || COLORES[0])
  const [confirmar, setConfirmar] = useState(false)

  const guardar = async (e) => {
    e.preventDefault()
    const r = await onGuardar({ id: grupo?.id, name: name.trim(), color })
    if (r) onClose()
  }

  return (
    <Modal titulo={grupo ? 'Editar grupo' : 'Nuevo grupo'} onClose={onClose} ancho={420}>
      <form className="formulario" onSubmit={guardar}>
        <label>Nombre<input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} required autoFocus placeholder="Casa, Trabajo, Estudios…" /></label>
        <div>
          <span className="etiqueta-campo">Color</span>
          <div className="colores">
            {COLORES.map((c) => (
              <button type="button" key={c} className={'color' + (c === color ? ' sel' : '')} style={{ background: c }} onClick={() => setColor(c)} aria-label={`Color ${c}`} aria-pressed={c === color} />
            ))}
          </div>
        </div>
        <footer className="modal-pie">
          {grupo && (confirmar
            ? <button type="button" className="boton peligro" onClick={async () => { await onBorrar(grupo); onClose() }}>Sí, borrar (las tareas pasan a «Sin grupo»)</button>
            : <button type="button" className="boton secundario peligro-txt" onClick={() => setConfirmar(true)}>Borrar grupo</button>)}
          <span className="espacio" />
          <button type="button" className="boton secundario" onClick={onClose}>Cancelar</button>
          <button className="boton" disabled={!name.trim()}>Guardar</button>
        </footer>
      </form>
    </Modal>
  )
}
