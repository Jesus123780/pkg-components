import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { DevicePairingDialog, DevicePairingPanel } from './index'

jest.mock('../../atoms/QRCode', () => ({ ImageQRCode: ({ value }: { value: string }) => <span data-testid='qr'>{value}</span> }))

const NOW = 1_000_000
const ADDRESS = 'http://192.168.10.11:4810'
const setClipboard = (secure: boolean, writeText?: jest.Mock): void => {
  Object.defineProperty(window, 'isSecureContext', { configurable: true, value: secure })
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: writeText != null ? { writeText } : undefined })
}

describe('DevicePairingPanel', () => {
  afterEach(() => { jest.useRealTimers() })

  it('shows the real address with the shared copy control and confirms the copy', async () => {
    const writeText = jest.fn(async () => undefined)
    setClipboard(true, writeText)
    render(<DevicePairingPanel address={ADDRESS} addressStatus='ready' />)
    expect(screen.getByTestId('device-pairing-address')).toHaveTextContent(ADDRESS)
    fireEvent.click(screen.getByRole('button', { name: 'Copiar' }))
    await waitFor(() => { expect(writeText).toHaveBeenCalledWith(ADDRESS) })
    expect(await screen.findByRole('button', { name: 'Dirección copiada' })).toBeInTheDocument()
  })

  it('over LAN HTTP (no Clipboard API) still copies with the fallback', async () => {
    setClipboard(false)
    const exec = jest.fn(() => true)
    Object.defineProperty(document, 'execCommand', { configurable: true, value: exec })
    render(<DevicePairingPanel address={ADDRESS} addressStatus='ready' />)
    fireEvent.click(screen.getByRole('button', { name: 'Copiar' }))
    expect(await screen.findByRole('button', { name: 'Dirección copiada' })).toBeInTheDocument()
    expect(exec).toHaveBeenCalledWith('copy')
  })

  it('explains each address signal: pending, unavailable and failed', () => {
    const { rerender } = render(<DevicePairingPanel address={null} addressStatus='pending' />)
    expect(screen.getByRole('status')).toHaveTextContent('Consultando la dirección')
    rerender(<DevicePairingPanel address={null} addressStatus='unavailable' unavailableMessage='Activa la red local.' />)
    expect(screen.getByRole('note')).toHaveTextContent('Activa la red local.')
    rerender(<DevicePairingPanel address={null} addressStatus='failed' />)
    expect(screen.getByRole('alert')).toHaveTextContent('No pudimos consultar la dirección')
    expect(screen.queryByTestId('device-pairing-address')).not.toBeInTheDocument()
  })

  it('reserving the IP is contextual help behind a collapsible', () => {
    render(<DevicePairingPanel address={ADDRESS} addressStatus='ready' />)
    const toggle = screen.getByRole('button', { name: '¿La dirección cambia?' })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText(/reserva la IP de este equipo/)).toBeVisible()
  })
})

describe('DevicePairingDialog', () => {
  beforeEach(() => { jest.useFakeTimers() })
  afterEach(() => { jest.useRealTimers() })

  const pairing = { code: 'S7CGYSQY', url: `${ADDRESS}/pair#code=S7CGYSQY`, expiresAt: NOW + 597_000 }

  it('shows numbered steps, QR, manual code and the countdown from the TTL, then expires', () => {
    let clock = NOW
    const onRegenerate = jest.fn()
    render(<DevicePairingDialog now={() => clock} onClose={jest.fn()} onRegenerate={onRegenerate} open pairing={pairing} state='ready' />)
    const dialog = screen.getByRole('dialog')
    expect(dialog.querySelectorAll('ol > li')).toHaveLength(4)
    expect(screen.getByTestId('qr')).toHaveTextContent('/pair#code=S7CGYSQY')
    expect(screen.getByText('S7CGYSQY')).toBeInTheDocument()
    expect(screen.getByText('9:57')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Copiar código' })).toBeInTheDocument()
    expect(screen.getByText(/seguirá siendo válido hasta que venza/)).toBeInTheDocument()
    expect(screen.getByText(/Esperando que el dispositivo/)).toBeInTheDocument()

    act(() => { clock = NOW + 597_000; jest.advanceTimersByTime(1000) })
    expect(screen.getByRole('alert')).toHaveTextContent('El código venció')
    expect(screen.queryByText(/Esperando que el dispositivo/)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Copiar código' })).not.toBeInTheDocument()
    // The timer stops at zero.
    expect(jest.getTimerCount()).toBe(0)
    fireEvent.click(screen.getByRole('button', { name: 'Generar otro código' }))
    expect(onRegenerate).toHaveBeenCalledTimes(1)
  })

  it('clears its timer when closed', () => {
    const setInterval = jest.spyOn(global, 'setInterval')
    const clearInterval = jest.spyOn(global, 'clearInterval')
    const { rerender } = render(<DevicePairingDialog now={() => NOW} onClose={jest.fn()} onRegenerate={jest.fn()} open pairing={pairing} state='ready' />)
    const countdown = setInterval.mock.results[setInterval.mock.results.length - 1].value
    rerender(<DevicePairingDialog now={() => NOW} onClose={jest.fn()} onRegenerate={jest.fn()} open pairing={null} state='paired' pairedName='Caja 2' />)
    expect(clearInterval).toHaveBeenCalledWith(countdown)
    setInterval.mockRestore()
    clearInterval.mockRestore()
  })

  it('without QR tells which address to open', () => {
    render(<DevicePairingDialog address={ADDRESS} now={() => NOW} onClose={jest.fn()} onRegenerate={jest.fn()} open pairing={{ ...pairing, url: null }} state='ready' />)
    expect(screen.queryByTestId('qr')).not.toBeInTheDocument()
    expect(screen.getByText(`${ADDRESS}/pair`)).toBeInTheDocument()
  })

  it('confirms the pairing, and offers a retry on errors', () => {
    const onRegenerate = jest.fn()
    const onClose = jest.fn()
    const { rerender } = render(<DevicePairingDialog onClose={onClose} onRegenerate={onRegenerate} open pairing={null} state='error' error='Sin conexión.' />)
    expect(screen.getByRole('alert')).toHaveTextContent('Sin conexión.')
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(onRegenerate).toHaveBeenCalledTimes(1)

    rerender(<DevicePairingDialog onClose={onClose} onRegenerate={onRegenerate} open pairing={null} pairedName='Caja 2' state='paired' />)
    expect(screen.getByText('«Caja 2» quedó vinculado')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Listo' }))
    expect(onClose).toHaveBeenCalled()
  })
})
