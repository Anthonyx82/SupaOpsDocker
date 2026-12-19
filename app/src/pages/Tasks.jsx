import { useMemo, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useTaskData } from '../hooks/useTaskData'
import Sidebar, { filtroVista } from '../components/Sidebar'
import StatsBar from '../components/StatsBar'
import TaskForm from '../components/TaskForm'
import TaskItem from '../components/TaskItem'
import TaskModal from '../components/TaskModal'
import GroupModal from '../components/GroupModal'
import SummaryModal from '../components/SummaryModal'
import { exportarPDF } from '../lib/pdf'
import { useToast } from '../context/ToastContext'

const orden = (a, b) =>
  Number(a.done) - Number(b.done) ||
  a.priority - b.priority ||
  (a.due_date || '9999').localeCompare(b.due_date || '9999') ||
  b.id - a.id

export default function Tasks() {
  const { user, perfil } = useAuth()
  const toast = useToast()
  const d = useTaskData(user)
  const [vista, setVista] = useState('pendientes')
  const [grupoSel, setGrupoSel] = useState(null)       // null = todos · 'ninguno' = sin grupo · id
  const [busca, setBusca] = useState('')
  const [modal, setModal] = useState(null)

  const lista = useMemo(() => {
    const q = busca.trim().toLowerCase()
    const porVista = filtroVista(vista)
    return d.tareas
      .filter(porVista)
      .filter((t) => (grupoSel === null ? true : grupoSel === 'ninguno' ? !t.group_id : t.group_id === grupoSel))
      .filter((t) => !q || t.title.toLowerCase().includes(q) || (t.notes || '').toLowerCase().includes(q))
      .sort(orden)
  }, [d.tareas, vista, grupoSel, busca])

  const grupoDe = (id) => d.grupos.find((g) => g.id === id)
  const nombreFiltro = typeof grupoSel === 'number' ? grupoDe(grupoSel)?.name : grupoSel === 'ninguno' ? 'Sin grupo' : 'Todas las tareas'

  const pdf = async () => {
    try { await exportarPDF({ titulo: nombreFiltro || 'Tareas', tareas: lista, grupos: d.grupos, usuario: perfil?.display_name || user.email }) }
    catch { toast.error('No se pudo generar el PDF.') }
  }

  const borrar = (t) => { if (window.confirm(`¿Borrar «${t.title}»?`)) d.borrarTarea(t) }

  return (
    <div className="panel">
      <Sidebar grupos={d.grupos} tareas={d.tareas} vista={vista} setVista={setVista} grupoSel={grupoSel} setGrupoSel={setGrupoSel}
        onNuevoGrupo={() => setModal({ tipo: 'grupo' })} onEditarGrupo={(g) => setModal({ tipo: 'grupo', grupo: g })} />

      <section className="contenido">
        <div className="saludo">
          <h1>Hola, {perfil?.display_name || user.email.split('@')[0]}</h1>
          <span className={'en-vivo ' + (d.estado === 'en vivo' ? 'ok' : 'no')} title="Los cambios hechos en otra pestaña o dispositivo aparecen aquí al instante (Supabase Realtime)">
            <i /> {d.estado}
          </span>
        </div>

        <StatsBar stats={d.stats} />
        <TaskForm grupos={d.grupos} grupoPorDefecto={grupoSel} onAnadir={d.anadirTarea} />

        <div className="barra-herramientas">
          <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar en títulos y notas…" aria-label="Buscar" />
          <button className="boton secundario" onClick={() => setModal({ tipo: 'resumen' })} title="Resumen generado por una Edge Function">✨ Resumen</button>
          <button className="boton secundario" onClick={pdf} disabled={!lista.length} title="Descargar las tareas que ves como PDF">⬇ PDF</button>
        </div>

        {d.cargando ? <p className="apagado centro">Cargando tus tareas…</p> : lista.length === 0 ? (
          <div className="vacio-grande">
            <div>🗒️</div>
            <p>{d.tareas.length === 0 ? 'Aún no tienes tareas. Escribe la primera arriba.' : 'No hay tareas con estos filtros.'}</p>
          </div>
        ) : (
          <ul className="lista">
            {lista.map((t) => (
              <TaskItem key={t.id} tarea={t} grupo={grupoDe(t.group_id)} url={d.urls[t.image_path]}
                onAlternar={d.alternar} onEditar={(x) => setModal({ tipo: 'tarea', tarea: x })} onBorrar={borrar} />
            ))}
          </ul>
        )}
      </section>

      {modal?.tipo === 'tarea' && <TaskModal tarea={modal.tarea} grupos={d.grupos} url={d.urls[modal.tarea.image_path]} onGuardar={d.editarTarea} onClose={() => setModal(null)} />}
      {modal?.tipo === 'grupo' && <GroupModal grupo={modal.grupo} onGuardar={d.guardarGrupo} onBorrar={async (g) => { await d.borrarGrupo(g); setGrupoSel(null) }} onClose={() => setModal(null)} />}
      {modal?.tipo === 'resumen' && <SummaryModal onClose={() => setModal(null)} />}
    </div>
  )
}
