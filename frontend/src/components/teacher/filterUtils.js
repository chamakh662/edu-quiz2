export const EMPTY_FILTER = { level: '', subject: '', chapter: '' }

/** Un test (ou résultat) correspond-il aux filtres ? ids = { level, subject, chapter } */
export const matchesFilter = (ids, f) =>
  (!f.level || String(ids.level) === f.level) &&
  (!f.subject || String(ids.subject) === f.subject) &&
  (!f.chapter || String(ids.chapter) === f.chapter)