import { Navigate, Outlet } from 'react-router-dom'

/** Protège un groupe de routes : connecté + bon rôle, sinon retour au login. */
function RequireRole({ role, children }) {
  let user = null
  try { user = JSON.parse(localStorage.getItem('user') || 'null') } catch { /* ignore */ }

  if (!localStorage.getItem('access_token') || !user) {
    return <Navigate to="/login" replace />
  }
  if (user.role !== role) {
    return <Navigate to={user.role === 'ENSEIGNANTE' ? '/teacher' : '/student'} replace />
  }
  return children || <Outlet />
}

export default RequireRole