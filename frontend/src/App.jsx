import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from 'react-router-dom'
import Home from './pages/Home'
import Login from './pages/Login'
import StudentTest from './pages/student/StudentTest'
import Register from './pages/Register'
import ForgotPassword from './pages/ForgotPassword'
import ResetPassword from './pages/ResetPassword'
import StudentLayout from './components/student/StudentLayout'
import StudentDashboard from './pages/student/StudentDashboard'
import StudentSubjects from './pages/student/StudentSubjects'
import StudentTests from './pages/student/StudentTests'
import StudentResults from './pages/student/StudentResults'
import StudentHistory from './pages/student/StudentHistory'
import StudentAttemptResult from './pages/student/StudentAttemptResult'
import StudentProfile from './pages/student/StudentProfile'
import RequireRole from './components/common/RequireRole'
import TeacherLayout from './components/teacher/TeacherLayout'
import TeacherDashboard from './pages/teacher/TeacherDashboard'
import TeacherCourses from './pages/teacher/TeacherCourses'
import TeacherImportChapter from './pages/teacher/TeacherImportChapter'
import TeacherStudents from './pages/teacher/TeacherStudents'
import TeacherProfile from './pages/teacher/TeacherProfile'
import TeacherGenerate from './pages/teacher/TeacherGenerate'
import TeacherTests from './pages/teacher/TeacherTests'
import TeacherQuestions from './pages/teacher/TeacherQuestions'
import TeacherAttemptDetail from './pages/teacher/TeacherAttemptDetail'
import TeacherResults from './pages/teacher/TeacherResults'


function PlaceholderPage({ title }) {
  return <h1>{title}</h1>
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />

        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password/:uid/:token" element={<ResetPassword />} />
        
        <Route path="/student" element={<RequireRole role="ETUDIANT"><StudentLayout /></RequireRole>}>
          <Route index element={<StudentDashboard />} />
          <Route path="subjects" element={<StudentSubjects />} />
          <Route path="tests" element={<StudentTests />} />

          <Route path="tests/:testId" element={<StudentTest />} />
          <Route path="results" element={<StudentResults />} />
          <Route path="history" element={<StudentHistory />} />
          <Route path="history/:attemptId" element={<StudentAttemptResult />} />
          <Route path="profile" element={<StudentProfile />} />
        </Route>

        <Route path="/teacher" element={<RequireRole role="ENSEIGNANTE"><TeacherLayout /></RequireRole>}>
          <Route index element={<TeacherDashboard />} />
          <Route path="courses" element={<TeacherCourses />} />
          <Route path="profile" element={<TeacherProfile />} />
          <Route path="students" element={<TeacherStudents />} />
          <Route path="import" element={<TeacherImportChapter />} />
          <Route path="generate" element={<TeacherGenerate />} />
          <Route path="tests" element={<TeacherTests />} />
          <Route path="tests/:testId" element={<TeacherQuestions />} />
          <Route path="results" element={<TeacherResults />} />
          <Route path="results/:attemptId" element={<TeacherAttemptDetail />} />
        </Route>

        <Route path="*" element={<Navigate to="/login" replace />} />
        
      </Routes>
    </BrowserRouter>
  )
}

export default App