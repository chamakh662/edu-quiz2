
import { NavLink, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  BookOpen,
  ClipboardList,
  Trophy,
  History,
  UserRound,
  LogOut,
} from 'lucide-react'

import styles from './StudentSidebar.module.css'

function StudentSidebar() {
  const navigate = useNavigate()

  const menuItems = [
    { label: 'Tableau de bord', path: '/student', icon: LayoutDashboard },
    { label: 'Mes matières', path: '/student/subjects', icon: BookOpen },
    { label: 'Tests disponibles', path: '/student/tests', icon: ClipboardList },
    { label: 'Mes résultats', path: '/student/results', icon: Trophy },
    { label: 'Historique', path: '/student/history', icon: History },
    { label: 'Mon profil', path: '/student/profile', icon: UserRound },
  ]

  const handleLogout = () => {
    localStorage.removeItem('access_token')
    localStorage.removeItem('refresh_token')
    localStorage.removeItem('user')
    navigate('/login')
  }

  return (
    <aside className={styles.sidebar}>
      <div className={styles.logo}>
        <h2>Edu<span>Quiz</span></h2>
        <p>Espace étudiant</p>
      </div>

      <nav className={styles.navigation}>
        {menuItems.map((item) => {
          const Icon = item.icon

          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/student'}
              className={({ isActive }) =>
                `${styles.navItem} ${isActive ? styles.active : ''}`
              }
            >
              <Icon size={20} />
              <span>{item.label}</span>
            </NavLink>
          )
        })}
      </nav>

      <button className={styles.logout} onClick={handleLogout}>
        <LogOut size={20} />
        <span>Déconnexion</span>
      </button>
    </aside>
  )
}

export default StudentSidebar
