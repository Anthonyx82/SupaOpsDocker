import { useEffect, useState } from 'react'
import { NavLink, Route, Routes, Link } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import { iniciales } from './lib/utils'
import Login from './pages/Login'
import Reset from './pages/Reset'
import Tasks from './pages/Tasks'
import Profile from './pages/Profile'

function Cabecera() {
  const { perfil, user, avatarUrl, salir } = useAuth()
  const [tema, setTema] = useState(() => localStorage.getItem('tema') || '')
  useEffect(() => {
    if (tema) document.documentElement.dataset.tema = tema; else delete document.documentElement.dataset.tema
    tema ? localStorage.setItem('tema', tema) : localStorage.removeItem('tema')
  }, [tema])
  const oscuro = tema ? tema === 'oscuro' : window.matchMedia('(prefers-color-scheme: dark)').matches

  return (
    <header className="cabecera">
      <Link to="/" className="marca"><span className="logo">✓</span> Tareas 82</Link>
      <nav className="menu">
        <NavLink to="/" end>Tareas</NavLink>
        <NavLink to="/perfil">Perfil</NavLink>
      </nav>
      <span className="espacio" />
      <button className="icono" onClick={() => setTema(oscuro ? 'claro' : 'oscuro')} aria-label="Cambiar entre tema claro y oscuro" title="Tema claro / oscuro">{oscuro ? '☀️' : '🌙'}</button>
      <Link to="/perfil" className="avatar" title={user.email}>{avatarUrl ? <img src={avatarUrl} alt="" /> : iniciales(perfil?.display_name || user.email)}</Link>
      <button className="boton secundario" onClick={salir}>Salir</button>
    </header>
  )
}

const NoEncontrada = () => (
  <div className="vacio-grande"><div>🧭</div><p>Esta página no existe.</p><Link className="boton" to="/">Volver a mis tareas</Link></div>
)

export default function App() {
  const { cargando, session, recovery } = useAuth()
  if (cargando) return <div className="pantalla-carga"><span className="logo">✓</span></div>
  if (recovery) return <Reset />
  if (!session) return <Login />
  return (
    <>
      <Cabecera />
      <main className="principal">
        <Routes>
          <Route path="/" element={<Tasks />} />
          <Route path="/perfil" element={<Profile />} />
          <Route path="*" element={<NoEncontrada />} />
        </Routes>
      </main>
    </>
  )
}
