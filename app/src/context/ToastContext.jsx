import { createContext, useCallback, useContext, useRef, useState } from 'react'

const ToastCtx = createContext(null)
export const useToast = () => useContext(ToastCtx)

export function ToastProvider({ children }) {
  const [items, setItems] = useState([])
  const id = useRef(0)
  const quitar = useCallback((n) => setItems((l) => l.filter((x) => x.id !== n)), [])
  const mostrar = useCallback((texto, tipo = 'info') => {
    const n = ++id.current
    setItems((l) => [...l.slice(-3), { id: n, texto, tipo }])
    setTimeout(() => quitar(n), tipo === 'error' ? 6000 : 3500)
  }, [quitar])
  const api = useRef({ ok: (t) => mostrar(t, 'ok'), error: (t) => mostrar(t, 'error'), info: (t) => mostrar(t, 'info') })
  api.current.ok = (t) => mostrar(t, 'ok'); api.current.error = (t) => mostrar(t, 'error'); api.current.info = (t) => mostrar(t, 'info')

  return (
    <ToastCtx.Provider value={api.current}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={`toast ${t.tipo}`} onClick={() => quitar(t.id)}>{t.texto}</div>
        ))}
      </div>
    </ToastCtx.Provider>
  )
}
