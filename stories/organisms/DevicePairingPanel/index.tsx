'use client'

import React, { useEffect, useId, useState } from 'react'
import { AwesomeModal } from '../AwesomeModal'
import { Icon } from '../../atoms/Icon'
import { Button } from '../../atoms/Button'
import { CopyToClipboard } from '../../atoms/CopyToClipboard'
import { ImageQRCode } from '../../atoms/QRCode'
import { Options } from '../../molecules/Acordion'
import styles from './styles.module.css'

export interface DevicePairingCodeView {
  /** Single-use code, as the device types it (e.g. "S7CGYSQY"). */
  code: string
  /** Link encoded in the QR (pairing page of the network address). Null: only the code is shown. */
  url: string | null
  /** Expiry as epoch milliseconds, already corrected to this device's clock (from the server TTL). */
  expiresAt: number
}

/**
 * Network address of this computer, as the runtime reports it:
 * - pending: still being resolved;
 * - ready: `address` can be opened from the local network;
 * - unavailable: network access is off or this computer has no local network;
 * - failed: the address could not be queried.
 */
export type PairingAddressStatus = 'pending' | 'ready' | 'unavailable' | 'failed'

export interface DevicePairingPanelProps {
  title?: string
  description?: React.ReactNode
  address: string | null
  addressStatus: PairingAddressStatus
  /** Shown when the status is `unavailable` (how to turn network access on). */
  unavailableMessage?: React.ReactNode
  /** Shown when the status is `failed`. */
  failedMessage?: React.ReactNode
  /** Contextual help (e.g. reserve the IP in the router). */
  help?: React.ReactNode
  /** Heading level of the title (the page decides the outline). */
  headingLevel?: 2 | 3
}

/**
 * "Vincular un dispositivo": the network address this computer is reachable at (copyable) and why
 * it is missing, when it is. The code itself is generated from the page action ({@link DevicePairingDialog}).
 */
export const DevicePairingPanel: React.FC<DevicePairingPanelProps> = ({
  title = 'Vincular un dispositivo',
  description = 'Conecta el dispositivo a la misma red local y abre esta dirección en su navegador, o escanea el código QR.',
  address,
  addressStatus,
  unavailableMessage = 'Este equipo no comparte su dirección en la red local. Conéctalo a la red del comercio para vincular otros dispositivos.',
  failedMessage = 'No pudimos consultar la dirección de red de este equipo. Comprueba que el servidor local esté en ejecución y vuelve a abrir esta pantalla.',
  help = 'Para que la dirección no cambie, reserva la IP de este equipo en el router.',
  headingLevel = 2
}) => {
  const titleId = useId()
  const [helpOpen, setHelpOpen] = useState(false)
  const Heading = headingLevel === 3 ? 'h3' : 'h2'

  return (
    <section aria-labelledby={titleId} className={styles.panel}>
      <div className={styles.header}>
        <span aria-hidden='true' className={styles.icon}><Icon color='currentColor' icon='IconQrCode' size={20} /></span>
        <div className={styles.heading}>
          <Heading className={styles.title} id={titleId}>{title}</Heading>
          <p className={styles.description}>{description}</p>
        </div>
      </div>

      {addressStatus === 'ready' && address != null && (
        <div className={styles.address_block}>
          <span className={styles.label} id={`${titleId}-address`}>Dirección en la red local</span>
          <div className={styles.address} data-testid='device-pairing-address'>
            <CopyToClipboard copiedMessage='Dirección copiada' errorMessage='No se pudo copiar: selecciona la dirección' label='Copiar' text={address} />
          </div>
        </div>
      )}
      {addressStatus === 'pending' && <p className={styles.muted} role='status'>Consultando la dirección de red de este equipo…</p>}
      {addressStatus === 'unavailable' && <p className={styles.notice} role='note'>{unavailableMessage}</p>}
      {addressStatus === 'failed' && <p className={styles.notice} data-tone='error' role='alert'>{failedMessage}</p>}

      {help != null && (
        <Options
          active={helpOpen}
          density='compact'
          handleClick={() => { setHelpOpen(open => !open) }}
          icon='IconInfo'
          label='¿La dirección cambia?'
          variant='ghost'
        >
          <p className={styles.muted}>{help}</p>
        </Options>
      )}
    </section>
  )
}

/**
 * What the pairing dialog shows:
 * - generating: a code is being requested;
 * - error: generation failed (retry);
 * - ready: code on screen, waiting for the device (expires by itself);
 * - paired: the server confirmed that this very code was redeemed.
 */
export type DevicePairingDialogState = 'generating' | 'error' | 'ready' | 'paired'

export interface DevicePairingDialogProps {
  open: boolean
  onClose: () => void
  state: DevicePairingDialogState
  pairing: DevicePairingCodeView | null
  /** Address the device has to open (shown when there is no QR). */
  address?: string | null
  error?: string | null
  /** Name of the device that redeemed the code. */
  pairedName?: string | null
  onRegenerate: () => void
  /** Clock injected by tests. */
  now?: () => number
}

const formatClock = (seconds: number): string =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`

/** Seconds left until `expiresAt`, ticking every second while running; stops at zero. */
export const useSecondsLeft = (expiresAt: number | null, now: () => number = Date.now): number => {
  const compute = (): number => expiresAt === null ? 0 : Math.max(0, Math.ceil((expiresAt - now()) / 1000))
  const [seconds, setSeconds] = useState(compute)
  useEffect(() => {
    setSeconds(compute())
    if (expiresAt === null) return undefined
    const timer = setInterval(() => {
      const left = compute()
      setSeconds(left)
      if (left === 0) clearInterval(timer)
    }, 1000)
    return () => { clearInterval(timer) }
    // `now` is a stable clock: it is left out of the dependencies on purpose.
  }, [expiresAt])
  return seconds
}

/**
 * Pairing dialog: numbered steps, QR (white quiet zone in both themes), manual code, time left,
 * waiting, confirmed pairing, expiry and errors. Closing it never claims the code was cancelled:
 * the server keeps it valid until it expires.
 */
export const DevicePairingDialog: React.FC<DevicePairingDialogProps> = ({
  open,
  onClose,
  state,
  pairing,
  address = null,
  error = null,
  pairedName = null,
  onRegenerate,
  now = Date.now
}) => {
  const secondsLeft = useSecondsLeft(state === 'ready' && pairing !== null ? pairing.expiresAt : null, now)
  const expired = state === 'ready' && pairing !== null && secondsLeft === 0
  const waiting = state === 'ready' && pairing !== null && !expired
  const hasQr = pairing?.url != null

  const announcement = state === 'generating'
    ? 'Generando código…'
    : state === 'paired'
      ? `${pairedName ?? 'El dispositivo'} quedó vinculado.`
      : expired ? 'El código venció.' : waiting ? 'Código listo. Esperando la vinculación.' : ''

  return (
    <AwesomeModal
      customHeight='min-content'
      footer={false}
      header
      onCancel={onClose}
      onHide={onClose}
      padding='20px'
      show={open}
      size='medium'
      title={state === 'paired' ? 'Dispositivo vinculado' : 'Vincular un dispositivo'}
      titleIcon={<Icon color='currentColor' icon='IconQrCode' size={20} />}
    >
      <div className={styles.dialog}>
        <p aria-live='polite' className={styles.sr_only} role='status'>{announcement}</p>

        {state === 'generating' && (
          <div aria-busy='true' className={styles.placeholder}>
            <span className={styles.spinner} />
            <p>Generando un código de un solo uso…</p>
          </div>
        )}

        {state === 'error' && (
          <div className={styles.placeholder}>
            <p className={styles.error_text} role='alert'>{error ?? 'No pudimos generar el código.'}</p>
          </div>
        )}

        {state === 'paired' && (
          <div className={styles.success}>
            <span aria-hidden='true' className={styles.success_icon}><Icon color='currentColor' icon='IconMiniCheck' size={28} /></span>
            <p className={styles.success_title}>{pairedName != null ? `«${pairedName}» quedó vinculado` : 'El dispositivo quedó vinculado'}</p>
            <p className={styles.muted}>Ya aparece en la lista de dispositivos. El código se usó y dejó de ser válido.</p>
          </div>
        )}

        {state === 'ready' && pairing !== null && (
          <div className={styles.pairing}>
            <ol className={styles.steps}>
              <li>Conecta el dispositivo a la red Wi-Fi del comercio.</li>
              <li>
                {hasQr
                  ? 'Escanea el código QR con la cámara del dispositivo.'
                  : address != null
                    ? <>Abre <code className={styles.inline_code}>{address}/pair</code> en su navegador.</>
                    : 'Abre la pantalla de vinculación de la aplicación en ese dispositivo.'}
              </li>
              <li>{hasQr ? 'Si no puedes escanearlo, escribe el código manual.' : 'Escribe el código manual.'}</li>
              <li>Ponle un nombre y confirma la vinculación en ese dispositivo.</li>
            </ol>

            <div className={styles.code_card} data-expired={expired || undefined}>
              {hasQr && pairing.url != null && (
                <div aria-label='Código QR de vinculación' className={styles.qr} role='img'>
                  <ImageQRCode size={176} value={pairing.url} />
                </div>
              )}
              <span className={styles.label}>Código manual</span>
              <div className={styles.code_row}>
                <p aria-label={`Código ${pairing.code.split('').join(' ')}`} className={styles.code}>{pairing.code}</p>
                {!expired && <CopyToClipboard compact copiedMessage='Código copiado' label='Copiar código' showText={false} text={pairing.code} />}
              </div>
              {expired
                ? <p className={styles.expired} role='alert'>El código venció. Genera otro para continuar.</p>
                : (
                  <p className={styles.expiry} data-low={secondsLeft <= 60 || undefined}>
                    Vence en <time aria-live='off'>{formatClock(secondsLeft)}</time> · un solo uso
                  </p>
                  )}
            </div>
          </div>
        )}

        <div className={styles.footer}>
          <div className={styles.footer_status}>
            {waiting && (
              <p className={styles.waiting}>
                <span aria-hidden='true' className={styles.pulse} />
                Esperando que el dispositivo use el código…
              </p>
            )}
            {state === 'ready' && !expired && (
              <p className={styles.note}>Si cierras esta ventana, el código seguirá siendo válido hasta que venza.</p>
            )}
          </div>
          <div className={styles.footer_actions}>
            {(state === 'error' || expired) && (
              <Button borderRadius='10px' onClick={onRegenerate} primary type='button' width='auto'>
                {state === 'error' ? 'Reintentar' : 'Generar otro código'}
              </Button>
            )}
            <Button borderRadius='10px' neutral={state !== 'paired'} onClick={onClose} primary={state === 'paired'} type='button' width='auto'>
              {state === 'paired' ? 'Listo' : 'Cerrar'}
            </Button>
          </div>
        </div>
      </div>
    </AwesomeModal>
  )
}
