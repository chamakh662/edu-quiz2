import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import AuthModal from '../components/common/AuthModal'
import PrimaryButton from '../components/common/PrimaryButton'
import AuthBackground from '../components/layout/AuthBackground'
import styles from './Auth.module.css'
import api from '../services/api'

function ResetPassword() {
  const navigate = useNavigate()
  const { uid, token } = useParams()

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setErrorMsg('')

    if (password.length < 8) {
      setErrorMsg('Le mot de passe doit contenir au moins 8 caractères.')
      return
    }
    if (password !== confirmPassword) {
      setErrorMsg('Les mots de passe ne correspondent pas.')
      return
    }

    setLoading(true)
    try {
      await api.post(
        'auth/password-reset-confirm/',
        { uid, token, new_password: password },
        { skipAuth: true }
      )
      setDone(true)
    } catch (error) {
      const data = error.response?.data
      console.error('Erreur réinitialisation :', data || error.message)
      setErrorMsg(
        data && typeof data === 'object'
          ? Object.values(data).flat().join(' ')
          : 'Une erreur est survenue. Réessayez.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <AuthBackground />

      <AuthModal
        title="Nouveau mot de passe"
        subtitle="Choisissez un nouveau mot de passe pour votre compte."
        onClose={() => navigate('/')}
      >
        {done ? (
          <div className={styles.form}>
            <p>Votre mot de passe a été modifié. Vous pouvez maintenant vous connecter.</p>
            <PrimaryButton onClick={() => navigate('/')}>Aller à la connexion</PrimaryButton>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className={styles.form}>
            <label htmlFor="password">Nouveau mot de passe</label>
            <div className={styles.password}>
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="8 caractères minimum"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={8}
                required
              />
              <button type="button" onClick={() => setShowPassword(!showPassword)}>
                {showPassword ? 'Masquer' : 'Voir'}
              </button>
            </div>

            <label htmlFor="confirmPassword">Confirmer le mot de passe</label>
            <input
              id="confirmPassword"
              type="password"
              placeholder="Retapez le mot de passe"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />

            {errorMsg && (
              <p role="alert" style={{ color: '#d93025', fontSize: '0.9rem', margin: '4px 0' }}>
                {errorMsg}
              </p>
            )}

            <PrimaryButton type="submit" disabled={loading}>
              {loading ? 'Enregistrement...' : 'Réinitialiser le mot de passe →'}
            </PrimaryButton>
          </form>
        )}
      </AuthModal>
    </>
  )
}

export default ResetPassword