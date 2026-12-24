'use client'

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState
} from 'react'

import type {
  CSSProperties,
  MouseEvent,
  ReactNode,
  TransitionEvent
} from 'react'

import { Button } from '../../atoms/Button'
import { BUTTONS_TEXT, MODAL_SIZES } from './constanst'
import { getGlobalStyle } from '../../../helpers'
import { isTopOverlay, type OverlayEntry, registerOverlay, wasEscapeConsumed } from '../../../utils/overlayStack'
import { Icon, Text } from '../../atoms'
import styles from './styles.module.css'

type ModalPhase =
  | 'preparing'
  | 'opening'
  | 'open'
  | 'closing'
  | 'closed'

interface IPropsAwesomeModal {
  backgroundColor?: string
  title?: string
  /** Icono junto al título (p. ej. un `<Icon />`). */
  titleIcon?: ReactNode
  /** Línea breve bajo el título; describe el diálogo (aria-describedby). */
  subtitle?: ReactNode
  size?: string
  show?: boolean
  disabled?: any
  /**
   * Desactiva solo el botón de confirmar (formulario incompleto). A diferencia de `disabled`,
   * deja «Cancelar» activo para que la persona siempre pueda salir.
   */
  confirmDisabled?: boolean
  display?: any
  zIndex?: any
  cancel?: string
  confirm?: string
  padding?: any
  backdrop?: string
  iconConfirm?: any
  useScroll?: boolean
  keyboard?: boolean
  footer?: boolean
  btnCancel?: boolean
  openLateral?: any
  btnConfirm?: boolean
  children?: ReactNode
  hideOnConfirm?: boolean
  timeOut?: number
  backdropAnimation?: boolean
  height?: any
  bgColor?: any
  question?: boolean
  customHeight?: any
  submit?: boolean
  header?: boolean
  /** Controles opcionales junto al título (p. ej. búsqueda y filtros cuando un panel del cuerpo está colapsado). */
  headerContent?: ReactNode
  /**
   * Porcentaje del ancho del encabezado que ocupa el título + `headerContent`
   * (p. ej. la columna izquierda de un layout dividido). Requiere `headerContent`.
   */
  headerSplit?: number
  sizeIconClose?: number
  borderRadius?: string
  onHide?: () => void
  onCancel?: () => void
  onConfirm?: () => void
  /**
   * Ignores every user-initiated close (Escape, backdrop, close button,
   * cancel) while true, e.g. while a financial operation is being submitted.
   * A programmatic close (show=false) still works.
   */
  preventClose?: boolean
  /**
   * Called before a user-initiated close. Resolve false to keep the modal open
   * (e.g. to confirm discarding unsaved changes).
   */
  onBeforeClose?: () => boolean | Promise<boolean>
  /**
   * Punto de la pantalla (px, coordenadas del viewport) desde donde aparece el
   * modal: entra creciendo desde ahí y al cerrarse vuelve al mismo punto.
   * Sin `origin` se mantiene la animación vertical por defecto. No aplica al
   * modo lateral. Usa `getModalOrigin(event)` para obtenerlo de un clic.
   */
  origin?: ModalOrigin | null
  /**
   * Ocupa toda la pantalla visible (alto dinámico, sin márgenes ni radio). Para superficies que en
   * teléfonos funcionan como una pantalla propia. Por defecto false: el modal conserva su tamaño.
   */
  fullscreen?: boolean
}

export interface ModalOrigin {
  /** Coordenadas del viewport (px) en el momento de abrir. */
  x: number
  y: number
  /**
   * Elemento que abrió el modal. Si sigue en el documento, al cerrar se usa su
   * posición ACTUAL (p. ej. tras hacer scroll) en lugar de la de apertura.
   */
  element?: Element | null
}

const isFiniteOrigin = (origin: ModalOrigin | null | undefined): origin is ModalOrigin =>
  origin !== null &&
  origin !== undefined &&
  Number.isFinite(origin.x) &&
  Number.isFinite(origin.y)

const clamp = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), max)

/**
 * Centro actual del origen, limitado al viewport: si el disparador quedó fuera
 * de pantalla por el scroll, el modal se cierra hacia el borde más cercano.
 */
const resolveOrigin = (origin: ModalOrigin): ModalOrigin => {
  if (typeof window === 'undefined') return origin
  const { element } = origin
  let { x, y } = origin
  if (element?.isConnected === true) {
    const rect = element.getBoundingClientRect()
    x = rect.left + rect.width / 2
    y = rect.top + rect.height / 2
  }
  return {
    x: clamp(x, 0, window.innerWidth),
    y: clamp(y, 0, window.innerHeight),
    element
  }
}

/**
 * Origen del modal a partir de un evento: el centro del elemento pulsado
 * (estable aunque el clic sea por teclado) o, si no hay elemento, el puntero.
 * Conserva el elemento para recalcular la posición al cerrar.
 */
export const getModalOrigin = (
  event: { currentTarget?: EventTarget | null, clientX?: number, clientY?: number }
): ModalOrigin | null => {
  const target = event?.currentTarget
  if (typeof Element !== 'undefined' && target instanceof Element) {
    const rect = target.getBoundingClientRect()
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, element: target }
  }
  if (typeof event?.clientX === 'number' && typeof event?.clientY === 'number') {
    return { x: event.clientX, y: event.clientY, element: null }
  }
  return null
}

const DEFAULT_MODAL_ENTER_DURATION = 400
const DEFAULT_MODAL_EXIT_DURATION = 360
const DEFAULT_OVERLAY_ENTER_DURATION = 180

const TRANSITION_FALLBACK_GRACE = 80

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'area[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])'
].join(',')

const normalizeDuration = (
  value: number | undefined,
  fallback: number
): number => {
  const duration = Number(value)

  if (!Number.isFinite(duration)) {
    return fallback
  }

  return Math.max(0, duration)
}

const prefersReducedMotion = (): boolean => {
  if (typeof window === 'undefined' || !window.matchMedia) {
    return false
  }

  return window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches
}

const getFocusableElements = (
  container: HTMLElement
): HTMLElement[] => {
  return Array.from(
    container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
  ).filter(element => (
    element.getAttribute('aria-hidden') !== 'true' &&
    element.getAttribute('aria-disabled') !== 'true' &&
    element.getClientRects().length > 0
  ))
}

/**
 * Bloqueo compartido del scroll.
 *
 * Evita que una instancia restaure el overflow del body
 * mientras otra instancia mantiene el scroll bloqueado.
 */
let bodyScrollLockCount = 0
let previousBodyOverflow: string | null = null

const acquireBodyScrollLock = (): (() => void) => {
  if (typeof document === 'undefined') {
    return () => {}
  }

  if (bodyScrollLockCount === 0) {
    previousBodyOverflow = document.body.style.overflow
  }

  bodyScrollLockCount += 1
  document.body.style.overflow = 'hidden'

  let released = false

  return () => {
    if (released) {
      return
    }

    released = true
    bodyScrollLockCount = Math.max(0, bodyScrollLockCount - 1)

    if (bodyScrollLockCount === 0) {
      document.body.style.overflow = previousBodyOverflow ?? ''
      previousBodyOverflow = null
    }
  }
}

export const AwesomeModal = ({
  backgroundColor = '',
  title,
  titleIcon,
  subtitle,
  size = MODAL_SIZES.medium,
  show,
  disabled,
  confirmDisabled = false,
  display,
  zIndex,
  cancel,
  confirm,
  padding,
  backdrop = '',
  iconConfirm = null,
  useScroll = false,
  keyboard = true,
  openLateral = false,
  footer = true,
  btnCancel = true,
  btnConfirm = true,
  children,
  hideOnConfirm = true,
  timeOut = DEFAULT_MODAL_EXIT_DURATION,
  height,
  bgColor,
  question = false,
  customHeight = '',
  submit = false,
  header = true,
  headerContent,
  headerSplit,
  sizeIconClose = 30,
  borderRadius = '.3rem',
  onHide = () => {},
  onCancel = () => {},
  onConfirm = () => {},
  preventClose = false,
  onBeforeClose,
  origin = null,
  fullscreen = false
}: IPropsAwesomeModal) => {
  const initiallyVisible = Boolean(show)

  const titleId = useId()

  /**
   * =========================================================
   * ESTADO PRINCIPAL
   * =========================================================
   *
   * preparing:
   * El modal acaba de montarse fuera del viewport.
   *
   * opening:
   * El modal está realizando su transición de entrada.
   *
   * open:
   * El modal terminó de abrirse.
   *
   * closing:
   * El overlay y el modal realizan sus transiciones
   * independientes de salida.
   *
   * closed:
   * El modal terminó su ciclo de vida.
   */

  const [isMounted, setIsMounted] = useState(initiallyVisible)

  const [phase, setPhaseState] = useState<ModalPhase>(
    initiallyVisible ? 'preparing' : 'closed'
  )

  const isClosing = phase === 'closing'

  // Recuerda el último origen válido (el padre suele pasarlo a null al cerrar).
  useEffect(() => {
    if (isFiniteOrigin(origin)) {
      lastOriginRef.current = origin
    }
  }, [origin])

  // Al desmontarse el contenido se olvida el origen: la próxima apertura usa el suyo.
  useEffect(() => {
    if (!isMounted) {
      lastOriginRef.current = null
      setCloseOrigin(null)
    }
  }, [isMounted])

  const initialMountedRef = useRef(initiallyVisible)

  const phaseRef = useRef<ModalPhase>(
    initiallyVisible ? 'preparing' : 'closed'
  )

  const mountedRef = useRef(initiallyVisible)
  const closingRef = useRef(false)
  /** Último origen válido: el padre suele limpiarlo al cerrar. */
  const lastOriginRef = useRef<ModalOrigin | null>(null)
  /** Origen recalculado al iniciar el cierre (posición real del disparador). */
  const [closeOrigin, setCloseOrigin] = useState<ModalOrigin | null>(null)

  /**
   * =========================================================
   * REFERENCIAS DE ANIMACIÓN
   * =========================================================
   */

  const modalRef = useRef<HTMLDivElement>(null)

  /** Identity in the shared overlay stack: only the topmost overlay handles the keyboard. */
  const overlayEntryRef = useRef<OverlayEntry>({
    getElement: () => modalRef.current
  })

  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  )

  const enterFrameRef = useRef<number | null>(null)

  const restoreFocusFrameRef = useRef<number | null>(null)

  const closeSequenceRef = useRef(0)

  const activeCloseDurationRef = useRef<number | null>(null)

  const notifyParentRef = useRef(false)

  const previousFocusRef = useRef<HTMLElement | null>(null)

  /**
   * =========================================================
   * CALLBACKS ACTUALIZADOS
   * =========================================================
   */

  const onHideRef = useRef(onHide)
  const onCancelRef = useRef(onCancel)
  const onConfirmRef = useRef(onConfirm)

  onHideRef.current = onHide
  onCancelRef.current = onCancel
  onConfirmRef.current = onConfirm

  /**
   * =========================================================
   * CAMBIO DE ESTADO
   * =========================================================
   */

  const setPhase = useCallback((nextPhase: ModalPhase): void => {
    phaseRef.current = nextPhase
    setPhaseState(nextPhase)
  }, [])

  /**
   * =========================================================
   * LIMPIEZA DE RECURSOS
   * =========================================================
   */

  const clearCloseTimer = useCallback((): void => {
    if (closeTimerRef.current !== null) {
      clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
  }, [])

  const cancelEnterFrame = useCallback((): void => {
    if (
      enterFrameRef.current !== null &&
      typeof window !== 'undefined'
    ) {
      window.cancelAnimationFrame(enterFrameRef.current)
      enterFrameRef.current = null
    }
  }, [])

  const cancelRestoreFocusFrame = useCallback((): void => {
    if (
      restoreFocusFrameRef.current !== null &&
      typeof window !== 'undefined'
    ) {
      window.cancelAnimationFrame(restoreFocusFrameRef.current)
      restoreFocusFrameRef.current = null
    }
  }, [])

  /**
   * =========================================================
   * RESTAURACIÓN DEL FOCO
   * =========================================================
   */

  const restoreFocus = useCallback((): void => {
    const previousElement = previousFocusRef.current

    if (!previousElement || typeof window === 'undefined') {
      return
    }

    cancelRestoreFocusFrame()

    restoreFocusFrameRef.current = window.requestAnimationFrame(() => {
      restoreFocusFrameRef.current = null

      if (mountedRef.current) {
        return
      }

      if (previousElement.isConnected) {
        previousElement.focus({
          preventScroll: true
        })
      }

      if (previousFocusRef.current === previousElement) {
        previousFocusRef.current = null
      }
    })
  }, [cancelRestoreFocusFrame])

  /**
   * =========================================================
   * FINALIZACIÓN DEL CIERRE
   * =========================================================
   *
   * El identificador de generación invalida cualquier evento
   * o temporizador perteneciente a un cierre anterior.
   */

  const finishClose = useCallback((
    expectedSequence: number
  ): void => {
    if (
      !mountedRef.current ||
      !closingRef.current ||
      expectedSequence !== closeSequenceRef.current
    ) {
      return
    }

    clearCloseTimer()
    cancelEnterFrame()

    const shouldNotifyParent = notifyParentRef.current

    mountedRef.current = false
    closingRef.current = false
    notifyParentRef.current = false
    activeCloseDurationRef.current = null

    setPhase('closed')
    setIsMounted(false)

    restoreFocus()

    if (shouldNotifyParent) {
      onHideRef.current()
    }
  }, [
    clearCloseTimer,
    cancelEnterFrame,
    restoreFocus,
    setPhase
  ])

  /**
   * =========================================================
   * INICIO DEL CIERRE
   * =========================================================
   */

  const lateral = Boolean(openLateral)

  const startClose = useCallback((
    notifyParent: boolean,
    notifyCancel: boolean
  ): void => {
    if (!mountedRef.current || closingRef.current) {
      return
    }

    const currentPhase = phaseRef.current

    closingRef.current = true
    notifyParentRef.current = notifyParent

    const configuredDuration = normalizeDuration(
      timeOut,
      DEFAULT_MODAL_EXIT_DURATION
    )

    const effectiveDuration = prefersReducedMotion()
      ? 1
      : configuredDuration

    activeCloseDurationRef.current = effectiveDuration

    clearCloseTimer()
    cancelEnterFrame()

    const sequence = ++closeSequenceRef.current

    // Destino del cierre: dónde está AHORA el disparador (scroll/resize incluidos).
    const lastOrigin = lastOriginRef.current
    setCloseOrigin(
      !lateral && lastOrigin !== null
        ? resolveOrigin(lastOrigin)
        : null
    )

    setPhase('closing')

    const finishImmediately =
      currentPhase === 'preparing' ||
      configuredDuration === 0

    if (!finishImmediately) {
      closeTimerRef.current = setTimeout(() => {
        finishClose(sequence)
      }, effectiveDuration + TRANSITION_FALLBACK_GRACE)
    }

    if (notifyCancel) {
      onCancelRef.current()
    }

    if (finishImmediately) {
      finishClose(sequence)
    }
  }, [
    timeOut,
    lateral,
    clearCloseTimer,
    cancelEnterFrame,
    finishClose,
    setPhase
  ])

  /**
   * =========================================================
   * APERTURA / REAPERTURA
   * =========================================================
   *
   * Si está cerrándose, recupera su posición desde el punto
   * geométrico en el que se encuentra.
   *
   * No vuelve a trasladarse artificialmente al punto inicial.
   */

  const openModal = useCallback((): void => {
    const wasMounted = mountedRef.current

    clearCloseTimer()
    cancelEnterFrame()
    cancelRestoreFocusFrame()

    closeSequenceRef.current += 1

    mountedRef.current = true
    closingRef.current = false
    notifyParentRef.current = false
    activeCloseDurationRef.current = null

    if (wasMounted) {
      setPhase('opening')
      return
    }

    setIsMounted(true)
    setPhase('preparing')
  }, [
    clearCloseTimer,
    cancelEnterFrame,
    cancelRestoreFocusFrame,
    setPhase
  ])

  /**
   * =========================================================
   * PREPARACIÓN DE LA ENTRADA
   * =========================================================
   */

  useLayoutEffect(() => {
    if (!isMounted || phase !== 'preparing') {
      return
    }

    const frame = window.requestAnimationFrame(() => {
      enterFrameRef.current = null

      if (
        !mountedRef.current ||
        closingRef.current ||
        phaseRef.current !== 'preparing'
      ) {
        return
      }

      setPhase('opening')
    })

    enterFrameRef.current = frame

    return () => {
      if (enterFrameRef.current === frame) {
        window.cancelAnimationFrame(frame)
        enterFrameRef.current = null
      }
    }
  }, [isMounted, phase, setPhase])

  /**
   * =========================================================
   * SINCRONIZACIÓN CON SHOW
   * =========================================================
   */

  useEffect(() => {
    if (show) {
      if (!mountedRef.current || closingRef.current) {
        openModal()
      }

      return
    }

    if (mountedRef.current && !closingRef.current) {
      startClose(false, false)
    }
  }, [show, openModal, startClose])

  /**
   * =========================================================
   * CAPTURA DEL FOCO ANTERIOR
   * =========================================================
   */

  useLayoutEffect(() => {
    if (!isMounted || previousFocusRef.current) {
      return
    }

    const activeElement = document.activeElement

    if (
      activeElement instanceof HTMLElement &&
      activeElement !== document.body &&
      !modalRef.current?.contains(activeElement)
    ) {
      previousFocusRef.current = activeElement
    }
  }, [isMounted])

  /**
   * =========================================================
   * FOCO INICIAL
   * =========================================================
   */

  useEffect(() => {
    if (!isMounted || isClosing) {
      return
    }

    const frame = window.requestAnimationFrame(() => {
      if (!mountedRef.current || closingRef.current) {
        return
      }

      const modalElement = modalRef.current

      if (!modalElement) {
        return
      }

      // Respeta el foco que el contenido ya fijó (p. ej. `autoFocus` en el primer campo del formulario).
      const activeElement = document.activeElement

      if (
        activeElement instanceof HTMLElement &&
        activeElement !== modalElement &&
        modalElement.contains(activeElement)
      ) {
        return
      }

      const focusableElements = getFocusableElements(modalElement)

      const elementToFocus =
        focusableElements[0] ?? modalElement

      elementToFocus.focus({
        preventScroll: true
      })
    })

    return () => {
      window.cancelAnimationFrame(frame)
    }
  }, [isMounted, isClosing])

  /**
   * =========================================================
   * PILA DE OVERLAYS
   * =========================================================
   * Con varios modales abiertos solo el superior responde a Escape y Tab.
   * El registro no depende de `keyboard`: un modal que no cierra con Escape
   * tampoco deja que se cierre el que tiene debajo.
   */

  useEffect(() => {
    if (!isMounted || isClosing) {
      return
    }

    return registerOverlay(overlayEntryRef.current)
  }, [isMounted, isClosing])

  /**
   * =========================================================
   * TRAMPA DE FOCO
   * =========================================================
   */

  useEffect(() => {
    if (!isMounted || isClosing) {
      return
    }

    const handleTabKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== 'Tab') {
        return
      }

      if (!isTopOverlay(overlayEntryRef.current)) {
        return
      }

      const modalElement = modalRef.current

      if (!modalElement) {
        return
      }

      const focusableElements = getFocusableElements(modalElement)

      if (focusableElements.length === 0) {
        event.preventDefault()

        modalElement.focus({
          preventScroll: true
        })

        return
      }

      const firstElement = focusableElements[0]
      const lastElement = focusableElements[
        focusableElements.length - 1
      ]

      const activeElement = document.activeElement

      if (!modalElement.contains(activeElement)) {
        event.preventDefault()

        const target = event.shiftKey
          ? lastElement
          : firstElement

        target.focus({
          preventScroll: true
        })

        return
      }

      if (event.shiftKey && activeElement === firstElement) {
        event.preventDefault()

        lastElement.focus({
          preventScroll: true
        })

        return
      }

      if (!event.shiftKey && activeElement === lastElement) {
        event.preventDefault()

        firstElement.focus({
          preventScroll: true
        })
      }
    }

    document.addEventListener('keydown', handleTabKeyDown)

    return () => {
      document.removeEventListener('keydown', handleTabKeyDown)
    }
  }, [isMounted, isClosing])

  /**
   * =========================================================
   * TECLA ESCAPE
   * =========================================================
   */

  useEffect(() => {
    if (!isMounted || isClosing || !keyboard) {
      return
    }

    const handleKeyUp = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape') {
        return
      }

      // Otro overlay está encima, o uno ya se cerró con esta misma pulsación.
      if (!isTopOverlay(overlayEntryRef.current) || wasEscapeConsumed()) {
        return
      }

      if (backdrop === 'static') {
        return
      }

      void requestClose()
    }

    window.addEventListener('keyup', handleKeyUp)

    return () => {
      window.removeEventListener('keyup', handleKeyUp)
    }
  }, [
    isMounted,
    isClosing,
    keyboard,
    backdrop,
    startClose
  ])

  /**
   * =========================================================
   * SCROLL DEL DOCUMENTO
   * =========================================================
   */

  useEffect(() => {
    if (!useScroll || !isMounted) {
      return
    }

    return acquireBodyScrollLock()
  }, [useScroll, isMounted])

  /**
   * =========================================================
   * FINALIZACIÓN DE TRANSICIÓN
   * =========================================================
   */

  const handleModalTransitionEnd = useCallback((
    event: TransitionEvent<HTMLDivElement>
  ): void => {
    if (event.target !== event.currentTarget) {
      return
    }

    if (event.propertyName !== 'transform') {
      return
    }

    if (phaseRef.current === 'closing') {
      finishClose(closeSequenceRef.current)
      return
    }

    if (phaseRef.current === 'opening') {
      setPhase('open')
    }
  }, [finishClose, setPhase])

  /**
   * =========================================================
   * ACCIONES
   * =========================================================
   */

  const preventCloseRef = useRef(preventClose)
  preventCloseRef.current = preventClose
  const onBeforeCloseRef = useRef(onBeforeClose)
  onBeforeCloseRef.current = onBeforeClose

  /** Every user-initiated close goes through the guards. */
  const requestClose = useCallback(async (): Promise<void> => {
    if (preventCloseRef.current) return
    const guard = onBeforeCloseRef.current
    if (guard) {
      try {
        if (!(await guard())) return
      } catch {
        return
      }
    }
    startClose(true, true)
  }, [startClose])

  const hide = useCallback((): void => {
    void requestClose()
  }, [requestClose])

  const clickCancel = useCallback((): void => {
    void requestClose()
  }, [requestClose])

  const clickConfirm = useCallback((): void => {
    if (closingRef.current || !mountedRef.current) {
      return
    }

    if (hideOnConfirm) {
      startClose(true, false)
    }

    onConfirmRef.current()
  }, [hideOnConfirm, startClose])

  const clickCloseButton = useCallback((): void => {
    if (question) {
      return
    }

    hide()
  }, [question, hide])

  const onClickBackdrop = useCallback((
    event: MouseEvent<HTMLDivElement>
  ): void => {
    if (event.target !== event.currentTarget) {
      return
    }

    if (backdrop === 'static') {
      return
    }

    hide()
  }, [backdrop, hide])

  /**
   * =========================================================
   * DURACIONES CSS
   * =========================================================
   */

  const configuredCloseDuration = normalizeDuration(
    timeOut,
    DEFAULT_MODAL_EXIT_DURATION
  )

  const currentCloseDuration =
    activeCloseDurationRef.current ?? configuredCloseDuration

  const overlayCloseDuration = Math.min(
    180,
    Math.max(80, Math.round(currentCloseDuration * 0.5))
  )

  // Apertura: el origen recibido. Cierre: la posición recalculada del disparador.
  const effectiveOrigin: ModalOrigin | null = phase === 'closing'
    ? closeOrigin
    : isFiniteOrigin(origin) ? origin : null
  const hasOrigin = !lateral && effectiveOrigin !== null

  const containerStyle = {
    zIndex: zIndex ?? 100,

    '--modal-enter-duration':
      `${DEFAULT_MODAL_ENTER_DURATION}ms`,

    '--modal-close-duration':
      `${currentCloseDuration}ms`,

    '--overlay-enter-duration':
      `${DEFAULT_OVERLAY_ENTER_DURATION}ms`,

    '--overlay-close-duration':
      `${overlayCloseDuration}ms`,

    // Desplazamiento desde el centro del viewport (donde reposa el modal) hasta el origen.
    ...(hasOrigin
      ? {
          '--modal-origin-dx': `calc(${effectiveOrigin?.x ?? 0}px - 50vw)`,
          '--modal-origin-dy': `calc(${effectiveOrigin?.y ?? 0}px - 50vh)`
        }
      : {})
  } as CSSProperties

  /**
   * =========================================================
   * CLASES CSS
   * =========================================================
   */

  const sizeClasses: Record<string, string> = {
    [MODAL_SIZES.small]: styles.small,
    [MODAL_SIZES.medium]: styles.medium,
    [MODAL_SIZES.large]: styles.large
  }

  const sizeClass =
    sizeClasses[size] ??
    (size === MODAL_SIZES.medium ? styles.medium : size)

  const phaseClasses: Record<ModalPhase, string> = {
    preparing: styles.preparing,
    opening: styles.opening,
    open: styles.open,
    closing: styles.closing,
    closed: ''
  }

  const containerClassName = [
    styles.container,
    phaseClasses[phase],
    lateral ? styles.lateral : '',
    hasOrigin ? styles.from_origin : ''
  ].filter(Boolean).join(' ')

  const modalClassName = [
    styles.modal,
    sizeClass,
    fullscreen ? styles.fullscreen : ''
  ].filter(Boolean).join(' ')

  /**
   * =========================================================
   * LIMPIEZA AL DESMONTAR
   * =========================================================
   *
   * La referencia inicial permite recuperar correctamente
   * mountedRef durante la doble ejecución de efectos
   * que realiza React Strict Mode en desarrollo.
   */

  useEffect(() => {
    mountedRef.current = initialMountedRef.current

    return () => {
      clearCloseTimer()
      cancelEnterFrame()
      cancelRestoreFocusFrame()

      mountedRef.current = false
      closingRef.current = false
      notifyParentRef.current = false
    }
  }, [
    clearCloseTimer,
    cancelEnterFrame,
    cancelRestoreFocusFrame
  ])

  /**
   * =========================================================
   * RENDER
   * =========================================================
   */

  if (!isMounted) {
    return null
  }

  const backdropStyle: CSSProperties = {
    background: bgColor ?? getGlobalStyle(
      '--color-background-overline'
    )
  }

  const modalStyle: CSSProperties = {
    // In lateral mode the panel takes the full visible height from CSS.
    // A pantalla completa el alto y el radio los fija la clase (alto dinámico del viewport).
    height: lateral || fullscreen ? undefined : (height ?? 'auto'),
    borderRadius: fullscreen ? undefined : borderRadius ?? undefined
  }

  const bodyStyle: CSSProperties = {
    backgroundColor,
    borderRadius,
    display,
    padding,
    height: customHeight !== ''
      ? customHeight
      : lateral || fullscreen ? undefined : 'calc(100vh - 80px)'
  }

  return (
    <div
      className={containerClassName}
      style={containerStyle}
    >
      <div
        className={styles.backdrop}
        style={backdropStyle}
        aria-hidden='true'
        onMouseDown={onClickBackdrop}
      />

      <div className={fullscreen ? `${styles.wrapper} ${styles.wrapper_fullscreen}` : styles.wrapper}>
        <div
          ref={modalRef}
          className={modalClassName}
          style={modalStyle}
          role='dialog'
          aria-modal='true'
          aria-labelledby={header && title ? titleId : undefined}
          aria-describedby={header && subtitle != null ? `${titleId}-subtitle` : undefined}
          aria-label={
            !(header && title)
              ? (title != null && title !== '' ? title : 'Ventana de diálogo')
              : undefined
          }
          tabIndex={-1}
          onTransitionEnd={handleModalTransitionEnd}
          onMouseDown={event => event.stopPropagation()}
        >
          {header && (
            <div
              className={headerSplit != null && headerContent != null ? `${styles.modal_header} ${styles.modal_header_split}` : styles.modal_header}
              style={headerSplit != null && headerContent != null ? { ['--modal-header-split' as string]: `${headerSplit}%` } : undefined}
            >
              <div className={styles.modal_header_left}>
                <div className={styles.modal_title_group} style={{ paddingLeft: padding }}>
                  {titleIcon != null && <span className={styles.modal_title_icon} aria-hidden='true'>{titleIcon}</span>}
                  <div className={styles.modal_title_text}>
                    <Text
                      as='h2'
                      id={titleId}
                      className={styles.modal_title}
                    >
                      {title}
                    </Text>
                    {subtitle != null && <p id={`${titleId}-subtitle`} className={styles.modal_subtitle}>{subtitle}</p>}
                  </div>
                </div>

                {headerContent != null && (
                  <div className={styles.modal_header_tools}>{headerContent}</div>
                )}
              </div>

              <button
                type='button'
                className={styles.close_button}
                aria-label='Cerrar ventana'
                disabled={isClosing}
                onClick={clickCloseButton}
              >
                {/* X simple dentro del círculo del botón (el tamaño escala con sizeIconClose). */}
                <svg
                  aria-hidden='true'
                  viewBox='0 0 24 24'
                  width={Math.max(14, Math.round(sizeIconClose * 0.55))}
                  height={Math.max(14, Math.round(sizeIconClose * 0.55))}
                  fill='none'
                  stroke={getGlobalStyle('--color-icons-black')}
                  strokeWidth={2.25}
                  strokeLinecap='round'
                >
                  <path d='M6 6l12 12M18 6L6 18' />
                </svg>
              </button>
            </div>
          )}

          <div
            className={styles.modal_body}
            style={bodyStyle}
          >
            {children}
          </div>

          {footer && (
            <div className={styles.footer_modal}>
              {btnCancel && (
                <Button
                  disabled={disabled || isClosing}
                  onClick={clickCancel}
                  type='button'
                >
                  {cancel ?? BUTTONS_TEXT.cancel}
                </Button>
              )}

              {btnConfirm && (
                <Button
                  disabled={disabled || confirmDisabled || isClosing}
                  primary
                  border='primary'
                  onClick={clickConfirm}
                  type={submit ? 'submit' : 'button'}
                >
                  {confirm ?? BUTTONS_TEXT.confirm}
                  {iconConfirm}
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
