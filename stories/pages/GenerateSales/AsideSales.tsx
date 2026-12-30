import React from 'react'

import {
  AmountInput,
  PaymentMethods,
  NewSelect,
  type Methods,
  OrderDiscount,
  LateralModal,
  InputHooks
} from '../../molecules'

import {
  Button,
  Icon,
  Overline,
  Text
} from '../../atoms'

import { getGlobalStyle } from '../../../utils'
import { AwesomeModal } from '../../organisms/AwesomeModal'
import { Portal } from '../../organisms/Portal'
import { PaymentMethodsSkeleton } from './components/skeletons'
import styles from './AsideSales.module.css'
import { CheckoutDisclosure } from './CheckoutDisclosure'
import { CashPaymentFields, type CashCheckoutView } from './CashPaymentFields'
import { CashRoundingNotice, type CashRoundingView } from './CashRoundingNotice'
import { CheckoutAccountingSummary } from './CheckoutAccountingSummary'
import { formatCheckoutMoney, type CheckoutAccounting, type CheckoutAction, type CheckoutActionTarget } from './checkout-accounting'
import { checkoutSteps } from './checkout-steps'
import { getCurrencySymbol } from '../../../utils/numberLocale'
import {
  CHECKOUT_LAYOUT_DEFAULT, CHECKOUT_WIDTH, type CheckoutLayout, expandedCheckoutWidth,
  isCheckoutFullscreen, maxCheckoutWidth, resolveCheckoutWidth
} from './checkout-layout'

interface AsideProps {
  openAside?: boolean
  disabled: boolean
  isSubmittingSale?: boolean
  overline?: boolean
  loadingClients?: boolean
  /** Medios de pago aún sin consultar: tarjetas de relleno en vez del aviso de "no hay". */
  paymentMethodsLoading?: boolean
  payId?: string
  storeTables?: any[]
  paymentMethods?: Methods[]
  paymentKind?: 'cash' | 'non-cash' | 'unknown'
  deliverySection?: React.ReactNode
  cashSection?: React.ReactNode
  cashSectionSummary?: string
  cashSectionRequired?: boolean
  deliverySectionSummary?: string
  deliverySectionRequired?: boolean
  /** Part of the sale paid with another method. Always visible: typing in it changes whether the payment can be confirmed. */
  paymentSplitSection?: React.ReactNode
  paymentConfirmationSection?: React.ReactNode
  paymentSettingsSection?: React.ReactNode
  /** Contenido propio del comercio bajo el cliente elegido (por ejemplo, sus datos para factura). */
  customerSection?: React.ReactNode
  recoverySection?: React.ReactNode
  /** Texto del botón mientras hay un cobro en curso; por defecto «Procesando venta…». */
  submittingLabel?: string
  financialNoticeSection?: React.ReactNode
  checkoutBlocker?: string
  cashCheckout?: CashCheckoutView
  /** Redondeo de efectivo que el cajero puede aceptar (solo efectivo). */
  cashRounding?: CashRoundingView | null
  accountingSummary?: CheckoutAccounting
  requiredAction?: CheckoutAction
  onReturnToCart?: () => void
  onCashReceivedChange?: (value: string, mode?: 'manual' | 'exact') => void
  /** PAY-5: referencia de autorización (datáfono/transferencia); opcional, se ofrece en tarjeta/transferencia. */
  authorizationReference?: AuthorizationReferenceView
  dataClientes?: any[]

  client?: {
    clientName: string
    ccClient?: string
  }

  totalProductPrice?: string | number
  discountableSubtotal?: number

  values?: {
    cliId: string
    valueDelivery: string
    change: string
    tableId: string
  }

  errors?: {
    change: boolean
    valueDelivery: boolean
  }

  discountType?: 'PERCENT' | 'AMOUNT'
  discountPercent?: number
  discountAmount?: number
  discountResetKey?: number | string

  handleSave?: () => void | boolean
  handleClickAction?: () => void
  handleCloseAside?: () => void
  handleOpenAside?: (open?: boolean) => void

  handleChange?: (e: {
    target: {
      name: string
      value: any
    }
  }) => void

  dispatch?: React.Dispatch<any>

  /** Ancho y modo del panel (preferencia del usuario en este dispositivo). Sin él: compacto y clásico. */
  layout?: CheckoutLayout
  /** Se llama al terminar un cambio de ancho o de modo, para persistirlo. */
  onLayoutChange?: (layout: CheckoutLayout) => void
}

/** Ancho de la ventana; solo se actualiza al redimensionar (nunca dispara consultas). */
function useViewportWidth (): number {
  const [width, setWidth] = React.useState(() => (typeof window === 'undefined' ? 1366 : window.innerWidth))
  React.useEffect(() => {
    let frame: number | null = null
    const onResize = (): void => {
      if (frame !== null) return
      frame = window.requestAnimationFrame(() => { frame = null; setWidth(window.innerWidth) })
    }
    window.addEventListener('resize', onResize)
    return () => { window.removeEventListener('resize', onResize); if (frame !== null) window.cancelAnimationFrame(frame) }
  }, [])
  return width
}

/** Tras abrir, el fondo ignora toques durante este lapso (segundo toque de un doble toque). */
const BACKDROP_GUARD_MS = 500

/** Hasta este número de medios de pago caben en grilla (2×2); con más, carrusel. */
const PAYMENT_GRID_MAX = 4

export interface AuthorizationReferenceView {
  value: string
  /** Se muestra el campo (tarjeta/transferencia). Nunca bloquea: la referencia es opcional. */
  visible: boolean
  onChange: (value: string) => void
}

export const AsideSales: React.FC<AsideProps> = ({
  openAside = false,
  disabled,
  isSubmittingSale = false,
  loadingClients = false,
  paymentMethodsLoading = false,
  payId = '',
  paymentMethods = [],
  paymentKind,
  deliverySection,
  cashSection,
  cashSectionSummary,
  cashSectionRequired,
  deliverySectionSummary,
  deliverySectionRequired,
  paymentSplitSection,
  paymentConfirmationSection,
  paymentSettingsSection,
  customerSection,
  recoverySection,
  submittingLabel = 'Procesando venta…',
  financialNoticeSection,
  checkoutBlocker,
  cashCheckout,
  cashRounding = null,
  accountingSummary,
  requiredAction,
  onReturnToCart,
  onCashReceivedChange,
  authorizationReference,
  storeTables = [],
  dataClientes = [],
  values = {
    cliId: '',
    change: '',
    tableId: '',
    valueDelivery: ''
  },
  overline = false,
  totalProductPrice,
  discountableSubtotal,
  discountType = 'PERCENT',
  discountPercent = 0,
  discountAmount = 0,
  discountResetKey = 0,
  dispatch = () => { },
  handleSave = () => { },
  handleCloseAside = () => { },
  handleOpenAside = () => { },
  handleClickAction = () => { },
  handleChange = () => { },
  layout: layoutProp,
  onLayoutChange
}) => {
  // Presentación: ancho y modo. El arrastre ajusta solo el estado local; al soltar se persiste.
  const viewport = useViewportWidth()
  const [layout, setLayout] = React.useState<CheckoutLayout>(layoutProp ?? CHECKOUT_LAYOUT_DEFAULT)
  React.useEffect(() => { if (layoutProp !== undefined) setLayout(layoutProp) }, [layoutProp?.width, layoutProp?.mode])
  const commitLayout = (next: CheckoutLayout): void => { setLayout(next); onLayoutChange?.(next) }
  const fullscreen = isCheckoutFullscreen(viewport)
  const panelWidth = resolveCheckoutWidth(layout, viewport)
  const wide = !fullscreen && panelWidth >= CHECKOUT_WIDTH.wide
  const mode = layout.mode
  const toggleExpanded = (): void => { commitLayout({ ...layout, width: wide ? CHECKOUT_WIDTH.compact : expandedCheckoutWidth(viewport) }) }
  const [detailsOpen, setDetailsOpen] = React.useState(wide)
  // Modal de entrega: al cerrar, el foco vuelve a «Editar» (WCAG 2.4.3).
  const [deliveryOpen, setDeliveryOpen] = React.useState(false)
  const deliveryButtonRef = React.useRef<HTMLButtonElement>(null)
  const closeDelivery = (): void => {
    setDeliveryOpen(false)
    window.requestAnimationFrame(() => { deliveryButtonRef.current?.focus({ preventScroll: true }) })
  }
  React.useEffect(() => { if (!openAside) setDeliveryOpen(false) }, [openAside])
  React.useEffect(() => { setDetailsOpen(wide) }, [wide])
  // Fallback for older consumers; the new POS supplies paymentKind from useSales.
  const resolveMethodKind = (id: string) => {
    const name = paymentMethods.find(method => method.id === id)?.name
    const normalized = typeof name === 'string'
      ? name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase().replace(/\s+/g, ' ')
      : ''
    return normalized
      ? /^(efectivo|cash|pago en efectivo|dinero en efectivo)$/.test(normalized) ? 'cash' : 'non-cash'
      : 'unknown'
  }
  const resolvedKind = paymentKind ?? resolveMethodKind(payId)
  const canEditChange = resolvedKind === 'cash' && !isSubmittingSale

  // Existing standalone consumers that do not supply paymentKind also clear
  // the old value. With the new hook, cleanup is centralized in useSales.
  React.useEffect(() => {
    if (paymentKind !== undefined || resolvedKind !== 'non-cash' || values.change == null || values.change === '') return
    handleChange({ target: { name: 'change', value: '' } })
  }, [paymentKind, resolvedKind, values.change, handleChange])

  // Backwards compatibility for consumers without the updated useSales hook.
  // Use the NEXT selected ID, not the previous payment method.
  const handlePaymentDispatch: React.Dispatch<any> = (action) => {
    if (isSubmittingSale) return
    if (paymentKind === undefined && action?.type === 'PAYMENT_METHOD' &&
      resolveMethodKind(action.payload) === 'non-cash') {
      handleChange({ target: { name: 'change', value: '' } })
    }
    dispatch(action)
  }

  // Empty cart is always ineligible. An omitted subtotal is a legacy consumer;
  // do not guess eligibility from a localized/formatted net total.
  const canApplyDiscount = !disabled && (discountableSubtotal === undefined ||
    (Number.isFinite(discountableSubtotal) && discountableSubtotal > 0))

  const handleDiscount = (payload: {
    type: string
    value: number
  }): void => {
    if (isSubmittingSale || (payload.value > 0 && !canApplyDiscount)) return
    dispatch({
      type: 'APPLY_DISCOUNT',
      payload
    })
  }

  const closeAside = (): void => {
    if (!openAside || isSubmittingSale) return
    handleOpenAside(false)
    handleCloseAside()
  }

  // Un doble toque en «Cobrar» deja el segundo toque sobre el fondo mientras el panel entra: ese
  // toque no cuenta como «cerrar». El botón de cerrar y Escape responden siempre.
  const openedAtRef = React.useRef(0)
  React.useEffect(() => { if (openAside) openedAtRef.current = Date.now() }, [openAside])
  const closeFromBackdrop = (): void => {
    if (Date.now() - openedAtRef.current < BACKDROP_GUARD_MS) return
    closeAside()
  }

  const handleGenerateSale = (): void => {
    if (!openAside || disabled || isSubmittingSale || (cashCheckout && !cashCheckout.canSubmit)) return
    // A rejected preview keeps the checkout visible. Legacy void callbacks
    // still work; the current parent returns a boolean explicitly.
    if (handleSave() === false) return
    handleOpenAside(false)
  }

  const panelRef = React.useRef<HTMLDivElement>(null)
  // Foco al abrir: el cobro pendiente primero; si no, el medio de pago elegido (o el primero).
  // Al cerrar vuelve a quien abrió el checkout (botón Cobrar, atajo F4). WCAG 2.4.3.
  const openerRef = React.useRef<HTMLElement | null>(null)
  React.useEffect(() => {
    if (!openAside) {
      const opener = openerRef.current
      openerRef.current = null
      if (opener !== null && opener.isConnected) opener.focus({ preventScroll: true })
      return
    }
    openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const frame = window.requestAnimationFrame(() => {
      const panel = panelRef.current
      if (panel === null || panel.contains(document.activeElement)) return
      const target = panel.querySelector<HTMLElement>('[data-checkout-target="recovery"] button:not([disabled])') ??
        panel.querySelector<HTMLElement>('[role="radio"][aria-checked="true"]') ??
        panel.querySelector<HTMLElement>('[role="radio"]')
      target?.focus({ preventScroll: true })
    })
    return () => { window.cancelAnimationFrame(frame) }
  }, [openAside])
  const [highlightedTarget, setHighlightedTarget] = React.useState<string | null>(null)
  const highlightTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  React.useEffect(() => () => { if (highlightTimer.current) clearTimeout(highlightTimer.current) }, [])
  React.useEffect(() => { setHighlightedTarget(null) }, [requiredAction?.target, openAside])
  const goToRequiredAction = () => {
    if (!requiredAction) return
    const target = panelRef.current?.querySelector<HTMLElement>(`[data-checkout-target="${requiredAction.target}"]`)
    if (!target) return
    // Entrega se edita en su modal: la guía lo abre directamente.
    if (requiredAction.target === 'delivery') { setDeliveryOpen(true); return }
    const details = target.querySelector('details')
    if (details) details.open = true
    const focusable = target.querySelector<HTMLElement>('input:not([disabled]):not([type="hidden"]), select:not([disabled]), button:not([disabled]), textarea:not([disabled]), a[href]') ?? target.querySelector<HTMLElement>('summary')
    const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    target.scrollIntoView({ block: 'nearest', behavior: prefersReducedMotion ? 'auto' : 'smooth' })
    ; (focusable ?? target).focus({ preventScroll: true })
    setHighlightedTarget(requiredAction.target)
    if (highlightTimer.current) clearTimeout(highlightTimer.current)
    highlightTimer.current = setTimeout(() => setHighlightedTarget(null), 1800)
  }
  const targetProps = (target: CheckoutAction['target']) => ({
    'data-checkout-target': target,
    'data-attention': highlightedTarget === target ? 'true' : undefined,
    tabIndex: -1
  })
  const totalLabel = cashCheckout?.amountsValid && cashCheckout.hasItems
    ? formatCheckoutMoney(cashCheckout.total)
    : cashCheckout ? '—' : totalProductPrice == null ? '—' : String(totalProductPrice)
  // Redondeo de efectivo aceptado: el cajero cobra `payable`; la venta sigue registrada por el total.
  const roundedCash = Boolean(cashCheckout?.amountsValid === true && cashCheckout.hasItems && cashCheckout.kind === 'cash' &&
    (cashCheckout.rounding ?? 0) !== 0 && typeof cashCheckout.payable === 'number')
  const dueTitle = roundedCash ? 'A cobrar en efectivo' : 'Total a cobrar en POS'
  const dueLabel = roundedCash && typeof cashCheckout?.payable === 'number' ? formatCheckoutMoney(cashCheckout.payable) : totalLabel
  const blocked = disabled || isSubmittingSale || Boolean(cashCheckout && !cashCheckout.canSubmit)
  // Ajustes que cambian lo que se cobra: visibles aunque el detalle esté plegado.
  const detailAvailable = cashCheckout?.hasItems === true && cashCheckout.amountsValid
  const adjustments = detailAvailable
    ? [
        (accountingSummary?.discount ?? 0) > 0 ? 'Descuento' : null,
        roundedCash ? 'Redondeo' : null,
        (cashCheckout?.delivery ?? 0) > 0 ? 'Domicilio' : null,
        (cashCheckout?.tip ?? 0) > 0 ? 'Propina' : null
      ].filter((item): item is string => item !== null)
    : []
  const message = requiredAction?.message || (disabled ? 'Agrega productos al carrito.' : isSubmittingSale ? 'Procesando operación…' : checkoutBlocker || cashCheckout?.message || '')
  // The confirmation itself is the actionable instruction; retain other blockers.
  // El aviso de redondeo ya explica el bloqueo junto a su acción; no se repite abajo.
  const confirmationPending = paymentConfirmationSection !== undefined && paymentConfirmationSection !== null && paymentConfirmationSection !== false &&
    (message === 'Confirma que recibiste el pago.' || message === 'Confirma la venta sin cobro.')
  const roundingExplained = cashRounding !== null && message === cashRounding.message
  const footerMessage = confirmationPending || roundingExplained ? '' : message
  const customerFieldsRef = React.useRef<HTMLFieldSetElement>(null)
  const contentRef = React.useRef<HTMLDivElement>(null)
  const nextFieldFrame = React.useRef<number | null>(null)
  const revealFrame = React.useRef<number | null>(null)
  const [activeSelector, setActiveSelector] = React.useState<'cliId' | 'tableId' | null>(null)
  const hasCustomer = Boolean(values.cliId)
  const hasTable = Boolean(values.tableId)
  const customerSummary = hasCustomer && hasTable ? '2 seleccionados' : hasCustomer ? 'Cliente seleccionado' : hasTable ? 'Mesa seleccionada' : 'Opcional'

  React.useEffect(() => {
    if (!openAside || isSubmittingSale) setActiveSelector(null)
    return () => {
      if (nextFieldFrame.current !== null) window.cancelAnimationFrame(nextFieldFrame.current)
      if (revealFrame.current !== null) window.cancelAnimationFrame(revealFrame.current)
      nextFieldFrame.current = null
      revealFrame.current = null
    }
  }, [openAside, isSubmittingSale])

  // Scroll only the checkout content, never the footer or the document.
  React.useEffect(() => {
    if (!activeSelector || !openAside || isSubmittingSale) return
    revealFrame.current = window.requestAnimationFrame(() => {
      revealFrame.current = null
      const content = contentRef.current
      const field = customerFieldsRef.current?.querySelector<HTMLElement>(`[data-selection-field="${activeSelector}"]`)
      if (!content || !field?.getClientRects().length) return
      const viewport = content.getBoundingClientRect()
      const bounds = field.getBoundingClientRect()
      const margin = 12
      const available = Math.max(0, content.clientHeight - margin * 2)
      // When the expanded selector is taller than the viewport, show its input first.
      const delta = bounds.height > available || bounds.top < viewport.top + margin
        ? bounds.top - viewport.top - margin
        : Math.max(0, bounds.bottom - viewport.bottom + margin)
      if (Math.abs(delta) > 1) content.scrollBy({ top: delta, behavior: 'auto' })
    })
    return () => {
      if (revealFrame.current !== null) window.cancelAnimationFrame(revealFrame.current)
      revealFrame.current = null
    }
  }, [activeSelector, openAside, isSubmittingSale])

  const handleSelectorOpen = (field: 'cliId' | 'tableId', open: boolean) => {
    setActiveSelector(previous => open ? field : previous === field ? null : previous)
  }

  const focusTableSelector = () => {
    if (!openAside || isSubmittingSale || hasTable || storeTables.length === 0) return
    const fieldset = customerFieldsRef.current
    const customerInput = fieldset?.querySelector<HTMLInputElement>('input[name="cliId"]')
    // Do not hijack focus when a selection was committed by leaving the field.
    if (!customerInput || document.activeElement !== customerInput) return
    if (nextFieldFrame.current !== null) window.cancelAnimationFrame(nextFieldFrame.current)
    nextFieldFrame.current = window.requestAnimationFrame(() => {
      nextFieldFrame.current = null
      const tableInput = fieldset?.querySelector<HTMLInputElement>('input[name="tableId"]')
      if (document.activeElement !== customerInput || !tableInput || tableInput.matches(':disabled') || !tableInput.getClientRects().length) return
      tableInput.focus({ preventScroll: true })
    })
  }
  const cashDisclosure = cashSection !== undefined && cashSection !== null && cashSection !== false
    ? <div key='cash-session' {...targetProps('cash-session')}><CheckoutDisclosure title='Caja del turno' summary={cashSectionSummary} required={cashSectionRequired}>{cashSection}</CheckoutDisclosure></div>
    : null
  // Mismo nodo en ambos modos: el ágil solo lo sube junto al medio de pago (el valor vive en el hook).
  const cashFieldsNode = (
      <div key='cash-received' className={styles.cashFields} {...targetProps('cash-received')}>
        {/* Pendiente: la oferta con su botón vive en el pie (junto a Cobrar); aquí solo el redondeo aplicado. */}
        {cashRounding !== null && cashRounding.active && <CashRoundingNotice rounding={cashRounding} disabled={isSubmittingSale} />}
        {cashCheckout && onCashReceivedChange
          ? (
            <CashPaymentFields checkout={cashCheckout} onReceivedChange={onCashReceivedChange} disabled={isSubmittingSale} tabIndex={0} compact />
            )
          : (
            <AmountInput
              key={resolvedKind === 'cash' ? 'change-cash' : 'change-disabled'}
              allowDecimals
              tabIndex={0}
              decimalsLimit={2}
              disabled={!canEditChange}
              label='Cambio'
              name='change'
              onValueChange={(value) => {
                if (!canEditChange) return
                handleChange({
                  target: {
                    name: 'change',
                    value
                  }
                })
              }}
              prefix={getCurrencySymbol()}
              value={resolvedKind === 'cash' ? (values.change ?? '') : ''}
            />
            )}
      </div>
  )
  // Guía: requisitos de esta venta, marcados con la misma acción requerida que bloquea el botón.
  const applicableSteps: CheckoutActionTarget[] = [
    'payment',
    'delivery',
    ...(resolvedKind === 'cash' && (cashCheckout?.total ?? 0) > 0 ? ['cash-received' as const] : []),
    ...(cashSection !== undefined && cashSection !== null && cashSection !== false ? ['confirmation' as const] : [])
  ]
  const steps = checkoutSteps({ applicable: applicableSteps, current: requiredAction?.target ?? null, canSubmit: !blocked })
  const stepsDone = steps.filter(step => step.state === 'done').length
  const [stepsOpen, setStepsOpen] = React.useState(false)
  const stepsId = React.useId()
  const discountLabel = discountType === 'AMOUNT' && discountAmount > 0 ? 'Valor fijo aplicado' : discountPercent > 0 ? `${discountPercent}% aplicado` : 'Sin descuento'
  return (
    <>
      {overline && <Overline show={openAside} bgColor={getGlobalStyle('--color-background-overline')} zIndex={getGlobalStyle('--z-index-99999')} onClick={closeFromBackdrop} style={{ padding: getGlobalStyle('--spacing-lg') }} />}
      <LateralModal
        open={openAside}
        handleClose={closeAside}
        ariaLabel='Completar venta'
        className={styles.shell}
        style={{ zIndex: getGlobalStyle('--z-index-modal'), height: '100dvh', maxHeight: '100dvh', minHeight: 0, top: 0, right: 0, display: 'flex', flexDirection: 'column', width: `${panelWidth}px`, maxWidth: '100vw' }}
        resize={fullscreen
          ? undefined
          : {
              width: panelWidth,
              min: CHECKOUT_WIDTH.min,
              max: maxCheckoutWidth(viewport),
              label: 'Ancho del panel de cobro',
              onResize: width => { setLayout(previous => ({ ...previous, width })) },
              onResizeEnd: width => { commitLayout({ ...layout, width }) }
            }}
      >
        <div className={styles.panel} ref={panelRef} data-panel-layout={wide ? 'wide' : 'single'} data-mode={mode}>
          <header className={styles.header}>
            <span className={styles.headerIcon} aria-hidden='true'>
              <Icon icon='IconSales' size={20} color={getGlobalStyle('--color-icons-primary')} />
            </span>
            <h2 className={styles.headerTitle}>Completar venta</h2>
            <div className={styles.headerActions}>
              <button
                type='button'
                className={styles.modeButton}
                aria-pressed={mode === 'agile'}
                title={mode === 'agile' ? 'Modo ágil: el efectivo recibido va junto al medio de pago. Pulsa para volver al clásico.' : 'Modo clásico. Pulsa para el modo ágil (efectivo junto al medio de pago).'}
                onClick={() => { commitLayout({ ...layout, mode: mode === 'agile' ? 'classic' : 'agile' }) }}
              >
                Ágil
              </button>
              {!fullscreen && (
                <button type='button' className={styles.iconButton} aria-label={wide ? 'Contraer panel' : 'Expandir panel'} title={wide ? 'Contraer panel' : 'Expandir panel'} aria-pressed={wide} onClick={toggleExpanded}>
                  <Icon icon='IconSidebar' size={16} color='currentColor' />
                </button>
              )}
              {!fullscreen && layout.width !== null && (
                <button type='button' className={styles.iconButton} aria-label='Restablecer tamaño' title='Restablecer tamaño' onClick={() => { commitLayout({ ...layout, width: null }) }}>
                  <Icon icon='IconRestore' size={16} color='currentColor' />
                </button>
              )}
              <button type='button' className={styles.iconButton} aria-label='Cerrar' title='Cerrar (Esc)' disabled={isSubmittingSale} onClick={closeAside}>
                <Icon icon='IconClose' size={16} color='currentColor' />
              </button>
            </div>
          </header>
          <div className={styles.content} ref={contentRef}>
            {recoverySection && <div {...targetProps('recovery')}>{recoverySection}</div>}
            <section className={styles.payment} aria-label='Medios de pago' {...targetProps('payment')}>
              <h3>Medio de pago</h3>
              <fieldset disabled={isSubmittingSale} className={styles.fields}>
                {paymentMethodsLoading && paymentMethods.length === 0
                  ? <PaymentMethodsSkeleton />
                  : <PaymentMethods layout={paymentMethods.length > PAYMENT_GRID_MAX ? 'carousel' : 'grid'} dispatch={handlePaymentDispatch} methods={paymentMethods} payId={payId} />}
              </fieldset>
              {!paymentMethodsLoading && paymentMethods.length === 0 && <p className={styles.hint}>No hay medios de pago disponibles todavía.</p>}
              {authorizationReference?.visible === true && (
                <div className={styles.referenceField}>
                  <InputHooks
                    autoComplete='off'
                    disabled={isSubmittingSale}
                    name='authorizationReference'
                    onChange={(event) => { authorizationReference.onChange(event.target.value) }}
                    title='Referencia de autorización (opcional)'
                    value={authorizationReference.value}
                  />
                </div>
              )}
              {paymentSettingsSection}
            </section>
            {mode === 'agile' && cashFieldsNode}
            {/* F-06: la caja ya se ve en la cabecera del POS; aquí solo sube cuando bloquea el cobro.
                Arreglo con key: el nodo se mueve sin remontarse (conserva monto escrito) y el orden DOM sigue
                al visual (WCAG 1.3.2/2.4.3), a diferencia de CSS order. */}
            {[
              cashSectionRequired === true ? cashDisclosure : null,
              <React.Fragment key='checkout-details'>
                {/* Entrega: una fila compacta; el formulario completo se edita en un modal (mismo estado). */}
                <section aria-label='Entrega' {...targetProps('delivery')} className={styles.deliveryRow} data-required={deliverySectionRequired === true ? 'true' : undefined}>
                  <span className={styles.deliveryIcon} aria-hidden='true'><Icon icon='IconDelivery' size={18} color='currentColor' /></span>
                  <span className={styles.deliveryText}>
                    <strong>Entrega</strong>
                    <small>{deliverySectionSummary ?? 'Configurar'}</small>
                  </span>
                  <button ref={deliveryButtonRef} type='button' className={styles.deliveryEdit} disabled={isSubmittingSale} onClick={() => { setDeliveryOpen(true) }}>
                    {deliverySectionRequired === true ? 'Configurar' : 'Editar'}
                  </button>
                </section>
                {mode === 'classic' && cashFieldsNode}
                <CheckoutDisclosure title='Cliente y mesa' summary={customerSummary} completed={hasCustomer && hasTable}>
                  <fieldset ref={customerFieldsRef} className={styles.customerFields} disabled={isSubmittingSale}>
                    <div className={styles.selectionField} data-selection-field='cliId'>
                      <div className={styles.selectionLabel}>
                        <label htmlFor='cliId'>Cliente</label>
                        <span className={hasCustomer ? styles.selectionCompleted : styles.optionalLabel}>
                          {hasCustomer
                            ? (<><Icon icon='IconMiniCheck' size={15} color={getGlobalStyle('--color-icons-success')} /><Text style={{ margin: getGlobalStyle('--spacing-md') }}>Seleccionado</Text></>)
                            : 'Opcional'
                          }
                        </span>
                      </div>
                      <NewSelect
                        id='cliId'
                        name='cliId'
                        ariaLabel='Selecciona un cliente'
                        placeholder='Buscar cliente'
                        tabIndex={0}
                        disabled={isSubmittingSale}
                        action={false}
                        loading={loadingClients}
                        optionName={['clientName', 'clientLastName']}
                        options={dataClientes}
                        canDelete
                        autoSelectDefault={false}
                        emptyMessage='No se encontraron clientes.'
                        value={values.cliId ?? ''}
                        handleClickAction={handleClickAction}
                        onOpenChange={open => handleSelectorOpen('cliId', open)}
                        onValueChange={(value, option) => {
                          if (isSubmittingSale) return
                          const next = String(value ?? '')
                          handleChange({ target: { name: 'cliId', value: next } })
                          if (option && next && next !== values.cliId) focusTableSelector()
                        }}
                      />
                      {hasCustomer && customerSection}
                    </div>
                    <div className={styles.selectionField} data-selection-field='tableId'>
                      <div className={styles.selectionLabel}>
                        <label htmlFor='tableId'>Mesa</label>
                        <span className={hasTable ? styles.selectionCompleted : styles.optionalLabel}>{hasTable
                          ? (<><Icon icon='IconMiniCheck' size={15} color={getGlobalStyle('--color-icons-success')} /><Text style={{ margin: getGlobalStyle('--spacing-md') }}>Seleccionado</Text></>)
                          : 'Opcional'}
                        </span>
                      </div>
                      <NewSelect
                        id='tableId'
                        name='tableId'
                        ariaLabel='Selecciona una mesa'
                        placeholder='Buscar mesa'
                        tabIndex={0}
                        disabled={isSubmittingSale}
                        optionName='tableName'
                        options={storeTables}
                        value={values.tableId ?? ''}
                        canDelete
                        autoSelectDefault={false}
                        emptyMessage='No hay mesas disponibles.'
                        onOpenChange={open => handleSelectorOpen('tableId', open)}
                        onValueChange={value => {
                          if (isSubmittingSale) return
                          handleChange({ target: { name: 'tableId', value: String(value ?? '') } })
                        }}
                      />
                    </div>
                    <p className={styles.selectionHint} role='status'>
                      {hasCustomer && hasTable ? 'Cliente y mesa configurados.' : 'Puedes continuar sin seleccionar cliente o mesa.'}
                    </p>
                  </fieldset>
                </CheckoutDisclosure>
                <div {...targetProps('discount')}><CheckoutDisclosure title='Descuento' summary={discountLabel}>
                  <OrderDiscount
                    key={discountResetKey}
                    tabIndex={0}
                    onChange={handleDiscount}
                    canApplyDiscount={canApplyDiscount}
                    disabled={isSubmittingSale}
                    discountType={discountType}
                    discountPercent={discountPercent}
                    discountAmount={discountAmount}
                  />
                </CheckoutDisclosure></div>
                {financialNoticeSection}
              </React.Fragment>,
              cashSectionRequired !== true ? cashDisclosure : null
            ]}

          </div>
          <footer className={styles.footer}>
            {/* Divulgación progresiva: el desglose completo queda a un clic; los ajustes se anuncian en el resumen. */}
            {detailAvailable && (
              <details className={styles.footerDetails} open={detailsOpen} onToggle={event => { setDetailsOpen((event.currentTarget as HTMLDetailsElement).open) }}>
                <summary className={styles.footerDetailsSummary}>
                  <span>Ver detalle del cobro</span>
                  {adjustments.length > 0 && (
                    <span className={styles.adjustments}>
                      {adjustments.map(item => <span key={item} className={styles.adjustment}>{item}</span>)}
                    </span>
                  )}
                  <span aria-hidden='true' className={styles.chevron} />
                </summary>
                <div className={styles.footerAccounting}>
                  <CheckoutAccountingSummary checkout={cashCheckout} accounting={accountingSummary} />
                </div>
              </details>
            )}
            <div className={styles.total} role='group' aria-label={dueTitle}>
              <span>
                {dueTitle}
                {roundedCash && <small className={styles.totalNote}>Venta registrada por {totalLabel}</small>}
              </span>
              <strong aria-live='polite' aria-atomic='true'>{dueLabel}</strong>
            </div>
            <div className={styles.footerControls}>
              {paymentSplitSection}
              {paymentConfirmationSection && (
                <div className={styles.confirmation} aria-label='Confirmación del cobro' {...targetProps('confirmation')}>
                  {paymentConfirmationSection}
                </div>
              )}
              <div className={styles.messageRegion} role='status' aria-live='polite' aria-atomic='true'>
                {footerMessage && <p className={styles.message}>{footerMessage}</p>}
              </div>
              {/* Siempre a la vista junto al cobro: tras un descuento o cambio de total hay que volver a aceptar. */}
              {cashRounding !== null && !cashRounding.active && <CashRoundingNotice rounding={cashRounding} disabled={isSubmittingSale} compact />}
              {requiredAction && blocked && (!disabled || requiredAction.target === 'recovery') && (
                <div className={styles.guide}>
                  <div className={styles.guideRow}>
                    <button type='button' className={styles.actionButton} onClick={goToRequiredAction}>
                      <span>{requiredAction.label}</span><span aria-hidden='true'>↗</span>
                    </button>
                    {steps.length > 1 && (
                      <button
                        type='button'
                        className={styles.guideToggle}
                        aria-expanded={stepsOpen}
                        aria-controls={stepsId}
                        title='Ver qué falta para registrar la venta'
                        onClick={() => { setStepsOpen(open => !open) }}
                      >
                        {stepsDone}/{steps.length}
                      </button>
                    )}
                  </div>
                  {stepsOpen && steps.length > 1 && (
                    <ol id={stepsId} className={styles.guideSteps} aria-label='Requisitos para registrar la venta'>
                      {steps.map(step => (
                        <li key={step.target} data-state={step.state}>
                          <span aria-hidden='true' className={styles.guideMark}>{step.state === 'done' ? '✓' : step.state === 'current' ? '●' : '○'}</span>
                          <span>{step.label}</span>
                          <span className={styles.srOnly}>{step.state === 'done' ? ' (hecho)' : step.state === 'current' ? ' (pendiente ahora)' : ' (pendiente)'}</span>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              )}
              {blocked && !requiredAction && onReturnToCart && !isSubmittingSale && !disabled && (
                <button type='button' className={styles.actionButton} onClick={onReturnToCart}>Volver al carrito</button>
              )}
            </div>
            <Button primary className={styles.submit} disabled={blocked} width='100%' onClick={handleGenerateSale} iconName='IconSales' iconPosition='right' styles={{ justifyContent: 'center' }}>
              {isSubmittingSale ? submittingLabel : 'Revisar y generar venta'}
            </Button>
          </footer>
        </div>
      </LateralModal>
      {/* Portal: el POS es a su vez un modal; sin él este quedaría atrapado en su contexto de apilamiento, bajo el panel. */}
      {deliveryOpen && <Portal>
      <AwesomeModal
        show={deliveryOpen}
        title='Entrega'
        // size acepta una clase: ancho acotado en vez del 60 % del viewport.
        size={styles.deliveryDialog}
        // Alto según el contenido (por defecto el cuerpo ocupa 100vh − 80px).
        customHeight='auto'
        footer={false}
        btnCancel={false}
        btnConfirm={false}
        padding='16px'
        // Mismo z-index que el panel (ya es el máximo): al montarse después en el DOM queda encima.
        zIndex={getGlobalStyle('--z-index-modal')}
        onHide={closeDelivery}
      >
        <div className={styles.deliveryModal}>
          {deliverySection ?? (
                <AmountInput
                  allowDecimals
                  decimalsLimit={2}
                  allowNegativeValue={false}
                  tabIndex={0}
                  disabled={isSubmittingSale}
                  label='Precio del domicilio'
                  name='valueDelivery'
                  onValueChange={(value) => {
                    handleChange({
                      target: {
                        name: 'valueDelivery',
                        value
                      }
                    })
                  }}
                  prefix={getCurrencySymbol()}
                  value={values.valueDelivery}
                />
          )}
          <Button primary width='100%' onClick={closeDelivery}>Listo</Button>
        </div>
      </AwesomeModal>
      </Portal>}
    </>
  )
}
