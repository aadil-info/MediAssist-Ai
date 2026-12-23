import { createBrowserRouter } from 'react-router-dom'
import { ProtectedRoute } from '@/components/common'
import { MainLayout } from '@/components/layout'
import { AdminDashboard } from '@/pages/AdminDashboard'
import { DoctorDashboard } from '@/pages/DoctorDashboard'
import { Home } from '@/pages/Home'
import { Login } from '@/pages/Login'
import { NotFound } from '@/pages/NotFound'
import { PatientDashboard } from '@/pages/PatientDashboard'
import { Register } from '@/pages/Register'
import { ROUTES } from '@/utils/constants'

/**
 * Centralized React Router configuration:
 *  - Public routes wrapped in MainLayout (/, /login, /register, *)
 *  - /dashboard        -> PatientDashboard (patient only)
 *  - /doctor-dashboard -> DoctorDashboard (doctor only)
 *  - /admin-dashboard  -> AdminDashboard (admin only)
 */
export const appRouter = createBrowserRouter([
  {
    path: ROUTES.HOME,
    element: <MainLayout />,
    children: [
      {
        index: true,
        element: <Home />,
      },
      {
        path: ROUTES.LOGIN,
        element: <Login />,
      },
      {
        path: ROUTES.REGISTER,
        element: <Register />,
      },
      {
        path: '*',
        element: <NotFound />,
      },
    ],
  },
  {
    path: ROUTES.DASHBOARD,
    element: (
      <ProtectedRoute allowedRoles={['patient']}>
        <PatientDashboard />
      </ProtectedRoute>
    ),
  },
  {
    path: ROUTES.DOCTOR_DASHBOARD,
    element: (
      <ProtectedRoute allowedRoles={['doctor']}>
        <DoctorDashboard />
      </ProtectedRoute>
    ),
  },
  {
    path: ROUTES.ADMIN_DASHBOARD,
    element: (
      <ProtectedRoute allowedRoles={['admin']}>
        <AdminDashboard />
      </ProtectedRoute>
    ),
  },
])
