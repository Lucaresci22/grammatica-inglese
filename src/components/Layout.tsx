import { useState, type ReactNode } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { IconBook, IconChart, IconCheck, IconHome, IconMore, IconPath, IconPencil, IconRepeat, IconSearch } from './Icons'

export const NAV = [
  { to: '/', label: 'Dashboard', short: 'Home', Icon: IconHome },
  { to: '/percorso', label: 'Percorso didattico', short: 'Percorso', Icon: IconPath },
  { to: '/lezioni', label: 'Lezioni', short: 'Lezioni', Icon: IconBook },
  { to: '/esercizi', label: 'Esercizi', short: 'Esercizi', Icon: IconPencil },
  { to: '/test', label: 'Test e verifiche', short: 'Test', Icon: IconCheck },
  { to: '/ripasso', label: 'Il mio ripasso', short: 'Ripasso', Icon: IconRepeat },
  { to: '/progressi', label: 'Progressi personali', short: 'Progressi', Icon: IconChart },
  { to: '/archivio', label: 'Archivio grammaticale', short: 'Archivio', Icon: IconSearch }
]
const TAB_MAIN = ['/', '/percorso', '/ripasso', '/archivio']

export default function Layout({ children }: { children: ReactNode }) {
  const [more, setMore] = useState(false)
  const loc = useLocation()
  const inMore = !TAB_MAIN.some(p => (p === '/' ? loc.pathname === '/' : loc.pathname.startsWith(p)))
  return (
    <div className="app">
      <nav className="sidebar" aria-label="Navigazione principale">
        <div className="brand">Grammatica Inglese<small>Dal livello A1 al C1</small></div>
        {NAV.map(({ to, label, Icon }) => (
          <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}><Icon />{label}</NavLink>
        ))}
        <div className="sidebar-footer">I progressi sono salvati su questo dispositivo. Esportali da “Progressi personali”.</div>
      </nav>
      <main className="main">{children}</main>
      <nav className="tabbar" aria-label="Navigazione">
        {NAV.filter(n => TAB_MAIN.includes(n.to)).map(({ to, short, Icon }) => (
          <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `tab${isActive ? ' active' : ''}`}><Icon />{short}</NavLink>
        ))}
        <button className={`tab${inMore ? ' active' : ''}`} onClick={() => setMore(true)} aria-haspopup="dialog"><IconMore />Altro</button>
      </nav>
      {more && (
        <div className="more-sheet" role="dialog" aria-label="Altre sezioni" onClick={() => setMore(false)}>
          <div className="more-panel" onClick={e => e.stopPropagation()}>
            {NAV.filter(n => !TAB_MAIN.includes(n.to)).map(({ to, label, Icon }) => (
              <NavLink key={to} to={to} onClick={() => setMore(false)} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}><Icon />{label}</NavLink>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
