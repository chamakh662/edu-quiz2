
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  CheckCircle,
  XCircle,
  ClipboardList,
  RefreshCw
} from 'lucide-react'

import api from '../../services/api'
import styles from './StudentAttemptResult.module.css'

function getAnswerText(answer) {
  if (answer === null || answer === undefined) {
    return 'Aucune réponse'
  }

  if (typeof answer === 'object') {
    return answer.text || answer.label || 'Réponse non disponible'
  }

  return String(answer)
}

function StudentAttemptResult() {
  const { attemptId } = useParams()
  const navigate = useNavigate()

  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchResult = async () => {
    setLoading(true)
    setError('')

    try {
      const response = await api.get(
        `results/attempts/${attemptId}/result/`
      )

      console.log('RESULTAT COMPLET :', response.data)
      setResult(response.data)
    } catch (err) {
      console.error('Erreur chargement correction :', err)

      setError(
        err.response?.data?.detail ||
        err.response?.data?.error ||
        'Impossible de charger les corrections.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchResult()
  }, [attemptId])

  if (loading) {
    return (
      <div className={styles.message}>
        Chargement des corrections...
      </div>
    )
  }

  if (error) {
    return (
      <div className={styles.error}>
        <p>{error}</p>
        <button onClick={fetchResult}>
          <RefreshCw size={16} /> Réessayer
        </button>
      </div>
    )
  }

  if (!result) return null

  // IMPORTANT : Django renvoie les questions dans "corrections"
  const questions = Array.isArray(result.corrections)
    ? result.corrections
    : Array.isArray(result.questions)
      ? result.questions
      : []

  return (
    <div className={styles.container}>
      <button
        className={styles.backButton}
        onClick={() => navigate('/student/history')}
      >
        <ArrowLeft size={17} />
        Retour à l'historique
      </button>

      <div className={styles.heading}>
        <div>
          <h1>Correction du test</h1>
          <p>{result.test_title || 'Consulte tes réponses et les corrections.'}</p>
        </div>
        <ClipboardList size={32} />
      </div>

      <div className={styles.scoreCard}>
        <span>Ton score</span>

        <h2>
          {Number(result.score || 0).toFixed(2)}
          <small>/20</small>
        </h2>

        <p>
          {result.correct_answers || 0} bonnes réponses sur{' '}
          {result.total_questions || questions.length} questions
        </p>
      </div>

      {questions.length === 0 ? (
        <div className={styles.error}>
          Les corrections ne contiennent aucune question.
        </div>
      ) : (
        <div className={styles.questionList}>
          {questions.map((question, index) => {
            const isCorrect = Boolean(question.is_correct)

            return (
              <div
                className={styles.questionCard}
                key={question.id || index}
              >
                <div className={styles.questionHeader}>
                  <h3>Question {index + 1}</h3>

                  {isCorrect ? (
                    <span className={styles.correct}>
                      <CheckCircle size={17} />
                      Correcte
                    </span>
                  ) : (
                    <span className={styles.incorrect}>
                      <XCircle size={17} />
                      Incorrecte
                    </span>
                  )}
                </div>

                <p className={styles.questionText}>
                  {question.text || question.question_text}
                </p>

                <div className={styles.answerBox}>
                  <span>Ta réponse</span>
                  <p>
                    {getAnswerText(
                      question.selected_answer ??
                      question.user_answer
                    )}
                  </p>
                </div>

                <div className={styles.correctBox}>
                  <span>Bonne réponse</span>
                  <p>
                    {getAnswerText(
                      question.correct_answer ??
                      question.correct_option
                    )}
                  </p>
                </div>

                {question.explanation && (
                  <div className={styles.explanation}>
                    <strong>Explication :</strong>
                    <p>{question.explanation}</p>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default StudentAttemptResult
