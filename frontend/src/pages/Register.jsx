import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import AuthModal from '../components/common/AuthModal'
import PrimaryButton from '../components/common/PrimaryButton'
import AuthBackground from '../components/layout/AuthBackground'
import styles from './Auth.module.css'
import api from '../services/api'

function Register() {
  const navigate = useNavigate()

  const location = useLocation()

  const levelId = location.state?.levelId

  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()

    if (password !== confirmPassword) {
      alert('Les mots de passe ne correspondent pas.')
      return
    }

    if (password.length < 8) {
      alert('Le mot de passe doit contenir au moins 8 caractères.')
      return
    }
    if (!levelId) {
  alert('Veuillez sélectionner votre niveau avant de vous inscrire.')
  navigate('/')
  return
}

    setLoading(true)

    try {
      await api.post('auth/register/', {
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        email: email.trim(),
        password,
        role: 'ETUDIANT',
        level: levelId
      })

      alert("Compte créé ! Votre inscription doit être validée par l'enseignante avant que vous puissiez vous connecter.")
      navigate('/login')

    } catch (error) {
      console.error('Erreur inscription :', error.response?.data)

      const errors = error.response?.data
      const message =
        errors && typeof errors === 'object'
          ? Object.values(errors).flat().join('\n')
          : 'Une erreur est survenue pendant l’inscription.'
      alert(message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <AuthBackground />

      <AuthModal
        title="Créer un compte EduQuiz"
        subtitle="Rejoignez EduQuiz pour accéder à votre espace universitaire."
        onClose={() => navigate('/login')}
      >
        <form onSubmit={handleSubmit} className={styles.form}>

          <label htmlFor="firstName">Prénom</label>
          <input
            id="firstName"
            type="text"
            placeholder="Votre prénom"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            maxLength={150}
            required
          />

          <label htmlFor="lastName">Nom</label>
          <input
            id="lastName"
            type="text"
            placeholder="Votre nom"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            maxLength={150}
            required
          />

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
              placeholder="8 caractères minimum"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={8}
              required
            />

            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? 'Masquer' : 'Voir'}
            </button>
          </div>

          <label htmlFor="confirmPassword">
            Confirmer le mot de passe
          </label>

          <input
            id="confirmPassword"
            type="password"
            placeholder="Retapez votre mot de passe"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />

          <PrimaryButton type="submit" disabled={loading}>
            {loading ? 'Création en cours...' : 'Créer mon compte →'}
          </PrimaryButton>

          <p className={styles.help}>
            Déjà inscrit ?
            <button
              type="button"
              onClick={() => navigate('/login', { state: location.state })}
            >
              Se connecter
            </button>
          </p>

        </form>
      </AuthModal>
    </>
  )
}

export default Register