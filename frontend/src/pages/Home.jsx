import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  GraduationCap,
  Mail,
  Phone,
  ArrowRight,
  Check,
  Info
} from 'lucide-react'

import api from '../services/api'
import styles from './Home.module.css'

const levelDescriptions = {
  LS1SI: 'Licence 1 Sciences Informatiques',
  L2SI: 'Licence 2 Sciences Informatiques',
  L2TIC: "Licence 2 Technologies de l’Information et de la Communication",
  MPILC: 'Master Professionnel Informatique et Langages de Communication'
}

function Home() {
  const [levels, setLevels] = useState([])
  const [selectedLevel, setSelectedLevel] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const navigate = useNavigate()

  useEffect(() => {
    const fetchLevels = async () => {
      try {
        const response = await api.get('academics/levels/', {
            skipAuth: true
        })

        const data = Array.isArray(response.data)
          ? response.data
          : response.data.results || []

        setLevels(data)

        if (data.length > 0) {
          setSelectedLevel(data[0])
        }
      } catch (err) {
        console.error(err)
        setError('Impossible de charger les niveaux.')
      } finally {
        setLoading(false)
      }
    }

    fetchLevels()
  }, [])

  const handleParticipate = () => {
    if (!selectedLevel) return

    navigate('/register', {
      state: {
        levelId: selectedLevel.id,
        levelName: selectedLevel.name
      }
    })
  }

  return (
    <div className={styles.home}>

      {/* HEADER */}
      <header className={styles.header}>
        <Link to="/" className={styles.logo}>
          <div className={styles.logoIcon}>
            <GraduationCap size={24} />
          </div>

          <div>
            <h2>EduQuiz</h2>
            <span>Plateforme de gestion des tests et évaluations en ligne</span>
          </div>
        </Link>

        <nav className={styles.navigation}>
          <Link to="/" className={styles.activeLink}>Accueil</Link>
          <a href="#about">À propos</a>
          <Link
            to="/login"
            state={selectedLevel ? { levelId: selectedLevel.id, levelName: selectedLevel.name } : undefined}
            className={styles.loginButton}
          >
            Se connecter
          </Link>
          <Link
            to="/register"
            state={selectedLevel ? { levelId: selectedLevel.id, levelName: selectedLevel.name } : undefined}
            className={styles.registerButton}
          >
            Créer un compte
          </Link>
        </nav>
      </header>

      {/* CONTENU PRINCIPAL */}
      <main className={styles.main}>

        {/* CARTE ENSEIGNANTE */}
        <aside className={styles.teacherCard}>
          <span className={styles.cardLabel}>VOTRE ENSEIGNANTE</span>

          <div className={styles.avatar}>CHJ</div>

          <h3>Chadia Jarray</h3>
          <p className={styles.teacherRole}>
            Enseignante universitaire et administratrice
          </p>

          <div className={styles.separator}></div>

          <div className={styles.contactItem}>
            <Mail size={19} />
            <div>
              <span>E-mail</span>
              <strong>chadia.jarray189@gmail.com</strong>
            </div>
          </div>

          <div className={styles.contactItem}>
            <Phone size={19} />
            <div>
              <span>Téléphone</span>
              <strong>99075345</strong>
            </div>
          </div>
        </aside>

        {/* SÉLECTION DU NIVEAU */}
        <section className={styles.content} id="about">

          <div className={styles.introduction}>
            <h1>Apprenez, évaluez-vous et progressez !</h1>

            <p>
              Choisissez votre niveau, consultez les matières et les chapitres,
              passez des tests QCM chronométrés puis consultez vos résultats
              et corrections.
            </p>
          </div>

          <div className={styles.selectionCard}>
            <h2>Sélectionnez votre niveau</h2>

            <p className={styles.description}>
              Un seul niveau peut être sélectionné pour accéder aux matières
              et aux tests.
            </p>

            {loading ? (
              <p className={styles.message}>Chargement des niveaux...</p>
            ) : error ? (
              <p className={styles.error}>{error}</p>
            ) : levels.length === 0 ? (
              <p className={styles.error}>Aucun niveau disponible.</p>
            ) : (
              <div className={styles.levelGrid}>
                {levels.map((level) => (
                  <button
                    key={level.id}
                    type="button"
                    className={`${styles.levelCard} ${
                      selectedLevel?.id === level.id
                        ? styles.selected
                        : ''
                    }`}
                    onClick={() => setSelectedLevel(level)}
                  >
                    <div className={styles.levelInformation}>
                      <strong>{level.name}</strong>

                      <span>
                        {levelDescriptions[level.name] || level.name}
                      </span>
                    </div>

                    <span className={styles.radio}>
                      {selectedLevel?.id === level.id && (
                        <span className={styles.radioInner}></span>
                      )}
                    </span>
                  </button>
                ))}
              </div>
            )}

            <div className={styles.bottomSection}>
              <div className={styles.selectionInfo}>
                {selectedLevel ? (
                  <>
                    <Check size={16} />
                    <span>
                      {selectedLevel.name} sélectionné · 1 niveau sur {levels.length}
                    </span>
                  </>
                ) : (
                  <>
                    <Info size={16} />
                    <span>Sélectionnez un niveau pour continuer.</span>
                  </>
                )}
              </div>

              <button
                className={styles.participateButton}
                onClick={handleParticipate}
                disabled={!selectedLevel || loading}
              >
                Participer <ArrowRight size={17} />
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className={styles.footer}>
        EduQuiz · Votre espace universitaire d'apprentissage et d'évaluation
      </footer>
    </div>
  )
}

export default Home