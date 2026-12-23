'use client'

import { getGlobalStyle } from '../../../../helpers'
import { Column, Icon } from '../../../atoms'
import { EmptyData } from '../../../molecules'
import { SwipeableCard } from '../../../molecules/SwipeableCard'
import { MiniCardProduct } from '../../../organisms'
import { originActionLabel } from '../../../organisms/MiniCardProduct/originActionLabel'
import { CartLineRow } from './cart-line-row'
import styles from './products-sales.module.css'

interface ProductsSalesProps {
  isLoading: boolean
  data: any
  dispatch: React.Dispatch<any>
  onClick: (product: any) => void
  handleAddProduct: (product: any) => void
  handleComment: (product: any) => void
  handleDecrement: (product: any) => void
  handleFreeProducts: (product: any) => void
  /** Elegir de qué origen salen las unidades de una línea con inventario; opcional. */
  handleOrigin?: (product: any) => void
  numberFormat: (value: string | number) => string | number
  /**
   * `pId` del producto que debe resaltarse con la animación "pop" (p. ej. el
   * recién agregado por escaneo). Cuando coincide con el `pId` de un item del
   * carrito, se le aplica la clase de animación. Vacío = sin resaltado.
   */
  highlightedPid?: string
  /**
   * Catálogo vigente. La línea del carrito guarda una copia del producto; la imagen se toma
   * de aquí para que un cambio de portada se vea también en la venta (solo presentación).
   */
  catalog?: ReadonlyArray<{ pId?: string | null, ProImage?: string | null }>
  /** 'grid' (por defecto): tarjetas `MiniCardProduct`; 'list': una línea debajo de otra. */
  layout?: 'grid' | 'list'
}

export const ProductsSales: React.FC<ProductsSalesProps> = ({
  isLoading,
  data,
  dispatch,
  onClick,
  handleComment,
  handleDecrement,
  handleFreeProducts,
  handleOrigin,
  handleAddProduct,
  numberFormat,
  highlightedPid = '',
  catalog = [],
  layout = 'grid'
}) => {
  const catalogImages = new Map<string, string>()
  for (const item of catalog) {
    if (item?.pId != null && typeof item.ProImage === 'string' && item.ProImage !== '') catalogImages.set(String(item.pId), item.ProImage)
  }
  return <>

{Array.isArray(data?.PRODUCT) && data.PRODUCT.length > 0
  ? (
      data.PRODUCT.map((product: any, index: number) => {
        const originLabel: string | null = typeof product.stockOriginLabel === 'string' && product.stockOriginLabel !== '' ? product.stockOriginLabel : null
        const tag = {
          tag: product?.getOneTags?.nameTag ?? ''
        }

        const ProQuantity = product?.ProQuantity ?? 0
        const ProPrice = product.ProPrice

        const isHighlighted =
        Boolean(highlightedPid) &&
        String(product.pId) === String(highlightedPid)

        const removeProduct = () => {
          dispatch({
            type: 'REMOVE_PRODUCT_TO_CART',
            payload: product
          })
        }

        return (
        <div
          key={product.pId}
          className={`${styles.item} ${isHighlighted ? styles.pop : ''}`}
        >
          <SwipeableCard
            ariaLabel={`Acciones del producto ${product.pName}`}
            // Lista: la fila ocupa todo el ancho (el wrapper mide max-content y la línea no tiene ancho intrínseco).
            wrapperStyle={layout === 'list' ? { width: '100%' } : undefined}

            // Dimensiones
            swipeWidth={52}
            leftSwipeWidth={52}
            swipeHeight={80}

            // Gestos horizontales
            swipeDirections='both'
            deleteDirections='both'
            allowFullSwipe={true}

            // Umbrales
            activationDistance={10}
            openThreshold={0.35}
            fullSwipeThreshold={1.6}
            minFullSwipeDistance={130}
            resistance={0.2}

            // Shake antes de eliminar
            shake={true}
            shakeThreshold={0.85}

            // Gestos verticales
            verticalSwipe='up'
            verticalThreshold={1.2}
            verticalBounceDuration={440}
            enableVerticalTouch={false}

            // Animaciones
            motion='spring'
            animationDuration={380}
            exitDuration={240}
            rotateOnSwipe={0}
            scaleOnSwipe={0}
            gradientAnimation={false}
            sticky={false}

            // Protección de controles
            ignoreInteractiveElements={true}

            // Cierre automático
            autoClose={true}
            autoCloseDelay={4000}
            closeOnActionClick={true}
            closeOnOutsideClick={true}

            // Eliminación por swipe izquierdo o derecho
            onDelete={(_direction) => {
              removeProduct()
            }}

            // Elevación vertical con rebote
            onSwipeUp={() => {
              onClick(product)
            }}

            rightActions={
              <Column
                style={{
                  width: '100%',
                  height: '100%',
                  // Lista: la fila mide ~112px y sus controles ya están a la vista; solo queda «Eliminar».
                  minHeight: layout === 'list' ? 0 : 150,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  padding: '8px 0',
                  boxSizing: 'border-box'
                }}
              >
                {/* Eliminar */}
                <button
                  type='button'
                  aria-label={`Eliminar ${product.pName}`}
                  title='Eliminar producto'
                  onClick={(event) => {
                    event.stopPropagation()
                    removeProduct()
                  }}
                  style={{
                    border: 'none',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: 40,
                    height: 40,
                    flexShrink: 0,
                    borderRadius: 12,
                    backgroundColor: getGlobalStyle(
                      '--color-primary-red-bg'
                    )
                  }}
                >
                  <Icon
                    icon='IconDelete'
                    color={getGlobalStyle(
                      '--color-icons-primary'
                    )}
                    size={18}
                  />
                </button>

                {layout !== 'list' && (<>
                {/* Comentario */}
                <button
                  type='button'
                  aria-label={`Agregar comentario a ${product.pName}`}
                  title='Agregar comentario'
                  onClick={(event) => {
                    event.stopPropagation()
                    handleComment(product)
                  }}
                  style={{
                    border: 'none',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: 40,
                    height: 40,
                    flexShrink: 0,
                    borderRadius: 12,
                    backgroundColor: getGlobalStyle(
                      '--color-feedback-success-dark'
                    )
                  }}
                >
                  <Icon
                    icon='IconComment'
                    color={getGlobalStyle(
                      '--color-icons-white'
                    )}
                    size={18}
                  />
                </button>

                {/* Complementos */}
                <button
                  type='button'
                  aria-label={`Configurar complementos de ${product.pName}`}
                  title='Configurar complementos'
                  onClick={(event) => {
                    event.stopPropagation()
                    onClick(product)
                  }}
                  style={{
                    border: 'none',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: 40,
                    height: 40,
                    flexShrink: 0,
                    borderRadius: 12,
                    backgroundColor: getGlobalStyle(
                      '--color-neutral-gray-white'
                    )
                  }}
                >
                  <Icon
                    size={20}
                    icon='IconBox'
                  />
                </button>
                {handleOrigin !== undefined && product.manageStock !== false && (
                  <button
                    type='button'
                    className={styles.origin}
                    data-active={originLabel !== null || undefined}
                    aria-label={originActionLabel(String(product.pName ?? ''), originLabel)}
                    title={originLabel !== null ? `Salen de: ${originLabel}` : 'Elegir de dónde salen'}
                    onClick={(event) => {
                      event.stopPropagation()
                      handleOrigin(product)
                    }}
                  >
                    <Icon icon='IconInventory' size={18} color={getGlobalStyle('--color-icons-primary')} />
                  </button>
                )}
                </>)}
              </Column>
            }
          >
            {layout === 'list'
              ? (
              <CartLineRow
                product={product}
                image={catalogImages.get(String(product.pId)) ?? product.ProImage}
                onIncrement={() => { handleAddProduct(product) }}
                onDecrement={() => { handleDecrement(product) }}
                onToggleEditing={() => { dispatch({ type: 'TOGGLE_EDITING_PRODUCT', payload: product }) }}
                onChangeQuantity={(event) => {
                  dispatch({ type: 'ON_CHANGE', payload: { id: product.pId, index, value: event.target.value } })
                }}
                onCancelQuantity={() => { dispatch({ type: 'CANCEL_UPDATE_QUANTITY_EDITING_PRODUCT', payload: product }) }}
                onConfirmQuantity={() => { dispatch({ type: 'UPDATE_SUCCESS_QUANTITY_EDITING_PRODUCT', payload: product }) }}
                onToggleFree={() => { handleFreeProducts(product) }}
                onComment={() => { handleComment(product) }}
                onSubItems={() => { onClick(product) }}
                onOrigin={handleOrigin !== undefined && product.manageStock !== false ? () => { handleOrigin(product) } : undefined}
                onDelete={removeProduct}
              />
                )
              : (
            <MiniCardProduct
              {...product}
              editing={product.editing}
              editable={true}
              canDelete={true}
              showDiscount={false}
              height={300}
              handleDelete={removeProduct}
              handleChangeQuantity={(event) => {
                const { value } = event.target

                return dispatch({
                  type: 'ON_CHANGE',
                  payload: {
                    id: product.pId,
                    index,
                    value
                  }
                })
              }}
              ProDescription={product.ProDescription}
              plainPrice={ProPrice}
              ProDescuento={product.ProDescuento}
              ProImage={catalogImages.get(String(product.pId)) ?? product.ProImage}
              ProPrice={numberFormat(ProPrice)}
              discount={
                Number(product.ProDescuento) > 0 ? numberFormat(Number(product.ProDescuento)) : 0
              }
              ProQuantity={ProQuantity}
              handleToggleEditingStatus={() => {
                dispatch({
                  type: 'TOGGLE_EDITING_PRODUCT',
                  payload: product
                })
              }}
              handleCancelUpdateQuantity={() => {
                dispatch({
                  type: 'CANCEL_UPDATE_QUANTITY_EDITING_PRODUCT',
                  payload: product
                })
              }}
              handleSuccessUpdateQuantity={() => {
                dispatch({
                  type: 'UPDATE_SUCCESS_QUANTITY_EDITING_PRODUCT',
                  payload: product
                })
              }}
              ValueDelivery={product.ValueDelivery}
              withQuantity={true}
              hoverFree={true}
              free={product.free === true}
              handleComment={() => {
                handleComment(product)
              }}
              showDot={true}
              hasDiscount={true}
              openQuantity={Boolean(ProQuantity)}
              handleDecrement={() => {
                handleDecrement(product)
              }}
              handleIncrement={() => {
                handleAddProduct(product)
              }}
              handleFreeProducts={() => {
                handleFreeProducts(product)
              }}
              handleGetSubItems={() => {
                onClick(product)
              }}
              onOrigin={handleOrigin !== undefined && product.manageStock !== false ? () => { handleOrigin(product) } : undefined}
              stockOriginLabel={originLabel}
              edit={false}
              onClick={() => {
                handleAddProduct(product)
              }}
              pName={product.pName}
              render={
                <Icon size={20} icon='IconSales' />
              }
              tag={
                product?.getOneTags?.nameTag !== null &&
                tag
              }
            />
                )}
          </SwipeableCard>
        </div>
        )
      })
    )
  : (
    <EmptyData height={200} width={200} />
    )
}

  </>
}
