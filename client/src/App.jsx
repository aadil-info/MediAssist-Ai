import { RouterProvider } from 'react-router-dom'
import { AppProvider } from '@/context/AppContext'
import { AuthProvider } from '@/context/AuthContext'
import { ToastProvider } from '@/context/ToastContext'
import { appRouter } from '@/routes/AppRouter'

export default function App() {
  return (
    <AppProvider>
      <ToastProvider>
        <AuthProvider>
          <RouterProvider router={appRouter} />
        </AuthProvider>
      </ToastProvider>
    </AppProvider>
  )
}
