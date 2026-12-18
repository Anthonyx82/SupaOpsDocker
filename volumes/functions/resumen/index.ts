// Edge Function «resumen»: devuelve un resumen de las tareas del usuario que la llama.
// Reenvía su JWT a Supabase, así que la seguridad por filas (RLS) sigue mandando: solo ve SUS tareas.
//   POST /functions/v1/resumen   (cabecera Authorization: Bearer <JWT del usuario>)
import { createClient } from 'jsr:@supabase/supabase-js@2'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
}
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json; charset=utf-8' } })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })

  const auth = req.headers.get('Authorization') ?? ''
  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: auth } },
  })

  const { data: { user }, error: errUser } = await supabase.auth.getUser()
  if (errUser || !user) return json({ error: 'No autenticado' }, 401)

  const hoy = new Date().toISOString().slice(0, 10)
  const { data: tareas, error } = await supabase
    .from('tasks')
    .select('id, title, priority, due_date, groups(name)')
    .eq('done', false)
    .order('due_date', { ascending: true, nullsFirst: false })
    .limit(200)
  if (error) return json({ error: error.message }, 500)

  const vencidas = tareas.filter((t) => t.due_date && t.due_date < hoy)
  const deHoy = tareas.filter((t) => t.due_date === hoy)
  const altas = tareas.filter((t) => t.priority === 1)
  const proximas = tareas.filter((t) => t.due_date && t.due_date >= hoy).slice(0, 5)

  const partes = [`Tienes ${tareas.length} ${tareas.length === 1 ? 'tarea pendiente' : 'tareas pendientes'}`]
  if (vencidas.length) partes.push(`${vencidas.length} vencida${vencidas.length === 1 ? '' : 's'}`)
  if (deHoy.length) partes.push(`${deHoy.length} para hoy`)
  if (altas.length) partes.push(`${altas.length} de prioridad alta`)

  return json({
    fecha: hoy,
    usuario: user.email,
    pendientes: tareas.length,
    vencidas: vencidas.length,
    hoy: deHoy.length,
    prioridad_alta: altas.length,
    proximas: proximas.map((t) => ({ titulo: t.title, vence: t.due_date, grupo: t.groups?.name ?? null })),
    mensaje: partes.join(' · ') + '.',
  })
})
