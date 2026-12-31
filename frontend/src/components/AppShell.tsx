import { Building, Check, DollarSign, Kanban, LayoutDashboard, UsersRound } from 'lucide-react'
import { useEffect } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router'
import { formatLongDate, today } from '../lib/dates'
import styles from './AppShell.module.css'

const SECTIONS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/pipeline', label: 'Pipeline', icon: Kanban },
  { to: '/deals', label: 'Deals', icon: DollarSign },
  { to: '/contacts', label: 'Contacts', icon: UsersRound },
  { to: '/organizations', label: 'Organizations', icon: Building },
]

export function AppShell() {
  const { pathname } = useLocation()
  useEffect(() => {
    void window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className={styles.app}>
      <aside className={styles.sidebar}>
        <div className={styles.wordmark}>
          <span className={styles.mark}>
            <Check size={14} strokeWidth={3} aria-hidden />
          </span>
          <b>Accountable</b>
          <em>Sales, in order.</em>
        </div>
        <nav aria-label="Sections">
          {SECTIONS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) => `${styles.section} ${isActive ? styles.current : ''}`}
            >
              <Icon size={17} aria-hidden />
              {label}
            </NavLink>
          ))}
        </nav>
        <p className={styles.date}>{formatLongDate(today())}</p>
      </aside>
      <main className={styles.main}>
        <Outlet />
      </main>
    </div>
  )
}
