import { useState } from 'react'
import { Save, KeyRound } from 'lucide-react'
import api from '../../services/api'
import { errMsg } from '../../services/teacherApi'
import styles from './Teacher.module.css'

const readUser = () => {
  try { return JSON.parse(localStorage.getItem('user') || '{}') } catch { return {} }
}

function TeacherProfile() {
  const [user, setUser] = useState(readUser)
  const [form, setForm] = useState({
    first_name: user.first_name || '',
    last_name: user.last_name || '',
    email: user.email || '',
  })
  const [pwd, setPwd] = useState({ old_password: '', new_password: '', confirm: '' })
  const [profileMsg, setProfileMsg] = useState(null)
  const [pwdMsg, setPwdMsg] = useState(null)
  const [saving, setSaving] = useState(false)
  const [changing, setChanging] = useState(false)

  const saveProfile = async (e) => {
    e.preventDefault()
    setSaving(true)
    setProfileMsg(null)
    try {
      const { data } = await api.patch('auth/me/', {
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
        email: form.email.trim(),
      })
      const updated = { ...user, ...data }
      localStorage.setItem('user', JSON.stringify(updated))
      setUser(updated)
      setProfileMsg({ type: 'success', text: 'Profil mis à jour.' })
    } catch (err) {
      setProfileMsg({ type: 'error', text: errMsg(err) })
    } finally {
      setSaving(false)
    }
  }

  const changePassword = async (e) => {
    e.preventDefault()
    setPwdMsg(null)
    if (pwd.new_password !== pwd.confirm) {
      return setPwdMsg({ type: 'error', text: 'Les nouveaux mots de passe ne correspondent pas.' })
    }
    setChanging(true)
    try {
      await api.post('auth/change-password/', {
        old_password: pwd.old_password,
        new_password: pwd.new_password,
      })
      setPwd({ old_password: '', new_password: '', confirm: '' })
      setPwdMsg({ type: 'success', text: 'Mot de passe modifié. Utilisez-le à votre prochaine connexion.' })
    } catch (err) {
      setPwdMsg({ type: 'error', text: errMsg(err) })
    } finally {
      setChanging(false)
    }
  }

  const f = (k) => ({ value: form[k], onChange: (e) => setForm({ ...form, [k]: e.target.value }) })
  const p = (k) => ({ value: pwd[k], onChange: (e) => setPwd({ ...pwd, [k]: e.target.value }) })

  return (
    <div className={styles.page}>
      <div className={styles.title}>
        <div>
          <h1>Mon profil</h1>
          <p>Modifiez vos informations personnelles et votre mot de passe.</p>
        </div>
      </div>

      <div className={styles.grid2} style={{ alignItems: 'start' }}>
        <form className={styles.card} onSubmit={saveProfile}>
          <h3>Informations personnelles</h3>
          {profileMsg && <div className={`${styles.msg} ${styles[profileMsg.type]}`} style={{ marginBottom: 14 }}>{profileMsg.text}</div>}
          <div className={styles.field}><label htmlFor="fn">Prénom</label><input id="fn" required maxLength={150} {...f('first_name')} /></div>
          <div className={styles.field}><label htmlFor="ln">Nom</label><input id="ln" required maxLength={150} {...f('last_name')} /></div>
          <div className={styles.field}>
            <label htmlFor="em">Adresse e-mail</label>
            <input id="em" type="email" required {...f('email')} />
            <small style={{ color: '#64748b' }}>C'est l'adresse que vous utilisez pour vous connecter.</small>
          </div>
          <button className={styles.btn} disabled={saving}><Save size={16} /> {saving ? 'Enregistrement…' : 'Enregistrer'}</button>
        </form>

        <form className={styles.card} onSubmit={changePassword}>
          <h3>Changer le mot de passe</h3>
          {pwdMsg && <div className={`${styles.msg} ${styles[pwdMsg.type]}`} style={{ marginBottom: 14 }}>{pwdMsg.text}</div>}
          <div className={styles.field}><label htmlFor="op">Mot de passe actuel</label><input id="op" type="password" required autoComplete="current-password" {...p('old_password')} /></div>
          <div className={styles.field}><label htmlFor="np">Nouveau mot de passe (8 caractères minimum)</label><input id="np" type="password" required minLength={8} autoComplete="new-password" {...p('new_password')} /></div>
          <div className={styles.field}><label htmlFor="cp">Confirmer le nouveau mot de passe</label><input id="cp" type="password" required autoComplete="new-password" {...p('confirm')} /></div>
          <button className={styles.btn} disabled={changing}><KeyRound size={16} /> {changing ? 'Modification…' : 'Changer le mot de passe'}</button>
        </form>
      </div>
    </div>
  )
}

export default TeacherProfile