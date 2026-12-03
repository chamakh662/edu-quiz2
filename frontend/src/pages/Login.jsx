import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import AuthModal from '../components/common/AuthModal'
import PrimaryButton from '../components/common/PrimaryButton'
import AuthBackground from '../components/layout/AuthBackground'
import styles from './Auth.module.css'
import api from '../services/api'
function Login() {
  const navigate = useNavigate()
  const location = useLocation()

  const [role, setRole] = useState('ETUDIANT')
  const [errorMsg, setErrorMsg] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  function clearSession() {
    localStorage.removeItem('access_token')
    localStorage.removeItem('refresh_token')
    localStorage.removeItem('user')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setErrorMsg('')

    try {
      const response = await api.post('auth/login/', {
        email,
        password,
        role,
      })

      localStorage.setItem('access_token', response.data.access)
      localStorage.setItem('refresh_token', response.data.refresh)

      const userResponse = await api.get('auth/me/')
      const user = userResponse.data

      // Le rôle choisi doit correspondre au vrai rôle du compte
      if (user.role !== role) {
        clearSession()
        setErrorMsg(
          role === 'ETUDIANT'
            ? "Ce compte n'est pas un compte étudiant."
            : "Ce compte n'est pas un compte enseignante."
        )
        return
      }

      localStorage.setItem('user', JSON.stringify(user))
      navigate(user.role === 'ENSEIGNANTE' ? '/teacher' : '/student')
    } catch (error) {
      clearSession()
      const data = error.response?.data
      setErrorMsg(
        data?.detail ||
        (data && typeof data === 'object'
          ? Object.entries(data).map(([k, v]) => `${k}: ${[].concat(v).join(' ')}`).join(' | ')
          : null) ||
        'Erreur de connexion.'
      )
    }
  }

  return (
    <>
      <AuthBackground />

      <AuthModal
        title="Bienvenue sur EduQuiz"
        subtitle="Connectez-vous pour accéder à votre espace universitaire."
        onClose={() => navigate('/')}
      >
        <form onSubmit={handleSubmit} className={styles.form}>
          <label>Je suis</label>

          <div className={styles.roles}>
            <button
              type="button"
              className={role === 'ETUDIANT' ? styles.activeRole : ''}
              onClick={() => setRole('ETUDIANT')}
            >
              ♧ Étudiant
            </button>

            <button
              type="button"
              className={role === 'ENSEIGNANTE' ? styles.activeRole : ''}
              onClick={() => setRole('ENSEIGNANTE')}
            >
              ♙ Enseignante
            </button>
          </div>

          <label htmlFor="email">Adresse e-mail</label>
          <input
            id="email"
            type="email"
            placeholder="prenom.nom@universite.example"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <label htmlFor="password">Mot de passe</label>
          <div className={styles.password}>
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Saisissez votre mot de passe"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? 'Masquer' : 'Voir'}
            </button>
          </div>

          {errorMsg && (
            <p role="alert" className="text-[#d93025] text-[0.9rem] my-1">
              {errorMsg}
            </p>
          )}

          <div className={styles.forgot}>
            <a
              href="/forgot-password"
              onClick={(e) => {
                e.preventDefault()
                navigate('/forgot-password', { state: location.state })
              }}
            >
              Mot de passe oublié ?
            </a>
          </div>

          <PrimaryButton type="submit">
            Se connecter →
          </PrimaryButton>

          <div className={styles.registerButton}>
            <PrimaryButton onClick={() =>
                location.state?.levelId
                  ? navigate('/register', { state: location.state })
                  : navigate('/')
              }>
              S'inscrire
            </PrimaryButton>
          </div>

          <p className={styles.help}>
            Un problème de connexion ? Contactez votre enseignante.
          </p>
        </form>
      </AuthModal>
    </>
  )
}

export default Login