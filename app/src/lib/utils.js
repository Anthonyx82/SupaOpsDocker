export const PRIORIDADES = {
  1: { nombre: 'Alta', clase: 'p1' },
  2: { nombre: 'Normal', clase: 'p2' },
  3: { nombre: 'Baja', clase: 'p3' },
}

export const COLORES = ['#6366f1', '#22c55e', '#f59e0b', '#ef4444', '#06b6d4', '#ec4899', '#8b5cf6', '#64748b']

const hoyISO = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
export const hoy = hoyISO

export const vencida = (t) => !t.done && t.due_date && t.due_date < hoyISO()
export const esHoy = (t) => !t.done && t.due_date === hoyISO()

export function fechaCorta(iso) {
  if (!iso) return ''
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: y === new Date().getFullYear() ? undefined : 'numeric' })
}

export const iniciales = (nombre = '') =>
  nombre.trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase() || '').join('') || '?'

// Reduce la imagen antes de subirla (máx. 1600 px, JPEG al 82 %): menos datos, subida más rápida y siempre bajo el límite del bucket.
export async function reducirImagen(file, max = 1600, calidad = 0.82) {
  if (!file.type.startsWith('image/') || file.type === 'image/gif') return file
  const bmp = await createImageBitmap(file)
  const escala = Math.min(1, max / Math.max(bmp.width, bmp.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bmp.width * escala)
  canvas.height = Math.round(bmp.height * escala)
  canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height)
  const blob = await new Promise((ok) => canvas.toBlob(ok, 'image/jpeg', calidad))
  return blob && blob.size < file.size ? new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }) : file
}

export const extension = (file) => (file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : file.type === 'image/gif' ? 'gif' : 'jpg')

export function mensajeError(error) {
  const m = (error?.message || String(error || '')).toLowerCase()
  if (m.includes('invalid login')) return 'Correo o contraseña incorrectos.'
  if (m.includes('email not confirmed')) return 'Aún no has confirmado tu correo. Revisa tu bandeja de entrada.'
  if (m.includes('already registered') || m.includes('already been registered')) return 'Ese correo ya tiene una cuenta. Prueba a entrar o a recuperar la contraseña.'
  if (m.includes('password should be') || m.includes('weak')) return 'La contraseña es demasiado débil (mínimo 6 caracteres).'
  if (m.includes('rate limit') || m.includes('too many') || m.includes('seconds')) return 'Demasiados intentos seguidos. Espera un momento y vuelve a probar.'
  if (m.includes('failed to fetch') || m.includes('network')) return 'No hay conexión con el servidor.'
  if (m.includes('mime') || m.includes('not supported')) return 'Ese tipo de archivo no está permitido (usa JPG, PNG o WebP).'
  if (m.includes('exceeded') || m.includes('too large') || m.includes('size')) return 'El archivo es demasiado grande.'
  return error?.message || 'Ha ocurrido un error inesperado.'
}
