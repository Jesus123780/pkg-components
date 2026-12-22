'use client'

import React, {
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react'

import {
  EmptyData
} from '../../../../molecules'

import {
  Button,
  CopyToClipboard,
  Icon,
  Image,
  Row,
  Text
} from '../../../../atoms'

import {
  Section,
  Table,
  TableCell,
  VirtualizedList
} from '../../../../organisms'

import { MiniCardProduct } from '../../../../organisms/MiniCardProduct'

import type { ProductFood } from '../../types'
import { LAYOUT_TYPES } from '../../constants'
import { isCoveredByOtherDialog } from '../../pos-shortcuts'

import styles from './styles.module.css'
import { QuantityButtonFloat } from '../../../../molecules/QuantityButtonFloat'
import { ProductsSkeleton } from './ProductsSkeleton'
import { getGlobalStyle, numberFormat } from '../../../../../utils'

/** Altura de una tarjeta del catálogo: la misma que reserva VirtualizedList por fila. */
const PRODUCT_CARD_HEIGHT = 270
const PRODUCT_CARD_ROW_GAP = 20
/** Tarjeta táctil: más baja (dos filas completas a la vista en 320 × 568) y pegada a su columna. */
const TOUCH_CARD_HEIGHT = 224
const TOUCH_CARD_ROW_GAP = 10
const TOUCH_MIN_COLUMN_WIDTH = 140

type SendNotificationFn = (params: {
  description: string
  title: string
  backgroundColor: string
}) => void

export interface ProductsViewProps {
  layout: LAYOUT_TYPES
  productsFood: ProductFood[]
  dispatch: React.Dispatch<any>
  handleDecrement: (
    product: ProductFood
  ) => void
  handleAddProduct: (
    product: ProductFood
  ) => void
  sendNotification: SendNotificationFn
  handleComment: (
    ProductFood: ProductFood
  ) => void
  handleRedirectCreateProduct: (
  ) => void
  /** Permiso para ver/editar el producto desde la tarjeta del catálogo. */
  canEditProduct?: boolean
  /** "N en pedidos" abre el localizador de unidades comprometidas. */
  onShowCommitments?: (pId: string, pName: string) => void
  /** Bloquea el teclado y limpia la selección (p. ej. con el aside de cobro abierto). */
  keyboardLocked?: boolean
  /** Petición del catálogo en curso: muestra tarjetas de carga en lugar del estado vacío o la página anterior. */
  loading?: boolean
  /**
   * Composición táctil (teléfonos): tarjetas al ancho de su columna y más bajas. Por defecto false:
   * escritorio y tablet conservan la tarjeta de siempre.
   */
  touch?: boolean
}

/**
 * Columna de acciones de la vista de lista: cantidad (100) + 2 acciones de 38 + 2 separaciones de 6
 * + 12 de relleno a cada lado. Es fija para que los controles nunca queden cortados.
 */
const ACTIONS_COLUMN_WIDTH = 212
/** Ancho del panel desde el que caben las cinco columnas; por debajo se oculta «Creado». */
const TABLE_FULL_WIDTH = 760
/** Por debajo de este ancho también se oculta «Stock» (quedan Producto, Precio y Acciones). */
const TABLE_STOCK_WIDTH = 580

export const ProductsView: React.FC<
ProductsViewProps
> = ({
  layout,
  productsFood,
  dispatch,
  handleDecrement,
  handleAddProduct,
  sendNotification,
  handleComment,
  handleRedirectCreateProduct,
  canEditProduct = false,
  onShowCommitments,
  keyboardLocked = false,
  loading = false,
  touch = false
}) => {
  /**
     * Índice del único producto seleccionado.
     *
     * IMPORTANTE:
     * La selección visual NO depende de pId.
     * Esto garantiza que únicamente un producto
     * pueda tener focus/selection al mismo tiempo.
     */
  const [
    selectedProductIndex,
    setSelectedProductIndex
  ] = useState<number | null>(null)

  /**
     * Selección efectiva: solo cuenta si el producto está en el carrito.
     * Un clic que no llega a agregar (p. ej. sin stock) no deja la tarjeta seleccionada.
     */
  const activeProductIndex =
      selectedProductIndex !== null &&
      Boolean(productsFood[selectedProductIndex]?.existsInSale)
        ? selectedProductIndex
        : null

  const productsViewRef =
      useRef<HTMLDivElement>(null)

  /**
     * Vista de lista: la tabla se adapta al ancho del panel. La columna de acciones
     * nunca se recorta; con poco ancho se ocultan primero «Creado» y luego «Stock».
     * 0 = aún sin medir (se muestran todas las columnas).
     */
  const tableWrapperRef =
      useRef<HTMLDivElement>(null)
  const [tableWidth, setTableWidth] =
      useState(0)

  useEffect(() => {
    const node = tableWrapperRef.current
    if (node === null) return
    const measure = (): void => { setTableWidth(node.clientWidth) }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    return () => { observer.disconnect() }
  }, [layout, loading])

  const showCreatedColumn = tableWidth === 0 || tableWidth >= TABLE_FULL_WIDTH
  const showStockColumn = tableWidth === 0 || tableWidth >= TABLE_STOCK_WIDTH

  const tableTitles = useMemo(() => [
    { justify: 'flex-start' as const, name: 'Producto', key: 'pName', width: '1.8fr', minWidth: 180, arrow: true },
    { justify: 'flex-end' as const, name: 'Precio', key: 'ProPrice', width: '1fr', minWidth: 88, arrow: true },
    ...(showStockColumn
      ? [{ justify: 'center' as const, name: 'Stock', key: 'stock', width: '0.8fr', arrow: true }]
      : []),
    ...(showCreatedColumn
      ? [{ justify: 'flex-start' as const, name: 'Creado', key: 'createdAt', width: '1.2fr', dataType: 'datetime' as const, displayFormat: 'dateTimeMinutes' as const, arrow: true }]
      : []),
    // Ancho fijo y sin redimensionar: cantidad, quitar y comentario siempre completos.
    { justify: 'center' as const, name: 'Acciones', key: 'actions', width: `${ACTIONS_COLUMN_WIDTH}px`, minWidth: ACTIONS_COLUMN_WIDTH, maxWidth: ACTIONS_COLUMN_WIDTH, resizable: false }
  ], [showCreatedColumn, showStockColumn])

  /**
     * Valida estrictamente que un índice pertenezca
     * al array actual.
     */
  const isValidProductIndex = (
    index: number | null | undefined
  ): index is number => {
    return (
      typeof index === 'number' &&
        Number.isInteger(index) &&
        index >= 0 &&
        index < productsFood.length
    )
  }

  /**
     * Devuelve un índice válido únicamente cuando
     * existe una posición real dentro del listado.
     *
     * NO se utiliza pId como fallback porque varios
     * productos pueden compartirlo.
     */
  const resolveProductIndex = (
    product: ProductFood,
    productIndex?: number
  ): number => {
    /**
       * La fuente principal y segura es el índice
       * enviado directamente por el render.
       */
    if (
      isValidProductIndex(
        productIndex
      )
    ) {
      return productIndex
    }

    /**
       * Fallback solamente por referencia de objeto.
       *
       * No usamos pId para evitar seleccionar
       * múltiples productos simultáneamente.
       */
    return productsFood.findIndex(
      (item) => item === product
    )
  }

  /**
     * Determina EXCLUSIVAMENTE si el producto
     * ocupa el índice actualmente seleccionado.
     */
  const isSelectedProduct = (
    product: ProductFood,
    productIndex?: number
  ) => {
    /**
       * Sin selección activa.
       */
    if (
      activeProductIndex === null
    ) {
      return false
    }

    /**
       * Índice inválido = nunca seleccionado.
       */
    const index =
        resolveProductIndex(
          product,
          productIndex
        )

    if (
      !isValidProductIndex(index)
    ) {
      return false
    }

    /**
       * ÚNICA condición que permite mostrar
       * el estado seleccionado.
       *
       * Esto garantiza que solamente un índice
       * pueda retornar true.
       */
    return (
      index ===
        activeProductIndex
    )
  }

  /**
     * Selecciona un único producto.
     */
  const handleSelectProduct = (
    product: ProductFood,
    productIndex?: number
  ) => {
    const index =
        resolveProductIndex(
          product,
          productIndex
        )

    /**
       * Nunca permitimos seleccionar un índice
       * que no exista dentro del listado.
       */
    if (
      !isValidProductIndex(index)
    ) {
      return
    }

    /**
       * Sobrescribe completamente la selección
       * anterior. Nunca acumulamos selecciones.
       */
    setSelectedProductIndex(index)

    window.requestAnimationFrame(() => {
      productsViewRef.current?.focus({
        preventScroll: true
      })
    })
  }

  /**
     * Agrega un producto al carrito.
     */
  const handleProductClick = (
    product: ProductFood,
    productIndex?: number
  ) => {
    handleSelectProduct(
      product,
      productIndex
    )

    dispatch({
      type: 'ADD_TO_CART',
      payload: product
    })
  }

  /**
     * Incrementa la cantidad.
     */
  const handleIncrement = (
    product: ProductFood,
    productIndex?: number
  ) => {
    handleSelectProduct(
      product,
      productIndex
    )

    return handleAddProduct(
      product
    )
  }

  /**
     * Decrementa la cantidad.
     */
  const handleProductDecrement = (
    product: ProductFood,
    productIndex?: number
  ) => {
    handleSelectProduct(
      product,
      productIndex
    )

    return handleDecrement(
      product
    )
  }

  /**
     * Navegación Enter / Space.
     */
  const handleProductKeyDown = (
    event: React.KeyboardEvent,
    product: ProductFood,
    productIndex?: number
  ) => {
    if (
      event.key === 'Enter' ||
        event.key === ' '
    ) {
      event.preventDefault()

      handleProductClick(
        product,
        productIndex
      )
    }
  }

  /**
     * Si cambia el listado y el índice seleccionado
     * deja de existir, limpiamos la selección.
     */
  useEffect(() => {
    if (
      selectedProductIndex === null
    ) {
      return
    }

    if (
      !isValidProductIndex(
        selectedProductIndex
      )
    ) {
      setSelectedProductIndex(null)
    }
  }, [
    productsFood.length,
    selectedProductIndex
  ])

  /**
     * Con el aside abierto no debe quedar producto seleccionado ni foco en la lista.
     */
  useEffect(() => {
    if (!keyboardLocked) return
    setSelectedProductIndex(null)
    const active = document.activeElement
    if (active instanceof HTMLElement && productsViewRef.current?.contains(active)) active.blur()
  }, [keyboardLocked])

  /**
     * Navegación global de cantidades.
     */
  useEffect(() => {
    const handleKeyboardQuantity = (
      event: KeyboardEvent
    ) => {
      if (keyboardLocked || event.defaultPrevented) return
      // Con un diálogo encima, las flechas son suyas: no cambian cantidades por detrás.
      if (productsViewRef.current !== null && isCoveredByOtherDialog(productsViewRef.current)) return
      /**
         * No existe producto seleccionado.
         */
      if (
        activeProductIndex === null
      ) {
        return
      }

      /**
         * Validación defensiva del índice.
         */
      if (
        !isValidProductIndex(
          activeProductIndex
        )
      ) {
        return
      }

      /**
         * Ignorar combinaciones especiales.
         */
      if (
        event.metaKey ||
          event.ctrlKey ||
          event.altKey ||
          event.shiftKey
      ) {
        return
      }

      /**
         * Ignorar campos editables.
         */
      const target =
          event.target as HTMLElement | null

      const isInput =
          target instanceof HTMLInputElement

      const isTextArea =
          target instanceof HTMLTextAreaElement

      const isSelect =
          target instanceof HTMLSelectElement

      const isContentEditable =
          target?.isContentEditable === true

      if (
        isInput ||
          isTextArea ||
          isSelect ||
          isContentEditable
      ) {
        return
      }

      if (
        event.key !== 'ArrowUp' &&
          event.key !== 'ArrowDown'
      ) {
        return
      }

      const selectedProduct =
          productsFood[
            activeProductIndex
          ]

      if (!selectedProduct) {
        return
      }

      event.preventDefault()
      event.stopPropagation()

      if (
        event.key === 'ArrowUp'
      ) {
        handleAddProduct(
          selectedProduct
        )

        return
      }

      handleDecrement(
        selectedProduct
      )
    }

    document.addEventListener(
      'keydown',
      handleKeyboardQuantity
    )

    return () => {
      document.removeEventListener(
        'keydown',
        handleKeyboardQuantity
      )
    }
  }, [
    keyboardLocked,
    activeProductIndex,
    productsFood,
    handleAddProduct,
    handleDecrement
  ])

  /**
     * Render de tarjeta.
     *
     * El segundo parámetro es CRÍTICO:
     * debe ser el índice real dentro de productsFood.
     */
  const renderProductCard = (
    product: ProductFood,
    productIndex?: number
  ) => {
    /**
       * Validamos el índice antes de utilizarlo.
       */
    const validIndex =
        isValidProductIndex(
          productIndex
        )
          ? productIndex
          : null

    const tag = {
      tag:
          product?.getOneTags?.nameTag
    }

    const isExistInSale =
        Boolean(
          product?.existsInSale
        )

    const manageStock =
        Boolean(
          product?.manageStock
        )

    const productPrice =
        product.ProPrice

    /**
       * El estado seleccionado depende
       * únicamente del índice.
       */
    const isSelected =
        validIndex !== null &&
        activeProductIndex !== null &&
        validIndex ===
        activeProductIndex

    return (
        <div
          className={
            styles.product__cardWrapper
          }
          data-selected={
            isSelected
          }
          aria-selected={
            isSelected
          }
          onClick={() => {
            handleSelectProduct(
              product,
              validIndex ?? undefined
            )
          }}
        >
          <MiniCardProduct
            {...product}
            height={touch ? TOUCH_CARD_HEIGHT : PRODUCT_CARD_HEIGHT}
            fluid={touch}

            openQuantity={
              isExistInSale
            }

            withQuantity

            style={
              manageStock
                ? {
                    quantity_container: {
                      top: 35
                    }
                  }
                : {}
            }

            highlighted={isSelected}

            ProDescription={
              product.ProDescription
            }

            ProDescuento={
              product.ProDescuento
            }

            discount={
              // Sin precio anterior no se tacha «$ 0,00».
              Number(product.ProDescuento) > 0 ? numberFormat(product.ProDescuento) ?? 0 : 0
            }

            ProImage={
              product.ProImage
            }

            ProPrice={
              numberFormat(
                productPrice
              ) ?? 0
            }

            plainPrice={
              productPrice
            }

            ProQuantity={
              product.ProQuantity
            }

            ValueDelivery={
              product.ValueDelivery
            }

            comment={false}

            edit={false}

            free={
              Number(
                productPrice
              ) === 0
            }

            onClick={() => {
              handleProductClick(
                product,
                validIndex ?? undefined
              )
            }}

            handleDecrement={() => {
              handleProductDecrement(
                product,
                validIndex ?? undefined
              )
            }}

            handleIncrement={() => {
              handleIncrement(
                product,
                validIndex ?? undefined
              )
            }}

            pName={
              product.pName
            }

            tag={
              product?.getOneTags?.nameTag !==
                null
                ? tag
                : undefined
            }

            withStock
            canEditProduct={canEditProduct}
            onShowCommitments={onShowCommitments}
          />
        </div>
    )
  }

  const renderProductActions = (
    product: ProductFood,
    rowIndex: number
  ) => {
    const isExistInSale =
        Boolean(
          product?.existsInSale
        )

    const quantity =
        Math.max(
          0,
          Number(
            product?.ProQuantity ?? 0
          )
        )

    if (!isExistInSale) {
      return (
          <Button
            type='button'
            className={
              styles.product__add
            }
            onClick={(event) => {
              event.stopPropagation()

              handleProductClick(
                product,
                rowIndex
              )
            }}
          >
            <Icon
              icon='IconPlus'
              size={15}
            />

            <Text>
              Agregar
            </Text>
          </Button>
      )
    }

    const productName =
        product?.pName !== undefined && product.pName !== ''
          ? product.pName
          : 'producto'
    // El tipo lo declara booleano, pero la línea de venta guarda el texto del comentario.
    const rawComment: unknown = product.comment
    const hasComment =
        typeof rawComment === 'string'
          ? rawComment.trim() !== ''
          : rawComment === true

    return (
        <div
          className={
            styles.product__quantity
          }
          onClick={(event) => {
            event.stopPropagation()

            handleSelectProduct(
              product,
              rowIndex
            )
          }}
        >
          <div className={styles.product__stepper}>
            <QuantityButtonFloat
              label={`cantidad de ${productName}`}
              keepWhileEmpty
              handleSuccessUpdateQuantity={() => {
                dispatch({
                  type:
                    'UPDATE_SUCCESS_QUANTITY_EDITING_PRODUCT',
                  payload:
                    product
                })
              }}

              handleCancelUpdateQuantity={() => {
                dispatch({
                  type:
                    'CANCEL_UPDATE_QUANTITY_EDITING_PRODUCT',
                  payload:
                    product
                })
              }}

              handleChangeQuantity={(event) => {
                return dispatch({
                  type: 'ON_CHANGE',
                  payload: {
                    value:
                      String(
                        event.target.value
                      ),
                    name: 'name',
                    index:
                      rowIndex,
                    id:
                      product.pId
                  }
                })
              }}

              handleDecrement={() => {
                handleProductDecrement(
                  product,
                  rowIndex
                )
              }}

              handleIncrement={() => {
                return handleIncrement(
                  product,
                  rowIndex
                )
              }}

              handleToggleEditingStatus={() => {
                dispatch({
                  type:
                    'TOGGLE_EDITING_PRODUCT',
                  payload:
                    product
                })
              }}

              open={true}
              editable={true}
              editing={
                product.editing
              }
              quantity={quantity}
            />
          </div>

          <button
            type='button'
            className={styles.product__action}
            data-tone='delete'
            aria-label='Quitar del carrito'
            title='Quitar del carrito'
            onClick={(event) => {
              event.stopPropagation()

              handleSelectProduct(
                product,
                rowIndex
              )

              dispatch({
                type:
                  'REMOVE_PRODUCT_TO_CART',
                payload:
                  product
              })
            }}
          >
            <Icon
              icon='IconDelete'
              size={18}
              style={{ cursor: 'inherit' }}
            />
          </button>

          <button
            type='button'
            className={styles.product__action}
            data-tone='comment'
            aria-label='Comentario del producto'
            title={hasComment ? 'Editar comentario' : 'Agregar comentario'}
            onClick={(event) => {
              event.stopPropagation()

              handleSelectProduct(
                product,
                rowIndex
              )

              handleComment(
                product
              )
            }}
          >
            <Icon
              icon={hasComment ? 'IconEditComment' : 'IconAddComment'}
              size={18}
              color={getGlobalStyle('--color-icons-white')}
              style={{ cursor: 'inherit' }}
            />
          </button>
        </div>
    )
  }

  /**
     * Render del body de la tabla.
     */
  const renderTableBody = (
    data: ProductFood[],
    titles: any[]
  ) => {
    return data.map(
      (
        product,
        rowIndex
      ) => {
        const {
          pId,
          pName,
          ProPrice,
          stock,
          manageStock,
          createdAt
        } = product
        // Sellable = on hand − committed to open table tabs.
        const { availableStock, reservedStock } = product as { availableStock?: number | null, reservedStock?: number | null }
        const committed = typeof reservedStock === 'number' && reservedStock > 0 ? reservedStock : 0
        const sellable = typeof availableStock === 'number' ? availableStock : (stock ?? 0)

        const formattedPrice =
            numberFormat(
              ProPrice
            ) ?? 0

        // La Table ya aplica el formato elegido en la columna a createdAt (enableColumnFormatting).
        const formattedDate = createdAt || '-'

        const isExistInSale =
            Boolean(
              product?.existsInSale
            )

        const quantity =
            Math.max(
              0,
              Number(
                product?.ProQuantity ??
                0
              )
            )

        const discount =
            numberFormat(
              product.ProDescuento
            ) ?? 0

        const isSelected =
            isSelectedProduct(
              product,
              rowIndex
            )

        return (
            <Section
              key={`${pId}-${rowIndex}`}
              className={styles.productRow}
              columnWidth={titles}
              data-selected={isSelected}
            >
              {/* La tabla empareja celdas y columnas por posición: las columnas ocultas no dejan hueco. */}
              {[
              // Producto
              <TableCell
                key='pName'
                row={rowIndex}
                col={0}
              >
                <div
                  className={
                    `${styles.product__info} ${isSelected
                      ? styles.product__info_selected
                      : ''
                    }`
                  }
                  role='button'
                  tabIndex={0}
                  aria-selected={
                    isSelected
                  }
                  onClick={() => {
                    handleProductClick(
                      product,
                      rowIndex
                    )
                  }}
                  onFocus={() => {
                    handleSelectProduct(
                      product,
                      rowIndex
                    )
                  }}
                  onKeyDown={(event) => {
                    handleProductKeyDown(
                      event,
                      product,
                      rowIndex
                    )
                  }}
                  aria-label={`Agregar ${pName !== ''
                      ? pName
                      : 'producto'
                    } al carrito`}
                >
                  <Image
                    src={`/api/images/${product.ProImage}`}
                    className={
                      styles.product__image
                    }
                  />

                  <div
                    className={
                      styles.product__content
                    }
                  >
                    <div
                      className={
                        styles.product__nameRow
                      }
                    >
                      <Text
                        size='md'
                        color='black'
                        weight='semibold'
                        font='regular'
                      >
                        {pName}
                      </Text>
                    </div>

                    <Row
                      justifyContent='space-between'
                      alignItems='center'
                    >
                      <CopyToClipboard
                        compact
                        label='Copiar ID'
                        copiedMessage='ID copiado'
                        showText={true}
                        text={String(
                          pId
                        )}
                        onCopySuccess={() => {
                          sendNotification({
                            backgroundColor:
                              'success',
                            description:
                              `El ID ${pId} ha sido copiado al portapapeles.`,
                            title:
                              'Éxito'
                          })
                        }}
                      />
                    </Row>
                  </div>
                </div>
              </TableCell>,

              // Precio
              <TableCell
                key='ProPrice'
                row={rowIndex}
                col={1}
              >
                <div
                  className={
                    styles.product__price
                  }
                >
                  <Text weight='bold'>
                    {
                      formattedPrice
                    }
                  </Text>

                  {Number(
                    discount
                  ) > 0 && (
                      <Text
                        color='gray-dark'
                      >
                        Descuento:{' '}
                        {discount}
                      </Text>
                  )}
                </div>
              </TableCell>,

              // Stock
              ...(showStockColumn
                ? [
              <TableCell
                key='stock'
                row={rowIndex}
                col={0}
              >
                <Text>
                  {(
                    manageStock ??
                    false
                  )
                    ? `${sellable}${committed > 0 ? ` · ${committed} en pedidos` : ''}`
                    : 'No aplica'}
                </Text>
              </TableCell>
                  ]
                : []),
              // Fecha
              ...(showCreatedColumn
                ? [
              <TableCell
                key='createdAt'
                row={rowIndex}
                col={0}
              >
                <Text>
                  {
                    formattedDate
                  }
                </Text>
              </TableCell>
                  ]
                : []),
              // Acciones
              <TableCell
                key='actions'
                row={rowIndex}
                col={0}
                className={styles.product__actionsCell}
              >
                {renderProductActions(
                  product,
                  rowIndex
                )}
              </TableCell>
              ]}
            </Section>
        )
      }
    )
  }

  return (
      <div
        className={
          styles[
            'content__products-container'
          ]
        }
      >
        <div
          ref={
            productsViewRef
          }
          className={
            styles[
              'content__products-view'
            ]
          }
          tabIndex={0}
          aria-label='Listado de productos. Usa las flechas arriba y abajo para modificar la cantidad del producto seleccionado.'
          onClick={() => {
            productsViewRef.current?.focus({
              preventScroll: true
            })
          }}
          onKeyDown={(event) => {
            if (
              event.key ===
              'ArrowUp' ||
              event.key ===
              'ArrowDown'
            ) {
              event.preventDefault()
            }
          }}
        >
          {loading
            ? <ProductsSkeleton layout={layout} />
            : layout ===
            LAYOUT_TYPES.COLUMN
              ? (
              <VirtualizedList
                items={
                  productsFood
                }
                viewHeight='auto'
                grid
                columns={undefined}
                minColumnWidth={touch ? TOUCH_MIN_COLUMN_WIDTH : 130}
                columnGap={touch ? 8 : 10}
                itemHeight={touch ? TOUCH_CARD_HEIGHT : PRODUCT_CARD_HEIGHT}
                itemGap={touch ? TOUCH_CARD_ROW_GAP : PRODUCT_CARD_ROW_GAP}
                observeResize
                className={touch ? `${styles.content__products} ${styles.content__products_touch}` : styles.content__products}
                emptyComponent={
                  <EmptyData
                    height={250}
                    width={250}
                    showAction={true}
                    onClick={handleRedirectCreateProduct}
                  />
                }
                render={
                  renderProductCard
                }
              />
                )
              : (
              <div
                ref={tableWrapperRef}
                className={
                  styles[
                    'content__table-wrapper'
                  ]
                }
              >
                <Table
                  pointer
                  data={
                    productsFood
                  }
                  enableKeyboardNav
                  enableColumnResize
                  enableColumnDrag
                  titles={tableTitles}
                  renderBody={
                    renderTableBody
                  }
                />
              </div>
                )}
        </div>
      </div>
  )
}
