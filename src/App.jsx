import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import Login from './pages/Login'
import FounderDashboard from './pages/FounderDashboard'
import RiderDashboard from './pages/RiderDashboard'

function RoleHomeRedirect() {
  const { user, role, loading } = useAuth()

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-slate-600">
        ড্যাশবোর্ড লোড হচ্ছে...
      </div>
    )
  }

  if (!user) return <Navigate to="/login" replace />
  if (role === 'founder') return <Navigate to="/founder" replace />
  if (role === 'rider') return <Navigate to="/rider" replace />
  if (role === 'supplier') return <Navigate to="/supplier" replace />

  return <Navigate to="/login" replace />
}

function DashboardShell({ title, subtitle }) {
  const { user, role, signOut } = useAuth()

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto max-w-4xl rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900">{title}</h1>
            <p className="text-sm text-slate-500">{subtitle}</p>
            <p className="mt-2 text-xs text-slate-600">
              ইউজার: {user?.email} | রোল: {role}
            </p>
          </div>
          <button
            type="button"
            onClick={signOut}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            লগআউট
          </button>
        </div>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<RoleHomeRedirect />} />

          <Route
            path="/founder"
            element={
              <ProtectedRoute allowedRoles={['founder']}>
                <FounderDashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/rider"
            element={
              <ProtectedRoute allowedRoles={['rider']}>
                <RiderDashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/supplier"
            element={
              <ProtectedRoute allowedRoles={['supplier']}>
                <DashboardShell
                  title="Supplier Dashboard"
                  subtitle="মুদি দোকান ও সাপ্লায়ার ইনভেন্টরি প্যানেল"
                />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}