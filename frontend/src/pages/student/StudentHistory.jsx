
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ClipboardList,
  CalendarDays,
  Trophy,
  ArrowRight,
  RefreshCw,
  Clock
} from 'lucide-react'

import api from '../../services/api'
import styles from './StudentHistory.module.css'

function StudentHistory() {
  const navigate = useNavigate()

  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchHistory = async () => {
    setLoading(true)
    setError('')

    try {
      const response = await api.get('results/history/')
      const data = response.data

      let items = []

      if (Array.isArray(data)) {
        items = data
      } else if (Array.isArray(data.results)) {
        items = data.results
      } else if (Array.isArray(data.history)) {
        items = data.history
      } else if (Array.isArray(data.data)) {
        items = data.data
      }

      setHistory(items)
    } catch (err) {
      console.error('Erreur historique :', err)
      setError('Impossible de charger votre historique.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchHistory()
  }, [])

  const formatDate = (date) => {
    if (!date) return 'Date inconnue'

    const parsed = new Date(date)

    if (Number.isNaN(parsed.getTime())) {
      return 'Date inconnue'
    }

    return parsed.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    })
  }

  const getScoreClass = (score) => {
    if (score >= 14) return styles.good
    if (score >= 10) return styles.average
    return styles.low
  }

  if (loading) {
    return (
      <div className={styles.message}>
        Chargement de votre historique...
      </div>
    )
  }

  if (error) {
    return (
      <div className={styles.error}>
        <p>{error}</p>
        <button onClick={fetchHistory}>
          <RefreshCw size={17} /> Réessayer
        </button>
      </div>
    )
  }

  return (
    <div className={styles.container}>
      <div className={styles.heading}>
        <div>
          <h1>Mon historique</h1>
          <p>Retrouve tous les tests que tu as déjà terminés.</p>
        </div>

        <div className={styles.headingIcon}>
          <Clock size={27} />
        </div>
      </div>

      <div className={styles.summary}>
        <div className={styles.summaryIcon}>
          <ClipboardList size={25} />
        </div>

        <div>
          <span>Nombre total de tests terminés</span>
          <h2>{history.length} tests</h2>
        </div>
      </div>

      <section className={styles.historySection}>
        <div className={styles.sectionHeading}>
          <div>
            <h2>Tous mes tests</h2>
            <p>Consulte tes anciens résultats et tes corrections.</p>
          </div>
        </div>

        {history.length === 0 ? (
          <div className={styles.empty}>
            <Trophy size={43} />
            <h3>Aucun test terminé</h3>
            <p>Ton historique apparaîtra ici après ton premier test.</p>

            <button onClick={() => navigate('/student/tests')}>
              Découvrir les tests
            </button>
          </div>
        ) : (
          <div className={styles.historyList}>
            {history.map((item, index) => {
              const score = Number(item.score || 0)

              return (
                <div
                  className={styles.historyCard}
                  key={item.attempt_id || index}
                >
                  <div className={styles.testInfo}>
                    <div className={styles.testIcon}>
                      <ClipboardList size={23} />
                    </div>

                    <div className={styles.testText}>
                      <h3>{item.title || 'Test sans titre'}</h3>
                      <p>{item.chapter || 'Chapitre non précisé'}</p>

                      <div className={styles.date}>
                        <CalendarDays size={15} />
                        <span>{formatDate(item.submitted_at)}</span>
                      </div>
                    </div>
                  </div>

                  <div className={styles.resultInfo}>
                    <div className={styles.answers}>
                      {item.correct_answers || 0}/
                      {item.total_questions || 0} bonnes réponses
                    </div>

                    <div className={`${styles.score} ${getScoreClass(score)}`}>
                      {score.toFixed(2)}/20
                    </div>
                  </div>

                  <button
                    className={styles.detailsButton}
                    onClick={() =>
                      navigate(`/student/history/${item.attempt_id}`)
                    }
                  >
                    Voir les corrections
                    <ArrowRight size={16} />
                  </button>
                </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}

export default StudentHistory
