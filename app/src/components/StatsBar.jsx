export default function StatsBar({ stats }) {
  if (!stats) return <div className="stats cargando" aria-hidden="true">{[0, 1, 2, 3].map((i) => <div key={i} className="tarjeta esqueleto" />)}</div>
  const pct = stats.total ? Math.round((stats.done / stats.total) * 100) : 0
  return (
    <section className="stats" aria-label="Estadísticas (calculadas en el servidor con una función RPC)">
      <div className="tarjeta"><b>{stats.pending}</b><span>pendientes</span></div>
      <div className="tarjeta ok"><b>{stats.done}</b><span>hechas</span></div>
      <div className={'tarjeta' + (stats.overdue ? ' mal' : '')}><b>{stats.overdue}</b><span>vencidas</span></div>
      <div className="tarjeta progreso">
        <div className="barra" role="progressbar" aria-valuenow={pct} aria-valuemin="0" aria-valuemax="100"><i style={{ width: pct + '%' }} /></div>
        <span>{pct} % completado{stats.due_today ? ` · ${stats.due_today} para hoy` : ''}</span>
      </div>
    </section>
  )
}
