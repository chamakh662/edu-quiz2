import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Check, X } from 'lucide-react'
import { teacherApi, errMsg } from '../../services/teacherApi'
import styles from './Teacher.module.css'

const fmt = (d) => new Date(d).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })
const TYPES = { cours: 'Question du cours', complementaire: 'Question complémentaire' }

function TeacherAttemptDetail() {
  const { attemptId } = useParams()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('all')

  useEffect(() => {
    teacherApi.attempt(attemptId).then(setData).catch((e) => setError(errMsg(e)))
  }, [attemptId])

  const status = (q) => (!q.answered ? 'skipped' : q.is_correct ? 'right' : 'wrong')

  const shown = useMemo(() => {
    if (!data) return []
    return data.questions
      .map((q, i) => ({ ...q, number: i + 1 }))
      .filter((q) => filter === 'all' || (filter === 'errors' ? status(q) !== 'right' : status(q) === filter))
  }, [data, filter])

  if (error) {
    return (
      <div className={styles.page}>
        <Link to="/teacher/results" className={styles.btn} style={{ alignSelf: 'flex-start' }}><ArrowLeft size={15} /> Retour</Link>
        <div className={`${styles.msg} ${styles.error}`}>{error}</div>
      </div>
    )
  }
  if (!data) return <div className={styles.empty}>Chargement…</div>

  return (
    <div className={styles.page}>
      <div className={styles.title}>
        <div>
          <Link to="/teacher/results" style={{ fontSize: 12, color: '#2563eb', textDecoration: 'none' }}><ArrowLeft size={12} /> Retour aux résultats</Link>
          <h1>{data.student_name}</h1>
          <p>
            {data.student_email}{data.level ? ` · ${data.level}` : ''} · {data.test_title} · rendu le {fmt(data.submitted_at)}
          </p>
        </div>
        <span className={`${styles.badge} ${data.score >= 10 ? styles.ok : styles.bad}`} style={{ fontSize: 16, padding: '8px 16px' }}>
          {data.score.toFixed(2)}/20
        </span>
      </div>

      <div className={styles.summary}>
        <div className={styles.sumBox}><strong>{data.total_questions}</strong><span>Questions</span></div>
        <div className={`${styles.sumBox} ${styles.good}`}><strong>{data.correct_answers}</strong><span>Bonnes réponses</span></div>
        <div className={`${styles.sumBox} ${styles.bad}`}><strong>{data.wrong_answers}</strong><span>Mauvaises réponses</span></div>
        <div className={`${styles.sumBox} ${styles.none}`}><strong>{data.unanswered}</strong><span>Sans réponse</span></div>
      </div>

      <div className={styles.filters}>
        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="all">Toutes les questions</option>
          <option value="errors">Erreurs et sans réponse</option>
          <option value="wrong">Mauvaises réponses</option>
          <option value="skipped">Sans réponse</option>
          <option value="right">Bonnes réponses</option>
        </select>
        <span style={{ fontSize: 12, color: '#64748b' }}>{shown.length} question(s) affichée(s)</span>
      </div>

      {shown.length === 0 && <div className={styles.empty}>Aucune question dans cette catégorie.</div>}

      {shown.map((q) => (
        <div key={q.question_id} className={`${styles.question} ${styles[status(q)]}`}>
          <div className={styles.qHead}>
            <span>
              <strong>Q{q.number}</strong>{' '}
              <span className={styles.badge}>{TYPES[q.type] || q.type}</span>{' '}
              <span className={`${styles.badge} ${status(q) === 'right' ? styles.ok : status(q) === 'wrong' ? styles.bad : styles.warn}`}>
                {status(q) === 'right' ? 'Correcte' : status(q) === 'wrong' ? 'Incorrecte' : 'Sans réponse'}
              </span>
            </span>
          </div>
          <p className={styles.qText}>{q.text}</p>

          {q.options.map((o) => {
            const chosenWrong = o.selected && !o.is_correct
            return (
              <div key={o.id} className={`${styles.opt} ${o.is_correct ? styles.correct : ''} ${chosenWrong ? styles.chosenWrong : ''}`}>
                {o.is_correct ? <Check size={14} /> : chosenWrong ? <X size={14} /> : null}
                <span>{o.text}</span>
                {o.selected && <span className={styles.tag}>Réponse de l'étudiant</span>}
                {!o.selected && o.is_correct && !q.is_correct && <span className={styles.tag}>Bonne réponse</span>}
              </div>
            )
          })}

          {q.explanation && <div className={styles.explain}><strong>Explication : </strong>{q.explanation}</div>}
        </div>
      ))}
    </div>
  )
}

export default TeacherAttemptDetail