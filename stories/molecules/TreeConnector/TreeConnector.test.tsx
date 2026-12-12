import { render, screen } from '@testing-library/react'

import { TreeConnector } from './index'

describe('TreeConnector', () => {
  it('renderiza elementos anidados como listas semánticas sin sustituir su contenido', () => {
    render(
      <TreeConnector aria-label='Complementos'>
        <TreeConnector.Item><button type='button'>Pan brioche</button></TreeConnector.Item>
        <TreeConnector.Item>
          Papas
          <TreeConnector aria-label='Opcionales de papas'>
            <TreeConnector.Item>Queso</TreeConnector.Item>
            <TreeConnector.Item>Salsa</TreeConnector.Item>
          </TreeConnector>
        </TreeConnector.Item>
      </TreeConnector>
    )

    expect(screen.getByRole('list', { name: 'Complementos' })).toBeInTheDocument()
    expect(screen.getByRole('list', { name: 'Opcionales de papas' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Pan brioche' })).toBeInTheDocument()
    expect(screen.getByText('Salsa')).toBeInTheDocument()
  })

  it('permite ocultar una conexión decorativa sin ocultar el contenido', () => {
    const { container } = render(<TreeConnector><TreeConnector.Item hideConnector>Extra</TreeConnector.Item></TreeConnector>)
    expect(screen.getByText('Extra')).toBeInTheDocument()
    expect(container.querySelector('li')?.className).toContain('hiddenConnector')
  })

  it('expone la variante rounded y propaga las dimensiones geométricas por variables CSS', () => {
    const { getByRole } = render(
      <TreeConnector aria-label='Complementos' variant='rounded' indentation={26} gap={8} lineWidth={1.25} lineRadius={9}>
        <TreeConnector.Item>Complemento</TreeConnector.Item>
        <TreeConnector.Item>Último</TreeConnector.Item>
      </TreeConnector>
    )
    const list = getByRole('list', { name: 'Complementos' })

    expect(list.className).toContain('rounded')
    expect(list).toHaveStyle({
      '--tree-indent': '26px',
      '--tree-gap': '8px',
      '--tree-line-width': '1.25px',
      '--tree-line-radius': '9px'
    })
  })
})
