
import { useEffect, useState } from 'react'
import {
  User,
  Mail,
  GraduationCap,
  Shield,
  Edit3,
  Save,
  X
} from 'lucide-react'

import api from '../../services/api'
import styles from './StudentProfile.module.css'

function StudentProfile() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [editing, setEditing] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    email: ''
  })

  useEffect(() => {
    async function fetchProfile() {
      try {
        const response = await api.get('auth/me/')
        const profile = response.data

        setUser(profile)

        setForm({
          first_name: profile.first_name || '',
          last_name: profile.last_name || '',
          email: profile.email || ''
        })
      } catch (err) {
        console.error('Erreur profil :', err)
        setError('Impossible de charger votre profil.')
      } finally {
        setLoading(false)
      }
    }

    fetchProfile()
  }, [])

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    })
  }

  const handleEdit = () => {
    setForm({
      first_name: user.first_name || '',
      last_name: user.last_name || '',
      email: user.email || ''
    })

    setError('')
    setSuccess('')
    setEditing(true)
  }

  const handleCancel = () => {
    setForm({
      first_name: user.first_name || '',
      last_name: user.last_name || '',
      email: user.email || ''
    })

    setEditing(false)
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    setError('')
    setSuccess('')

    if (
      !form.first_name.trim() ||
      !form.last_name.trim() ||
      !form.email.trim()
    ) {
      setError('Veuillez remplir tous les champs.')
      return
    }

    try {
      setSaving(true)

      const response = await api.patch('auth/me/', {
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
        email: form.email.trim()
      })

      setUser(response.data)

      // Actualiser les informations stockées pour le header
      const storedUser = JSON.parse(
        localStorage.getItem('user') || '{}'
      )

      localStorage.setItem(
        'user',
        JSON.stringify({
          ...storedUser,
          ...response.data
        })
      )

      setForm({
        first_name: response.data.first_name || '',
        last_name: response.data.last_name || '',
        email: response.data.email || ''
      })

      setEditing(false)
      setSuccess('Votre profil a été modifié avec succès !')

    } catch (err) {
      console.error('Erreur modification profil :', err)

      const data = err.response?.data

      if (data?.email) {
        setError(
          Array.isArray(data.email)
            ? data.email[0]
            : data.email
        )
      } else if (data?.first_name) {
        setError(
          Array.isArray(data.first_name)
            ? data.first_name[0]
            : data.first_name
        )
      } else if (data?.last_name) {
        setError(
          Array.isArray(data.last_name)
            ? data.last_name[0]
            : data.last_name
        )
      } else {
        setError(
          'Une erreur est survenue lors de la modification du profil.'
        )
      }

    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className={styles.message}>
        Chargement du profil...
      </div>
    )
  }

  if (!user) {
    return (
      <div className={styles.error}>
        {error || 'Profil introuvable.'}
      </div>
    )
  }

  const fullName =
    `${user.first_name || ''} ${user.last_name || ''}`.trim()

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <h1>Mon profil</h1>
          <p>
            Consultez et gérez les informations de votre compte EduQuiz.
          </p>
        </div>
      </div>

      {success && (
        <div className={styles.success}>
          {success}
        </div>
      )}

      {error && (
        <div className={styles.errorMessage}>
          {error}
        </div>
      )}

      <div className={styles.profileCard}>
        <div className={styles.avatar}>
          <User size={38} />
        </div>

        <h2>{fullName || 'Étudiant'}</h2>
        <p className={styles.email}>{user.email}</p>
        <span className={styles.role}>Étudiant</span>
      </div>

      <div className={styles.infoCard}>
        <div className={styles.cardHeader}>
          <h3>Informations personnelles</h3>

          {!editing && (
            <button
              type="button"
              className={styles.editButton}
              onClick={handleEdit}
            >
              <Edit3 size={17} />
              Modifier mon profil
            </button>
          )}
        </div>

        {editing ? (
          <form onSubmit={handleSubmit}>
            <div className={styles.formGroup}>
              <label htmlFor="first_name">Prénom</label>
              <input
                id="first_name"
                name="first_name"
                type="text"
                value={form.first_name}
                onChange={handleChange}
                required
              />
            </div>

            <div className={styles.formGroup}>
              <label htmlFor="last_name">Nom</label>
              <input
                id="last_name"
                name="last_name"
                type="text"
                value={form.last_name}
                onChange={handleChange}
                required
              />
            </div>

            <div className={styles.formGroup}>
              <label htmlFor="email">Adresse e-mail</label>
              <input
                id="email"
                name="email"
                type="email"
                value={form.email}
                onChange={handleChange}
                required
              />
            </div>

            <div className={styles.formGroup}>
              <label>Niveau universitaire</label>
              <input
                type="text"
                value={user.level_name || 'Non renseigné'}
                disabled
              />
            </div>

            <div className={styles.formActions}>
              <button
                type="submit"
                className={styles.saveButton}
                disabled={saving}
              >
                <Save size={17} />
                {saving ? 'Enregistrement...' : 'Enregistrer'}
              </button>

              <button
                type="button"
                className={styles.cancelButton}
                onClick={handleCancel}
                disabled={saving}
              >
                <X size={17} />
                Annuler
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className={styles.infoRow}>
              <div className={styles.icon}>
                <User size={20} />
              </div>
              <div>
                <span>Prénom</span>
                <strong>
                  {user.first_name || 'Non renseigné'}
                </strong>
              </div>
            </div>

            <div className={styles.infoRow}>
              <div className={styles.icon}>
                <User size={20} />
              </div>
              <div>
                <span>Nom</span>
                <strong>
                  {user.last_name || 'Non renseigné'}
                </strong>
              </div>
            </div>

            <div className={styles.infoRow}>
              <div className={styles.icon}>
                <Mail size={20} />
              </div>
              <div>
                <span>Adresse e-mail</span>
                <strong>{user.email}</strong>
              </div>
            </div>

            <div className={styles.infoRow}>
              <div className={styles.icon}>
                <GraduationCap size={20} />
              </div>
              <div>
                <span>Niveau universitaire</span>
                <strong>
                  {user.level_name || 'Non renseigné'}
                </strong>
              </div>
            </div>

            <div className={styles.infoRow}>
              <div className={styles.icon}>
                <Shield size={20} />
              </div>
              <div>
                <span>Rôle</span>
                <strong>
                  {user.role === 'ETUDIANT'
                    ? 'Étudiant'
                    : user.role}
                </strong>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default StudentProfile
