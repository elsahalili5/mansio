import ReactDOM from 'react-dom/client'
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClient } from './api/query-client'
import { RouterProvider } from '@tanstack/react-router'
import { AuthProvider } from './modules/auth/components/auth-context'
import { useAuth } from './modules/auth/hooks/use-auth'
import { getRouter } from './router'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { Toaster } from 'react-hot-toast'

const router = getRouter()

function AppRouter() {
  const auth = useAuth()
  return <RouterProvider router={router} context={{ auth }} />
}

const rootElement = document.getElementById('app')!

if (!rootElement.innerHTML) {
  const root = ReactDOM.createRoot(rootElement)
  root.render(
    //  kjo e aktivizon React Query në gjithë app-in
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <AppRouter />

        <ReactQueryDevtools />
        <Toaster position="top-right" />
      </AuthProvider>
    </QueryClientProvider>,
  )
}
