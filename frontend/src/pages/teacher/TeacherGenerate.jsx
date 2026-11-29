import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Sparkles, Loader2 } from 'lucide-react'
import { teacherApi, errMsg } from '../../services/teacherApi'
import styles from './Teacher.module.css'

function TeacherGenerate() {
  const navigate = useNavigate()
  const [params] = useSearchParams()

  const [levels, setLevels] = useState([])
  const [subjects, setSubjects] = useState([])
  const [chapters, setChapters] = useState([])

  const [levelId, setLevelId] = useState('')
  const [subjectId, setSubjectId] = useState('')
  const [chapterId, setChapterId] = useState('')
  const [count, setCount] = useState(10)
  const [duration, setDuration] = useState(30)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([teacherApi.levels(), teacherApi.subjects(), teacherApi.chapters()])
      .then(([l, s, c]) => {
        setLevels(l); setSubjects(s); setChapters(c)

        // Présélection depuis « Importer un chapitre » (?chapter=ID)
        const pre = c.find((x) => String(x.id) === params.get('chapter'))
        const subject = pre && s.find((x) => x.id === pre.subject)
        if (pre && subject) {
          setLevelId(String(subject.level))
          setSubjectId(String(subject.id))
          setChapterId(String(pre.id))
        }
      })
      .catch((e) => setError(errMsg(e)))
  }, [params])

  const levelSubjects = subjects.filter((s) => String(s.level) === levelId)
  const subjectChapters = chapters.filter((c) => String(c.subject) === subjectId)
  const chapter = chapters.find((c) => String(c.id) === chapterId)

  const changeLevel = (v) => { setLevelId(v); setSubjectId(''); setChapterId('') }
  const changeSubject = (v) => { setSubjectId(v); setChapterId('') }

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const { data } = await teacherApi.generate(Number(chapterId), Number(count), Number(duration))
      navigate(`/teacher/tests/${data.test_id}`)
    } catch (err) {
      setError(errMsg(err))
      setLoading(false)
    }
  }

  const canSubmit = chapterId && chapter?.course_pdf && !loading

  return (
    <div className={styles.page}>
      <div className={styles.title}>
        <div>
          <h1>Générer des questions</h1>
          <p>L'IA lit le PDF du chapitre et propose des QCM. Vous les relirez, corrigerez et validerez avant publication.</p>
        </div>
      </div>

      {error && <div className={`${styles.msg} ${styles.error}`}>{error}</div>}

      <form className={styles.card} style={{ maxWidth: 560 }} onSubmit={submit}>
        <div className={styles.field}>
          <label htmlFor="level">1. Niveau</label>
          <select id="level" required value={levelId} onChange={(e) => changeLevel(e.target.value)}>
            <option value="">— Choisir un niveau —</option>
            {levels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        </div>

        <div className={styles.field}>
          <label htmlFor="subject">2. Matière</label>
          <select id="subject" required disabled={!levelId} value={subjectId} onChange={(e) => changeSubject(e.target.value)}>
            <option value="">— Choisir une matière —</option>
            {levelSubjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          {levelId && levelSubjects.length === 0 && <small style={{ color: '#b45309' }}>Aucune matière dans ce niveau. Ajoutez-en dans « Cours ».</small>}
        </div>

        <div className={styles.field}>
          <label htmlFor="chapter">3. Chapitre</label>
          <select id="chapter" required disabled={!subjectId} value={chapterId} onChange={(e) => setChapterId(e.target.value)}>
            <option value="">— Choisir un chapitre —</option>
            {subjectChapters.map((c) => (
              <option key={c.id} value={c.id} disabled={!c.course_pdf}>
                {c.title}{c.course_pdf ? '' : ' (sans PDF)'}
              </option>
            ))}
          </select>
          {subjectId && subjectChapters.length === 0 && <small style={{ color: '#b45309' }}>Aucun chapitre dans cette matière. Utilisez « Importer ».</small>}
          {chapter && !chapter.course_pdf && <small style={{ color: '#b45309' }}>Ce chapitre n'a pas de PDF.</small>}
        </div>

        <div className={styles.grid2} style={{ gap: 14 }}>
          <div className={styles.field}>
            <label htmlFor="count">Nombre de questions (1 à 50)</label>
            <input id="count" type="number" min="1" max="50" required value={count} onChange={(e) => setCount(e.target.value)} />
          </div>
          <div className={styles.field}>
            <label htmlFor="duration">Durée du test (minutes)</label>
            <input id="duration" type="number" min="1" max="600" required value={duration} onChange={(e) => setDuration(e.target.value)} />
          </div>
        </div>

        <button className={styles.btn} disabled={!canSubmit}>
          {loading ? <><Loader2 size={16} className={styles.spin} /> Génération en cours…</> : <><Sparkles size={16} /> Générer</>}
        </button>
        {loading && <p style={{ fontSize: 12, color: '#64748b' }}>Cela peut prendre jusqu'à une minute, ne quittez pas la page.</p>}
      </form>
    </div>
  )
}

export default TeacherGenerate