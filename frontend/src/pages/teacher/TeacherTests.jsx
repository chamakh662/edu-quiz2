import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Trash2, Eye, EyeOff, Pencil, ListChecks } from 'lucide-react'
import { teacherApi, errMsg } from '../../services/teacherApi'
import HierarchyFilter from '../../components/teacher/HierarchyFilter'
import { EMPTY_FILTER, matchesFilter } from '../../components/teacher/filterUtils'
import styles from './Teacher.module.css'

function TeacherTests() {
  const [tests, setTests] = useState([])
  const [msg, setMsg] = useState(null)
  const [filter, setFilter] = useState(EMPTY_FILTER)
  const [status, setStatus] = useState('')
  const [query, setQuery] = useState('')

  const flash = (text, type = 'success') => setMsg({ text, type })
  const load = useCallback(() => teacherApi.tests().then(setTests).catch((e) => flash(errMsg(e), 'error')), [])

  useEffect(() => {
    load()
  }, [load])

  const run = async (fn, ok) => {
    try { await fn(); flash(ok); await load() } catch (e) { flash(errMsg(e), 'error') }
  }

  const shown = useMemo(() => {
    const s = query.trim().toLowerCase()
    return tests.filter((t) =>
      matchesFilter({ level: t.level, subject: t.subject, chapter: t.chapter }, filter) &&
      (!status || (status === 'published') === t.is_published) &&
      (!s || t.title.toLowerCase().includes(s)))
  }, [tests, filter, status, query])

  const edit = (t) => {
    const title = window.prompt('Titre du test :', t.title)
    if (title === null) return
    const duration = window.prompt('Durée (minutes) :', t.duration)
    if (duration === null) return
    run(() => teacherApi.updateTest(t.id, { title, duration: Number(duration) }), 'Test modifié.')
  }
  const remove = (t) =>
    window.confirm(`Supprimer « ${t.title} » ainsi que les tentatives des étudiants ?`) &&
    run(() => teacherApi.deleteTest(t.id), 'Test supprimé.')

  return (
    <div className={styles.page}>
      <div className={styles.title}>
        <div>
          <h1>Tests</h1>
          <p>Publiez un test lorsque toutes ses questions sont validées.</p>
        </div>
        <Link to="/teacher/generate" className={styles.btn}><Plus size={16} /> Générer avec l'IA</Link>
      </div>

      {msg && <div className={`${styles.msg} ${styles[msg.type]}`}>{msg.text}</div>}

      <div className={styles.filterBar}>
        <HierarchyFilter value={filter} onChange={setFilter} />
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Statut">
          <option value="">Tous les statuts</option>
          <option value="published">Publiés</option>
          <option value="draft">Brouillons</option>
        </select>
        <input type="search" placeholder="Rechercher un test…" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>

      <div className={`${styles.card} ${styles.tableWrap}`}>
        <table className={styles.table}>
          <thead>
            <tr><th>Test</th><th>Chapitre</th><th>Durée</th><th>Questions</th><th>Statut</th><th /></tr>
          </thead>
          <tbody>
            {shown.length === 0 && <tr><td colSpan="6" className={styles.empty}>{tests.length === 0 ? 'Aucun test.' : 'Aucun test ne correspond à votre recherche.'}</td></tr>}
            {shown.map((t) => (
              <tr key={t.id}>
                <td><strong>{t.title}</strong></td>
                <td>{t.subject_name} · {t.chapter_title}</td>
                <td>{t.duration} min</td>
                <td>{t.number_validated}/{t.number_of_questions} validées</td>
                <td>
                  <span className={`${styles.badge} ${t.is_published ? styles.ok : styles.warn}`}>
                    {t.is_published ? 'Publié' : 'Brouillon'}
                  </span>
                </td>
                <td>
                  <span className={styles.actions}>
                    <Link to={`/teacher/tests/${t.id}`} className={styles.icon} title="Questions"><ListChecks size={17} /></Link>
                    <button className={styles.icon} onClick={() => edit(t)} title="Modifier"><Pencil size={16} /></button>
                    {t.is_published
                      ? <button className={styles.icon} title="Dépublier" onClick={() => run(() => teacherApi.updateTest(t.id, { is_published: false }), 'Test dépublié.')}><EyeOff size={16} /></button>
                      : <button className={styles.icon} title="Publier" onClick={() => run(() => teacherApi.publishTest(t.id), 'Test publié.')}><Eye size={16} /></button>}
                    <button className={`${styles.icon} ${styles.danger}`} onClick={() => remove(t)} title="Supprimer"><Trash2 size={16} /></button>
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

    </div>
  )
}

export default TeacherTests