
import styles from './AuthBackground.module.css'

function AuthBackground() {
  return (
    <div className={styles.home}>
      <header className={styles.header}>
        <div className={styles.logo}>
          <span>▣</span>
          <div>
            <strong>EduQuiz</strong>
            <small>Plateforme universitaire de quiz et d'évaluation</small>
          </div>
        </div>

        <nav>
          <span>Accueil</span>
          <span className={styles.user}>♙</span>
        </nav>
      </header>

      <main className={styles.content}>
        <aside className={styles.profile}>
          <small>VOTRE ENSEIGNANTE</small>
          <div className={styles.photo}>👩🏻‍🏫</div>
          <h3>Équipe enseignante</h3>
          <p>Enseignante universitaire et administratrice</p>
          <hr />
          <p>✉ Email</p>
          <strong>enseignante@universite.tn</strong>
          <p>☎ Téléphone</p>
          <strong>+216 00 00 00 00</strong>
        </aside>

        <section className={styles.welcome}>
          <h1>Apprenez, entraînez-vous et progressez !</h1>
          <p>
            Accédez à vos cours et tests, entraînez-vous avec des
            questions adaptées et suivez votre progression.
          </p>

          <div className={styles.cards}>
            <article>
              <span>📚</span>
              <h3>Apprentissage</h3>
              <p>Accédez à vos matières et chapitres.</p>
            </article>
            <article>
              <span>🧠</span>
              <h3>Quiz intelligents</h3>
              <p>Entraînez-vous avec des questions variées.</p>
            </article>
            <article>
              <span>📊</span>
              <h3>Votre progression</h3>
              <p>Consultez vos résultats et votre historique.</p>
            </article>
          </div>

          <button className={styles.participate}>Participer →</button>
        </section>
      </main>

      <footer>EduQuiz — Votre espace universitaire d'apprentissage et d'évaluation</footer>
    </div>
  )
}

export default AuthBackground
