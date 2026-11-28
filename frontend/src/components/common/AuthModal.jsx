
import styles from './AuthModal.module.css'

function AuthModal({ title, subtitle, children, onClose }) {
  return (
    <div className={styles.overlay}>
      <div className={styles.modal}>
        <button
          type="button"
          className={styles.close}
          onClick={onClose}
          aria-label="Fermer"
        >
          ×
        </button>

        <div className={styles.avatar}>
          <span>♙</span>
        </div>

        <h2>{title}</h2>
        <p className={styles.subtitle}>{subtitle}</p>

        {children}
      </div>
    </div>
  )
}

export default AuthModal
