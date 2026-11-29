import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Upload, FileText, Sparkles, Loader2 } from 'lucide-react'
import { teacherApi, errMsg } from '../../services/teacherApi'
import styles from './Teacher.module.css'

const MAX_MB = 50

function TeacherImportChapter() {
  const navigate = useNavigate()
  const inputRef = useRef(null)
  const [levels, setLevels] = useState([])
  const [subjects, setSubjects] = useState([])
  const [levelId, setLevelId] = useState('')
  const [subjectId, setSubjectId] = useState('')
  const [title, setTitle] = useState('')
  const [file, setFile] = useState(null)
  const [drag, setDrag] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(null)

  useEffect(() => {
    Promise.all([teacherApi.levels(), teacherApi.subjects()])
      .then(([l, s]) => { setLevels(l); setSubjects(s) })
      .catch((e) => setError(errMsg(e)))
  }, [])

  const levelSubjects = subjects.filter((s) => String(s.level) === String(levelId))

  const pick = (f) => {
    if (!f) return
    if (!f.name.toLowerCase().endsWith('.pdf')) return setError('Le fichier doit être un PDF.')
    if (f.size > MAX_MB * 1024 * 1024) return setError(`Le fichier ne doit pas dépasser ${MAX_MB} Mo.`)
    setError('')
    setFile(f)
    if (!title) setTitle(f.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' '))
  }

  const submit = async (e) => {
    e.preventDefault()
    if (!file) return setError('Choisissez un fichier PDF.')
    setError('')
    setLoading(true)
    try {
      const fd = new FormData()
      fd.append('title', title.trim())
      fd.append('subject', subjectId)
      fd.append('course_pdf', file)
      const { data } = await teacherApi.saveChapter(null, fd)
      setDone(data)
    } catch (err) {
      setError(errMsg(err))
    } finally {
      setLoading(false)
    }
  }

  const reset = () => { setDone(null); setFile(null); setTitle('') }

  if (done) {
    return (
      <div className={styles.page}>
        <div className={styles.title}><div><h1>Chapitre importé ✅</h1><p>« {done.title} » est enregistré avec son PDF.</p></div></div>
        <div className={styles.card} style={{ maxWidth: 560, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <button className={styles.btn} onClick={() => navigate(`/teacher/generate?chapter=${done.id}`)}>
            <Sparkles size={16} /> Générer des questions pour ce chapitre
          </button>
          <button className={`${styles.btn} ${styles.btnGhost}`} onClick={reset}><Upload size={16} /> Importer un autre chapitre</button>
          <Link to="/teacher/courses" className={`${styles.btn} ${styles.btnGhost}`}>Voir dans « Cours »</Link>
        </div>
      </div>
    )
  }

  return (
    <div className={styles.page}>
      <div className={styles.title}>
        <div>
          <h1>Importer un chapitre</h1>
          <p>Choisissez la matière, donnez un titre et déposez le PDF du cours.</p>
        </div>
      </div>

      {error && <div className={`${styles.msg} ${styles.error}`}>{error}</div>}

      <form className={styles.card} style={{ maxWidth: 620 }} onSubmit={submit}>
        <div className={styles.field}>
          <label htmlFor="level">Niveau</label>
          <select id="level" required value={levelId} onChange={(e) => { setLevelId(e.target.value); setSubjectId('') }}>
            <option value="">— Choisir un niveau —</option>
            {levels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
          {levels.length === 0 && <small style={{ color: '#b45309' }}>Aucun niveau. Créez-en un dans « Cours ».</small>}
        </div>

        <div className={styles.field}>
          <label htmlFor="subject">Matière</label>
          <select id="subject" required disabled={!levelId} value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
            <option value="">— Choisir une matière —</option>
            {levelSubjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          {levelId && levelSubjects.length === 0 && <small style={{ color: '#b45309' }}>Aucune matière pour ce niveau. Ajoutez-en une dans « Cours ».</small>}
        </div>

        <div className={styles.field}>
          <label htmlFor="title">Titre du chapitre</label>
          <input id="title" type="text" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex : Chapitre 1 – Logique floue" />
        </div>

        <div className={styles.field}>
          <label>Fichier PDF</label>
          <div
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDrag(true) }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files[0]) }}
            style={{ border: `2px dashed ${drag ? '#2563eb' : '#cbd5e1'}`, background: drag ? '#eff6ff' : '#f8fafc',
              borderRadius: 12, padding: '28px 16px', textAlign: 'center', cursor: 'pointer', color: '#475569', fontSize: 13 }}
          >
            {file ? (
              <><FileText size={22} color="#2563eb" /><br /><strong>{file.name}</strong><br /><small>{(file.size / 1024 / 1024).toFixed(2)} Mo · cliquez pour changer</small></>
            ) : (
              <><Upload size={22} /><br />Glissez le PDF ici ou cliquez pour parcourir<br /><small>PDF uniquement, {MAX_MB} Mo maximum</small></>
            )}
            <input ref={inputRef} type="file" accept="application/pdf" hidden onChange={(e) => pick(e.target.files[0])} />
          </div>
        </div>

        <button className={styles.btn} disabled={loading || !file || !subjectId}>
          {loading ? <><Loader2 size={16} className={styles.spin} /> Import en cours…</> : <><Upload size={16} /> Importer le chapitre</>}
        </button>
      </form>
    </div>
  )
}

export default TeacherImportChapter