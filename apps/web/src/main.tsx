import { QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router/dom'
import './index.css'
import { listenForInstallPrompt } from './features/install-app/install-prompt.ts'
import { queryClient } from './lib/query-client.ts'
import { router } from './routes.tsx'

// Before anything renders, so the browser's install offer isn't missed.
listenForInstallPrompt()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
)
