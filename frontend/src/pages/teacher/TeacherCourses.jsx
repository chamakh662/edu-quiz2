import { useCallback, useEffect, useState } from 'react'
import { Plus, Pencil, Trash2, FileText, X } from 'lucide-react'
import { teacherApi, errMsg } from '../../services/teacherApi'
import styles from './Teacher.module.css'

const MEDIA = 'http://127.0.0.1:8000'

function TeacherCourses() {
  const [levels, setLevels] = useState([])
  const [subjects, setSubjects] = useState([])
  const [chapters, setChapters] = useState([])
  const [levelId, setLevelId] = useState(null)
  const [subjectId, setSubjectId] = useState(null)
  const [msg, setMsg] = useState(null)

  const [levelName, setLevelName] = useState('')
  const [subjectName, setSubjectName] = useState('')
  const [chapter, setChapter] = useState({ id: null, title: '', file: null })

  const flash = (text, type = 'success') => setMsg({ text, type })
  const fail = (e) => flash(errMsg(e), 'error')

  const loadLevels = useCallback(() => teacherApi.levels().then(setLevels).catch(fail), [])
  const loadSubjects = useCallback(() => teacherApi.subjects().then(setSubjects).catch(fail), [])
  const loadChapters = useCallback(
    (sid) => (sid ? teacherApi.chapters(sid).then(setChapters).catch(fail) : setChapters([])), [])

  useEffect(() => { loadLevels(); loadSubjects() }, [loadLevels, loadSubjects])
  useEffect(() => { loadChapters(subjectId) }, [subjectId, loadChapters])

  const levelSubjects = subjects.filter((s) => s.level === levelId)

  const run = async (fn, ok) => {
    try { await fn(); flash(ok) } catch (e) { fail(e) }
  }

  const addLevel = (e) => {
    e.preventDefault()
    if (!levelName.trim()) return
    run(async () => { await teacherApi.createLevel(levelName.trim()); setLevelName(''); await loadLevels() }, 'Niveau ajouté.')
  }
  const renameLevel = (l) => {
    const name = window.prompt('Nouveau nom du niveau :', l.name)
    if (name?.trim()) run(async () => { await teacherApi.updateLevel(l.id, name.trim()); await loadLevels(); await loadSubjects() }, 'Niveau modifié.')
  }
  const removeLevel = (l) => {
    if (!window.confirm(`Supprimer le niveau « ${l.name} » avec ses matières, chapitres et tests ?`)) return
    run(async () => { await teacherApi.deleteLevel(l.id); if (levelId === l.id) { setLevelId(null); setSubjectId(null) } await loadLevels(); await loadSubjects() }, 'Niveau supprimé.')
  }

  const addSubject = (e) => {
    e.preventDefault()
    if (!subjectName.trim() || !levelId) return
    run(async () => { await teacherApi.createSubject({ name: subjectName.trim(), level: levelId }); setSubjectName(''); await loadSubjects() }, 'Matière ajoutée.')
  }
  const renameSubject = (s) => {
    const name = window.prompt('Nouveau nom de la matière :', s.name)
    if (name?.trim()) run(async () => { await teacherApi.updateSubject(s.id, { name: name.trim() }); await loadSubjects() }, 'Matière modifiée.')
  }
  const removeSubject = (s) => {
    if (!window.confirm(`Supprimer la matière « ${s.name} » avec ses chapitres et tests ?`)) return
    run(async () => { await teacherApi.deleteSubject(s.id); if (subjectId === s.id) setSubjectId(null); await loadSubjects() }, 'Matière supprimée.')
  }

  const saveChapter = (e) => {
    e.preventDefault()
    if (!chapter.title.trim() || !subjectId) return
    if (chapter.file && !chapter.file.name.toLowerCase().endsWith('.pdf')) return flash('Le fichier doit être un PDF.', 'error')
    const fd = new FormData()
    fd.append('title', chapter.title.trim())
    fd.append('subject', subjectId)
    if (chapter.file) fd.append('course_pdf', chapter.file)
    run(async () => {
      await teacherApi.saveChapter(chapter.id, fd)
      setChapter({ id: null, title: '', file: null })
      e.target.reset()
      await loadChapters(subjectId)
    }, chapter.id ? 'Chapitre modifié.' : 'Chapitre ajouté.')
  }
  const removeChapter = (c) => {
    if (!window.confirm(`Supprimer le chapitre « ${c.title} » et ses tests ?`)) return
    run(async () => { await teacherApi.deleteChapter(c.id); await loadChapters(subjectId) }, 'Chapitre supprimé.')
  }

  const row = (selected) => `${styles.row} ${selected ? styles.sel : ''}`
  const Actions = ({ onEdit, onDelete }) => (
    <span className={styles.actions}>
      <button className={styles.icon} onClick={onEdit} title="Renommer"><Pencil size={15} /></button>
      <button className={`${styles.icon} ${styles.danger}`} onClick={onDelete} title="Supprimer"><Trash2 size={15} /></button>
    </span>
  )

  return (
    <div className={styles.page}>
      <div className={styles.title}>
        <div>
          <h1>Cours</h1>
          <p>Organisez vos niveaux, matières et chapitres, et déposez le PDF de chaque chapitre.</p>
        </div>
      </div>

      {msg && <div className={`${styles.msg} ${styles[msg.type]}`}>{msg.text}</div>}

      <div className={styles.grid3}>
        {/* NIVEAUX */}
        <div className={styles.card}>
          <h3>1. Niveaux</h3>
          {levels.length === 0 && <div className={styles.empty}>Aucun niveau.</div>}
          {levels.map((l) => (
            <div key={l.id} className={row(levelId === l.id)}>
              <button className={styles.pick} onClick={() => { setLevelId(l.id); setSubjectId(null) }}>{l.name}</button>
              <Actions onEdit={() => renameLevel(l)} onDelete={() => removeLevel(l)} />
            </div>
          ))}
          <form className={styles.form} onSubmit={addLevel}>
            <input type="text" placeholder="Nouveau niveau (ex : L2 Info)" value={levelName} onChange={(e) => setLevelName(e.target.value)} />
            <button className={styles.btn}><Plus size={15} /></button>
          </form>
        </div>

        {/* MATIERES */}
        <div className={styles.card}>
          <h3>2. Matières</h3>
          {!levelId && <div className={styles.empty}>Choisissez un niveau.</div>}
          {levelId && levelSubjects.length === 0 && <div className={styles.empty}>Aucune matière.</div>}
          {levelSubjects.map((s) => (
            <div key={s.id} className={row(subjectId === s.id)}>
              <button className={styles.pick} onClick={() => setSubjectId(s.id)}>{s.name}</button>
              <Actions onEdit={() => renameSubject(s)} onDelete={() => removeSubject(s)} />
            </div>
          ))}
          {levelId && (
            <form className={styles.form} onSubmit={addSubject}>
              <input type="text" placeholder="Nouvelle matière" value={subjectName} onChange={(e) => setSubjectName(e.target.value)} />
              <button className={styles.btn}><Plus size={15} /></button>
            </form>
          )}
        </div>

        {/* CHAPITRES */}
        <div className={styles.card}>
          <h3>3. Chapitres</h3>
          {!subjectId && <div className={styles.empty}>Choisissez une matière.</div>}
          {subjectId && chapters.length === 0 && <div className={styles.empty}>Aucun chapitre.</div>}
          {chapters.map((c) => (
            <div key={c.id} className={row(chapter.id === c.id)}>
              <span style={{ flex: 1, minWidth: 0 }}>
                {c.title}
                <br />
                {c.course_pdf
                  ? <a href={c.course_pdf.startsWith('http') ? c.course_pdf : MEDIA + c.course_pdf} target="_blank" rel="noreferrer" style={{ fontSize: 11, color: '#2563eb' }}><FileText size={11} /> PDF</a>
                  : <span className={`${styles.badge} ${styles.warn}`}>Sans PDF</span>}
              </span>
              <Actions onEdit={() => setChapter({ id: c.id, title: c.title, file: null })} onDelete={() => removeChapter(c)} />
            </div>
          ))}
          {subjectId && (
            <form className={styles.form} onSubmit={saveChapter} key={chapter.id ?? 'new'}>
              <input type="text" placeholder="Titre du chapitre" value={chapter.title} onChange={(e) => setChapter({ ...chapter, title: e.target.value })} />
              <input type="file" accept="application/pdf" style={{ fontSize: 12, width: '100%' }} onChange={(e) => setChapter({ ...chapter, file: e.target.files[0] || null })} />
              <button className={styles.btn}>{chapter.id ? 'Enregistrer' : <><Plus size={15} /> Ajouter</>}</button>
              {chapter.id && <button type="button" className={`${styles.btn} ${styles.btnGhost}`} onClick={() => setChapter({ id: null, title: '', file: null })}><X size={15} /></button>}
            </form>
          )}
        </div>
      </div>
    </div>
  )
}

export default TeacherCourses