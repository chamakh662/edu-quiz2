import { useEffect, useState } from 'react'
import { teacherApi } from '../../services/teacherApi'
import styles from '../../pages/teacher/Teacher.module.css'
import { EMPTY_FILTER } from './filterUtils'

/**
 * Filtres en cascade : Niveau -> Matière -> Chapitre.
 * value = { level, subject, chapter } (chaînes, '' = tous)
 * Les listes sont chargées ici ; `data` (facultatif) permet de réutiliser un chargement déjà fait.
 */
function HierarchyFilter({ value, onChange, withSubject = true, withChapter = true }) {
  const [levels, setLevels] = useState([])
  const [subjects, setSubjects] = useState([])
  const [chapters, setChapters] = useState([])

  useEffect(() => {
    Promise.all([teacherApi.levels(), teacherApi.subjects(), teacherApi.chapters()])
      .then(([l, s, c]) => { setLevels(l); setSubjects(s); setChapters(c) })
      .catch(() => {})
  }, [])

  const levelSubjects = subjects.filter((s) => !value.level || String(s.level) === value.level)
  const subjectChapters = chapters.filter((c) => String(c.subject) === value.subject)

  return (
    <>
      <select value={value.level} onChange={(e) => onChange({ level: e.target.value, subject: '', chapter: '' })} aria-label="Niveau">
        <option value="">Tous les niveaux</option>
        {levels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
      </select>

      {withSubject && (
        <select value={value.subject} disabled={!value.level} onChange={(e) => onChange({ ...value, subject: e.target.value, chapter: '' })} aria-label="Matière">
          <option value="">Toutes les matières</option>
          {levelSubjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      )}

      {withSubject && withChapter && (
        <select value={value.chapter} disabled={!value.subject} onChange={(e) => onChange({ ...value, chapter: e.target.value })} aria-label="Chapitre">
          <option value="">Tous les chapitres</option>
          {subjectChapters.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
        </select>
      )}

      {(value.level || value.subject || value.chapter) && (
        <button type="button" className={styles.resetLink} onClick={() => onChange(EMPTY_FILTER)}>
          Réinitialiser
        </button>
      )}
    </>
  )
}

export default HierarchyFilter