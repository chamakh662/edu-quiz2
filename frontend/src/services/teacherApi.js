import api from './api'

export const errMsg = (e) =>
  e.response?.data?.error ||
  e.response?.data?.detail ||
  (e.response?.data && typeof e.response.data === 'object'
    ? Object.values(e.response.data).flat().join(' ')
    : null) ||
  e.message

const multipart = { headers: { 'Content-Type': 'multipart/form-data' } }

export const teacherApi = {
  levels: () => api.get('academics/levels/').then((r) => r.data),
  createLevel: (name) => api.post('academics/levels/', { name }),
  updateLevel: (id, name) => api.patch(`academics/levels/${id}/`, { name }),
  deleteLevel: (id) => api.delete(`academics/levels/${id}/`),

  subjects: () => api.get('academics/subjects/').then((r) => r.data),
  createSubject: (data) => api.post('academics/subjects/', data),
  updateSubject: (id, data) => api.patch(`academics/subjects/${id}/`, data),
  deleteSubject: (id) => api.delete(`academics/subjects/${id}/`),

  chapters: (subjectId) =>
    api
      .get('academics/chapters/', { params: subjectId ? { subject: subjectId } : {} })
      .then((r) => r.data),
  saveChapter: (id, formData) =>
    id
      ? api.patch(`academics/chapters/${id}/`, formData, multipart)
      : api.post('academics/chapters/', formData, multipart),
  deleteChapter: (id) => api.delete(`academics/chapters/${id}/`),

  tests: () => api.get('assessments/teacher/tests/').then((r) => r.data),
  createTest: (data) => api.post('assessments/teacher/tests/', data),
  updateTest: (id, data) => api.patch(`assessments/teacher/tests/${id}/`, data),
  deleteTest: (id) => api.delete(`assessments/teacher/tests/${id}/`),
  publishTest: (id) => api.patch(`ai/tests/${id}/publish/`),

  questions: (testId) => api.get(`ai/tests/${testId}/questions/`).then((r) => r.data),
  generate: (chapter_id, number_of_questions, duration) =>
    api.post('ai/generate-questions/', { chapter_id, number_of_questions, duration }, { timeout: 180000 }),
  addQuestion: (testId, data) => api.post(`ai/tests/${testId}/questions/add/`, data),
  updateQuestion: (id, data) => api.patch(`ai/questions/${id}/`, data),
  validateQuestion: (id) => api.patch(`ai/questions/${id}/validate/`),
  deleteQuestion: (id) => api.delete(`ai/questions/${id}/delete/`),

  students: (status = 'all') =>
    api.get('auth/teacher/students/', { params: { status } }).then((r) => r.data),
  updateStudent: (id, data) => api.patch(`auth/teacher/students/${id}/`, data),
  deleteStudent: (id) => api.delete(`auth/teacher/students/${id}/`),

  attempt: (id) => api.get(`results/teacher/attempts/${id}/`).then((r) => r.data),
  results: (testId) =>
    api
      .get('results/teacher/results/', { params: testId ? { test: testId } : {} })
      .then((r) => r.data),
}