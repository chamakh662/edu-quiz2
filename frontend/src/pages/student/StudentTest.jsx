import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import {
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Send,
  LoaderCircle,
  ArrowLeft
} from 'lucide-react'
import api from '../../services/api'
import styles from './StudentTest.module.css'

function StudentTest() {
  const { testId } = useParams()
  const location = useLocation()
  const navigate = useNavigate()

  const attemptId = location.state?.attemptId
  const startedAt = location.state?.startedAt
  const duration = Number(location.state?.duration || 0)

  const [test, setTest] = useState(null)
  const [answers, setAnswers] = useState({})
  const [remaining, setRemaining] = useState(duration * 60)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  const submittedRef = useRef(false)
  const autoSubmitRef = useRef(false)
  const submitRef = useRef(null)

  // Charger les questions du test
  useEffect(() => {
    if (!attemptId || !startedAt || !duration) {
      setError(
        'Tentative introuvable. Retourne à la liste des tests pour commencer.'
      )
      setLoading(false)
      return
    }

    const fetchTest = async () => {
      try {
        const response = await api.get(
          `assessments/tests/${testId}/`
        )
        setTest(response.data)
      } catch (err) {
        console.error('Erreur chargement du test :', err)
        setError(
          err.response?.data?.error ||
          'Impossible de charger les questions du test.'
        )
      } finally {
        setLoading(false)
      }
    }

    fetchTest()
  }, [testId, attemptId, startedAt, duration])

  // Sélectionner une réponse
  const handleAnswerChange = (questionId, optionId) => {
    setAnswers((previous) => ({
      ...previous,
      [questionId]: optionId
    }))
  }

  // Envoyer les réponses au Backend
  const handleSubmit = async (automatic = false) => {
    if (submittedRef.current || submitting || result) return

    submittedRef.current = true
    setSubmitting(true)
    setError('')

    const formattedAnswers = Object.entries(answers).map(
      ([questionId, optionId]) => ({
        question_id: Number(questionId),
        option_id: Number(optionId)
      })
    )

    try {
      await api.post(
        `results/attempts/${attemptId}/submit/`,
        { answers: formattedAnswers }
      )

      const resultResponse = await api.get(
        `results/attempts/${attemptId}/result/`
      )

      setResult(resultResponse.data)
    } catch (err) {
      console.error('Erreur soumission du test :', err)

      const message =
        err.response?.data?.error ||
        'Une erreur est survenue lors de la soumission.'

      setError(
        automatic
          ? `${message} Si le problème persiste, contacte ton enseignante.`
          : message
      )

      // Autoriser une nouvelle tentative manuelle si l'envoi a échoué
      submittedRef.current = false
    } finally {
      setSubmitting(false)
    }
  }

  // Garder la dernière version de la fonction de soumission
  submitRef.current = handleSubmit

  // Chronomètre basé sur l'heure réelle de début
  useEffect(() => {
    if (!startedAt || !duration || result) return

    const updateTimer = () => {
      const startTime = new Date(startedAt).getTime()
      const deadline = startTime + duration * 60 * 1000

      const seconds = Math.max(
        0,
        Math.ceil((deadline - Date.now()) / 1000)
      )

      setRemaining(seconds)

      if (seconds === 0 && !autoSubmitRef.current) {
        autoSubmitRef.current = true
        submitRef.current?.(true)
      }
    }

    updateTimer()

    const interval = setInterval(updateTimer, 1000)

    return () => clearInterval(interval)
  }, [startedAt, duration, result])

  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60)
    const secs = seconds % 60

    return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
  }

  const handleManualSubmit = () => {
    const confirmed = window.confirm(
      'Es-tu sûre de vouloir terminer et envoyer ton test ?'
    )

    if (confirmed) {
      handleSubmit(false)
    }
  }

  // Chargement
  if (loading) {
    return (
      <div className={styles.centerMessage}>
        <LoaderCircle className={styles.spinner} size={32} />
        <p>Chargement du test...</p>
      </div>
    )
  }

  // Erreur avant le chargement du test
  if (error && !test && !result) {
    return (
      <div className={styles.centerMessage}>
        <AlertCircle size={35} />
        <p>{error}</p>
        <button onClick={() => navigate('/student/tests')}>
          <ArrowLeft size={17} />
          Retour aux tests
        </button>
      </div>
    )
  }

  // Résultat et corrections
  if (result) {
    const correctCount =
      result.corrections?.filter((item) => item.is_correct).length || 0

    return (
      <div className={styles.container}>
        <div className={styles.resultHeader}>
          <CheckCircle2 size={45} />

          <h1>Test terminé !</h1>

          <p>{result.test_title}</p>

          <div className={styles.score}>
            {Number(result.score).toFixed(2)} / 20
          </div>

          <p>
            {correctCount} bonne(s) réponse(s) sur {result.total_questions}
          </p>
        </div>

        <h2 className={styles.correctionTitle}>
          Correction du test
        </h2>

        <div className={styles.questions}>
          {result.corrections?.map((item, index) => (
            <div
              className={styles.questionCard}
              key={item.question_id}
            >
              <div className={styles.questionNumber}>
                Question {index + 1}
              </div>

              <h3>{item.question}</h3>

              <div
                className={
                  item.is_correct
                    ? styles.correctAnswerBox
                    : styles.wrongAnswerBox
                }
              >
                {item.is_correct ? (
                  <CheckCircle2 size={19} />
                ) : (
                  <XCircle size={19} />
                )}

                <span>
                  Ta réponse : {item.selected_answer || 'Aucune réponse'}
                </span>
              </div>

              {!item.is_correct && (
                <p className={styles.correctAnswer}>
                  Bonne réponse : {item.correct_answer}
                </p>
              )}

              {item.explanation && (
                <p className={styles.explanation}>
                  Explication : {item.explanation}
                </p>
              )}
            </div>
          ))}
        </div>

        <button
          className={styles.backButton}
          onClick={() => navigate('/student/history')}
        >
          Consulter mon historique
        </button>
      </div>
    )
  }

  if (!test) return null

  const answeredCount = Object.keys(answers).length
  const totalQuestions = test.questions?.length || 0

  return (
    <div className={styles.container}>
      {/* En-tête du test */}
      <div className={styles.testHeader}>
        <div>
          <h1>{test.title}</h1>
          <p>
            Lis attentivement les questions et sélectionne une seule réponse.
          </p>
        </div>

        <div
          className={`${styles.timer} ${
            remaining <= 60 ? styles.timerWarning : ''
          }`}
        >
          <Clock size={22} />
          <span>{formatTime(remaining)}</span>
        </div>
      </div>

      {/* Progression */}
      <div className={styles.progressSection}>
        <div className={styles.progressInfo}>
          <span>Progression</span>

          <strong>
            {answeredCount} / {totalQuestions} réponses
          </strong>
        </div>

        <div className={styles.progressBar}>
          <div
            style={{
              width: totalQuestions
                ? `${(answeredCount / totalQuestions) * 100}%`
                : '0%'
            }}
          />
        </div>
      </div>

      {error && (
        <div className={styles.errorMessage}>
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* Questions */}
      <div className={styles.questions}>
        {test.questions?.map((question, index) => (
          <div
            className={styles.questionCard}
            key={question.id}
          >
            <div className={styles.questionNumber}>
              Question {index + 1}
            </div>

            <h3>{question.text}</h3>

            <div className={styles.options}>
              {question.options?.map((option) => (
                <label
                  key={option.id}
                  className={`${styles.option} ${
                    answers[question.id] === option.id
                      ? styles.selectedOption
                      : ''
                  }`}
                >
                  <input
                    type="radio"
                    name={`question-${question.id}`}
                    value={option.id}
                    checked={answers[question.id] === option.id}
                    onChange={() =>
                      handleAnswerChange(question.id, option.id)
                    }
                    disabled={submitting || remaining <= 0}
                  />

                  <span>{option.text}</span>
                </label>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Soumission */}
      <div className={styles.submitSection}>
        <p>
          {totalQuestions - answeredCount} question(s) sans réponse.
        </p>

        <button
          onClick={handleManualSubmit}
          disabled={submitting || remaining <= 0}
        >
          {submitting ? (
            <>
              <LoaderCircle className={styles.spinner} size={18} />
              Envoi en cours...
            </>
          ) : (
            <>
              <Send size={18} />
              Terminer et envoyer
            </>
          )}
        </button>
      </div>
    </div>
  )
}

export default StudentTest