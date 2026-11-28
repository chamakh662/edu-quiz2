
import { useEffect, useState } from 'react'
import {
  BookOpen,
  ClipboardList,
  Trophy,
  Clock,
  ArrowRight,
} from 'lucide-react'

import { Link } from 'react-router-dom'
import api from '../../services/api'
import styles from './StudentDashboard.module.css'

function StudentDashboard() {
  const user = JSON.parse(localStorage.getItem('user') || '{}')

  const [statistics, setStatistics] = useState([
    { title: 'Matières', value: '—', icon: BookOpen, description: 'Matières de votre niveau' },
    { title: 'Tests disponibles', value: '—', icon: ClipboardList, description: 'Tests à passer' },
    { title: 'Tests terminés', value: '—', icon: Trophy, description: 'Tests déjà effectués' },
    { title: 'Temps de travail', value: '—', icon: Clock, description: 'Temps consacré aux tests' },
  ])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchStatistics = async () => {
      try {
        const [subjectsResponse, testsResponse, historyResponse] =
          await Promise.all([
            api.get('academics/subjects/'),
            api.get('assessments/published-tests/'),
            api.get('results/history/'),
          ])

        const subjects = subjectsResponse.data
        const tests = testsResponse.data
        const history = historyResponse.data.history || []

        const completedTests = history.length

        // Calcul du temps total en minutes
        const totalMinutes = history.reduce((total, attempt) => {
          if (!attempt.started_at || !attempt.submitted_at) return total

          const start = new Date(attempt.started_at).getTime()
          const end = new Date(attempt.submitted_at).getTime()

          if (Number.isNaN(start) || Number.isNaN(end) || end < start) {
            return total
          }

          return total + (end - start) / 60000
        }, 0)

        const hours = Math.floor(totalMinutes / 60)
        const minutes = Math.round(totalMinutes % 60)

        const formattedTime = hours > 0
          ? `${hours} h ${minutes} min`
          : `${minutes} min`

        setStatistics([
          {
            title: 'Matières',
            value: subjects.length,
            icon: BookOpen,
            description: 'Matières de votre niveau',
          },
          {
            title: 'Tests disponibles',
            value: tests.length,
            icon: ClipboardList,
            description: 'Tests à passer',
          },
          {
            title: 'Tests terminés',
            value: completedTests,
            icon: Trophy,
            description: 'Tests déjà effectués',
          },
          {
            title: 'Temps de travail',
            value: formattedTime,
            icon: Clock,
            description: 'Temps consacré aux tests',
          },
        ])
      } catch (err) {
        console.error('Erreur chargement statistiques:', err)
        setError('Impossible de charger les statistiques.')
      } finally {
        setLoading(false)
      }
    }

    fetchStatistics()
  }, [])

  return (
    <div className={styles.dashboard}>

      <section className={styles.welcome}>
        <div>
          <h1>Bienvenue sur EduQuiz !</h1>
          <p>
            Bonjour {user.email || 'étudiant'}, prêt à tester tes connaissances ?
          </p>
        </div>

        <div className={styles.welcomeIcon}>
          <BookOpen size={48} />
        </div>
      </section>

      {error && <p role="alert">{error}</p>}

      <section className={styles.stats}>
        {statistics.map((stat) => {
          const Icon = stat.icon

          return (
            <div className={styles.statCard} key={stat.title}>
              <div className={styles.statTop}>
                <div className={styles.statIcon}>
                  <Icon size={23} />
                </div>
              </div>

              <h2>{loading ? '...' : stat.value}</h2>
              <h3>{stat.title}</h3>
              <p>{stat.description}</p>
            </div>
          )
        })}
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <div>
            <h2>Commencer à apprendre</h2>
            <p>
              Accède rapidement aux fonctionnalités principales.
            </p>
          </div>
        </div>

        <div className={styles.actions}>

          <div className={styles.actionCard}>
            <div className={styles.actionIcon}>
              <BookOpen size={25} />
            </div>

            <h3>Mes matières</h3>
            <p>
              Découvre les matières et les chapitres de ton niveau.
            </p>

            <Link to="/student/subjects">
              Consulter <ArrowRight size={16} />
            </Link>
          </div>

          <div className={styles.actionCard}>
            <div className={styles.actionIcon}>
              <ClipboardList size={25} />
            </div>

            <h3>Tests disponibles</h3>
            <p>
              Entraîne-toi avec les tests publiés par ton enseignante.
            </p>

            <Link to="/student/tests">
              Voir les tests <ArrowRight size={16} />
            </Link>
          </div>

          <div className={styles.actionCard}>
            <div className={styles.actionIcon}>
              <Trophy size={25} />
            </div>

            <h3>Mes résultats</h3>
            <p>
              Consulte tes notes et les corrections de tes tests.
            </p>

            <Link to="/student/results">
              Mes résultats <ArrowRight size={16} />
            </Link>
          </div>

        </div>
      </section>

    </div>
  )
}

export default StudentDashboard
