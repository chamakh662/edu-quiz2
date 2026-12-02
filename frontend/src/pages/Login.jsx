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
  // Niveau choisi sur la page d'accueil (transmis via navigate/Link state)
  const levelId = location.state?.levelId
  const levelName = location.state?.levelName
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

    // L'étudiant DOIT choisir son niveau avant de se connecter
    if (role === 'ETUDIANT' && !levelId) {
      alert("Veuillez d'abord sélectionner votre niveau sur la page d'accueil.")
      navigate('/')
      return
    }

    try {
      const response = await api.post('auth/login/', {
        email,
        password,
        role,
        ...(role === 'ETUDIANT' ? { level: levelId } : {}),
      })

      localStorage.setItem('access_token', response.data.access)
      localStorage.setItem('refresh_token', response.data.refresh)

      const userResponse = await api.get('auth/me/')
      const user = userResponse.data

      // 1) Le rôle choisi doit correspondre au vrai rôle du compte
      if (user.role !== role) {
        clearSession()
        setErrorMsg(
          role === 'ETUDIANT'
            ? "Ce compte n'est pas un compte étudiant."
            : "Ce compte n'est pas un compte enseignante."
        )
        return
      }

      // 2) Pour un étudiant : le niveau choisi doit être SON niveau
      if (user.role === 'ETUDIANT') {
        const userLevelId = user.level?.id ?? user.level   // id ou objet selon le serializer
        const sameLevel =
          userLevelId != null
            ? String(userLevelId) === String(levelId)
            : levelName === user.level_name

        if (!sameLevel) {
          clearSession()
          setErrorMsg("Le niveau sélectionné ne correspond pas à votre niveau d'inscription.")
          return
        }
      }

      localStorage.setItem('user', JSON.stringify(user))
      navigate(user.role === 'ENSEIGNANTE' ? '/teacher' : '/student')
    } catch (error) {
      clearSession()
      console.log('Login error:', error.response?.status, error.response?.data)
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

          {role === 'ETUDIANT' && levelName && (
            <p style={{ margin: '4px 0', fontSize: '0.9rem' }}>
              Niveau sélectionné : <strong>{levelName}</strong>{' '}
              <a href="/" onClick={(e) => { e.preventDefault(); navigate('/') }}>Changer</a>
            </p>
          )}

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
            <p role="alert" style={{ color: '#d93025', fontSize: '0.9rem', margin: '4px 0' }}>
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
            <PrimaryButton onClick={() => navigate('/register', { state: location.state })}>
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