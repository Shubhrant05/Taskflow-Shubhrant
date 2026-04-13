import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { useAuthStore } from './stores/auth-store.ts'

async function bootstrap() {
  // Start MSW in development
  const { worker } = await import('./mocks/browser.ts')
  await worker.start({
    onUnhandledRequest: 'bypass',
    quiet: true,
  })

  // Hydrate auth state from localStorage and verify against backend
  await useAuthStore.getState().hydrate()

  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}

bootstrap()
