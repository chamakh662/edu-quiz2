
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Trophy,
  ClipboardList,
  Target,
  TrendingUp,
  CalendarDays,
  ArrowRight,
  RefreshCw
} from 'lucide-react'

import api from '../../services/api'
import styles from './StudentResults.module.css'

function StudentResults() {
  const navigate = useNavigate()

  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Récupérer les résultats depuis Django
  const fetchResults = async () => {
    setLoading(true)
    setError('')

    try {
      const response = await api.get('results/history/')
      const data = response.data

      console.log('Données API history :', data)

      // Accepter plusieurs formats de réponse
      let history = []

      if (Array.isArray(data)) {
        history = data
      } else if (Array.isArray(data.results)) {
        history = data.results
      } else if (Array.isArray(data.history)) {
        history = data.history
      } else if (Array.isArray(data.data)) {
        history = data.data
      }

      setResults(history)

      if (!Array.isArray(data) && history.length === 0) {
        console.warn('Aucun tableau de résultats trouvé dans la réponse.')
      }
    } catch (err) {
      console.error('Erreur chargement des résultats :', err)
      setError(
        err.response?.data?.error ||
        'Impossible de charger vos résultats.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchResults()
  }, [])

  // Calcul de la moyenne
  const average = results.length
    ? results.reduce(
        (sum, item) => sum + Number(item.score || 0),
        0
      ) / results.length
    : 0

  // Meilleur score
  const bestScore = results.length
    ? Math.max(
        ...results.map(item => Number(item.score || 0))
      )
    : 0

  // Taux de réussite
  const totalCorrect = results.reduce(
    (sum, item) => sum + Number(item.correct_answers || 0),
    0
  )

  const totalQuestions = results.reduce(
    (sum, item) => sum + Number(item.total_questions || 0),
    0
  )

  const successRate = totalQuestions > 0
    ? (totalCorrect / totalQuestions) * 100
    : 0

  // Format de date
  const formatDate = (date) => {
    if (!date) return 'Date inconnue'

    const parsedDate = new Date(date)

    if (Number.isNaN(parsedDate.getTime())) {
      return 'Date inconnue'
    }

    return parsedDate.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    })
  }

  // Chargement
  if (loading) {
    return (
      <div className={styles.message}>
        Chargement de vos résultats...
      </div>
    )
  }

  // Erreur
  if (error) {
    return (
      <div className={styles.error}>
        <p>{error}</p>

        <button type="button" onClick={fetchResults}>
          <RefreshCw size={17} />
          Réessayer
        </button>
      </div>
    )
  }

  return (
    <div className={styles.container}>

      {/* En-tête */}
      <div className={styles.heading}>
        <div>
          <h1>Mes résultats</h1>
          <p>
            Consulte tes performances et suis ta progression.
          </p>
        </div>

        <div className={styles.headingIcon}>
          <Trophy size={28} />
        </div>
      </div>

      {/* Statistiques */}
      <div className={styles.statsGrid}>

        <div className={styles.statCard}>
          <div className={styles.statIcon}>
            <ClipboardList />
          </div>

          <div>
            <span>Tests terminés</span>
            <h2>{results.length}</h2>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIcon}>
            <TrendingUp />
          </div>

          <div>
            <span>Moyenne générale</span>
            <h2>
              {average.toFixed(2)}
              <small>/20</small>
            </h2>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIcon}>
            <Trophy />
          </div>

          <div>
            <span>Meilleur score</span>
            <h2>
              {bestScore.toFixed(2)}
              <small>/20</small>
            </h2>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIcon}>
            <Target />
          </div>

          <div>
            <span>Taux de réussite</span>
            <h2>
              {successRate.toFixed(0)}
              <small>%</small>
            </h2>
          </div>
        </div>

      </div>

      {/* Liste des résultats */}
      <section className={styles.resultsSection}>

        <div className={styles.sectionHeading}>
          <div>
            <h2>Derniers résultats</h2>
            <p>
              Retrouve les tests que tu as terminés.
            </p>
          </div>

          <button
            type="button"
            className={styles.historyButton}
            onClick={() => navigate('/student/history')}
          >
            Voir l'historique
            <ArrowRight size={16} />
          </button>
        </div>

        {results.length === 0 ? (

          <div className={styles.empty}>
            <Trophy size={42} />

            <h3>Aucun résultat pour le moment</h3>

            <p>
              Termine ton premier test pour voir tes résultats ici.
            </p>

            <button
              type="button"
              onClick={() => navigate('/student/tests')}
            >
              Découvrir les tests
            </button>
          </div>

        ) : (

          <div className={styles.resultsList}>

            {results.slice(0, 5).map((item, index) => {
              const score = Number(item.score || 0)

              return (
                <div
                  className={styles.resultCard}
                  key={item.attempt_id || item.id || index}
                >

                  <div className={styles.resultInfo}>
                    <div className={styles.resultIcon}>
                      <ClipboardList size={21} />
                    </div>

                    <div>
                      <h3>
                        {item.title || 'Test sans titre'}
                      </h3>

                      <p>
                        {item.chapter || 'Chapitre non précisé'}
                      </p>

                      <div className={styles.date}>
                        <CalendarDays size={14} />
                        {formatDate(item.submitted_at)}
                      </div>
                    </div>
                  </div>

                  <div className={styles.resultDetails}>
                    <div className={styles.correctAnswers}>
                      {item.correct_answers || 0}/
                      {item.total_questions || 0}
                      {' '}bonnes réponses
                    </div>

                    <div className={styles.score}>
                      {score.toFixed(2)}
                      <small>/20</small>
                    </div>
                  </div>

                </div>
              )
            })}

          </div>

        )}

      </section>

    </div>
  )
}

export default StudentResults
