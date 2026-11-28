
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
import StudentLayout from './components/student/StudentLayout'
import StudentDashboard from './pages/student/StudentDashboard'
import StudentSubjects from './pages/student/StudentSubjects'
import StudentTests from './pages/student/StudentTests'
import StudentResults from './pages/student/StudentResults'
import StudentHistory from './pages/student/StudentHistory'
import StudentAttemptResult from './pages/student/StudentAttemptResult'
import StudentProfile from './pages/student/StudentProfile'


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
        
        <Route path="/student" element={<StudentLayout />}>
          <Route index element={<StudentDashboard />} />
          <Route path="subjects" element={<StudentSubjects />} />
          <Route path="tests" element={<StudentTests />} />

          <Route path="tests/:testId" element={<StudentTest />} />
          <Route path="results" element={<StudentResults />} />
          <Route path="history" element={<StudentHistory />} />
          <Route path="history/:attemptId" element={<StudentAttemptResult />} />
          <Route path="profile" element={<StudentProfile />} />
        </Route>

        <Route path="*" element={<Navigate to="/login" replace />} />
        
      </Routes>
    </BrowserRouter>
  )
}

export default App
