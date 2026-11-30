import { fireEvent, render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'

import { SettingsPanel } from './index'
import type { SettingsSectionSchema } from './types'

const sections: SettingsSectionSchema[] = [
  {
    id: 'sales',
    title: 'Ventas',
    fields: [
      { key: 'taxRate', label: 'Impuesto', type: 'number', min: 0, max: 100 },
      { key: 'mode', label: 'Modo', type: 'segmented', options: [{ label: 'A', value: 'a' }, { label: 'B', value: 'b' }] },
      { key: 'footer', label: 'Pie', type: 'text' }
    ]
  }
]

describe('SettingsPanel', () => {
  it('commits number on blur clamped to max', () => {
    const onChange = jest.fn()
    render(<SettingsPanel onChange={onChange} sections={sections} title='Config' values={{ taxRate: 19, mode: 'a' }} />)
    const input = screen.getByLabelText('Impuesto')
    fireEvent.change(input, { target: { value: '150' } })
    expect(onChange).not.toHaveBeenCalled()
    fireEvent.blur(input)
    expect(onChange).toHaveBeenCalledWith('taxRate', 100)
  })

  it('does not commit unchanged text', () => {
    const onChange = jest.fn()
    render(<SettingsPanel onChange={onChange} sections={sections} title='Config' values={{ footer: 'hola' }} />)
    fireEvent.blur(screen.getByLabelText('Pie'))
    expect(onChange).not.toHaveBeenCalled()
  })

  it('commits segmented selection immediately', () => {
    const onChange = jest.fn()
    render(<SettingsPanel onChange={onChange} sections={sections} title='Config' values={{ mode: 'a' }} />)
    fireEvent.click(screen.getByRole('radio', { name: 'B' }))
    expect(onChange).toHaveBeenCalledWith('mode', 'b')
  })

  it('disables controls in read-only mode', () => {
    render(<SettingsPanel onChange={jest.fn()} readOnly sections={sections} title='Config' values={{}} />)
    expect(screen.getByLabelText('Impuesto')).toBeDisabled()
    expect(screen.getByRole('radio', { name: 'A' })).toBeDisabled()
  })

  it('filters fields by search', () => {
    render(<SettingsPanel onChange={jest.fn()} sections={sections} title='Config' values={{}} />)
    fireEvent.change(screen.getByLabelText('Buscar ajuste'), { target: { value: 'impu' } })
    expect(screen.getByLabelText('Impuesto')).toBeInTheDocument()
    expect(screen.queryByLabelText('Pie')).not.toBeInTheDocument()
  })
})

describe('SettingsPanel reset', () => {
  it('resets only the customized keys of a section', () => {
    const onReset = jest.fn()
    render(
      <SettingsPanel
        customizedKeys={['taxRate', 'other']}
        onChange={jest.fn()}
        onReset={onReset}
        sections={sections}
        title='Config'
        values={{}}
      />
    )
    fireEvent.click(screen.getByRole('button', { name: 'Restablecer Ventas' }))
    expect(onReset).toHaveBeenCalledWith(['taxRate'])
  })

  it('hides reset actions in read-only mode', () => {
    render(
      <SettingsPanel
        customizedKeys={['taxRate']}
        onChange={jest.fn()}
        onReset={jest.fn()}
        readOnly
        sections={sections}
        title='Config'
        values={{}}
      />
    )
    expect(screen.queryByText(/Restablecer/)).not.toBeInTheDocument()
  })
})

describe('SettingsPanel reset scope', () => {
  it('ignores customized keys that are not rendered', () => {
    const onReset = jest.fn()
    render(
      <SettingsPanel
        customizedKeys={['taxRate', 'hiddenLegacy']}
        onChange={jest.fn()}
        onReset={onReset}
        sections={sections}
        title='Config'
        values={{}}
      />
    )
    fireEvent.click(screen.getByRole('button', { name: 'Restablecer todo (1)' }))
    expect(onReset).toHaveBeenCalledWith(['taxRate'])
  })
})
