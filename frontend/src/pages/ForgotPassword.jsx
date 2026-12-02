import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import AuthModal from '../components/common/AuthModal'
import PrimaryButton from '../components/common/PrimaryButton'
import AuthBackground from '../components/layout/AuthBackground'
import styles from './Auth.module.css'
import api from '../services/api'

function ForgotPassword() {
  const navigate = useNavigate()
  const location = useLocation()

  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    setErrorMsg('')
    setLoading(true)
    try {
      await api.post('auth/password-reset/', { email: email.trim() }, { skipAuth: true })
      setSent(true)
    } catch (error) {
      console.error('Erreur mot de passe oublié :', error.response?.data || error.message)
      setErrorMsg(
        error.response?.data?.email?.join(' ') ||
        "Impossible d'envoyer la demande. Réessayez plus tard."
      )
    } finally {
      setLoading(false)
    }
  }

  const backToLogin = () => navigate('/login', { state: location.state })

  return (
    <>
      <AuthBackground />

      <AuthModal
        title="Mot de passe oublié"
        subtitle="Saisissez votre adresse e-mail pour recevoir un lien de réinitialisation."
        onClose={backToLogin}
      >
        {sent ? (
          <div className={styles.form}>
            <p>
              Si cette adresse existe, un e-mail contenant le lien de réinitialisation
              vient d'être envoyé. Le lien est valable 1 heure.
            </p>
            <PrimaryButton onClick={backToLogin}>Retour à la connexion</PrimaryButton>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className={styles.form}>
            <label htmlFor="email">Adresse e-mail</label>
            <input
              id="email"
              type="email"
              placeholder="prenom.nom@universite.example"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            {errorMsg && (
              <p role="alert" style={{ color: '#d93025', fontSize: '0.9rem', margin: '4px 0' }}>
                {errorMsg}
              </p>
            )}

            <PrimaryButton type="submit" disabled={loading}>
              {loading ? 'Envoi en cours...' : 'Envoyer le lien →'}
            </PrimaryButton>

            <p className={styles.help}>
              <button type="button" onClick={backToLogin}>Retour à la connexion</button>
            </p>
          </form>
        )}
      </AuthModal>
    </>
  )
}

export default ForgotPassword