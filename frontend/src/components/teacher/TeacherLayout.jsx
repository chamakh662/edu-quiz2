import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  GraduationCap, LayoutDashboard, BookOpen, ClipboardList,
  Sparkles, BarChart3, Upload, Users, UserRound, LogOut,
} from 'lucide-react'
import api from '../../services/api'
import styles from './TeacherLayout.module.css'

const links = [
  { to: '/teacher', label: 'Tableau de bord', icon: LayoutDashboard, end: true },
  { to: '/teacher/courses', label: 'Cours', icon: BookOpen },
  { to: '/teacher/import', label: 'Importer', icon: Upload },
  { to: '/teacher/generate', label: 'Générer', icon: Sparkles },
  { to: '/teacher/tests', label: 'Tests', icon: ClipboardList },
  { to: '/teacher/students', label: 'Étudiants', icon: Users, badge: true },
  { to: '/teacher/results', label: 'Résultats', icon: BarChart3 },
]

function TeacherLayout() {
  const navigate = useNavigate()
  const location = useLocation()
  const [pending, setPending] = useState(0)
  let user = {}
  try { user = JSON.parse(localStorage.getItem('user') || '{}') } catch { /* ignore */ }
  // relu à chaque changement de page, donc à jour après modification du profil
  const fullName = `${user.first_name || ''} ${user.last_name || ''}`.trim()

  // Nombre d'inscriptions en attente (rafraîchi à chaque changement de page)
  useEffect(() => {
    api.get('auth/teacher/students/', { params: { status: 'pending' } })
      .then((r) => setPending(r.data.length))
      .catch(() => {})
  }, [location.pathname])

  const logout = () => {
    ;['access_token', 'refresh_token', 'user'].forEach((k) => localStorage.removeItem(k))
    navigate('/', { replace: true })
  }

  return (
    <div className={styles.layout}>
      <header className={styles.header}>
        <NavLink to="/teacher" className={styles.logo}>
          <div className={styles.logoIcon}><GraduationCap size={25} /></div>
          <div>
            <h2>Edu<span>Quiz</span></h2>
            <p>Espace enseignante</p>
          </div>
        </NavLink>

        <nav className={styles.nav}>
          {links.map(({ to, label, icon: Icon, end, badge }) => (
            <NavLink key={to} to={to} end={end}
              className={({ isActive }) => `${styles.link} ${isActive ? styles.active : ''}`}>
              <Icon size={16} />{label}
              {badge && pending > 0 && <span className={styles.navBadge}>{pending}</span>}
            </NavLink>
          ))}
        </nav>

        <div className={styles.profile}>
          <NavLink to="/teacher/profile" className={styles.profileLink} title="Mon profil">
            <div className={styles.avatar}><UserRound size={21} /></div>
            <div className={styles.info}>
              <strong>{fullName || 'Enseignante'}</strong>
              <span>{user.email || 'Mon compte'}</span>
            </div>
          </NavLink>
          <button className={styles.logout} onClick={logout} title="Déconnexion">
            <LogOut size={18} />
          </button>
        </div>
      </header>

      <main className={styles.content}><Outlet /></main>
      <footer className={styles.footer}>
        EduQuiz · Espace enseignante : cours, tests et évaluations
      </footer>
    </div>
  )
}

export default TeacherLayout