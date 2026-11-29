import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, Layers, ClipboardList, CheckCircle2, Sparkles, BarChart3 } from 'lucide-react'
import { teacherApi, errMsg } from '../../services/teacherApi'
import styles from './Teacher.module.css'

function TeacherDashboard() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const user = JSON.parse(localStorage.getItem('user') || '{}')

  useEffect(() => {
    Promise.all([teacherApi.subjects(), teacherApi.chapters(), teacherApi.tests(), teacherApi.students('pending')])
      .then(([subjects, chapters, tests, pending]) => setData({ subjects, chapters, tests, pending }))
      .catch((e) => setError(errMsg(e)))
  }, [])

  const tests = data?.tests || []
  const toValidate = tests.reduce((s, t) => s + (t.number_of_questions - t.number_validated), 0)
  const stats = [
    { label: 'Matières', value: data?.subjects.length, icon: BookOpen },
    { label: 'Chapitres', value: data?.chapters.length, icon: Layers },
    { label: 'Tests (publiés)', value: data ? `${tests.length} (${tests.filter((t) => t.is_published).length})` : null, icon: ClipboardList },
    { label: 'Questions à valider', value: data ? toValidate : null, icon: CheckCircle2 },
  ]

  return (
    <div className={styles.page}>
      <div className={styles.banner}>
        <h1>Bonjour {user.first_name || 'Enseignante'} 👋</h1>
        <p>Gérez vos cours, générez des questions à partir de vos PDF, validez-les puis publiez vos tests.</p>
      </div>

      {data?.pending.length > 0 && (
        <div className={styles.alertBox}>
          <span>🔔 <strong>{data.pending.length}</strong> inscription(s) d'étudiant en attente de validation.</span>
          <Link to="/teacher/students" className={styles.btn}>Examiner</Link>
        </div>
      )}

      {error && <div className={`${styles.msg} ${styles.error}`}>{error}</div>}

      <div className={styles.stats}>
        {stats.map(({ label, value, icon: Icon }) => (
          <div key={label} className={styles.stat}>
            <div className={styles.statIcon}><Icon size={22} /></div>
            <div><strong>{value ?? '–'}</strong><span>{label}</span></div>
          </div>
        ))}
      </div>

      <div className={styles.grid2}>
        <div className={styles.card}>
          <h3>Tests récents</h3>
          {tests.length === 0 && <div className={styles.empty}>Aucun test pour le moment.</div>}
          {tests.slice(0, 5).map((t) => (
            <Link key={t.id} to={`/teacher/tests/${t.id}`} style={{ textDecoration: 'none' }}>
              <div className={styles.row}>
                <span>{t.title}</span>
                <span className={`${styles.badge} ${t.is_published ? styles.ok : styles.warn}`}>
                  {t.is_published ? 'Publié' : 'Brouillon'}
                </span>
              </div>
            </Link>
          ))}
        </div>

        <div className={styles.card}>
          <h3>Actions rapides</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <Link to="/teacher/generate" className={styles.btn}><Sparkles size={16} /> Générer des questions avec l'IA</Link>
            <Link to="/teacher/courses" className={`${styles.btn} ${styles.btnGhost}`}><BookOpen size={16} /> Gérer matières et chapitres</Link>
            <Link to="/teacher/results" className={`${styles.btn} ${styles.btnGhost}`}><BarChart3 size={16} /> Voir les résultats</Link>
          </div>
        </div>
      </div>
    </div>
  )
}

export default TeacherDashboard