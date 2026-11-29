import { useCallback, useEffect, useMemo, useState } from 'react'
import { Check, Pencil, Trash2, X } from 'lucide-react'
import { teacherApi, errMsg } from '../../services/teacherApi'
import HierarchyFilter from '../../components/teacher/HierarchyFilter'
import styles from './Teacher.module.css'

const fmt = (d) => new Date(d).toLocaleDateString('fr-FR')
const fullName = (s) => `${s.first_name} ${s.last_name}`.trim() || '—'

function EditModal({ student, levels, onClose, onSaved, onError }) {
  const [form, setForm] = useState({
    first_name: student.first_name,
    last_name: student.last_name,
    email: student.email,
    level: student.level ?? '',
    is_active: student.is_active,
    is_validated: student.is_validated,
    password: '',
  })
  const [saving, setSaving] = useState(false)
  const [localError, setLocalError] = useState('')
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setLocalError('')
    const payload = { ...form, level: form.level === '' ? null : Number(form.level) }
    if (!payload.password) delete payload.password
    try {
      await teacherApi.updateStudent(student.id, payload)
      onSaved('Profil de l\'étudiant mis à jour.')
    } catch (err) {
      setLocalError(errMsg(err))
      onError?.()
      setSaving(false)
    }
  }

  return (
    <div className={styles.overlay} onClick={onClose}>
      <form className={styles.modal} onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <h3>Modifier le profil</h3>
        {localError && <div className={`${styles.msg} ${styles.error}`} style={{ marginBottom: 14 }}>{localError}</div>}
        <div className={styles.field}><label>Prénom</label><input required value={form.first_name} onChange={set('first_name')} /></div>
        <div className={styles.field}><label>Nom</label><input required value={form.last_name} onChange={set('last_name')} /></div>
        <div className={styles.field}><label>E-mail</label><input type="email" required value={form.email} onChange={set('email')} /></div>
        <div className={styles.field}>
          <label>Niveau</label>
          <select value={form.level} onChange={set('level')}>
            <option value="">— Aucun —</option>
            {levels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        </div>
        <div className={styles.field}>
          <label>Nouveau mot de passe (laisser vide pour ne pas changer)</label>
          <input type="password" minLength="8" autoComplete="new-password" value={form.password} onChange={set('password')} />
        </div>
        <label className={styles.check}><input type="checkbox" checked={form.is_validated} onChange={set('is_validated')} /> Compte validé</label>
        <label className={styles.check}><input type="checkbox" checked={form.is_active} onChange={set('is_active')} /> Compte actif (décocher pour bloquer l'accès)</label>
        <div className={styles.actions}>
          <button className={styles.btn} disabled={saving}>{saving ? 'Enregistrement…' : 'Enregistrer'}</button>
          <button type="button" className={`${styles.btn} ${styles.btnGhost}`} onClick={onClose}>Annuler</button>
        </div>
      </form>
    </div>
  )
}

function TeacherStudents() {
  const [students, setStudents] = useState([])
  const [levels, setLevels] = useState([])
  const [tab, setTab] = useState('pending')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState({ level: '', subject: '', chapter: '' })
  const [editing, setEditing] = useState(null)
  const [msg, setMsg] = useState(null)

  const flash = (text, type = 'success') => setMsg({ text, type })
  const load = useCallback(
    () => teacherApi.students('all').then(setStudents).catch((e) => flash(errMsg(e), 'error')), [])

  useEffect(() => {
    load()
    teacherApi.levels().then(setLevels).catch(() => {})
  }, [load])

  const run = async (fn, ok) => {
    try { await fn(); flash(ok); await load() } catch (e) { flash(errMsg(e), 'error') }
  }

  const pendingCount = students.filter((s) => !s.is_validated).length
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    return students
      .filter((s) => tab === 'all' || (tab === 'pending' ? !s.is_validated : s.is_validated))
      .filter((s) => !filter.level || String(s.level) === filter.level)
      .filter((s) => !q || `${fullName(s)} ${s.email}`.toLowerCase().includes(q))
  }, [students, tab, query, filter])

  const validate = (s) => run(() => teacherApi.updateStudent(s.id, { is_validated: true }), `${fullName(s)} a été validé(e).`)
  const reject = (s) =>
    window.confirm(`Refuser et supprimer l'inscription de ${fullName(s)} (${s.email}) ? Cette action est définitive.`) &&
    run(() => teacherApi.deleteStudent(s.id), 'Inscription supprimée.')

  const tabs = [['pending', 'En attente'], ['validated', 'Validés'], ['all', 'Tous']]

  return (
    <div className={styles.page}>
      <div className={styles.title}>
        <div>
          <h1>Étudiants</h1>
          <p>Validez les nouvelles inscriptions et modifiez les profils. Un étudiant non validé ne peut pas se connecter.</p>
        </div>
      </div>

      {msg && <div className={`${styles.msg} ${styles[msg.type]}`}>{msg.text}</div>}

      <div className={styles.filterBar}>
        <HierarchyFilter value={filter} onChange={setFilter} withSubject={false} withChapter={false} />
        <input type="search" placeholder="Rechercher (nom, e-mail)…" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>

      <div className={styles.tabs}>
        {tabs.map(([key, label]) => (
          <button key={key} className={`${styles.tab} ${tab === key ? styles.on : ''}`} onClick={() => setTab(key)}>
            {label}
            {key === 'pending' && pendingCount > 0 && <span className={styles.count}>{pendingCount}</span>}
          </button>
        ))}
      </div>

      <div className={`${styles.card} ${styles.tableWrap}`}>
        <table className={styles.table}>
          <thead><tr><th>Étudiant</th><th>Niveau</th><th>Inscrit le</th><th>Statut</th><th /></tr></thead>
          <tbody>
            {shown.length === 0 && (
              <tr><td colSpan="5" className={styles.empty}>
                {tab === 'pending' ? 'Aucune inscription en attente. 🎉' : 'Aucun étudiant.'}
              </td></tr>
            )}
            {shown.map((s) => (
              <tr key={s.id}>
                <td><strong>{fullName(s)}</strong><br /><small style={{ color: '#64748b' }}>{s.email}</small></td>
                <td>{s.level_name || '–'}</td>
                <td>{fmt(s.date_joined)}</td>
                <td>
                  {!s.is_active
                    ? <span className={`${styles.badge} ${styles.bad}`}>Bloqué</span>
                    : <span className={`${styles.badge} ${s.is_validated ? styles.ok : styles.warn}`}>{s.is_validated ? 'Validé' : 'En attente'}</span>}
                </td>
                <td>
                  <span className={styles.actions}>
                    {!s.is_validated && (
                      <button className={`${styles.btn} ${styles.btnOk}`} onClick={() => validate(s)}><Check size={15} /> Valider</button>
                    )}
                    <button className={styles.icon} onClick={() => setEditing(s)} title="Modifier le profil"><Pencil size={16} /></button>
                    <button className={`${styles.icon} ${styles.danger}`} onClick={() => reject(s)} title={s.is_validated ? 'Supprimer' : 'Refuser'}>
                      {s.is_validated ? <Trash2 size={16} /> : <X size={16} />}
                    </button>
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && (
        <EditModal
          student={editing}
          levels={levels}
          onClose={() => setEditing(null)}
          onSaved={(text) => { setEditing(null); flash(text); load() }}
        />
      )}
    </div>
  )
}

export default TeacherStudents