import { render, fireEvent, createEvent } from '@testing-library/react'
import { ActiveLink } from './index'
import '@testing-library/jest-dom'

jest.mock('../../../helpers', () => ({
  getGlobalStyle: (varName: string) => {
    if (varName === '--color-icons-primary') return 'blue'
    if (varName === '--color-icons-gray') return 'gray'
    return ''
  }
}))

jest.mock('../Icon', () => ({
  Icon: ({ icon, color }: { icon: string, color: string }) => <div data-testid='icon' data-color={color}>{icon}</div>
}))

describe('ActiveLink', () => {
  const defaultProps = {
    activeClassName: 'active-class',
    href: '/home',
    name: 'Home',
    mIcon: 'IconHome'
  }

  it('renders correctly with default props', () => {
    const { getByText } = render(<ActiveLink {...defaultProps} />)
    expect(getByText('Home')).toBeInTheDocument()
  })

  it('renders the icon named by mIcon', () => {
    const { getByTestId } = render(<ActiveLink {...defaultProps} mIcon='IconSales' />)
    expect(getByTestId('icon')).toHaveTextContent('IconSales')
  })

  it('marks the current route as active', () => {
    const { getByRole, getByTestId } = render(<ActiveLink {...defaultProps} currentPath />)
    const link = getByRole('link')
    expect(link).toHaveAttribute('aria-current', 'page')
    expect(link).toHaveClass('active-class')
    expect(getByTestId('icon')).toHaveAttribute('data-color', 'blue')
  })

  it('calls onClick and prevents navigation when action is true', () => {
    const handleClick = jest.fn()
    const { getByRole } = render(<ActiveLink {...defaultProps} onClick={handleClick} action />)
    const button = getByRole('button', { name: 'Home' })
    const event = createEvent.click(button)
    fireEvent(button, event)
    expect(handleClick).toHaveBeenCalled()
    expect(event.defaultPrevented).toBe(true)
  })

  it('does not call onClick when action is false (plain navigation)', () => {
    const handleClick = jest.fn()
    const { getByRole } = render(<ActiveLink {...defaultProps} onClick={handleClick} action={false} />)
    fireEvent.click(getByRole('link'))
    expect(handleClick).not.toHaveBeenCalled() // solo se llama si action === true
  })

  it('blocks navigation and clicks when disabled', () => {
    const handleClick = jest.fn()
    const { getByRole } = render(<ActiveLink {...defaultProps} onClick={handleClick} action disabled />)
    const button = getByRole('button')
    const event = createEvent.click(button)
    fireEvent(button, event)
    expect(event.defaultPrevented).toBe(true)
    expect(handleClick).not.toHaveBeenCalled()
    expect(button).toHaveAttribute('aria-disabled', 'true')
  })
})
