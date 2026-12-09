import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { LifeBuoy, LogOut, Menu, X } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { ROLE_LABELS } from '../../constants'
import { NAV_ITEMS } from './navItems'

export default function AppLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const items = NAV_ITEMS.filter((i) => i.roles.includes(user.perfil))

  function sair() {
    logout()
    navigate('/login')
  }

  return (
    <div className="layout">
      <header className="mobile-topbar">
        <div className="mobile-topbar-brand">
          <LifeBuoy size={20} strokeWidth={1.8} />
          <span>Chamados</span>
        </div>
        <button
          type="button"
          className="mobile-menu-btn"
          onClick={() => setMenuOpen((open) => !open)}
          aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </header>

      {menuOpen && <div className="sidebar-backdrop" onClick={() => setMenuOpen(false)} />}

      <aside className={`sidebar${menuOpen ? ' open' : ''}`}>
        <div className="sidebar-brand">
          <LifeBuoy size={20} strokeWidth={1.8} />
          <h2>Chamados</h2>
        </div>

        <nav>
          {items.map((i) => {
            const Icon = i.icon
            return (
              <NavLink key={i.to} to={i.to} onClick={() => setMenuOpen(false)}>
                {Icon && <Icon size={18} strokeWidth={1.75} />}
                <span>{i.label}</span>
              </NavLink>
            )
          })}
        </nav>

        <div className="sidebar-user">
          <div className="sidebar-user-name">{user.nome}</div>
          <small>{ROLE_LABELS[user.perfil]}</small>
          <button type="button" className="link-button" onClick={sair}>
            <LogOut size={16} strokeWidth={1.75} />
            <span>Sair</span>
          </button>
        </div>
      </aside>

      <main className="content">
        <Outlet />
      </main>
    </div>
  )
}
