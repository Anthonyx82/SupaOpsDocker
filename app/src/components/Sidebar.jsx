import { esHoy, vencida } from '../lib/utils'

const VISTAS = [
  ['todas', 'Todas', () => true],
  ['pendientes', 'Pendientes', (t) => !t.done],
  ['hoy', 'Para hoy', (t) => esHoy(t)],
  ['vencidas', 'Vencidas', (t) => vencida(t)],
  ['hechas', 'Hechas', (t) => t.done],
]
export const filtroVista = (vista) => (VISTAS.find((v) => v[0] === vista) || VISTAS[0])[2]

export default function Sidebar({ grupos, tareas, vista, setVista, grupoSel, setGrupoSel, onNuevoGrupo, onEditarGrupo }) {
  const cuenta = (f) => tareas.filter(f).length
  return (
    <aside className="lateral">
      <nav aria-label="Filtros">
        <h3>Vista</h3>
        {VISTAS.map(([id, nombre, f]) => (
          <button key={id} className={'item' + (vista === id ? ' activo' : '')} onClick={() => setVista(id)}>
            <span>{nombre}</span><small>{cuenta(f)}</small>
          </button>
        ))}
      </nav>
      <nav aria-label="Grupos">
        <h3>Grupos <button className="icono mini" onClick={onNuevoGrupo} aria-label="Nuevo grupo" title="Nuevo grupo">＋</button></h3>
        <button className={'item' + (grupoSel === null ? ' activo' : '')} onClick={() => setGrupoSel(null)}>
          <span>Todos los grupos</span><small>{tareas.length}</small>
        </button>
        {grupos.map((g) => (
          <div key={g.id} className={'item grupo' + (grupoSel === g.id ? ' activo' : '')}>
            <button onClick={() => setGrupoSel(g.id)} className="grupo-btn">
              <i className="punto" style={{ background: g.color }} /><span>{g.name}</span>
              <small>{tareas.filter((t) => t.group_id === g.id).length}</small>
            </button>
            <button className="icono mini" onClick={() => onEditarGrupo(g)} aria-label={`Editar ${g.name}`} title="Editar">✎</button>
          </div>
        ))}
        <button className={'item' + (grupoSel === 'ninguno' ? ' activo' : '')} onClick={() => setGrupoSel('ninguno')}>
          <i className="punto" style={{ background: 'var(--apagado)' }} /><span>Sin grupo</span>
          <small>{tareas.filter((t) => !t.group_id).length}</small>
        </button>
      </nav>
    </aside>
  )
}
