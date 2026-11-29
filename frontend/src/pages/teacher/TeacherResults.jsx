import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Eye } from 'lucide-react'
import { teacherApi, errMsg } from '../../services/teacherApi'
import HierarchyFilter from '../../components/teacher/HierarchyFilter'
import { EMPTY_FILTER, matchesFilter } from '../../components/teacher/filterUtils'
import styles from './Teacher.module.css'

const fmt = (d) => new Date(d).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })

function TeacherResults() {
  const [results, setResults] = useState([])
  const [tests, setTests] = useState([])
  const [testId, setTestId] = useState('')
  const [filter, setFilter] = useState(EMPTY_FILTER)
  const [query, setQuery] = useState('')
  const [error, setError] = useState('')

  useEffect(() => { teacherApi.tests().then(setTests).catch(() => {}) }, [])
  useEffect(() => {
    teacherApi.results().then(setResults).catch((e) => setError(errMsg(e)))
  }, [])

  // test -> niveau / matière / chapitre
  const testInfo = useMemo(
    () => Object.fromEntries(tests.map((t) => [t.id, { level: t.level, subject: t.subject, chapter: t.chapter }])),
    [tests])
  const filteredTests = tests.filter((t) => matchesFilter(testInfo[t.id], filter))

  const rows = useMemo(() => {
    const s = query.trim().toLowerCase()
    return results.filter((r) =>
      testInfo[r.test_id] && matchesFilter(testInfo[r.test_id], filter) &&
      (!testId || String(r.test_id) === testId) &&
      (!s || `${r.student_name} ${r.student_email}`.toLowerCase().includes(s)))
  }, [results, testInfo, filter, testId, query])

  const stats = useMemo(() => {
    if (!rows.length) return null
    const scores = rows.map((r) => r.score)
    return {
      avg: scores.reduce((a, b) => a + b, 0) / scores.length,
      max: Math.max(...scores),
      min: Math.min(...scores),
      pass: Math.round((scores.filter((s) => s >= 10).length / scores.length) * 100),
    }
  }, [rows])

  const badge = (s) => (s >= 10 ? styles.ok : styles.bad)

  return (
    <div className={styles.page}>
      <div className={styles.title}>
        <div>
          <h1>Résultats des étudiants</h1>
          <p>Notes sur 20 des tentatives terminées.</p>
        </div>
      </div>

      <div className={styles.filterBar}>
        <HierarchyFilter value={filter} onChange={(f) => { setFilter(f); setTestId('') }} />
        <select value={testId} onChange={(e) => setTestId(e.target.value)} aria-label="Test">
          <option value="">Tous les tests</option>
          {filteredTests.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
        </select>
        <input type="search" placeholder="Rechercher un étudiant…" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>

      {error && <div className={`${styles.msg} ${styles.error}`}>{error}</div>}

      {stats && (
        <div className={styles.stats}>
          {[['Moyenne', stats.avg.toFixed(2) + '/20'], ['Meilleure note', stats.max.toFixed(2)], ['Plus basse', stats.min.toFixed(2)], ['Réussite (≥10)', stats.pass + ' %']].map(([l, v]) => (
            <div key={l} className={styles.stat}><div><strong>{v}</strong><span>{l}</span></div></div>
          ))}
        </div>
      )}

      <div className={`${styles.card} ${styles.tableWrap}`}>
        <table className={styles.table}>
          <thead><tr><th>Étudiant</th><th>Niveau</th><th>Test</th><th>Note</th><th>Date</th><th /></tr></thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan="6" className={styles.empty}>{results.length === 0 ? 'Aucun résultat.' : 'Aucun résultat ne correspond à votre recherche.'}</td></tr>}
            {rows.map((r) => (
              <tr key={r.attempt_id}>
                <td><strong>{r.student_name}</strong><br /><small style={{ color: '#64748b' }}>{r.student_email}</small></td>
                <td>{r.level || '–'}</td>
                <td>{r.test_title}</td>
                <td><span className={`${styles.badge} ${badge(r.score)}`}>{r.score.toFixed(2)}/20</span></td>
                <td>{fmt(r.submitted_at)}</td>
                <td>
                  <Link to={`/teacher/results/${r.attempt_id}`} className={styles.btn} style={{ padding: '7px 12px' }}>
                    <Eye size={15} /> Détail
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default TeacherResults