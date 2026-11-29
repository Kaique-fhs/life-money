import { render, screen } from '@testing-library/react'
import App from './App'

it('mostra o nome do jogo', () => {
  render(<App />)
  expect(screen.getByText('Life Money')).toBeInTheDocument()
})
