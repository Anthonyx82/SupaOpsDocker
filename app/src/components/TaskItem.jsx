import { PRIORIDADES, esHoy, fechaCorta, vencida } from '../lib/utils'

export default function TaskItem({ tarea, grupo, url, onAlternar, onEditar, onBorrar }) {
  const p = PRIORIDADES[tarea.priority]
  return (
    <li className={'tarea' + (tarea.done ? ' hecha' : '') + (vencida(tarea) ? ' vencida' : '')}>
      <label className="check" title={tarea.done ? 'Marcar como pendiente' : 'Marcar como hecha'}>
        <input type="checkbox" checked={tarea.done} onChange={() => onAlternar(tarea)} aria-label={`Completar: ${tarea.title}`} />
        <span />
      </label>
      <div className="cuerpo">
        <div className="titulo-fila">
          <strong>{tarea.title}</strong>
          <span className={'etiqueta ' + p.clase}>{p.nombre}</span>
          {tarea.due_date && (
            <span className={'etiqueta fecha' + (vencida(tarea) ? ' roja' : esHoy(tarea) ? ' ambar' : '')}>
              📅 {vencida(tarea) ? 'Venció ' : esHoy(tarea) ? 'Hoy · ' : ''}{fechaCorta(tarea.due_date)}
            </span>
          )}
          {grupo && <span className="etiqueta grupo" style={{ '--c': grupo.color }}><i className="punto" style={{ background: grupo.color }} />{grupo.name}</span>}
        </div>
        {tarea.notes && <p className="notas">{tarea.notes}</p>}
      </div>
      {tarea.image_path && (url
        ? <a className="miniatura" href={url} target="_blank" rel="noreferrer" title="Abrir imagen"><img src={url} alt={`Imagen de «${tarea.title}»`} loading="lazy" /></a>
        : <span className="miniatura cargando" />)}
      <div className="acciones">
        <button className="icono" onClick={() => onEditar(tarea)} aria-label={`Editar ${tarea.title}`} title="Editar">✎</button>
        <button className="icono peligro" onClick={() => onBorrar(tarea)} aria-label={`Borrar ${tarea.title}`} title="Borrar">🗑</button>
      </div>
    </li>
  )
}
