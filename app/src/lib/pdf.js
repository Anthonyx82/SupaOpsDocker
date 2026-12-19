// Exporta las tareas a PDF (jsPDF se carga solo cuando se pulsa el botón: no engorda la carga inicial).
import { PRIORIDADES, fechaCorta, vencida } from './utils'

export async function exportarPDF({ titulo, tareas, grupos, usuario }) {
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const ancho = doc.internal.pageSize.getWidth()
  const alto = doc.internal.pageSize.getHeight()
  const nombreGrupo = (id) => grupos.find((g) => g.id === id)?.name || 'Sin grupo'
  let y = 22

  doc.setFont('helvetica', 'bold'); doc.setFontSize(20); doc.setTextColor(79, 70, 229)
  doc.text(titulo, 15, y); y += 7
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(100)
  doc.text(`${usuario} · ${new Date().toLocaleDateString('es-ES', { dateStyle: 'long' })} · ${tareas.length} tareas`, 15, y); y += 10

  const nueva = () => { doc.addPage(); y = 20 }
  for (const t of tareas) {
    const lineas = doc.splitTextToSize(t.title, ancho - 45)
    const extra = t.notes ? doc.splitTextToSize(t.notes, ancho - 45) : []
    const necesita = 8 + lineas.length * 5 + extra.length * 4.5
    if (y + necesita > alto - 15) nueva()
    // casilla
    doc.setDrawColor(120); doc.setLineWidth(0.4); doc.rect(15, y - 3.6, 4.2, 4.2)
    if (t.done) { doc.setDrawColor(34, 197, 94); doc.setLineWidth(0.8); doc.line(15.8, y - 1.4, 17, y - 0.2); doc.line(17, y - 0.2, 18.6, y - 3) }
    doc.setFont('helvetica', t.done ? 'normal' : 'bold'); doc.setFontSize(11)
    doc.setTextColor(t.done ? 140 : 20)
    doc.text(lineas, 23, y); y += lineas.length * 5
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9)
    const meta = [nombreGrupo(t.group_id), `Prioridad ${PRIORIDADES[t.priority].nombre.toLowerCase()}`]
    if (t.due_date) meta.push(`${vencida(t) ? 'VENCIDA · ' : ''}Vence ${fechaCorta(t.due_date)}`)
    doc.setTextColor(vencida(t) ? 200 : 110, vencida(t) ? 40 : 110, vencida(t) ? 40 : 110)
    doc.text(meta.join('  ·  '), 23, y); y += 4.5
    if (extra.length) { doc.setTextColor(90); doc.text(extra, 23, y); y += extra.length * 4.5 }
    y += 3.5
  }
  if (!tareas.length) { doc.setTextColor(120); doc.text('No hay tareas que mostrar.', 15, y) }
  doc.save(`${titulo.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`)
}
