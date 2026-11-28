
import { Outlet } from 'react-router-dom'
import StudentHeader from './StudentHeader'
import styles from './StudentLayout.module.css'

function StudentLayout() {
  return (
    <div className={styles.layout}>
      <StudentHeader />

      <main className={styles.content}>
        <Outlet />
      </main>

      <footer className={styles.footer}>
        EduQuiz · Votre espace universitaire d'apprentissage et d'évaluation
      </footer>
    </div>
  )
}

export default StudentLayout
