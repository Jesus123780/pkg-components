import { fireEvent, render, screen } from '@testing-library/react'
import React from 'react'

import { WalletCheckoutPanel, type WalletCheckoutPanelProps } from './index'

jest.mock('../../atoms/QRCode', () => ({ ImageQRCode: ({ value }: { value: string }): React.ReactElement => <span data-testid='qr'>{value}</span> }))

const setup = (props: Partial<WalletCheckoutPanelProps> = {}): { onRefresh: jest.Mock, onNextQr: jest.Mock, onRelease: jest.Mock, onRetrySale: jest.Mock } => {
  const actions = { onRefresh: jest.fn(), onNextQr: jest.fn(), onRelease: jest.fn(), onRetrySale: jest.fn() }
  render(<WalletCheckoutPanel outstandingMinor='4580000' qrAmountMinor='4580000' qrValue='000201QR' receivedMinor='0' reference='T-1' state='waiting' totalMinor='4580000' {...actions} {...props} />)
  return actions
}
const text = (): string => (document.body.textContent ?? '').replace(/\s/g, ' ')

describe('WalletCheckoutPanel', () => {
  it('shows the exact code and amount, and never says the money arrived while waiting', () => {
    const actions = setup()
    expect(screen.getByTestId('qr')).toHaveTextContent('000201QR')
    expect(text()).toContain('45.800')
    expect(text()).not.toMatch(/pago recibido|recibido/i)
    fireEvent.click(screen.getByRole('button', { name: 'Consultar ahora' }))
    expect(actions.onRefresh).toHaveBeenCalledTimes(1)
  })

  it.each(['requesting', 'unconfirmed', 'reversal', 'reversing', 'review', 'next', 'registering', 'unregistered'] as const)('does not offer the code to pay in %s', state => {
    setup({ state })
    expect(screen.queryByTestId('qr')).toBeNull()
  })

  it('partial payment keeps the balance visible and asks for another code', () => {
    const actions = setup({ state: 'next', totalMinor: '5000000', receivedMinor: '2000000', outstandingMinor: '3000000' })
    expect(text()).toMatch(/Abono recibido.*20\.000.*Falta.*30\.000/)
    fireEvent.click(screen.getByRole('button', { name: 'Generar QR' }))
    expect(actions.onNextQr).toHaveBeenCalledWith('')
  })

  it('releasing asks first and, without an answer from the provider, requires a reason', () => {
    const actions = setup({ state: 'unconfirmed' })
    fireEvent.click(screen.getByRole('button', { name: 'Cobrar de otra forma' }))
    const confirm = screen.getByRole('button', { name: 'Sí, dejar de esperar' })
    expect(confirm).toBeDisabled()
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'El cliente mostró que no salió' } })
    fireEvent.click(confirm)
    expect(actions.onRelease).toHaveBeenCalledWith('El cliente mostró que no salió')
  })

  it('going back from releasing keeps what the cashier typed', () => {
    const manual: NonNullable<WalletCheckoutPanelProps['manual']> = { holderName: 'Ana', canConfirm: true, allowPartial: true, requireReference: false }
    setup({ state: 'manual', manual })
    fireEvent.click(screen.getByRole('checkbox'))
    fireEvent.click(screen.getByRole('button', { name: 'Cobrar de otra forma' }))
    expect(screen.queryByRole('checkbox')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Seguir esperando' }))
    expect(screen.getByRole('checkbox')).toBeChecked()
  })

  it('without an open drawer the sale cannot be registered, and nothing looks busy', () => {
    setup({ state: 'unregistered', canRegister: false })
    expect(screen.getByRole('button', { name: 'Registrar la venta' })).toBeDisabled()
    expect(screen.getByRole('region', { name: 'Cobro con Nequi' })).toHaveAttribute('aria-busy', 'false')
  })

  it('asks again when the state changes while releasing', () => {
    const props = { outstandingMinor: '100', receivedMinor: '0', reference: 'T-1', totalMinor: '100', onRefresh: jest.fn(), onNextQr: jest.fn(), onRelease: jest.fn(), onRetrySale: jest.fn() }
    const view = render(<WalletCheckoutPanel {...props} state='waiting' />)
    fireEvent.click(screen.getByRole('button', { name: 'Cobrar de otra forma' }))
    view.rerender(<WalletCheckoutPanel {...props} state='unregistered' />)
    expect(screen.queryByRole('button', { name: 'Sí, dejar de esperar' })).toBeNull()
  })

  it.each(['requesting', 'reversing', 'registering', 'unregistered'] as const)('cannot be released in %s', state => {
    setup({ state })
    expect(screen.queryByRole('button', { name: 'Cobrar de otra forma' })).toBeNull()
  })

  it('money in and sale not saved: only offers saving the sale', () => {
    const actions = setup({ state: 'unregistered', receivedMinor: '4580000', outstandingMinor: '0', problem: 'La caja está cerrada.' })
    expect(text()).toContain('La caja está cerrada.')
    expect(screen.getAllByRole('button')).toHaveLength(1)
    fireEvent.click(screen.getByRole('button', { name: 'Registrar la venta' }))
    expect(actions.onRetrySale).toHaveBeenCalledTimes(1)
  })

  describe('fixed code of the store', () => {
    const terms = { holderName: 'Ana Ruiz', businessName: 'Tienda Ana', phone: '3000000001', businessKey: null, allowPartial: true, requireReference: true, canConfirm: true }
    const manual = (props: Partial<WalletCheckoutPanelProps> = {}): { onConfirm: jest.Mock, confirm: () => HTMLElement } => {
      const onConfirm = jest.fn(async () => true)
      setup({ state: 'manual', qrAmountMinor: null, manual: terms, onConfirm, ...props })
      return { onConfirm, confirm: () => screen.getByRole('button', { name: 'Confirmar pago' }) }
    }
    const reference = (): HTMLElement => screen.getByRole('textbox', { name: /Referencia del movimiento/ })

    it('shows who receives and the exact amount; needs the reference and the check of the person', () => {
      const { onConfirm, confirm } = manual()
      expect(screen.getByTestId('qr')).toHaveTextContent('000201QR')
      expect(text()).toContain('Tienda Ana')
      expect(confirm()).toBeDisabled()
      fireEvent.change(reference(), { target: { value: ' M123456 ' } })
      expect(confirm()).toBeDisabled()
      fireEvent.click(screen.getByRole('checkbox'))
      fireEvent.click(confirm())
      expect(onConfirm).toHaveBeenCalledWith({ received: '45800.00', reference: 'M123456' })
    })

    it('says what happens with less or more money', () => {
      manual()
      fireEvent.change(screen.getByRole('textbox', { name: 'Valor que llegó a Nequi' }), { target: { value: '20000' } })
      expect(text()).toMatch(/Quedará como abono. Faltarán .*25\.800/)
      fireEvent.change(screen.getByRole('textbox', { name: 'Valor que llegó a Nequi' }), { target: { value: '50000' } })
      expect(text()).toMatch(/Llegaron .*4\.200.* de más/)
    })

    it('without permission nobody confirms here', () => {
      manual({ manual: { ...terms, canConfirm: false } })
      expect(screen.queryByRole('button', { name: 'Confirmar pago' })).toBeNull()
      expect(text()).toContain('quien aprueba finanzas')
    })
  })
})
