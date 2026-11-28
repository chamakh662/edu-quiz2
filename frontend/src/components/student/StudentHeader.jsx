
import { NavLink, useNavigate } from 'react-router-dom'
import { GraduationCap, UserRound, LogOut } from 'lucide-react'
import styles from './StudentHeader.module.css'

function StudentHeader() {
  const navigate = useNavigate()

  const user = JSON.parse(localStorage.getItem('user') || '{}')

  const fullName = `${user.first_name || ''} ${user.last_name || ''}`.trim()

  const handleLogout = () => {
  localStorage.removeItem('access_token')
  localStorage.removeItem('refresh_token')
  localStorage.removeItem('user')

  navigate('/', { replace: true })
}

  const getLinkClass = ({ isActive }) =>
    isActive ? `${styles.navLink} ${styles.active}` : styles.navLink

  return (
    <header className={styles.header}>
      <NavLink to="/student" className={styles.logo}>
        <div className={styles.logoIcon}>
          <GraduationCap size={25} />
        </div>

        <div className={styles.logoText}>
          <h2>Edu<span>Quiz</span></h2>
          <p>Plateforme de gestion des tests et évaluations en ligne</p>
        </div>
      </NavLink>

      <nav className={styles.navigation}>
        <NavLink to="/student" end className={getLinkClass}>
          Accueil
        </NavLink>

        <NavLink to="/student/subjects" className={getLinkClass}>
          Mes matières
        </NavLink>

        <NavLink to="/student/tests" className={getLinkClass}>
          Tests disponibles
        </NavLink>

        <NavLink to="/student/results" className={getLinkClass}>
          Mes résultats
        </NavLink>

        <NavLink to="/student/history" className={getLinkClass}>
          Historique
        </NavLink>

        <NavLink to="/student/profile" className={getLinkClass}>
          Mon profil
        </NavLink>
      </nav>

      <div className={styles.profile}>
        <button
          type="button"
          className={styles.profileButton}
          onClick={() => navigate('/student/profile')}
          title="Voir mon profil"
        >
          <div className={styles.avatar}>
            <UserRound size={21} />
          </div>

          <div className={styles.userInfo}>
            <strong>{fullName || 'Étudiant'}</strong>
            <span>{user.email || 'Mon compte'}</span>
          </div>
        </button>

        <button
          className={styles.logoutButton}
          onClick={handleLogout}
          title="Déconnexion"
        >
          <LogOut size={18} />
        </button>
      </div>
    </header>
  )
}

export default StudentHeader
