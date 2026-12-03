import { useEffect, useState } from 'react'
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Download,
  FileText,
  LoaderCircle
} from 'lucide-react'
import api from '../../services/api'
import styles from './StudentSubjects.module.css'

function StudentSubjects() {
  const [subjects, setSubjects] = useState([])
  const [chapters, setChapters] = useState({})
  const [loadingChapters, setLoadingChapters] = useState({})
  const [expandedSubject, setExpandedSubject] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [downloadingId, setDownloadingId] = useState(null)
  const [downloadError, setDownloadError] = useState('')

  useEffect(() => {
    const fetchSubjects = async () => {
      try {
        const response = await api.get('academics/subjects/')
        setSubjects(response.data)
      } catch (err) {
        setError('Impossible de charger les matières.')
      } finally {
        setLoading(false)
      }
    }

    fetchSubjects()
  }, [])

  const toggleSubject = async (subjectId) => {
    if (expandedSubject === subjectId) {
      setExpandedSubject(null)
      return
    }

    setExpandedSubject(subjectId)

    if (chapters[subjectId]) return

    setLoadingChapters((prev) => ({
      ...prev,
      [subjectId]: true
    }))

    try {
      const response = await api.get(
        `academics/chapters/?subject=${subjectId}`
      )

      setChapters((prev) => ({
        ...prev,
        [subjectId]: response.data
      }))
    } catch (err) {
      setError('Impossible de charger les chapitres.')
    } finally {
      setLoadingChapters((prev) => ({
        ...prev,
        [subjectId]: false
      }))
    }
  }

  // Télécharge le PDF via l'API (avec le token), puis déclenche l'enregistrement
  const handleDownload = async (chapter) => {
    setDownloadError('')
    setDownloadingId(chapter.id)

    try {
      const response = await api.get(
        `academics/chapters/${chapter.id}/download/`,
        { responseType: 'blob' }
      )

      const blob = new Blob([response.data], { type: 'application/pdf' })
      const url = window.URL.createObjectURL(blob)

      const link = document.createElement('a')
      link.href = url
      link.download = `${chapter.title.replace(/[\\/:*?"<>|]/g, '-')}.pdf`
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
    } catch (err) {
      setDownloadError(
        `Impossible de télécharger le cours « ${chapter.title} ».`
      )
    } finally {
      setDownloadingId(null)
    }
  }

  if (loading) {
    return <div className={styles.message}>Chargement des matières...</div>
  }

  if (error) {
    return <div className={styles.error}>{error}</div>
  }

  return (
    <div className={styles.container}>
      <div className={styles.heading}>
        <div>
          <h1>Mes matières</h1>
          <p>Consulte tes matières et les chapitres de tes cours.</p>
        </div>

        <div className={styles.count}>
          <BookOpen size={22} />
          <span>{subjects.length} matières</span>
        </div>
      </div>

      {downloadError && (
        <div className={styles.error} role="alert">{downloadError}</div>
      )}

      {subjects.length === 0 ? (
        <div className={styles.empty}>
          Aucune matière disponible pour ton niveau.
        </div>
      ) : (
        <div className={styles.subjectList}>
          {subjects.map((subject) => (
            <div key={subject.id} className={styles.subjectCard}>
              <button
                type="button"
                className={styles.subjectHeader}
                onClick={() => toggleSubject(subject.id)}
              >
                <div className={styles.subjectInfo}>
                  <div className={styles.iconBox}>
                    <BookOpen size={23} />
                  </div>

                  <div>
                    <h3>{subject.name}</h3>
                    <p>{subject.level_name}</p>
                  </div>
                </div>

                {expandedSubject === subject.id ? (
                  <ChevronUp size={22} />
                ) : (
                  <ChevronDown size={22} />
                )}
              </button>

              {expandedSubject === subject.id && (
                <div className={styles.chapterList}>
                  {loadingChapters[subject.id] ? (
                    <div className={styles.loading}>
                      <LoaderCircle size={18} />
                      Chargement des chapitres...
                    </div>
                  ) : (chapters[subject.id] || []).length === 0 ? (
                    <p className={styles.noChapter}>
                      Aucun chapitre disponible.
                    </p>
                  ) : (
                    chapters[subject.id].map((chapter) => (
                      <div key={chapter.id} className={styles.chapter}>
                        <FileText size={20} />

                        <div className={styles.chapterInfo}>
                          <h4>{chapter.title}</h4>

                          {chapter.course_pdf ? (
                            <div className={styles.chapterActions}>
                              <a
                                href={chapter.course_pdf}
                                target="_blank"
                                rel="noreferrer"
                              >
                                Consulter le cours PDF
                              </a>

                              <button
                                type="button"
                                className={styles.downloadBtn}
                                onClick={() => handleDownload(chapter)}
                                disabled={downloadingId === chapter.id}
                              >
                                {downloadingId === chapter.id ? (
                                  <LoaderCircle size={15} />
                                ) : (
                                  <Download size={15} />
                                )}
                                {downloadingId === chapter.id
                                  ? 'Téléchargement...'
                                  : 'Télécharger'}
                              </button>
                            </div>
                          ) : (
                            <span className={styles.noPdf}>
                              Aucun PDF disponible
                            </span>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default StudentSubjects