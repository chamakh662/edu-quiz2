
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthModal from '../components/common/AuthModal'
import PrimaryButton from '../components/common/PrimaryButton'
import AuthBackground from '../components/layout/AuthBackground'
import styles from './Auth.module.css'
import api from '../services/api'
function Login() {
  const navigate = useNavigate()

  const [role, setRole] = useState('ETUDIANT')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  async function handleSubmit(e) {
  e.preventDefault()

  try {
    const response = await api.post('auth/login/', {
      email,
      password,
    })

    localStorage.setItem('access_token', response.data.access)
    localStorage.setItem('refresh_token', response.data.refresh)

    const userResponse = await api.get('auth/me/')

    localStorage.setItem('user', JSON.stringify(userResponse.data))

    alert('Connexion réussie !')

    if (userResponse.data.role === 'ENSEIGNANTE') {
      navigate('/teacher')
    } else {
      navigate('/student')
    }

  } catch (error) {
  console.log('Erreur complète :', error)
  console.log('Réponse Django :', error.response?.data)
  console.log('Code HTTP :', error.response?.status)

  alert(JSON.stringify(error.response?.data || error.message))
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

          <div className={styles.forgot}>
            <a href="#forgot">Mot de passe oublié ?</a>
          </div>

          <PrimaryButton type="submit">
            Se connecter →
          </PrimaryButton>

          <div className={styles.registerButton}>
            <PrimaryButton onClick={() => navigate('/register')}>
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
