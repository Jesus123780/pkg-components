'use client'

import Link from 'next/link'
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react'

import { CHECKOUT_LAYOUT_DEFAULT, type CheckoutLayout, parseCheckoutLayout } from './checkout-layout'
import { AwesomeModal } from '../../organisms/AwesomeModal'
import { POS_SHORTCUTS, isCoveredByOtherDialog, pickVisible, resolvePosShortcut } from './pos-shortcuts'
import { CollapsiblePanel } from '../../organisms/CollapsiblePanel'

import {
  Button,
  Icon,
  Text
} from '../../atoms'

import {
  LayoutSwitcher,
  type Methods,
  Pagination,
  SearchBar
} from '../../molecules'

import type {
  Data,
  ProductFood
} from './types'

import { getGlobalStyle } from '../../../helpers'
import { AsideSales } from './AsideSales'
import type { CashCheckoutView } from './CashPaymentFields'
import type { CashRoundingView } from './CashRoundingNotice'
import { type CheckoutAccounting, type CheckoutAction, formatCheckoutMoney } from './checkout-accounting'
import { hasDueAdjustments, resolveCheckoutDue } from './checkout-due'
import { type CompactView, type SalesComposition, nextCompactView } from './sales-composition'
import { useSalesComposition } from './useSalesComposition'
import { DropdownMenu, type Option as MenuOption } from '../../molecules/DropdownMenu'
import mobile from './mobile.module.css'

import {
  CategoriesProducts,
  ResisesColumns
} from '../../organisms'

import type {
  MiniCardProductProps
} from '../../organisms/MiniCardProduct/type'

import type { CategorySummary } from '../../organisms/CategorieProducts/types'

import { HeaderInfo } from './HeaderInfo'
import { SaleOverview, type SaleOverviewView } from './SaleOverview'
import styles from './styles.module.css'

import { ProductsSales } from './components/products-sales'

import { type SortOption } from '../../molecules/Sorter'
import { MODAL_SIZES } from '../../molecules/Modal/helpers'

import {
  Query,
  type Sort
} from './components/querys'

import type {
  FilterSelection
} from './components/querys/FilterConfigsViewer'

import { LAYOUT_TYPES } from './constants'
import { ProductsView } from './components/ProductsView'
import { CategoriesSkeleton } from './components/skeletons'

import {
  PendingOrdersManager
} from '../../organisms/PendingOrdersManager/PendingOrdersManager'
import { CommitmentsLocator, type CommitmentLocatorData, type CommitmentsLocatorProps } from '../../organisms/CommitmentsLocator'
import { StockShortfallAlert, type StockShortfallView } from '../../organisms/StockShortfallAlert'
export { SaleOverview, type SaleOverviewLink, type SaleOverviewView } from './SaleOverview'
export { CashPaymentFields } from './CashPaymentFields'
export type { CashCheckoutView } from './CashPaymentFields'
export type { CashRoundingView, CashRoundingDirection, CashRoundingOptionView } from './CashRoundingNotice'
// El modal de cobro también ofrece el redondeo: un cambio de total allí (p. ej. propina) anula el consentimiento.
export { CashRoundingNotice, CASH_ROUNDING_BENEFICIARY, cashRoundingDirection, cashRoundingOptions } from './CashRoundingNotice'
export { CHECKOUT_LAYOUT_DEFAULT, parseCheckoutLayout, type CheckoutLayout, type CheckoutMode } from './checkout-layout'
export { resolveSalesComposition, nextCompactView, SPLIT_MIN_WIDTH, PHONE_MAX_SHORT_SIDE, type SalesComposition, type CompactView, type CompactViewEvent } from './sales-composition'
export {
  SalesShellSkeleton, CategoriesSkeleton, CatalogToolbarSkeleton, CartHeaderSkeleton, CartToolsSkeleton,
  CartLinesSkeleton, CartFooterSkeleton, PaymentMethodsSkeleton, InlineValueSkeleton
} from './components/skeletons'

/* =========================================================
   TYPES
========================================================= */

type SalesDividerPositions = Record<string, number>

/** Icono + texto centrados como una unidad (Button reparte el espacio por defecto). */
const CENTERED_CONTENT = { justifyContent: 'center' } as const

interface IpropsSliderCategory {
  data: CategorySummary[]

  handleChangeCheck: (id: string) => void

  /** Ruta de administración de categorías (link bajo el carrusel). */
  manageHref?: string

  /** Primera carga de categorías: se muestran pestañas de relleno. */
  loading?: boolean

  breakpoints: Record<
  string,
  {
    slidesPerView: number | string
    spaceBetween: number | string
  }
  >
}

/** Un cliente sin elegir o con datos incompletos llega con campos vacíos o nulos. */
interface Client {
  clientName?: string | null
  ccClient?: string | null
  ClientAddress?: string | null
  clientNumber?: string | null
}

/** POS working for a table tab: build an order for it, or charge it. */
export interface GenerateSalesTableMode {
  tableName: string
  kind: 'order' | 'charge'
  sending?: boolean
  /** order mode: sends the cart to the tab (instead of charging it). */
  onSendOrder?: () => void
  /** order mode: picks another table (shown as "Cambiar mesa"). */
  onChangeTable?: () => void
  onExit: () => void
}

interface GenerateSalesProps {
  /** When set, the POS works for a table tab (see GenerateSalesTableMode). */
  tableMode?: GenerateSalesTableMode | null
  /** Normal sale: sends the cart to a table tab instead of charging it ("Enviar a mesa"). */
  onSendToTable?: () => void
  /** Sale context above the actions (cash shift, shortcuts); optional. */
  saleOverview?: SaleOverviewView | null
  /** Per-user persistence key for the lower sale actions panel. */
  salePanelStorageKey?: string
  productsFood?: ProductFood[]

  pagination?: {
    currentPage: number
    totalPages: number
  }

  storeTables?:
  | any[]
  | {
    storeTables?: any[]
  }
  | null

  show?: boolean

  /**
   * Atajos de teclado del POS (F2 buscar, F4 cobrar). Opt-in: solo el POS los activa.
   * Ver `pos-shortcuts.ts` (Enter nunca se asigna por los lectores de código de barras).
   */
  keyboardShortcuts?: boolean

  /**
   * 'modal' (por defecto): pantalla completa en AwesomeModal.
   * 'embedded': se pinta dentro de la página (p. ej. el catálogo de productos),
   * compartiendo el mismo estado de venta que el modal.
   */
  variant?: 'modal' | 'embedded'

  loadingProduct?: boolean
  /** Hay resultados en pantalla y una búsqueda o filtro pendiente de respuesta. */
  updatingProducts?: boolean

  client?: Client

  propsSliderCategory?: IpropsSliderCategory

  openAside?: boolean

  loadingClients?: boolean
  /** El cliente elegido aún no llega: su nombre se muestra como marcador. */
  clientLoading?: boolean
  /** Medios de pago aún sin consultar: marcador en el encabezado y en el panel de cobro. */
  paymentMethodsLoading?: boolean

  totalProductPrice?: string | number

  /** Unformatted pre-discount eligible subtotal from useSales. */
  discountableSubtotal?: number

  isLoading?: boolean

  /** Checkout is being submitted; independent from catalog loading. */
  isSubmittingSale?: boolean

  data?: Data

  values?: {
    cliId: string | null
    change: string | number
    valueDelivery: string | number
    tableId: string | null
  }

  errors?: {
    change: boolean
    valueDelivery: boolean
  }

  paymentMethods?: Methods[]

  paymentKind?: 'cash' | 'non-cash' | 'unknown'
  deliverySection?: React.ReactNode
  cashSection?: React.ReactNode
  cashSectionSummary?: string
  cashSectionRequired?: boolean
  deliverySectionSummary?: string
  deliverySectionRequired?: boolean
  paymentSplitSection?: React.ReactNode
  paymentConfirmationSection?: React.ReactNode
  paymentSettingsSection?: React.ReactNode
  /** Contenido propio del comercio bajo el cliente elegido. */
  customerSection?: React.ReactNode
  recoverySection?: React.ReactNode
  submittingLabel?: React.ComponentProps<typeof AsideSales>['submittingLabel']
  financialNoticeSection?: React.ReactNode
  checkoutBlocker?: string
  cashCheckout?: CashCheckoutView
  cashRounding?: CashRoundingView | null
  accountingSummary?: CheckoutAccounting
  requiredAction?: CheckoutAction
  onReturnToCart?: () => void
  onCashReceivedChange?: (value: string, mode?: 'manual' | 'exact') => void
  /** PAY-5: referencia de autorización opcional de tarjeta/transferencia (se ingresa en el checkout). */
  authorizationReference?: React.ComponentProps<typeof AsideSales>['authorizationReference']

  dataClientes?: any[]

  handleClickAction?: () => void
  handleRedirectCreateProduct?: () => void
  /** Permiso para ver/editar productos desde el catálogo del POS (por defecto oculto). */
  canEditProduct?: boolean
  /**
   * Localizador de "N en pedidos". El contenedor consulta al servidor (que decide el acceso)
   * cuando recibe el pId y deja de hacerlo con null.
   */
  onLocateCommitments?: (pId: string | null) => void
  commitmentsLocator?: {
    locator: CommitmentLocatorData | null
    loading?: boolean
    error?: string | null
    onRetry?: () => void
    /** Liberar reservas anómalas (solo alcance completo + inventory.update). */
    onReleaseAnomalies?: CommitmentsLocatorProps['onReleaseAnomalies']
  }
  /** Enlace al salón con la mesa seleccionada. */
  tableHref?: (tableId: string) => string
  /**
   * Accesos al escáner para la composición compacta (teléfonos): se ofrecen junto al buscador y en
   * el menú. Sin ellos el POS no pinta accesos propios (el contenedor conserva los suyos).
   */
  scanner?: { onBarcode?: () => void, onQr?: () => void, /** Verificar cobros con QR de Nequi: solo en el menú. */ onPayments?: () => void }
  /** Avisa la composición vigente (`split` | `compact`) para que el contenedor adapte sus flotantes. */
  onCompositionChange?: (composition: SalesComposition) => void
  /** Venta rechazada por stock: aviso persistente con desglose y "Ajustar a N". */
  stockShortfall?: StockShortfallView | null
  onAdjustStockShortfall?: () => void
  onDismissStockShortfall?: () => void
  handleAddProduct?: (
    product: ProductFood
  ) => void

  handleChange?: (
    e: React.ChangeEvent<HTMLSelectElement>
  ) => void

  dispatch?: React.Dispatch<any>

  fetchMoreProducts?: () => void

  handlePageChange?: (
    pageNumber: number | string
  ) => void

  handleDecrement?: (
    product: ProductFood
  ) => void

  /** Elegir de qué origen salen las unidades de una línea; sin él no se ofrece. */
  handleOrigin?: (product: any) => void
  handleFreeProducts?: (
    product: ProductFood
  ) => void

  handleSave?: () => void

  handleChangeFilter?: (
    value: string,
    event?: React.ChangeEvent<HTMLSelectElement>
  ) => void

  /** Sin argumento alterna el panel de cobro; con booleano lo abre o lo cierra (idempotente). */
  handleOpenAside?: (open?: unknown) => void

  handleComment?: (
    product: ProductFood
  ) => void

  onClick?: (
    product: MiniCardProductProps
  ) => void

  numberFormat?: (
    value: string | number
  ) => string | number

  sendNotification?: (
    props: any
  ) => void

  setActiveFilter?: (index: number) => void

  /** Pestaña de filtro abierta. */
  activeFilter?: number

  setShow?: (show: boolean) => void

  dataFilter?: any
  /** Estado de la carga de los filtros: el modal lo muestra en vez de quedar vacío. */
  loadingFilter?: boolean
  errorFilter?: Error | null
  /** Se llama al abrir el modal de filtros: permite cargar su configuración solo cuando se necesita. */
  onOpenFilters?: () => void

  onApplyFilters?: (
    selection: Record<string, Set<string>>
  ) => void

  onClearFilters?: () => void

  highlightedPid?: string

  /* PENDING ORDERS */

  pendingOrders?: any[]

  requestedPendingOrderId?: string | null
  pendingOrdersCount?: number

  totalStoredOrdersCount?: number

  isPendingOrdersReady?: boolean

  canPersistPendingOrders?: boolean

  /** false cuando la lista de espera vive en la base de datos. */
  canClearPendingOrders?: boolean

  /** Estado del tiempo real de la lista de espera. */
  pendingOrdersRealtime?: 'idle' | 'connecting' | 'live' | 'reconnecting'

  /** Primera carga de la lista de espera (skeletons). */
  pendingOrdersLoading?: boolean

  handleSavePendingOrder?: (
    payload?: {
      name?: string
      document?: string
      phone?: string
      address?: string
    }
  ) => any

  handleResumePendingOrder?: (...args: any[]) => any

  handleRemovePendingOrder?: (...args: any[]) => any

  handleUpdatePendingOrder?: (...args: any[]) => any

  handleUpdatePendingStatus?: (...args: any[]) => any

  handleClearPendingOrders?: (...args: any[]) => any

  handlePersistPendingOrder?: (...args: any[]) => any

  searchPendingOrders?: any

  /**
   * Initial column positions received from the application.
   *
   * pkg-components does not query Apollo or access the database.
   */
  dividerPosition?: SalesDividerPositions

  /**
   * Indicates whether the application is loading
   * the saved column configuration.
   */
  dividerPositionLoading?: boolean

  /**
   * Notifies the application when the user resizes columns.
   */
  onDividerPositionChange?: (
    positions: SalesDividerPositions
  ) => void
}

/* =========================================================
   RESIZABLE COLUMNS CONFIGURATION
========================================================= */

/** Espera tras la última tecla antes de enviar la búsqueda (evita una consulta por tecla). */
const SEARCH_DEBOUNCE_MS = 350

const INITIAL_SALES_DIVIDER_POSITION: SalesDividerPositions = {
  __0: 66.6667,
  __1: 33.3333
}

/**
 * Validates the positions received from the application.
 */
const normalizeDividerPositions = (
  value: unknown
): SalesDividerPositions | null => {
  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value)
  ) {
    return null
  }

  const entries = Object.entries(
    value as Record<string, unknown>
  )

  if (entries.length === 0) {
    return null
  }

  const normalized: SalesDividerPositions = {}

  for (const [key, position] of entries) {
    if (
      typeof position !== 'number' ||
      !Number.isFinite(position) ||
      position < 0 ||
      position > 100
    ) {
      return null
    }

    normalized[key] = position
  }

  return normalized
}

/* =========================================================
   COMPONENT
========================================================= */

export const GenerateSales: React.FC<GenerateSalesProps> = ({
  saleOverview = null,
  salePanelStorageKey,
  productsFood = [],
  dataClientes = [],
  storeTables = [],
  tableMode = null,
  onSendToTable,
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
  submittingLabel,
  financialNoticeSection,
  checkoutBlocker,
  cashCheckout,
  cashRounding = null,
  accountingSummary,
  requiredAction,
  onReturnToCart,
  onCashReceivedChange,
  authorizationReference,

  propsSliderCategory = {
    data: [],
    handleChangeCheck: () => { },
    breakpoints: {}
  },

  data = {
    PRODUCT: [],
    counter: 0,
    getOneTags: {
      nameTag: ''
    },
    payId: ''
  },

  values = {
    cliId: '',
    change: '',
    valueDelivery: '',
    tableId: ''
  },

  totalProductPrice = '0',
  discountableSubtotal,

  errors = {
    change: false,
    valueDelivery: false
  },

  pagination = {
    currentPage: 1,
    totalPages: 0
  },

  show = false,
  keyboardShortcuts = false,
  variant = 'modal',
  openAside = false,
  isLoading = false,
  isSubmittingSale = false,
  loadingClients = false,
  clientLoading = false,
  paymentMethodsLoading = false,
  loadingProduct = false,
  updatingProducts = false,

  dataFilter,
  loadingFilter = false,
  errorFilter = null,
  onOpenFilters,

  client = {
    clientName: '',
    ccClient: '',
    ClientAddress: '',
    clientNumber: ''
  },

  dispatch = () => { },

  handleOrigin,
  handleFreeProducts = () => { },
  onClick = () => { },
  handlePageChange = () => { },
  handleChange = () => { },
  setShow = () => { },
  handleDecrement = () => { },
  handleSave = () => { },
  handleComment = () => { },
  handleOpenAside = () => { },
  handleChangeFilter = () => { },
  sendNotification = () => { },
  numberFormat = value => Number(value),
  handleAddProduct = () => { },

  pendingOrders = [],
  requestedPendingOrderId,
  pendingOrdersCount = 0,
  totalStoredOrdersCount = 0,
  isPendingOrdersReady = true,
  canPersistPendingOrders = false,
  canClearPendingOrders = true,
  pendingOrdersRealtime,
  pendingOrdersLoading = false,

  handleSavePendingOrder = () => null,
  handleResumePendingOrder = () => false,
  handleRemovePendingOrder = () => false,
  handleUpdatePendingOrder = () => undefined,
  handleUpdatePendingStatus = () => undefined,
  handleClearPendingOrders = () => false,
  handlePersistPendingOrder = async () => false,

  searchPendingOrders = undefined,

  onApplyFilters = () => undefined,
  onClearFilters = () => undefined,

  highlightedPid = '',

  /**
   * Configuration received from the Next.js application.
   */
  dividerPosition = INITIAL_SALES_DIVIDER_POSITION,
  dividerPositionLoading = false,
  onDividerPositionChange = () => { },
  handleRedirectCreateProduct = () => { },
  canEditProduct = false,
  onLocateCommitments,
  commitmentsLocator,
  stockShortfall = null,
  onAdjustStockShortfall,
  onDismissStockShortfall,
  tableHref,
  scanner,
  onCompositionChange
}) => {
  // Stock vendible en vivo (la suscripción de inventario actualiza el catálogo tras cada venta).
  const stockByProduct = useMemo(() => {
    const map: Record<string, number> = {}
    for (const product of productsFood) {
      if (product.pId == null || product.manageStock !== true) continue
      const row = product as ProductFood & { availableStock?: unknown, stock?: unknown }
      const available = typeof row.availableStock === 'number' ? row.availableStock : Number(row.stock ?? 0)
      map[product.pId] = Number.isFinite(available) ? Math.max(0, available) : 0
    }
    return map
  }, [productsFood])

  /* =====================================================
     RESIZABLE COLUMNS
  ====================================================== */

  const normalizedDividerPosition = useMemo(() => {
    const normalized = normalizeDividerPositions(
      dividerPosition
    )

    return normalized ?? {
      ...INITIAL_SALES_DIVIDER_POSITION
    }
  }, [dividerPosition])

  // Posición en vivo mientras se arrastra el divisor; el encabezado la lee sin esperar la persistencia.
  const [liveDividerPositions, setLiveDividerPositions] = useState<SalesDividerPositions | null>(null)
  // Se descarta al llegar la posición persistida o al recargarla (ResisesColumns se remonta con ella).
  useEffect(() => {
    setLiveDividerPositions(null)
  }, [normalizedDividerPosition, dividerPositionLoading])
  const headerDividerPosition = liveDividerPositions ?? normalizedDividerPosition

  // ResisesColumns solo lee la posición al montar. Se remonta una única vez: cuando llega la primera
  // distribución guardada y difiere de la pintada por defecto. El eco de cada arrastre persistido
  // (la caché trae la nueva posición) no remonta: ResisesColumns ya tiene la posición viva.
  const [settledDividerKey, setSettledDividerKey] = useState<string | null>(
    () => dividerPositionLoading ? null : JSON.stringify(normalizedDividerPosition)
  )
  if (settledDividerKey === null && !dividerPositionLoading) {
    setSettledDividerKey(JSON.stringify(normalizedDividerPosition))
  }
  const dividerPositionKey = `sales-divider-${settledDividerKey ?? JSON.stringify(normalizedDividerPosition)}`

  const handleSalesColumnsResize = useCallback(
    (positions: unknown) => {
      const normalized = normalizeDividerPositions(
        positions
      )

      if (!normalized) {
        console.warn(
          '[GenerateSales] Posiciones de columnas inválidas:',
          positions
        )

        return
      }

      // Estado local inmediato: el persistido llega con retraso (debounce + mutación).
      setLiveDividerPositions(normalized)
      onDividerPositionChange(normalized)
    },
    [onDividerPositionChange]
  )

  /* =====================================================
     SORT
  ====================================================== */

  const fields: SortOption[] = useMemo(
    () => [
      {
        key: 'name',
        label: 'Nombre',
        defaultDirection: 'asc'
      },
      {
        key: 'created_at',
        label: 'Fecha de creación',
        defaultDirection: 'desc'
      },
      {
        key: 'price',
        label: 'Precio',
        defaultDirection: 'asc'
      }
    ] as SortOption[],
    []
  )

  const [sort, setSort] = useState<Sort>({
    field: 'name',
    direction: 'asc'
  })

  /* =====================================================
     GENERAL STATE
  ====================================================== */

  // Medio de pago del encabezado: mientras la caja reconsulta, la lista llega vacía; se conserva el
  // último nombre resuelto del mismo medio para que no parpadee en cada cobro o cambio de turno.
  const resolvedPayName = paymentMethods.find(method => method.id === data?.payId)?.name
  const lastPayRef = useRef<{ id: unknown, name: string } | null>(null)
  if (resolvedPayName !== undefined) lastPayRef.current = { id: data?.payId, name: resolvedPayName }
  const shownPayName = resolvedPayName ??
    (paymentMethodsLoading && lastPayRef.current !== null && lastPayRef.current.id === data?.payId ? lastPayRef.current.name : undefined)

  const [showFilter, setShowFilter] = useState(false)
  const openFilters = (): void => {
    onOpenFilters?.()
    setShowFilter(true)
  }
  const [catalogControlsExpanded, setCatalogControlsExpanded] = useState(true)
  // Texto de búsqueda compartido: el mismo valor se ve en el panel y en el encabezado colapsado.
  const [searchText, setSearchText] = useState('')
  // Un ref por ubicación del buscador (panel y encabezado colapsado): compartir uno lo deja en null
  // al desmontarse el del encabezado, y el del panel (siempre montado) no se vuelve a enlazar.
  const panelSearchRef = useRef<HTMLDivElement>(null)
  const headerSearchRef = useRef<HTMLDivElement>(null)
  // Lectura fresca dentro del listener sin re-suscribirlo en cada render.
  const shortcutState = useRef({ openAside, isSubmittingSale, hasItems: false, handleOpenAside })
  shortcutState.current = { openAside, isSubmittingSale, hasItems: (data?.PRODUCT?.length ?? 0) > 0, handleOpenAside }
  useEffect(() => {
    if (!keyboardShortcuts || !show) return
    const onKeyDown = (event: KeyboardEvent): void => {
      const action = resolvePosShortcut(event)
      if (action === null) return
      // Buscador visible (panel o encabezado); ninguno visible = otra variante del POS en pantalla.
      const root = pickVisible([headerSearchRef.current, panelSearchRef.current])
      if (root === null) return
      // Otro diálogo modal encima (comentario, escáner, vista previa...): el atajo no es para el POS.
      if (isCoveredByOtherDialog(root)) return
      const state = shortcutState.current
      if (state.openAside || state.isSubmittingSale) return
      if (action === 'search') {
        const field = root.querySelector('input')
        if (field === null) return
        event.preventDefault()
        field.focus()
        field.select()
        return
      }
      if (!state.hasItems) return
      event.preventDefault()
      state.handleOpenAside()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => { window.removeEventListener('keydown', onKeyDown) }
  }, [keyboardShortcuts, show])

  // Debounce: el texto se ve al instante; el filtro (y la consulta) se envía al dejar de escribir.
  // Enter lo envía de inmediato. El temporizador se cancela al desmontar.
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const cancelPendingSearch = useCallback(() => {
    if (searchTimerRef.current !== null) {
      clearTimeout(searchTimerRef.current)
      searchTimerRef.current = null
    }
  }, [])
  useEffect(() => cancelPendingSearch, [cancelPendingSearch])

  const handleSearchChange = useCallback((value: string) => {
    setSearchText(value)
    cancelPendingSearch()
    searchTimerRef.current = setTimeout(() => {
      searchTimerRef.current = null
      handleChangeFilter(value)
    }, SEARCH_DEBOUNCE_MS)
  }, [cancelPendingSearch, handleChangeFilter])

  const handleSearchSubmit = useCallback((value: string) => {
    cancelPendingSearch()
    handleChangeFilter(value)
  }, [cancelPendingSearch, handleChangeFilter])

  // Limpiar la búsqueda: mismo camino que enviar el texto vacío (sin esperar el debounce).
  const clearSearch = useCallback(() => {
    setSearchText('')
    cancelPendingSearch()
    handleChangeFilter('')
  }, [cancelPendingSearch, handleChangeFilter])

  const [layout, setLayout] = useState<LAYOUT_TYPES>(
    LAYOUT_TYPES.COLUMN
  )

  // Resumen que titula la barra del carrito: líneas y, si difieren, unidades.
  const cartLines = Array.isArray(data?.PRODUCT) ? data.PRODUCT.length : 0
  const cartUnits = Number(data?.counter ?? 0)
  const cartSummary = cartLines === 0
    ? 'Vacío'
    : `${cartLines} ${cartLines === 1 ? 'producto' : 'productos'}${cartUnits > cartLines ? ` · ${cartUnits} unidades` : ''}`

  // Lo que se cobra (mismo hook que el panel de cobro): domicilio, propina y redondeo incluidos.
  // Sin importes válidos se conserva el total de productos de antes.
  const due = resolveCheckoutDue(cashCheckout, accountingSummary?.discount ?? 0)
  const dueAmountLabel = due !== null ? formatCheckoutMoney(due.amount) : String(totalProductPrice)
  const dueTitle = due !== null ? due.title : (deliverySection != null ? 'Neto de mercancía' : 'Total de la venta')
  const dueLineIcon: Record<string, string> = { merchandise: 'IconBoxes', delivery: 'IconDelivery', tip: 'IconWallet', rounding: 'IconRounding' }
  const dueBreakdown: Array<{ icon: string, text: string }> = due !== null && hasDueAdjustments(due)
    ? [
        ...due.lines.map(line => ({
          icon: dueLineIcon[line.key],
          text: `${line.label} ${line.amount < 0 ? '−' : line.key === 'merchandise' ? '' : '+'}${formatCheckoutMoney(Math.abs(line.amount))}`
        })),
        ...(due.discount > 0 ? [{ icon: 'IconTag', text: `Descuento aplicado −${formatCheckoutMoney(due.discount)}` }] : [])
      ]
    : []

  // Vista del carrito: tarjetas (por defecto) o lista. Se recuerda por operador y navegador; mientras
  // no llega la clave del operador la elección vive en memoria y se guarda al llegar la clave.
  const cartLayoutStorageKey = salePanelStorageKey != null && salePanelStorageKey !== '' ? `${salePanelStorageKey}:cart-layout` : null
  const [cartLayout, setCartLayoutState] = useState<LAYOUT_TYPES>(LAYOUT_TYPES.COLUMN)
  const pendingCartLayoutRef = useRef<LAYOUT_TYPES | null>(null)
  useEffect(() => {
    if (cartLayoutStorageKey === null) return
    const pending = pendingCartLayoutRef.current
    pendingCartLayoutRef.current = null
    try {
      const saved = window.localStorage.getItem(cartLayoutStorageKey)
      if (saved === null && pending !== null) {
        window.localStorage.setItem(cartLayoutStorageKey, pending)
        return
      }
      setCartLayoutState(saved === LAYOUT_TYPES.LIST ? LAYOUT_TYPES.LIST : LAYOUT_TYPES.COLUMN)
    } catch {
      // Sin almacenamiento disponible: se queda la vista elegida en memoria.
    }
  }, [cartLayoutStorageKey])
  const setCartLayout = useCallback((next: LAYOUT_TYPES) => {
    setCartLayoutState(next)
    if (cartLayoutStorageKey === null) {
      pendingCartLayoutRef.current = next
      return
    }
    try { window.localStorage.setItem(cartLayoutStorageKey, next) } catch { /* solo preferencia visual */ }
  }, [cartLayoutStorageKey])

  // Ancho y modo del panel de cobro: misma clave por operador y navegador que la vista del carrito.
  const checkoutLayoutStorageKey = salePanelStorageKey != null && salePanelStorageKey !== '' ? `${salePanelStorageKey}:checkout-layout` : null
  const [checkoutLayout, setCheckoutLayoutState] = useState<CheckoutLayout>(CHECKOUT_LAYOUT_DEFAULT)
  useEffect(() => {
    if (checkoutLayoutStorageKey === null) return
    try {
      const saved = window.localStorage.getItem(checkoutLayoutStorageKey)
      if (saved !== null) setCheckoutLayoutState(parseCheckoutLayout(JSON.parse(saved)))
    } catch {
      // Preferencia ilegible o sin almacenamiento: compacto y clásico.
    }
  }, [checkoutLayoutStorageKey])
  const setCheckoutLayout = useCallback((next: CheckoutLayout) => {
    setCheckoutLayoutState(next)
    if (checkoutLayoutStorageKey === null) return
    try { window.localStorage.setItem(checkoutLayoutStorageKey, JSON.stringify(next)) } catch { /* solo preferencia visual */ }
  }, [checkoutLayoutStorageKey])

  const [showPendingOrders, setShowPendingOrders] = useState(false)
  const [pendingOrderTarget, setPendingOrderTarget] = useState<string | null>(null)
  useEffect(() => {
    if (!show || !requestedPendingOrderId) return
    setPendingOrderTarget(requestedPendingOrderId)
    setShowPendingOrders(true)
  }, [show, requestedPendingOrderId])

  /* =====================================================
     COMPOSICIÓN (split | compact)
     Solo presentación: el carrito vive en useSales y no se toca al cambiar de vista o de composición.
  ====================================================== */

  const { composition, containerRef } = useSalesComposition()
  const compact = composition === 'compact'
  useEffect(() => { onCompositionChange?.(composition) }, [composition, onCompositionChange])

  const [compactView, setCompactView] = useState<CompactView>('catalog')
  // Carrito vaciado (venta registrada, en espera, enviado a mesa o última línea eliminada): no queda
  // nada que revisar, se vuelve al catálogo. Solo reacciona a la transición «con líneas → vacío».
  const previousCartLinesRef = useRef(cartLines)
  useEffect(() => {
    const previous = previousCartLinesRef.current
    previousCartLinesRef.current = cartLines
    if (previous > 0 && cartLines === 0) setCompactView(view => nextCompactView(view, { type: 'CART_EMPTIED' }))
  }, [cartLines])
  // Al cerrar el POS la próxima apertura empieza en el catálogo (el carrito en curso se conserva).
  useEffect(() => {
    if (!show) setCompactView('catalog')
  }, [show])

  const [menuPosition, setMenuPosition] = useState<{ x: number, y: number } | null>(null)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const closeMenu = useCallback(() => { setMenuPosition(null) }, [])
  const toggleMenu = (): void => {
    if (menuPosition !== null) { setMenuPosition(null); return }
    const rect = menuButtonRef.current?.getBoundingClientRect()
    if (rect !== undefined) setMenuPosition({ x: rect.right, y: rect.bottom + 4 })
  }
  const [totalExpanded, setTotalExpanded] = useState(false)

  /* =====================================================
     FILTER STATE
  ====================================================== */

  const [filterSelection, setFilterSelection] =
    useState<FilterSelection>({})

  const [clearTrigger, setClearTrigger] =
    useState(false)

  const totalActiveFilters = useMemo(
    () => {
      return Object.values(filterSelection).reduce(
        (acc, selection) => acc + selection.size,
        0
      )
    },
    [filterSelection]
  )

  // aria-label reemplaza el contenido del botón y la insignia es aria-hidden: el conteo debe ir aquí.
  const filterButtonAriaLabel = `Abrir filtros avanzados${totalActiveFilters > 0 ? ` (${totalActiveFilters} activos)` : ''}`

  /* =====================================================
     FILTER HANDLERS
  ====================================================== */

  const handleSelectionChange = useCallback(
    (next: FilterSelection) => {
      setFilterSelection(next)
      setClearTrigger(false)
    },
    []
  )

  const handleClearFilters = useCallback(
    () => {
      setFilterSelection({})
      setClearTrigger(true)

      window.requestAnimationFrame(() => {
        setClearTrigger(false)
      })

      onClearFilters()
    },
    [onClearFilters]
  )

  const handleApplyFilters = useCallback(
    (selection: FilterSelection) => {
      onApplyFilters(selection)
      setShowFilter(false)
    },
    [onApplyFilters]
  )

  /* =====================================================
     CLIENT INFORMATION
  ====================================================== */

  const selectedClient = useMemo(
    () => {
      return dataClientes.find(
        (customer: any) =>
          customer?.cliId === values?.cliId
      )
    },
    [dataClientes, values?.cliId]
  )

  /** El panel de cobro trabaja con textos; la venta puede traer números o nulos. */
  const checkoutValues = useMemo(() => ({
    cliId: values?.cliId ?? '',
    change: String(values?.change ?? ''),
    valueDelivery: String(values?.valueDelivery ?? ''),
    tableId: values?.tableId ?? ''
  }), [values?.cliId, values?.change, values?.valueDelivery, values?.tableId])

  const clientInformation = useMemo(
    () => ({
      ccClient: client?.ccClient ?? '',
      ClientAddress: client?.ClientAddress ?? '',
      clientNumber: client?.clientNumber ?? '',
      clientName:
        selectedClient?.clientName ??
        client?.clientName ??
        ''
    }),
    [client, selectedClient]
  )

  /* =====================================================
     STORE TABLES NORMALIZATION
  ====================================================== */

  const normalizedStoreTables = useMemo(() => {
    if (Array.isArray(storeTables)) {
      return storeTables
    }

    if (
      storeTables &&
      Array.isArray(storeTables.storeTables)
    ) {
      return storeTables.storeTables
    }

    return []
  }, [storeTables])

  /* =====================================================
     PAGINATION
  ====================================================== */

  const paginationItems = useMemo(
    () => {
      const totalPages = Math.max(
        0,
        pagination.totalPages
      )

      return Array.from(
        { length: totalPages },
        (_, index) => index + 1
      )
    },
    [pagination.totalPages]
  )

  const handleNextPage = useCallback(
    () => {
      const nextPage = Math.min(
        pagination.currentPage + 1,
        pagination.totalPages
      )

      if (nextPage !== pagination.currentPage) {
        handlePageChange(nextPage)
      }
    },
    [
      pagination.currentPage,
      pagination.totalPages,
      handlePageChange
    ]
  )

  const handlePreviousPage = useCallback(
    () => {
      const previousPage = Math.max(
        1,
        pagination.currentPage - 1
      )

      if (previousPage !== pagination.currentPage) {
        handlePageChange(previousPage)
      }
    },
    [
      pagination.currentPage,
      handlePageChange
    ]
  )

  /* =====================================================
     SALE ACTIONS
  ====================================================== */

  const handleCloseSales = useCallback(
    () => {
      setShow(false)
    },
    [setShow]
  )

  const handleRemoveAllProducts = useCallback(
    () => {
      dispatch({
        type: 'REMOVE_ALL_PRODUCTS'
      })
    },
    [dispatch]
  )

  const handleOpenPendingOrders = useCallback(
    () => {
      setPendingOrderTarget(null)
      setShowPendingOrders(true)
    },
    []
  )

  /* "N en pedidos": producto cuyo compromiso se está localizando. */
  const [locating, setLocating] = useState<{ pId: string, pName: string } | null>(null)

  const handleShowCommitments = useCallback(
    (pId: string, pName: string) => {
      setLocating({ pId, pName })
      onLocateCommitments?.(pId)
    },
    [onLocateCommitments]
  )

  const handleHideCommitments = useCallback(
    () => {
      setLocating(null)
      onLocateCommitments?.(null)
    },
    [onLocateCommitments]
  )

  /* =====================================================
     RENDER
  ====================================================== */

  // Con el panel de controles colapsado, búsqueda y filtros viven en el encabezado del modal.
  // En el encabezado el espacio es corto: Filtros y Limpiar siempre como botones circulares.
  const collapsedHeaderTools = catalogControlsExpanded
    ? undefined
    : (
      <div className={styles.headerCompact}>
      <div className={styles['header-query__search']} ref={headerSearchRef}>
        <SearchBar
          ariaKeyShortcuts={keyboardShortcuts ? POS_SHORTCUTS.search : undefined}
          value={searchText}
          handleChange={handleSearchChange}
          handleSubmit={handleSearchSubmit}
          loading={loadingProduct || updatingProducts}
          padding='0 12px'
          placeholder='Buscar producto'
        />
      </div>

      <button
        type='button'
        className={`${styles['header-query__action']} ${showFilter ? styles['header-query__action--active'] : ''}`}
        onClick={openFilters}
        aria-label={filterButtonAriaLabel}
        aria-expanded={showFilter}
        title='Filtros'
      >
        <span className={styles.buttonLabel}>
          <Text color='primary'>
            Filtros
            {totalActiveFilters > 0 ? ` (${totalActiveFilters})` : ''}
          </Text>
        </span>
        <Icon size={24} icon='IconLinesFilter' color={getGlobalStyle('--color-icons-primary')} />
        <span className={styles.filterBadge} data-visible={totalActiveFilters > 0} aria-hidden='true'>
          {totalActiveFilters > 99 ? '99+' : totalActiveFilters}
        </span>
      </button>
    </div>
      )

  /* =====================================================
     PIEZAS COMPARTIDAS POR LAS DOS COMPOSICIONES
     Mismos componentes, props y handlers: solo cambia dónde se colocan.
  ====================================================== */

  const productsViewProps = {
    keyboardLocked: openAside || isSubmittingSale,
    loading: loadingProduct,
    updating: updatingProducts,
    layout,
    productsFood,
    dispatch,
    handleDecrement,
    handleAddProduct,
    handleComment,
    sendNotification,
    handleRedirectCreateProduct,
    canEditProduct,
    onShowCommitments: onLocateCommitments != null ? handleShowCommitments : undefined
  }

  const paginationProps = {
    currentPage: pagination.currentPage,
    handleNextPage,
    handleOnClick: handlePageChange,
    handlePrevPage: handlePreviousPage,
    isVisableButtonLeft: pagination.currentPage > 1,
    isVisableButtonRight: pagination.currentPage < pagination.totalPages,
    isVisableButtons: pagination.totalPages > 1,
    items: paginationItems
  }

  const cartLinesProps = {
    catalog: productsFood,
    onClick,
    isLoading,
    data,
    dispatch,
    handleComment,
    handleDecrement,
    handleFreeProducts,
    handleOrigin,
    numberFormat,
    handleAddProduct,
    highlightedPid
  }

  const hasCartLines = cartLines > 0

  const handleParkSale = (): void => {
    handleSavePendingOrder({
      name: client?.clientName ?? undefined,
      document: client?.ccClient ?? undefined,
      phone: client?.clientNumber ?? undefined,
      address: client?.ClientAddress ?? undefined
    })
  }

  // Retomar una venta en espera muestra lo recuperado (en teléfonos, la vista del carrito).
  const handleResumePending = (...args: any[]): any => {
    setCompactView(view => nextCompactView(view, { type: 'CART_RESTORED' }))
    return handleResumePendingOrder(...args)
  }

  const tableModeBanner = tableMode != null && (
    <div className={styles.tableMode} role='status'>
      <span className={styles.tableModeText}>
        <strong>{tableMode.kind === 'order' ? `Pedido para ${tableMode.tableName}` : `Cobrando ${tableMode.tableName}`}</strong>
        <small>
          {tableMode.kind === 'order'
            ? 'Agrega productos, extras y observaciones; se enviarán a la cuenta.'
            : 'No cambies los productos: deben coincidir con la cuenta.'}
        </small>
      </span>
      <span className={styles.tableModeTools}>
        {tableMode.kind === 'order' && tableMode.onChangeTable !== undefined && (
          <button type='button' className={styles.tableModeExit} onClick={tableMode.onChangeTable} disabled={tableMode.sending === true}>
            Cambiar mesa
          </button>
        )}
        <button type='button' className={styles.tableModeExit} onClick={tableMode.onExit} disabled={tableMode.sending === true}>
          Salir
        </button>
      </span>
    </div>
  )

  /* =====================================================
     COMPOSICIÓN COMPACTA (teléfonos)
  ====================================================== */

  const compactTitle = compactView === 'cart'
    ? 'Carrito'
    : tableMode == null
      ? 'Nueva venta'
      : tableMode.kind === 'order' ? `Pedido · ${tableMode.tableName}` : `Cobro · ${tableMode.tableName}`

  const clientLabel = clientInformation.clientName.trim() !== '' ? clientInformation.clientName.trim() : 'Sin cliente'
  const paymentLabel = shownPayName ?? 'Sin medio de pago'
  const iconColor = getGlobalStyle('--color-icons-black')

  const openCartView = (): void => { setCompactView(view => nextCompactView(view, { type: 'OPEN_CART' })) }
  const backToCatalog = (): void => { setCompactView(view => nextCompactView(view, { type: 'BACK_TO_CATALOG' })) }
  // `true` explícito: abrir es idempotente, un doble toque no vuelve a cerrar el panel de cobro.
  const openCheckout = (): void => { handleOpenAside(true) }

  const compactMenuOptions = (): MenuOption[] => {
    const options: MenuOption[] = []
    const regularSale = tableMode == null
    if (regularSale) {
      options.push({
        icon: 'IconListBullet',
        optionName: `Ventas en espera (${pendingOrdersCount > 99 ? '99+' : pendingOrdersCount})`,
        action: handleOpenPendingOrders,
        disabled: !isPendingOrdersReady || pendingOrdersCount === 0
      })
      options.push({
        icon: 'IconHistory',
        optionName: 'Poner en espera',
        action: handleParkSale,
        disabled: !isPendingOrdersReady || !hasCartLines || isSubmittingSale
      })
      if (onSendToTable !== undefined) {
        options.push({ icon: 'IconChair', optionName: 'Enviar a mesa', action: onSendToTable, disabled: isSubmittingSale })
      }
    }
    if (tableMode?.kind === 'order' && tableMode.onChangeTable !== undefined) {
      options.push({ icon: 'IconChair', optionName: 'Cambiar mesa', action: tableMode.onChangeTable, disabled: tableMode.sending === true })
    }
    if (tableMode != null) {
      options.push({
        icon: 'IconClose',
        optionName: tableMode.kind === 'order' ? 'Salir del pedido de mesa' : 'Cancelar cobro de mesa',
        action: tableMode.onExit,
        disabled: tableMode.sending === true || isSubmittingSale
      })
    }
    options.push({ icon: 'IconUser', optionName: `Cliente: ${clientLabel}`, action: openCheckout, separatorBefore: true })
    if (scanner?.onBarcode !== undefined) options.push({ icon: 'IconBarcodeScan', optionName: 'Escanear código de barras', action: scanner.onBarcode, separatorBefore: true })
    if (scanner?.onQr !== undefined) options.push({ icon: 'IconQrCode', optionName: 'Escanear código QR', action: scanner.onQr, separatorBefore: scanner?.onBarcode === undefined })
    if (scanner?.onPayments !== undefined) options.push({ icon: 'IconNequi', optionName: 'Verificar pago con QR', action: scanner.onPayments })
    options.push({ icon: 'IconGrid', optionName: 'Catálogo en cuadrícula', action: () => { setLayout(LAYOUT_TYPES.COLUMN) }, checked: layout === LAYOUT_TYPES.COLUMN, separatorBefore: true })
    options.push({ icon: 'IconListBullet', optionName: 'Catálogo en lista', action: () => { setLayout(LAYOUT_TYPES.LIST) }, checked: layout === LAYOUT_TYPES.LIST })
    options.push({ icon: 'IconFilterOff', optionName: 'Limpiar filtros', action: handleClearFilters, disabled: totalActiveFilters === 0 })
    if (tableMode?.kind !== 'charge') {
      options.push({
        icon: 'IconDelete',
        optionName: 'Vaciar carrito',
        action: handleRemoveAllProducts,
        disabled: !hasCartLines || isSubmittingSale || tableMode?.sending === true,
        destructive: true,
        separatorBefore: true
      })
    }
    return options
  }

  const renderCompact = (): React.ReactElement => (
    <div className={mobile.shell} data-view={compactView}>
      <header className={mobile.header}>
        {compactView === 'cart'
          ? (
            <button type='button' className={mobile.iconButton} onClick={backToCatalog} aria-label='Volver al catálogo'>
              <Icon icon='IconArrowLeft' size={22} color={iconColor} style={{ cursor: 'inherit' }} />
            </button>
            )
          : variant === 'modal'
            ? (
              <button type='button' className={mobile.iconButton} onClick={handleCloseSales} aria-label='Cerrar punto de venta'>
                <Icon icon='IconClose' size={18} color={iconColor} style={{ cursor: 'inherit' }} />
              </button>
              )
            : <span style={{ width: 8 }} aria-hidden='true' />}
        <div className={mobile.headerTitle}>
          <h2>{compactTitle}</h2>
          {compactView === 'cart' && <small>{cartSummary}</small>}
        </div>
        <button
          ref={menuButtonRef}
          type='button'
          className={mobile.iconButton}
          onClick={toggleMenu}
          aria-label={pendingOrdersCount > 0 ? `Más acciones. ${pendingOrdersCount} ventas en espera` : 'Más acciones'}
          aria-haspopup='menu'
          aria-expanded={menuPosition !== null}
        >
          <Icon icon='IconDotsVertical' size={22} color={iconColor} style={{ cursor: 'inherit' }} />
          {tableMode == null && pendingOrdersCount > 0 && (
            <span className={mobile.badge} aria-hidden='true'>{pendingOrdersCount > 99 ? '99+' : pendingOrdersCount}</span>
          )}
        </button>
      </header>

      <div className={mobile.context}>
        <button type='button' className={mobile.contextButton} onClick={openCheckout} aria-label={`Cliente: ${clientLabel}. Abrir datos del cobro`}>
          <Icon icon='IconUser' size={18} color={iconColor} style={{ cursor: 'inherit' }} />
          <span className={clientLabel === 'Sin cliente' ? mobile.contextMuted : undefined}>{clientLoading ? 'Cargando cliente…' : clientLabel}</span>
        </button>
        <button type='button' className={`${mobile.contextButton} ${mobile.contextPayment}`} onClick={openCheckout} aria-label={`Medio de pago: ${paymentLabel}. Abrir datos del cobro`}>
          <Icon icon='IconWallet' size={18} color={iconColor} style={{ cursor: 'inherit' }} />
          <span className={shownPayName === undefined ? mobile.contextMuted : undefined}>{paymentLabel}</span>
        </button>
      </div>

      {/* VISTA 1: CATÁLOGO. Sigue montada bajo el carrito para conservar scroll, búsqueda y página. */}
      <section
        className={`${mobile.view} ${compactView === 'cart' ? mobile.viewHidden : ''}`}
        aria-label='Catálogo de productos'
        aria-hidden={compactView === 'cart' || undefined}
      >
        <div className={mobile.toolbar}>
          <div className={mobile.search} ref={panelSearchRef}>
            <SearchBar
              ariaKeyShortcuts={keyboardShortcuts ? POS_SHORTCUTS.search : undefined}
              value={searchText}
              handleChange={handleSearchChange}
              handleSubmit={handleSearchSubmit}
              loading={loadingProduct || updatingProducts}
              padding='0'
              placeholder='Buscar por nombre o código'
              enterKeyHint='search'
              inputMode='search'
              onClear={clearSearch}
            />
          </div>
          {scanner?.onBarcode !== undefined && (
            <button type='button' className={mobile.filterButton} onClick={scanner.onBarcode} aria-label='Escanear código de barras'>
              <Icon icon='IconBarcodeScan' size={22} color={iconColor} style={{ cursor: 'inherit' }} />
            </button>
          )}
          <button
            type='button'
            className={mobile.filterButton}
            data-active={totalActiveFilters > 0}
            onClick={openFilters}
            aria-label={filterButtonAriaLabel}
            aria-expanded={showFilter}
          >
            <Icon icon='IconLinesFilter' size={22} color={iconColor} style={{ cursor: 'inherit' }} />
            {totalActiveFilters > 0 && (
              <span className={mobile.badge} aria-hidden='true'>{totalActiveFilters > 99 ? '99+' : totalActiveFilters}</span>
            )}
          </button>
        </div>

        <div className={mobile.categories}>
          <div className={mobile.categoriesTrack}>
            {propsSliderCategory?.loading === true && (propsSliderCategory?.data?.length ?? 0) === 0
              ? <CategoriesSkeleton />
              : <CategoriesProducts {...propsSliderCategory} manageHref={undefined} />}
          </div>
          {/* Administrar categorías: mismo destino que «Ver categorías», como acceso compacto. */}
          {propsSliderCategory?.manageHref != null && propsSliderCategory.manageHref !== '' && (
            <Link className={mobile.filterButton} href={propsSliderCategory.manageHref} aria-label='Ver categorías' title='Ver categorías'>
              <Icon icon='IconCategorie' size={20} color={iconColor} style={{ cursor: 'inherit' }} />
            </Link>
          )}
        </div>

        <div className={mobile.products}>
          <ProductsView {...productsViewProps} touch />
        </div>

        {pagination.totalPages > 1 && (
          <div className={mobile.pagination}>
            <Pagination size='sm' {...paginationProps} />
          </div>
        )}

        <div className={mobile.cartBarDock}>
          <button
            type='button'
            className={mobile.cartBar}
            onClick={openCartView}
            disabled={!hasCartLines}
            aria-label={hasCartLines ? `Ver carrito: ${cartSummary}. ${dueTitle} ${dueAmountLabel}` : 'Carrito vacío. Agrega productos para continuar'}
          >
            <Icon icon='IconShopping' size={22} color='currentColor' style={{ cursor: 'inherit' }} />
            <span className={mobile.cartBarText}>
              <small>{hasCartLines ? `Ver carrito · ${cartUnits > 99 ? '+99' : cartUnits}` : 'Carrito vacío'}</small>
              <strong>{hasCartLines ? dueAmountLabel : 'Agrega productos'}</strong>
            </span>
            {hasCartLines && <Icon icon='IconArrowRight' size={18} color='currentColor' style={{ cursor: 'inherit' }} />}
          </button>
        </div>
      </section>

      {/* VISTA 2: CARRITO Y COBRO. Se monta al abrirla. */}
      {compactView === 'cart' && (
        <section className={mobile.view} aria-label='Carrito de ventas'>
          <div className={mobile.cartLines}>
            <ProductsSales layout='list' {...cartLinesProps} />
          </div>

          <div className={mobile.cartFooter}>
            {tableModeBanner}

            <button
              type='button'
              className={mobile.totalToggle}
              onClick={() => { setTotalExpanded(expanded => !expanded) }}
              aria-expanded={totalExpanded}
              aria-label={`${dueTitle}: ${dueAmountLabel}. ${totalExpanded ? 'Ocultar' : 'Ver'} detalle de la venta`}
            >
              <span className={mobile.totalLabel}>
                {dueTitle}
                <small>{cartSummary}</small>
              </span>
              <strong className={mobile.totalAmount}>{dueAmountLabel}</strong>
              <span className={mobile.chevron} aria-hidden='true'>
                <Icon icon='IconChevronDown' size={18} color={iconColor} style={{ cursor: 'inherit' }} />
              </span>
            </button>

            {totalExpanded && (
              <div className={mobile.totalDetail}>
                {dueBreakdown.length > 0 && (
                  <ul className={mobile.breakdown} aria-label='Desglose del cobro'>
                    {dueBreakdown.map(item => (
                      <li key={item.text}>
                        <Icon icon={item.icon} size={14} style={{ cursor: 'inherit' }} />
                        {item.text}
                      </li>
                    ))}
                  </ul>
                )}
                {due?.rounded === true && (
                  <span className={styles['content__action-note']}>
                    Venta registrada por {formatCheckoutMoney(due.saleTotal)}
                  </span>
                )}
                <SaleOverview
                  overview={saleOverview}
                  lines={cartLines}
                  units={cartUnits}
                  paymentMethod={paymentMethods.find(method => method.id === data?.payId)?.name ?? null}
                  discountType={data?.discountType ?? 'PERCENT'}
                  discountPercent={Number(data?.discountPercent ?? 0)}
                  discountAmount={Number(data?.discountAmount ?? 0)}
                />
              </div>
            )}

            {tableMode?.kind === 'charge' && (
              <>
                <div className={mobile.actionsRow} role='group' aria-label={`Cobro de ${tableMode.tableName}`}>
                  <Button onClick={tableMode.onExit} disabled={isSubmittingSale}>Cancelar cobro</Button>
                </div>
                <div className={mobile.primaryAction}>
                  <Button primary disabled={!hasCartLines || isSubmittingSale} onClick={openCheckout} styles={CENTERED_CONTENT}>
                    Continuar
                  </Button>
                </div>
              </>
            )}

            {tableMode?.kind === 'order' && (
              <div className={mobile.primaryAction}>
                <Button
                  primary
                  disabled={!hasCartLines || tableMode.sending === true}
                  onClick={() => tableMode.onSendOrder?.()}
                  styles={CENTERED_CONTENT}
                >
                  {tableMode.sending === true ? 'Enviando…' : `Enviar a ${tableMode.tableName}`}
                </Button>
              </div>
            )}

            {tableMode == null && (
              <>
                <div className={mobile.actionsRow} role='group' aria-label='Acciones de la venta'>
                  <Button
                    primary={false}
                    disabled={!isPendingOrdersReady || !hasCartLines || isSubmittingSale}
                    onClick={handleParkSale}
                    iconName='IconHistory'
                    iconSize={16}
                    styles={CENTERED_CONTENT}
                  >
                    En espera
                  </Button>
                  {onSendToTable !== undefined && (
                    <Button primary={false} disabled={isSubmittingSale} onClick={onSendToTable} iconName='IconChair' iconSize={16} styles={CENTERED_CONTENT}>
                      Enviar a mesa
                    </Button>
                  )}
                </div>
                <div className={mobile.primaryAction}>
                  <Button
                    primary
                    disabled={!hasCartLines || isSubmittingSale}
                    onClick={openCheckout}
                    iconName={hasCartLines ? 'IconCashRegister' : undefined}
                    iconSize={20}
                    styles={CENTERED_CONTENT}
                  >
                    {hasCartLines ? `Cobrar ${dueAmountLabel}` : 'Agrega productos para cobrar'}
                  </Button>
                </div>
              </>
            )}
          </div>
        </section>
      )}

      <p className={mobile.srOnly} role='status' aria-live='polite'>
        {hasCartLines ? `Carrito: ${cartSummary}. ${dueTitle} ${dueAmountLabel}` : 'Carrito vacío'}
      </p>

      <DropdownMenu
        show={menuPosition !== null}
        position={menuPosition ?? undefined}
        options={menuPosition !== null ? compactMenuOptions() : []}
        onClose={closeMenu}
        ariaLabel='Más acciones de la venta'
        // Sobre el modal del POS (--z-index-high), que supera la capa por defecto del menú.
        zIndex='calc(var(--z-index-high) + 10)'
      />
    </div>
  )

  const content = (
    <>
      {onDismissStockShortfall != null && (
        <StockShortfallAlert
          shortfall={stockShortfall}
          productName={(data?.PRODUCT as Array<{ pId?: string, pName?: string }> | undefined)?.find(line => line?.pId === stockShortfall?.pId)?.pName}
          onAdjust={onAdjustStockShortfall}
          onDismiss={onDismissStockShortfall}
        />
      )}

      {/* =================================================
          ADVANCED FILTER MODAL
      ================================================== */}

      <AwesomeModal
        show={showFilter}
        title='Filtrar productos'
        size={MODAL_SIZES.small}
        header
        footer={false}
        customHeight='auto'
        height='min-content'
        borderRadius={getGlobalStyle('--border-radius-xs')}
        onHide={() => {
          setShowFilter(false)
        }}
        zIndex={getGlobalStyle('--z-index-high')}
      >
        <Query
          fields={fields}
          sort={sort}
          setSort={setSort}
          dataFilter={dataFilter}
          loadingFilter={loadingFilter}
          errorFilter={errorFilter}
          selection={filterSelection}
          onSelectionChange={handleSelectionChange}
          clearTrigger={clearTrigger}
          onApplyFilters={handleApplyFilters}
          onClearFilters={handleClearFilters}
          totalActiveFilters={totalActiveFilters}
        />
      </AwesomeModal>

      {/* =================================================
          MAIN SALES LAYOUT
      ================================================== */}

      <div className={styles.container} ref={containerRef} data-composition={composition}>
        {/* Teléfonos: una vista por vez. Solo se monta la composición vigente. */}
        {compact
          ? renderCompact()
          : (
        /* El layout no espera la configuración guardada: arranca con la distribución por defecto. */
        <ResisesColumns
            key={dividerPositionKey}
            lastMinWidth='440px'
            padding='0'
            height='100%'
            backgroundColor='transparent'

            initialDividerPosition={
              normalizedDividerPosition
            }
            resizeStep={2}
            disabled={dividerPositionLoading}
            className={styles.sales_resizer}
            onResize={handleSalesColumnsResize}
          >

            {/* =============================================
              LEFT COLUMN
              PRODUCT CATALOG
          ============================================== */}

            <section
              className={styles['products-pane']}
              aria-label='Catálogo de productos'
            >

              <CollapsiblePanel
                label='controles del catálogo'
                expanded={catalogControlsExpanded}
                onExpandedChange={setCatalogControlsExpanded}
                className={styles.catalogControlsPanel}
                expandDirection='down'
                handleContent={(
                  <span className={styles.catalogHandle}>
                    <span className={styles.catalogGrip} aria-hidden='true' />
                    {totalActiveFilters > 0 && (
                      <span className={styles.catalogFilterCount} aria-label={`${totalActiveFilters} filtros aplicados`}>
                        {totalActiveFilters}
                      </span>
                    )}
                  </span>
                )}
              >
                <div className={styles.catalogControlsContent}>
                  <div className={styles.header}>
                    {propsSliderCategory?.loading === true && (propsSliderCategory?.data?.length ?? 0) === 0
                      ? <CategoriesSkeleton />
                      : <CategoriesProducts {...propsSliderCategory} />}
                  </div>

                  <div className={styles['header-query']}>
                    <div className={styles['header-query__search']} ref={panelSearchRef}>
                      <SearchBar
                        ariaKeyShortcuts={keyboardShortcuts ? POS_SHORTCUTS.search : undefined}
                        value={searchText}
                        handleChange={handleSearchChange}
                        handleSubmit={handleSearchSubmit}
                        loading={loadingProduct || updatingProducts}
                        padding='0'
                        placeholder='Buscar producto por nombre o código'
                      />
                    </div>

                    <button
                      type='button'
                      className={`
                        ${styles['header-query__action']}
                        ${showFilter ? styles['header-query__action--active'] : ''}
                      `}
                      onClick={openFilters}
                      data-test-id='filter-advanced'
                      aria-label={filterButtonAriaLabel}
                      aria-expanded={showFilter}
                    >
                      <span className={styles.buttonLabel}>
                        <Text color='primary'>
                          Filtros
                          {totalActiveFilters > 0 ? ` (${totalActiveFilters})` : ''}
                        </Text>
                      </span>

                      <Icon
                        size={24}
                        icon='IconLinesFilter'
                        color={getGlobalStyle('--color-icons-primary')}
                      />

                      {/* Solo visible en modo compacto (círculo); aria-hidden porque el conteo va en aria-label. */}
                      {totalActiveFilters > 0 && (
                        <span className={styles.filterBadge} aria-hidden='true'>
                          {totalActiveFilters > 99 ? '99+' : totalActiveFilters}
                        </span>
                      )}
                    </button>

                    <button
                      type='button'
                      className={styles['header-query__action--clear']}
                      data-test-id='clear-filters'
                      disabled={totalActiveFilters === 0}
                      onClick={handleClearFilters}
                    >
                      <span className={styles.buttonLabel}>
                        <Text color='gray-dark' align='center'>
                          Limpiar
                        </Text>
                      </span>
                      <span className={styles.compactIcon} aria-hidden='true'>
                        <Icon size={16} icon='IconClose' color='currentColor' />
                      </span>
                    </button>

                    <div className={styles['header-query__layout']}>
                      <LayoutSwitcher
                        appearance='segmented'
                        layout={layout}
                        setLayout={next => { setLayout(next as LAYOUT_TYPES) }}
                        disabled={false}
                        ariaLabel='Seleccionar tipo de visualización'
                        size='sm'
                      />
                    </div>
                  </div>
                </div>
              </CollapsiblePanel>

              {/* ROW 3: PRODUCTS */}

              <div className={styles['products-view']}>
                <ProductsView {...productsViewProps} />
              </div>

              {/* ROW 4: PAGINATION (solo con más de una página) */}

              {pagination.totalPages > 1 && (
              <div className={styles['products-pagination']}>
                <Pagination size='md' {...paginationProps} />
              </div>
              )}

            </section>

            {/* =============================================
              RIGHT COLUMN
              SALES CART
          ============================================== */}

            <section
              className={styles['cart-pane']}
              aria-label='Carrito de ventas'
            >

              {/* ROWS 1 + 2: CLIENTE/TOTAL + BARRA DEL CARRITO
                  Mismas alturas que categorías + búsqueda del catálogo: las dos asas y el
                  inicio de ambas listas quedan en la misma línea. */}

              <CollapsiblePanel
                label='encabezado del carrito'
                className={styles.cartControlsPanel}
                expandDirection='down'
                storageKey={salePanelStorageKey ? `${salePanelStorageKey}:header` : undefined}
              >
                <div className={styles.cartControlsContent}>
                  <div className={styles['cart-header-info']}>
                    <HeaderInfo
                      client={clientInformation}
                      handleOpenAside={handleOpenAside}
                      totalProductPrice={dueAmountLabel}
                      totalLabel={due !== null ? 'A cobrar' : 'Total'}
                      totalDetail={dueBreakdown.map(item => item.text).join(' · ')}
                      clientLoading={clientLoading}
                      paymentLoading={paymentMethodsLoading && shownPayName === undefined && Boolean(data?.payId)}
                      discountPercent={data.discountPercent ?? 0}
                      discountAmount={data?.discountAmount ?? 0}
                      payId={shownPayName ?? 'Sin seleccionar'}
                    />
                  </div>

                  <div className={styles.cartTools}>
                    <p className={styles.cartToolsTitle}>
                      <strong>Carrito</strong>
                      <span>{cartSummary}</span>
                    </p>
                    <LayoutSwitcher
                      appearance='segmented'
                      layout={cartLayout}
                      setLayout={(next) => { setCartLayout(next === LAYOUT_TYPES.LIST ? LAYOUT_TYPES.LIST : LAYOUT_TYPES.COLUMN) }}
                      ariaLabel='Vista del carrito: cuadrícula o lista'
                      size='sm'
                      showLabels={false}
                    />
                  </div>
                </div>
              </CollapsiblePanel>

              {/* ROW 3: CART PRODUCTS */}

              <div
                className={`${styles.content__scrolling} ${cartLayout === LAYOUT_TYPES.LIST ? styles['content__scrolling--list'] : ''}`}
                style={{
                  display: data?.PRODUCT?.length > 0
                    ? 'grid'
                    : 'block'
                }}
              >
                <ProductsSales layout={cartLayout === LAYOUT_TYPES.LIST ? 'list' : 'grid'} {...cartLinesProps} />

                <button
                  type='button'
                  className={`${styles.content__categorie__aside} ${styles.asideHandle}`}
                  onClick={handleOpenAside}
                  aria-label='Abrir panel lateral'
                >
                  <span />
                </button>

              </div>

              {/* ROW 4: TOTAL + SALE ACTIONS */}

              <div className={`${styles.content__action} ${tableMode == null ? styles.saleFooter : ''}`}>
                {tableModeBanner}

                <div className={styles['content__action-summary']}>

                  <div className={styles.content__counter}>
                    <span className={styles.counter}>
                      {data?.counter > 99
                        ? '+99'
                        : data?.counter ?? 0}
                    </span>

                    <Icon
                      size={20}
                      icon='IconInformationProduct'
                      height={20}
                      width={20}
                      color={getGlobalStyle(
                        '--color-icons-primary'
                      )}
                    />
                  </div>

                  <div className={styles['content__action-total']}>
                    <span className={styles['content__action-label']}>
                      {dueTitle}
                    </span>

                    <Text
                      align='left'
                      size='2xl'
                      color='gray-dark'
                      lineHeight='2xl'
                      styles={{
                        margin: 0
                      }}
                    >
                      {dueAmountLabel}
                    </Text>
                    {dueBreakdown.length > 0 && (
                      <ul className={styles['content__action-breakdown']} aria-label='Desglose del cobro'>
                        {dueBreakdown.map(item => (
                          <li key={item.text}>
                            <span className={styles['content__action-icon']} aria-hidden='true'>
                              <Icon icon={item.icon} size={13} style={{ cursor: 'inherit' }} />
                            </span>
                            {item.text}
                          </li>
                        ))}
                      </ul>
                    )}
                    {due?.rounded === true && (
                      <span className={styles['content__action-note']}>
                        <span className={styles['content__action-icon']} aria-hidden='true'>
                          <Icon icon='IconInvoice' size={13} style={{ cursor: 'inherit' }} />
                        </span>
                        Venta registrada por {formatCheckoutMoney(due.saleTotal)}
                      </span>
                    )}
                  </div>

                </div>

                {tableMode?.kind === 'charge' && (
                  <div className={styles['content__action-buttons']} role='group' aria-label={`Cobro de ${tableMode.tableName}`}>
                    <div className={styles['content__action-button']}>
                      <Button onClick={tableMode.onExit} disabled={isSubmittingSale}>
                        Cancelar cobro
                      </Button>
                    </div>
                    <div className={styles['content__action-button']}>
                      <Button primary disabled={(data?.PRODUCT?.length ?? 0) === 0 || isSubmittingSale} onClick={handleOpenAside}>
                        Continuar
                      </Button>
                    </div>
                  </div>
                )}
                {tableMode?.kind === 'charge'
                  ? null
                  : tableMode?.kind === 'order'
                    ? (
                    <div className={styles['content__action-buttons']} role='group' aria-label={`Acciones del pedido de ${tableMode.tableName}`}>
                      <div className={styles['content__action-button']}>
                        <Button onClick={handleRemoveAllProducts} disabled={tableMode.sending === true}>
                          Vaciar
                        </Button>
                      </div>
                      <div className={`${styles['content__action-button']} ${styles.tableModeSend}`}>
                        <Button
                          primary
                          disabled={(data?.PRODUCT?.length ?? 0) === 0 || tableMode.sending === true}
                          onClick={() => tableMode.onSendOrder?.()}
                        >
                          {tableMode.sending === true ? 'Enviando…' : `Enviar a ${tableMode.tableName}`}
                        </Button>
                      </div>
                    </div>
                      )
                    : (
                <div className={styles.saleActions} role='group' aria-label='Acciones de la venta'>
                  <CollapsiblePanel label='acciones secundarias de la venta' className={styles.saleDetailsPanel} storageKey={salePanelStorageKey}>
                    <div className={styles.saleDetails}>
                      <SaleOverview
                        overview={saleOverview}
                        lines={data?.PRODUCT?.length ?? 0}
                        units={Number(data?.counter ?? 0)}
                        paymentMethod={paymentMethods.find(method => method.id === data?.payId)?.name ?? null}
                        discountType={data?.discountType ?? 'PERCENT'}
                        discountPercent={Number(data?.discountPercent ?? 0)}
                        discountAmount={Number(data?.discountAmount ?? 0)}
                      />
                      {/* Secondary actions on one aligned row; the primary action below, full width. */}
                      <div className={styles.saleActionsRow}>
                        <div className={`${styles['content__action-button']} ${styles.saleActionIcon}`}>
                          <Button
                            primary={false}
                            disabled={!data?.PRODUCT?.length || isSubmittingSale}
                            onClick={handleRemoveAllProducts}
                            title='Vaciar carrito'
                            iconName='IconDelete'
                            iconSize={18}
                            styles={CENTERED_CONTENT}
                          >
                            {null}
                          </Button>
                        </div>
                        <div className={styles['content__action-button']}>
                          <Button
                            primary={false}
                            disabled={!isPendingOrdersReady || !data?.PRODUCT?.length || isSubmittingSale}
                            title='Guarda esta venta para retomarla después'
                            iconName='IconHistory'
                            iconSize={16}
                            styles={CENTERED_CONTENT}
                            onClick={handleParkSale}
                          >
                            Poner en espera
                          </Button>
                        </div>
                        <div className={styles['content__action-button']}>
                          <Button
                            primary={false}
                            disabled={!isPendingOrdersReady || pendingOrdersCount === 0}
                            onClick={handleOpenPendingOrders}
                            title='Ver las ventas en espera'
                            iconName='IconListBullet'
                            iconSize={16}
                            styles={CENTERED_CONTENT}
                          >
                            <span className={styles.saleActionLabel}>
                              En espera
                              <span className={`${styles.saleActionCount} ${pendingOrdersCount > 0 ? styles.saleActionCountActive : ''}`} aria-label={`${pendingOrdersCount} ventas en espera`}>
                                {pendingOrdersCount > 99 ? '99+' : pendingOrdersCount}
                              </span>
                            </span>
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CollapsiblePanel>
                  <div className={`${styles['content__action-button']} ${styles.saleActionPrimary} ${onSendToTable !== undefined ? styles.saleActionPrimaryWithTable : ''}`}>
                    {onSendToTable !== undefined && (
                      <Button
                        primary={false}
                        disabled={isSubmittingSale}
                        onClick={onSendToTable}
                        title='Enviar estos productos a la cuenta de una mesa'
                        iconName='IconChair'
                        iconSize={18}
                        styles={CENTERED_CONTENT}
                      >
                        Enviar a mesa
                      </Button>
                    )}
                    <Button
                      primary
                      disabled={!data?.PRODUCT?.length || isSubmittingSale}
                      onClick={handleOpenAside}
                      title={!data?.PRODUCT?.length ? 'Agrega productos para cobrar' : keyboardShortcuts ? `Cobrar (${POS_SHORTCUTS.checkout})` : 'Cobrar'}
                      iconName={data?.PRODUCT?.length ? 'IconCashRegister' : undefined}
                      iconSize={20}
                      styles={CENTERED_CONTENT}
                    >
                      {!data?.PRODUCT?.length ? 'Agrega productos para cobrar' : 'Cobrar'}
                    </Button>
                  </div>
                </div>
                      )}

              </div>

            </section>

          </ResisesColumns>
            )}
      </div>

      {/* =================================================
          ASIDE SALES / PAYMENT
      ================================================== */}

      <AsideSales
        layout={checkoutLayout}
        onLayoutChange={setCheckoutLayout}
        values={checkoutValues}
        paymentMethods={paymentMethods}
        paymentKind={paymentKind}
        deliverySection={deliverySection}
        cashSection={cashSection}
        cashSectionSummary={cashSectionSummary}
        cashSectionRequired={cashSectionRequired}
        deliverySectionSummary={deliverySectionSummary}
        deliverySectionRequired={deliverySectionRequired}
        paymentSplitSection={paymentSplitSection}
        paymentConfirmationSection={paymentConfirmationSection}
        paymentSettingsSection={paymentSettingsSection}
        customerSection={customerSection}
        recoverySection={recoverySection}
        submittingLabel={submittingLabel}
        financialNoticeSection={financialNoticeSection}
        checkoutBlocker={checkoutBlocker}
        cashCheckout={cashCheckout}
        cashRounding={cashRounding}
        accountingSummary={accountingSummary}
        requiredAction={requiredAction}
        onReturnToCart={onReturnToCart}
        onCashReceivedChange={onCashReceivedChange}
        authorizationReference={authorizationReference}
        handleChange={handleChange as any}
        errors={errors}
        dispatch={dispatch}
        handleSave={handleSave}
        client={clientInformation}
        disabled={!data?.PRODUCT?.length}
        isSubmittingSale={isSubmittingSale}
        totalProductPrice={String(totalProductPrice)}
        discountableSubtotal={discountableSubtotal}
        discountType={data?.discountType ?? 'PERCENT'}
        discountPercent={data.discountPercent ?? 0}
        discountAmount={data?.discountAmount ?? 0}
        storeTables={normalizedStoreTables as any}
        overline
        payId={data?.payId}
        handleOpenAside={handleOpenAside}
        dataClientes={dataClientes}
        loadingClients={loadingClients}
        paymentMethodsLoading={paymentMethodsLoading}
        openAside={openAside}
      />

      {/* =================================================
          PENDING ORDERS MANAGER
      ================================================== */}

      <CommitmentsLocator
        show={locating != null}
        onHide={handleHideCommitments}
        productName={locating?.pName}
        locator={commitmentsLocator?.locator ?? null}
        loading={commitmentsLocator?.loading}
        error={commitmentsLocator?.error}
        onRetry={commitmentsLocator?.onRetry}
        onReleaseAnomalies={commitmentsLocator?.onReleaseAnomalies}
        tableHref={tableHref}
        onOpenPending={orderId => {
          handleHideCommitments()
          setPendingOrderTarget(orderId)
          setShowPendingOrders(true)
        }}
      />

      <PendingOrdersManager
        show={showPendingOrders}
        initialOrderId={pendingOrderTarget}
        onHide={() => {
          setShowPendingOrders(false)
        }}
        orders={pendingOrders}
        pendingOrdersCount={pendingOrdersCount}
        totalStoredOrdersCount={totalStoredOrdersCount}
        hasCurrentCart={Boolean(data?.PRODUCT?.length)}
        canPersistPendingOrders={canPersistPendingOrders}
        canClearPendingOrders={canClearPendingOrders}
        realtimeStatus={pendingOrdersRealtime}
        loading={pendingOrdersLoading}
        stockByProduct={stockByProduct}
        onResumePendingOrder={handleResumePending}
        onRemovePendingOrder={handleRemovePendingOrder}
        onUpdatePendingOrder={handleUpdatePendingOrder}
        onUpdatePendingStatus={handleUpdatePendingStatus}
        onClearPendingOrders={handleClearPendingOrders}
        onPersistPendingOrder={handlePersistPendingOrder}
        searchPendingOrders={searchPendingOrders}
      />

    </>
  )

  if (variant === 'embedded') {
    return (
      <section className={styles.embedded} aria-label='Punto de venta'>
        {content}
      </section>
    )
  }

  return (
    <AwesomeModal
      title='Crea una venta'
      titleIcon={<Icon size={22} icon='IconSales' color={getGlobalStyle('--color-icons-primary')} />}
      show={show}
      useScroll
      size={MODAL_SIZES.large}
      // En teléfonos el POS trae su propio encabezado compacto y ocupa toda la pantalla visible.
      header={!compact}
      fullscreen={compact}
      customHeight={compact ? '100%' : undefined}
      headerContent={collapsedHeaderTools}
      headerSplit={headerDividerPosition.__0}
      footer={false}
      height='100vh'
      borderRadius='0'
      onHide={handleCloseSales}
      zIndex={getGlobalStyle('--z-index-high')}
    >
      {content}
    </AwesomeModal>
  )
}
