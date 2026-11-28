
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ClipboardList,
  Clock,
  BookOpen,
  FileQuestion,
  RefreshCw,
  Play
} from 'lucide-react'
import api from '../../services/api'
import styles from './StudentTests.module.css'

function StudentTests() {
  const navigate = useNavigate()

  const [tests, setTests] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [startingTest, setStartingTest] = useState(null)

  const fetchTests = async () => {
    setLoading(true)
    setError('')

    try {
      const response = await api.get('assessments/published-tests/')
      setTests(response.data)
    } catch (err) {
      console.error('Erreur chargement des tests :', err)
      setError('Impossible de charger les tests disponibles.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchTests()
  }, [])

  const handleStartTest = async (testId) => {
    setStartingTest(testId)
    setError('')

    try {
      const response = await api.post(
        `results/tests/${testId}/start/`
      )

      navigate(`/student/tests/${testId}`, {
        state: {
          attemptId: response.data.attempt_id,
          startedAt: response.data.started_at,
          duration: response.data.duration
        }
      })
    } catch (err) {
      console.error('Erreur démarrage du test :', err)

      const message =
        err.response?.data?.error ||
        'Impossible de commencer ce test.'

      setError(message)
    } finally {
      setStartingTest(null)
    }
  }

  return (
    <div className={styles.container}>
      <div className={styles.heading}>
        <div>
          <h1>Tests disponibles</h1>
          <p>
            Consulte les tests publiés par ton enseignante
            et prépare-toi à évaluer tes connaissances.
          </p>
        </div>

        <div className={styles.count}>
          <ClipboardList size={23} />
          <span>{tests.length} tests</span>
        </div>
      </div>

      {loading ? (
        <div className={styles.message}>
          Chargement des tests...
        </div>
      ) : error && tests.length === 0 ? (
        <div className={styles.error}>
          <p>{error}</p>
          <button onClick={fetchTests}>
            <RefreshCw size={17} />
            Réessayer
          </button>
        </div>
      ) : tests.length === 0 ? (
        <div className={styles.empty}>
          <ClipboardList size={45} />
          <h3>Aucun test disponible</h3>
          <p>
            Aucun test n'a été publié pour le moment.
            Reviens plus tard !
          </p>
        </div>
      ) : (
        <>
          {error && (
            <div className={styles.error}>
              {error}
            </div>
          )}

          <div className={styles.testGrid}>
            {tests.map((test) => (
              <div className={styles.testCard} key={test.id}>
                <div className={styles.cardTop}>
                  <div className={styles.testIcon}>
                    <ClipboardList size={25} />
                  </div>

                  <span className={styles.available}>
                    Disponible
                  </span>
                </div>

                <h3>{test.title}</h3>

                <div className={styles.chapter}>
                  <BookOpen size={17} />
                  <span>{test.chapter}</span>
                </div>

                <div className={styles.details}>
                  <div>
                    <Clock size={18} />
                    <span>{test.duration} min</span>
                  </div>

                  <div>
                    <FileQuestion size={18} />
                    <span>
                      {test.number_of_questions} questions
                    </span>
                  </div>
                </div>

                <div className={styles.cardFooter}>
                  <span>Évaluation en ligne</span>

                  <button
                    type="button"
                    onClick={() => handleStartTest(test.id)}
                    disabled={startingTest !== null}
                  >
                    <Play size={16} />
                    {startingTest === test.id
                      ? 'Préparation...'
                      : 'Commencer le test'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

export default StudentTests
