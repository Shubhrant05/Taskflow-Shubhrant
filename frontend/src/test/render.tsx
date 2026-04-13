import { render, type RenderOptions } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import type { ReactElement, PropsWithChildren } from 'react'

function TestProviders({ children }: PropsWithChildren) {
  return <BrowserRouter>{children}</BrowserRouter>
}

export function renderWithProviders(
  ui: ReactElement,
  options?: Omit<RenderOptions, 'wrapper'>
) {
  return render(ui, { wrapper: TestProviders, ...options })
}
