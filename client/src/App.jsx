import { RouterProvider } from 'react-router-dom'
import { AppProvider } from '@/context/AppContext'
import { AuthProvider } from '@/context/AuthContext'
import { appRouter } from '@/routes/AppRouter'

export default function App() {
  return (
    <AppProvider>
      <AuthProvider>
        <RouterProvider router={appRouter} />
      </AuthProvider>
    </AppProvider>
  )
}
