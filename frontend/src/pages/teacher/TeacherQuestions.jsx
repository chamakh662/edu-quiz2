import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Check, CheckCheck, Pencil, Trash2, Eye, Plus } from 'lucide-react'
import { teacherApi, errMsg } from '../../services/teacherApi'
import styles from './Teacher.module.css'

const TYPES = { cours: 'Question du cours', complementaire: 'Question complémentaire' }

function QuestionEditor({ question, onSave, onCancel, adding = false }) {
  const [text, setText] = useState(question.text)
  const [type, setType] = useState(question.type)
  const [explanation, setExplanation] = useState(question.explanation || '')
  const [options, setOptions] = useState(question.options.map(({ text, is_correct }) => ({ text, is_correct })))

  const setCorrect = (i) => setOptions(options.map((o, idx) => ({ ...o, is_correct: idx === i })))
  const setOptText = (i, v) => setOptions(options.map((o, idx) => (idx === i ? { ...o, text: v } : o)))

  return (
    <form onSubmit={(e) => {
      e.preventDefault()
      const again = e.nativeEvent.submitter?.value === 'again'
      onSave({ text, type, explanation, options }, again)
    }}>
      <div className={styles.field}>
        <label>Énoncé</label>
        <textarea rows="3" required value={text} onChange={(e) => setText(e.target.value)} />
      </div>
      <div className={styles.field}>
        <label>Type</label>
        <select value={type} onChange={(e) => setType(e.target.value)}>
          {Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      <label style={{ fontSize: 12, fontWeight: 600, color: '#334155' }}>Propositions (cochez la bonne réponse)</label>
      <div style={{ marginTop: 8 }}>
        {options.map((o, i) => (
          <div key={i} className={styles.optEdit}>
            <input type="radio" name="correct" required checked={o.is_correct} onChange={() => setCorrect(i)} title="Bonne réponse" />
            <input type="text" required maxLength={300} placeholder={`Proposition ${i + 1}`} value={o.text} onChange={(e) => setOptText(i, e.target.value)} />
          </div>
        ))}
      </div>
      <div className={styles.field}>
        <label>Explication</label>
        <textarea rows="2" value={explanation} onChange={(e) => setExplanation(e.target.value)} />
      </div>
      <div className={styles.actions}>
        <button className={styles.btn} value="one">{adding ? 'Ajouter la question' : 'Enregistrer'}</button>
        {adding && <button className={`${styles.btn} ${styles.btnGhost}`} value="again">Ajouter et en saisir une autre</button>}
        <button type="button" className={`${styles.btn} ${styles.btnGhost}`} onClick={onCancel}>{adding ? 'Fermer' : 'Annuler'}</button>
      </div>
      <small style={{ color: '#b45309' }}>
        {adding ? 'Cochez la bonne réponse. La question sera ajoutée « à valider ».' : 'Une question modifiée doit être validée à nouveau.'}
      </small>
    </form>
  )
}

function TeacherQuestions() {
  const { testId } = useParams()
  const [data, setData] = useState(null)
  const [published, setPublished] = useState(false)
  const [editing, setEditing] = useState(null)
  const [adding, setAdding] = useState(false)
  const [formKey, setFormKey] = useState(0)
  const [msg, setMsg] = useState(null)

  const flash = (text, type = 'success') => setMsg({ text, type })
  const load = useCallback(async () => {
    try {
      const [q, tests] = await Promise.all([teacherApi.questions(testId), teacherApi.tests()])
      setData(q)
      setPublished(!!tests.find((t) => t.id === Number(testId))?.is_published)
    } catch (e) { flash(errMsg(e), 'error') }
  }, [testId])

  useEffect(() => { load() }, [load])

  const run = async (fn, ok) => {
    try { await fn(); if (ok) flash(ok); await load() } catch (e) { flash(errMsg(e), 'error') }
  }

  const questions = data?.questions || []
  const pending = questions.filter((q) => !q.is_validated)

  const validateAll = () => run(async () => {
    for (const q of pending) await teacherApi.validateQuestion(q.id)
  }, 'Toutes les questions sont validées.')

  return (
    <div className={styles.page}>
      <div className={styles.title}>
        <div>
          <Link to="/teacher/tests" style={{ fontSize: 12, color: '#2563eb', textDecoration: 'none' }}><ArrowLeft size={12} /> Retour aux tests</Link>
          <h1>{data?.test_title || 'Test'}</h1>
          <p>
            {questions.length - pending.length}/{questions.length} questions validées ·{' '}
            <span className={`${styles.badge} ${published ? styles.ok : styles.warn}`}>{published ? 'Publié' : 'Brouillon'}</span>
          </p>
        </div>
        <div className={styles.actions}>
          <button className={`${styles.btn} ${styles.btnGhost}`} onClick={() => setAdding(true)} disabled={adding}><Plus size={16} /> Ajouter une question</button>
          {pending.length > 0 && <button className={`${styles.btn} ${styles.btnGhost}`} onClick={validateAll}><CheckCheck size={16} /> Tout valider</button>}
          {!published && <button className={styles.btn} onClick={() => run(() => teacherApi.publishTest(testId), 'Test publié.')}><Eye size={16} /> Publier</button>}
        </div>
      </div>

      {msg && <div className={`${styles.msg} ${styles[msg.type]}`}>{msg.text}</div>}
      {adding && (
        <div className={`${styles.question} ${styles.pending}`}>
          <div className={styles.qHead}><strong>Nouvelle question</strong></div>
          <QuestionEditor
            key={formKey}
            adding
            question={{ text: '', type: 'cours', explanation: '', options: [0, 1, 2, 3].map(() => ({ text: '', is_correct: false })) }}
            onCancel={() => setAdding(false)}
            onSave={(payload, again) => run(async () => {
              await teacherApi.addQuestion(testId, payload)
              if (again) setFormKey((k) => k + 1)   // formulaire vidé, prêt pour la suivante
              else setAdding(false)
            }, 'Question ajoutée. Pensez à la valider.')}
          />
        </div>
      )}

      {data && questions.length === 0 && !adding && <div className={styles.empty}>Ce test n'a aucune question. Utilisez « Générer ».</div>}

      {questions.map((q, i) => (
        <div key={q.id} className={`${styles.question} ${q.is_validated ? styles.valid : styles.pending}`}>
          <div className={styles.qHead}>
            <span>
              <strong>Q{i + 1}</strong>{' '}
              <span className={styles.badge}>{TYPES[q.type] || q.type}</span>{' '}
              <span className={`${styles.badge} ${q.is_validated ? styles.ok : styles.warn}`}>{q.is_validated ? 'Validée' : 'À valider'}</span>
            </span>
            {editing !== q.id && (
              <span className={styles.actions}>
                {!q.is_validated && <button className={`${styles.btn} ${styles.btnGhost}`} onClick={() => run(() => teacherApi.validateQuestion(q.id), 'Question validée.')}><Check size={15} /> Valider</button>}
                <button className={styles.icon} onClick={() => setEditing(q.id)} title="Modifier"><Pencil size={16} /></button>
                <button className={`${styles.icon} ${styles.danger}`} title="Supprimer"
                  onClick={() => window.confirm('Supprimer cette question ?') && run(() => teacherApi.deleteQuestion(q.id), 'Question supprimée.')}><Trash2 size={16} /></button>
              </span>
            )}
          </div>

          {editing === q.id ? (
            <QuestionEditor question={q} onCancel={() => setEditing(null)}
              onSave={(payload) => run(async () => { await teacherApi.updateQuestion(q.id, payload); setEditing(null) }, 'Question modifiée, pensez à la valider.')} />
          ) : (
            <>
              <p className={styles.qText}>{q.text}</p>
              {q.options.map((o) => (
                <div key={o.id} className={`${styles.opt} ${o.is_correct ? styles.correct : ''}`}>
                  {o.is_correct && <Check size={14} />}{o.text}
                </div>
              ))}
              {q.explanation && <div className={styles.explain}><strong>Explication : </strong>{q.explanation}</div>}
            </>
          )}
        </div>
      ))}
    </div>
  )
}

export default TeacherQuestions