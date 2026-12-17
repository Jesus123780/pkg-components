'use client'

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react'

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
import type { CheckoutAccounting, CheckoutAction } from './checkout-accounting'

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
export type { CashRoundingView } from './CashRoundingNotice'
// El modal de cobro también ofrece el redondeo: un cambio de total allí (p. ej. propina) anula el consentimiento.
export { CashRoundingNotice } from './CashRoundingNotice'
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

interface Client {
  clientName: string
  ccClient: string
  ClientAddress: string
  clientNumber: string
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
    cliId: string
    change: string
    valueDelivery: string
    tableId: string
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
  paymentConfirmationSection?: React.ReactNode
  paymentSettingsSection?: React.ReactNode
  recoverySection?: React.ReactNode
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

  handleFreeProducts?: (
    product: ProductFood
  ) => void

  handleSave?: () => void

  handleChangeFilter?: (
    value: string,
    event?: React.ChangeEvent<HTMLSelectElement>
  ) => void

  handleOpenAside?: () => void

  handleComment?: (
    product: ProductFood
  ) => void

  onClick?: (
    product: MiniCardProductProps
  ) => void

  numberFormat?: (
    value: string | number
  ) => number

  sendNotification?: (
    props: any
  ) => void

  setActiveFilter?: (
    props: any
  ) => void

  activeFilter?: (
    props: any
  ) => void

  setShow?: React.Dispatch<
  React.SetStateAction<boolean>
  >

  dataFilter?: any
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
  paymentConfirmationSection,
  paymentSettingsSection,
  recoverySection,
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

  dataFilter,
  onOpenFilters,

  client = {
    clientName: '',
    ccClient: '',
    ClientAddress: '',
    clientNumber: ''
  },

  dispatch = () => { },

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
  tableHref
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

  const [layout, setLayout] = useState<LAYOUT_TYPES>(
    LAYOUT_TYPES.COLUMN
  )

  // Resumen que titula la barra del carrito: líneas y, si difieren, unidades.
  const cartLines = Array.isArray(data?.PRODUCT) ? data.PRODUCT.length : 0
  const cartUnits = Number(data?.counter ?? 0)
  const cartSummary = cartLines === 0
    ? 'Vacío'
    : `${cartLines} ${cartLines === 1 ? 'producto' : 'productos'}${cartUnits > cartLines ? ` · ${cartUnits} unidades` : ''}`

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

  const [showPendingOrders, setShowPendingOrders] = useState(false)
  const [pendingOrderTarget, setPendingOrderTarget] = useState<string | null>(null)
  useEffect(() => {
    if (!show || !requestedPendingOrderId) return
    setPendingOrderTarget(requestedPendingOrderId)
    setShowPendingOrders(true)
  }, [show, requestedPendingOrderId])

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

  const clientInformation = useMemo(
    () => ({
      ...client,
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
        size={MODAL_SIZES.small}
        header
        footer={false}
        customHeight='60vh'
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

      <div className={styles.container}>
        {/* El layout no espera la configuración guardada: arranca con la distribución por defecto. */}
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
                        loading={loadingProduct}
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
                        layout={layout}
                        setLayout={setLayout}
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
                <ProductsView
                  keyboardLocked={openAside || isSubmittingSale}
                  loading={loadingProduct}
                  layout={layout}
                  productsFood={productsFood}
                  dispatch={dispatch}
                  handleDecrement={handleDecrement}
                  handleAddProduct={handleAddProduct}
                  handleComment={handleComment}
                  sendNotification={sendNotification}
                  handleRedirectCreateProduct={handleRedirectCreateProduct}
                  canEditProduct={canEditProduct}
                  onShowCommitments={onLocateCommitments != null ? handleShowCommitments : undefined}
                />
              </div>

              {/* ROW 4: PAGINATION (solo con más de una página) */}

              {pagination.totalPages > 1 && (
              <div className={styles['products-pagination']}>
                <Pagination
                  size='md'
                  currentPage={pagination.currentPage}
                  handleNextPage={handleNextPage}
                  handleOnClick={handlePageChange}
                  handlePrevPage={handlePreviousPage}
                  isVisableButtonLeft={
                    pagination.currentPage > 1
                  }
                  isVisableButtonRight={
                    pagination.currentPage < pagination.totalPages
                  }
                  isVisableButtons={
                    pagination.totalPages > 1
                  }
                  items={paginationItems}
                />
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
                      totalProductPrice={String(totalProductPrice)}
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
                <ProductsSales
                  layout={cartLayout === LAYOUT_TYPES.LIST ? 'list' : 'grid'}
                  catalog={productsFood}
                  onClick={onClick}
                  isLoading={isLoading}
                  data={data}
                  dispatch={dispatch}
                  handleComment={handleComment}
                  handleDecrement={handleDecrement}
                  handleFreeProducts={handleFreeProducts}
                  numberFormat={numberFormat}
                  handleAddProduct={handleAddProduct}
                  highlightedPid={highlightedPid}
                />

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
                {tableMode != null && (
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
                )}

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
                      {deliverySection ? 'Neto de mercancía' : 'Total de la venta'}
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
                      {totalProductPrice}
                    </Text>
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
                            onClick={() => {
                              handleSavePendingOrder({
                                name: client?.clientName,
                                document: client?.ccClient,
                                phone: client?.clientNumber,
                                address: client?.ClientAddress
                              })
                            }}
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
      </div>

      {/* =================================================
          ASIDE SALES / PAYMENT
      ================================================== */}

      <AsideSales
        values={values}
        paymentMethods={paymentMethods}
        paymentKind={paymentKind}
        deliverySection={deliverySection}
        cashSection={cashSection}
        cashSectionSummary={cashSectionSummary}
        cashSectionRequired={cashSectionRequired}
        deliverySectionSummary={deliverySectionSummary}
        deliverySectionRequired={deliverySectionRequired}
        paymentConfirmationSection={paymentConfirmationSection}
        paymentSettingsSection={paymentSettingsSection}
        recoverySection={recoverySection}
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
        client={client}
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
        onResumePendingOrder={handleResumePendingOrder}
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
      header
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
