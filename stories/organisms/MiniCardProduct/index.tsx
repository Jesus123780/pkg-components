import React, { useMemo } from 'react'
import Link from 'next/link'

import { type MiniCardProductProps } from './type'
import { type StatusTone } from '../../atoms/StatusTag'
import { HoverGallery, useHoverGallery } from '../../molecules/HoverGallery'
import { QuantityButtonFloat } from '../../molecules/QuantityButtonFloat'
import {
  Barcode,
  Button,
  Divider,
  Icon,
  Row,
  StatusTag,
  Tag,
  Text
} from '../../atoms'
import { getGlobalStyle } from '../../../utils'
import { measureUnitInfo, quantityWithUnit } from '../../../utils/measureUnit'
import { PercentBadge } from '../../molecules'
import styles from './styles.module.css'

import { defaultImage, normalizeImageName } from './normalizeImageName'
import { originActionLabel } from './originActionLabel'

export { defaultImage, normalizeImageName }

/**
 * Helper: shallow compare arrays by a key.
 */
const shallowEqualArrayByKey = (
  a?: any[],
  b?: any[],
  key?: string
): boolean => {
  if (a === b) return true
  if (!a || !b) return false
  if (a.length !== b.length) return false

  if (!key) {
    return a.every((value, index) => value === b[index])
  }

  return a.every((value, index) => value?.[key] === b[index]?.[key])
}

/**
 * MiniCardProduct
 */
const MiniCardProductComponent: React.FC<MiniCardProductProps> = ({
  pId = '',
  ProPrice = 0,
  ProDescription = '',
  ProImage = defaultImage,
  pName = '',
  withQuantity = false,
  showDot = false,
  hoverFree = false,
  openQuantity = false,
  free = false,
  editable = false,
  editing = false,
  withStock = false,
  canEditProduct = false,
  canDelete = false,
  manageStock = false,
  showDiscount = true,
  ProQuantity = 0,
  plainPrice = 0,
  ProDescuento = 0,
  discount = 0,
  stock = 0,
  reservedStock,
  availableStock,
  openOrderUnits,
  // 264: deja aire bajo la descripción; el contenedor externo (mín. 270) sigue cubriendo la tarjeta.
  height = 264,
  comment = '',
  style = {},
  shadow = '',
  onClick = () => { },
  handleDecrement = () => { },
  handleIncrement = () => { },
  handleGetSubItems = () => { },
  handleDelete = () => { },
  handleComment = () => { },
  handleToggleEditingStatus = () => { },
  handleFreeProducts = () => { },
  handleCancelUpdateQuantity = () => { },
  handleSuccessUpdateQuantity = () => { },
  handleChangeQuantity = () => { },
  dataExtra = [],
  dataOptional = [],
  variant = 'default',
  barcode,
  sku,
  priceLabel,
  availabilityLabel,
  availabilityTone,
  onAdd,
  addDisabled = false,
  onShowCommitments,
  onOrigin,
  stockOriginLabel,
  highlighted = false,
  fluid = false,
  measureUnit
}) => {
  const unit = measureUnitInfo(measureUnit)
  // En el carrito el precio es el total de la línea: ahí se indica la cantidad («· 2 lb»), no el precio por unidad.
  const isCartLine = Boolean(canDelete && editable)
  // Gratis: no hay precio por unidad que mostrar.
  const unitTag = unit === null || (Boolean(free) && !isCartLine)
    ? null
    : (
      <span
        className={styles.measure_unit}
        title={isCartLine ? `Se vende por ${unit.name}` : `Precio por ${unit.name}`}
      >
        {isCartLine ? `· ${quantityWithUnit(Number(ProQuantity ?? 0), measureUnit)}` : `/ ${unit.short}`}
      </span>
      )

  // Normalizar la imagen antes de consumir el endpoint.
  const urlImage = useMemo(
    () => normalizeImageName(ProImage),
    [ProImage]
  )
  // Al pasar por la tarjeta se recorren las demás imágenes del producto.
  const gallery = useHoverGallery({ entityType: 'PRODUCT', entityId: pId, cover: `/api/images/${urlImage}` })

  // El servidor puede enviar «0» o «0.00» como texto: no hay precio anterior que tachar.
  const hasDiscount = showDiscount && Boolean(ProDescuento) && Number(ProDescuento) !== 0
  // What can still be sold: on hand − units committed to open table tabs (server-computed).
  const committed = typeof reservedStock === 'number' && reservedStock > 0 ? reservedStock : 0
  const sellable = typeof availableStock === 'number' ? Math.max(0, availableStock) : stock
  // Sin control de inventario nada se reserva: lo enviado a mesas o dejado en espera llega aparte, contado de los pedidos.
  const sentToOrders = typeof openOrderUnits === 'number' && openOrderUnits > 0 ? Math.trunc(openOrderUnits) : 0
  const inOrders = manageStock ? committed : sentToOrders
  // Único aviso de la tarjeta cuando no hay disponibilidad que mostrar: va como píldora, no como nota al pie.
  const committedClass = manageStock ? styles.stock_committed : `${styles.stock_committed} ${styles.stock_committed_alone}`
  // Primary: what can be sold. Secondary line: units already set aside for open tables.
  // Estados distinguibles por texto, icono y tono (no solo color):
  // más apartado que existencias → inconsistente; nada vendible pero apartado → todo reservado.
  const inconsistent = committed > 0 && committed > stock
  const stockTone: StatusTone = inconsistent ? 'review' : sellable > 0 ? 'success' : committed > 0 ? 'pending' : 'failed'
  // Texto completo; si no cabe, pasa a dos líneas (nunca "disp." ni puntos suspensivos).
  const stockLabel = inconsistent
    ? 'Inventario inconsistente'
    : sellable > 0
      ? `${sellable} ${sellable === 1 ? 'disponible' : 'disponibles'}`
      : committed > 0 ? 'Todo reservado' : 'Agotado'
  const stockTitle = committed > 0
    ? `${sellable} disponibles para vender · ${committed} apartadas (mesas y lista de espera) · ${stock} en inventario`
    : `${sellable} disponibles para vender`

  const formattedDiscount = useMemo(() => discount, [discount])

  const extrasText = useMemo(() => {
    if (!dataExtra || dataExtra.length === 0) return ''

    return dataExtra
      .map((subItem) => `${subItem?.quantity}x ${subItem?.extraName}`)
      .join(', ')
  }, [dataExtra])

  const optionalText = useMemo(() => {
    if (!dataOptional || dataOptional.length === 0) return ''

    return dataOptional
      .flatMap((productItem) => {
        const subs = productItem?.ExtProductFoodsSubOptionalAll ?? []

        return subs
          .map((subItem: any) => (
            subItem?.OptionalSubProName
              ? `1x ${subItem.OptionalSubProName}`
              : ''
          ))
          .filter(Boolean)
      })
      .join(', ')
  }, [dataOptional])

  if (variant === 'catalog') {
    return (
      <article
        className={`${styles.catalog} ${highlighted ? styles.catalog_highlighted : ''}`}
        data-pid={pId}
        {...gallery.hostProps}
        style={{ filter: manageStock && sellable <= 0 ? 'grayscale(0.85)' : undefined, ...style }}
      >
        {/* El clic se atiende en el marco: las flechas de la galería son botones y no pueden ir dentro de otro. */}
        <div className={styles.catalog_media} onClick={() => { onClick?.() }}>
          <HoverGallery alt={String(pName ?? '')} gallery={gallery}>
            <img
              alt={pName}
              className={styles.catalog_image}
              loading='lazy'
              src={`/api/images/${urlImage}`}
              onError={(event) => {
                const fallback = `/api/images/${defaultImage}`
                if (!event.currentTarget.src.endsWith(fallback)) event.currentTarget.src = fallback
              }}
            />
          </HoverGallery>
          <button className={styles.catalog_open} type='button' aria-label={`Ver ${pName}`} />
        </div>
        <div className={styles.catalog_body}>
          <h3 className={styles.catalog_name} title={pName}>{pName}</h3>
          {barcode
            ? <Barcode className={styles.catalog_barcode} height={34} moduleWidth={1.2} value={barcode} />
            : <span className={styles.catalog_nobarcode}>Sin código de barras</span>}
          {sku && <span className={styles.catalog_meta}>SKU {sku}</span>}
          {(availabilityLabel ?? '') !== '' && (availabilityTone != null
            ? <StatusTag className={styles.catalog_status} label={availabilityLabel} size='sm' tone={availabilityTone} />
            : <span className={styles.catalog_meta}>{availabilityLabel}</span>)}
        </div>
        <footer className={styles.catalog_footer}>
          <span className={styles.catalog_price_group}>
            <strong className={styles.catalog_price}>{priceLabel ?? String(ProPrice)}</strong>
            {unitTag}
          </span>
          {onAdd != null && (
            <button
              aria-label={`Agregar ${pName} al carrito`}
              className={styles.catalog_add}
              disabled={addDisabled}
              title={addDisabled ? 'Sin existencias' : 'Agregar al carrito'}
              type='button'
              onClick={onAdd}
            >
              <svg aria-hidden='true' fill='none' height='16' viewBox='0 0 24 24' width='16'>
                <path d='M12 5v14M5 12h14' stroke='currentColor' strokeLinecap='round' strokeWidth='2.4' />
              </svg>
            </button>
          )}
        </footer>
      </article>
    )
  }

  // La franja bajo la imagen existe con disponibilidad que mostrar o con unidades ya enviadas a pedidos.
  const showStockRow = withStock && (manageStock || inOrders > 0)
  const hasOrigin = onOrigin !== undefined && typeof stockOriginLabel === 'string' && stockOriginLabel !== ''
  const requestedHeight = Number.isFinite(Number(height)) ? Number(height) : 0
  const fluidHeight = requestedHeight === 0 ? 270 : requestedHeight
  return (
    <div
      {...gallery.hostProps}
      style={{
        position: 'relative',
        width: 'min-content',
        // El contenedor debe cubrir la tarjeta interna: con `height` > 270 desbordaba y solapaba la fila siguiente.
        // `fluid` admite tarjetas más bajas: el alto lo decide quien la coloca en su rejilla.
        height: fluid ? fluidHeight : Math.max(270, requestedHeight),
        filter: manageStock && sellable <= 0 ? 'grayscale(1)' : 'none'
      }}
      className={fluid ? `${styles.product} ${styles.fluid}` : styles.product}
    >
      <div
        style={{
          position: 'relative',
          width: 'min-content'
        }}
        className={styles['product-card']}
      >
        {/* Ver/editar el producto: insignia flotante en la esquina de la imagen (no tapa el "+" ni el stock). */}
        {/* Solo con permiso de edición; navega en la misma ventana (la venta en curso se conserva). */}
        {withStock && canEditProduct && pId != null && pId !== '' && (
          <Link
            href={`/products/edit?pId=${encodeURIComponent(String(pId))}`}
            className={styles.product_edit_float}
            title={`Ver o editar ${pName}`}
            aria-label={`Ver o editar producto ${pName}`}
            onClick={(event) => event.stopPropagation()}
          >
            <Icon icon='IconEdit' size={12} color={getGlobalStyle('--color-icons-gray')} />
          </Link>
        )}
        {hoverFree && (
          <div
            className={styles.productCardWrapperFree}
            onClick={() => handleFreeProducts()}
          >
            <Text align='center' color='white' size='sm'>
              {free ? 'Gratis' : 'Marcar gratis'}
            </Text>

            {free && (
              <Icon
                icon='IconSuccess'
                size={15}
                color={getGlobalStyle('--color-icons-white')}
              />
            )}
          </div>
        )}

        <div
          className={highlighted ? `${styles.productCardWrapper} ${styles.productCardHighlighted}` : styles.productCardWrapper}
          onClick={event => {
            // Ni la franja de existencias ni el control de cantidad agregan el producto: cada uno hace lo suyo.
            if (event.target instanceof Element && event.target.closest(`.${styles.stock_container}, .${styles.quantity_container}`)) return
            onClick?.()
          }}
          data-test-id='mini-card-product-container'
          style={{ height, boxShadow: shadow }}
        >
          <div
            className={styles['product-card-content']}
            data-test-id='product-card-test-id'
          >
            <div
              className={styles['product-card-image__container']}
              data-test-id='product-card-image'
            >
              <div className={styles['wrapper-image']} data-over-stock={showStockRow}>
                <HoverGallery alt={String(pName ?? '')} controls='bar' gallery={gallery}>
                  <img
                    className={styles['product-card-image']}
                    alt={`${pName ?? ''}-product`}
                    src={`/api/images/${urlImage}`}
                    data-test-id='product-card-image-img'
                    onLoad={(event) => {
                      const target = event.target as HTMLImageElement

                      if (target.complete) {
                        target.style.opacity = '1'
                      }

                      target.onload = null
                    }}
                  />
                </HoverGallery>
              </div>

              <div className={styles['product-card-image__overlay']} />
              {/* Cantidad: centrada sobre la parte de la imagen que queda a la vista (la franja de existencias tapa su borde inferior). */}
              {withQuantity && (
                <div
                  className={styles.quantity_container}
                  data-over-stock={showStockRow}
                  style={{ ...(style as any).quantity_container }}
                >
                  <QuantityButtonFloat
                    handleDecrement={handleDecrement}
                    handleIncrement={handleIncrement}
                    handleToggleEditingStatus={handleToggleEditingStatus}
                    handleSuccessUpdateQuantity={handleSuccessUpdateQuantity}
                    handleCancelUpdateQuantity={handleCancelUpdateQuantity}
                    handleChangeQuantity={handleChangeQuantity}
                    keepWhileEmpty
                    open={openQuantity}
                    editable={editable}
                    editing={editing}
                    quantity={ProQuantity}
                    label={pName === undefined || pName === null ? undefined : String(pName)}
                  />
                </div>
              )}
            </div>

            {showStockRow && (
              <div className={styles.stock_container}>
                <div className={styles.stock_row} style={{
                  justifyContent: 'center'
                }}>
                  <span className={styles.stock_text} title={manageStock ? stockTitle : `${inOrders} en mesas y lista de espera`}>
                    {manageStock && <StatusTag className={styles.stock_tag} label={stockLabel} size='sm' title={stockTitle} tone={stockTone} />}
                    {inOrders > 0 && (onShowCommitments != null && pId != null && pId !== ''
                      ? (
                        <button
                          aria-label={inOrders === 1 ? 'Ver dónde está la unidad en pedidos' : `Ver dónde están las ${inOrders} unidades en pedidos`}
                          className={`${committedClass} ${styles.stock_committed_button}`}
                          type='button'
                          onClick={(event) => {
                            // Solo abre el localizador: no agrega el producto al carrito.
                            event.stopPropagation()
                            onShowCommitments(pId ?? '', pName ?? '')
                          }}
                        >
                          <Icon icon='IconStore' size={10} color='currentColor' style={{ cursor: 'inherit' }} />
                          {inOrders} en pedidos
                        </button>
                        )
                      : (
                        <span className={committedClass}>
                          <Icon icon='IconStore' size={10} color='currentColor' style={{ cursor: 'inherit' }} />
                          {inOrders} en pedidos
                        </span>
                        ))}
                  </span>

                </div>
              </div>
            )}

            <div className={styles['product-card__container_actions']}>
              {Boolean(canDelete && editable) && (
                <Row justifyContent='space-between' alignItems='center'>
                  <Button
                    border='none'
                    styles={{
                      borderRadius: getGlobalStyle('--border-radius-2xs'),
                      backgroundColor: getGlobalStyle('--color-primary-pink-light'),
                      padding: '2px 6px'
                    }}
                    data-test-id='mini-card-product-delete'
                    onClick={(event) => {
                      event.stopPropagation()
                      handleDelete()
                    }}
                  >
                    <Icon icon='IconDelete' size={18} />
                  </Button>

                  <Button
                    data-test-id='mini-card-product-comment'
                    padding='none'
                    border='none'
                    onClick={(event: React.MouseEvent<HTMLButtonElement>) => {
                      event.stopPropagation()
                      handleComment()
                    }}
                  >
                    <Tag
                      backgroundColor='green'
                      className={styles.comment_tag}
                      as='div'
                    >
                      <Icon
                        color={getGlobalStyle('--color-icons-white')}
                        icon={comment !== '' ? 'IconEditComment' : 'IconAddComment'}
                        size={20}
                      />
                    </Tag>
                  </Button>
                </Row>
              )}
            </div>

            <div
              className={styles['product-card__price-container']}
              data-test-id='product-card__price-container'
            >
              {Boolean(formattedDiscount) && (
                <Text
                  size='xs'
                  className={styles['product-card-discount']}
                  data-test-id='product-card-discount'
                >
                  {formattedDiscount}
                </Text>
              )}

              <div className={styles['product-card__price-row']}>
                <div className={styles['product-card__price-value']}>
                  <Text
                    color='gray-dark'
                    size='md'
                    weight='bold'
                    lineHeight='md'
                    styles={{
                      color: getGlobalStyle(
                        hasDiscount
                          ? '--color-text-success'
                          : '--color-text-gray-light'
                      )
                    }}
                  >
                    {ProPrice}
                  </Text>
                </div>
                {unitTag}

                {hasDiscount && (
                  <PercentBadge
                    baseValue={ProDescuento}
                    compareValue={plainPrice}
                    precision={0}
                    size='small'
                    className={styles['product-card__percent']}
                  />
                )}

                {Boolean(free) && (
                  <div className={styles['product-card_action_free']}>
                    <Tag label='Gratis' backgroundColor='green' />
                  </div>
                )}
              </div>
            </div>

            <span
              className={styles['product-card__title']}
              title={pName}
              data-test-id='product-card-name'
            >
              {pName}
            </span>

            <span
              className={styles['product-card__description']}
              title={ProDescription}
              data-test-id='product-card-description'
            >
              {ProDescription}
            </span>
          </div>

          {(showDot || onOrigin !== undefined) && (
            <div
              className={styles.sub_items_footer}
              onClick={(event: React.MouseEvent<HTMLDivElement>) => event.stopPropagation()}
            >
              {hasOrigin && (
                <p className={styles.origin_text} title={`Salen de: ${stockOriginLabel}`}>
                  Salen de: {stockOriginLabel}
                </p>
              )}
              <Divider
                borderBottom={true}
                marginBottom={getGlobalStyle('--spacing-xs')}
                marginTop={getGlobalStyle('--spacing-xs')}
              />

              <div
                data-test-id='mini-card-product-sub-items'
                className={styles.container_free}
              >
                <div className={styles.footer_actions}>
                  {onOrigin !== undefined && (
                    <button
                      type='button'
                      className={styles.dots_sub_items}
                      data-active={hasOrigin || undefined}
                      aria-label={originActionLabel(String(pName ?? ''), stockOriginLabel)}
                      title={hasOrigin ? `Salen de: ${stockOriginLabel}` : 'Elegir de dónde salen'}
                      onClick={(event: React.MouseEvent<HTMLButtonElement>) => {
                        event.stopPropagation()
                        onOrigin()
                      }}
                    >
                      <Icon
                        icon='IconInventory'
                        size={18}
                        color={getGlobalStyle('--color-icons-primary')}
                        style={{ cursor: 'inherit' }}
                      />
                    </button>
                  )}
                  {showDot && (
                    <button
                      type='button'
                      className={styles.dots_sub_items}
                      aria-label={`Extras y opcionales de ${pName}`}
                      title='Extras y opcionales'
                      onClick={(event: React.MouseEvent<HTMLButtonElement>) => {
                        event.stopPropagation()
                        handleGetSubItems()
                      }}
                    >
                      <Icon
                        icon='IconBox'
                        size={18}
                        color={getGlobalStyle('--color-icons-primary')}
                        style={{ cursor: 'inherit' }}
                      />
                    </button>
                  )}
                </div>

                <div className={styles.card_sub_items}>
                  {extrasText}
                  {Boolean(optionalText && extrasText) && ' - '}
                  {optionalText}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

/**
 * Custom comparator for React.memo.
 */
const areEqual = (
  prev: Readonly<MiniCardProductProps>,
  next: Readonly<MiniCardProductProps>
): boolean => {
  if (prev === next) return true

  const keysToCompare: Array<keyof MiniCardProductProps> = [
    'pId',
    'pName',
    'ProPrice',
    'ProDescription',
    'ProImage',
    'ProQuantity',
    'plainPrice',
    'ProDescuento',
    'discount',
    'stock',
    'reservedStock',
    'openOrderUnits',
    'availableStock',
    'height',
    'free',
    'editable',
    'editing',
    'withQuantity',
    'openQuantity',
    'showDot',
    'canDelete',
    'withStock',
    'canEditProduct',
    'manageStock',
    'showDiscount',
    'comment',
    'hoverFree',
    'shadow',
    'style',
    // Variante catálogo
    'variant',
    'barcode',
    'sku',
    'priceLabel',
    'measureUnit',
    'availabilityLabel',
    'availabilityTone',
    'addDisabled',
    'highlighted',
    'fluid',
    'onAdd',
    'onShowCommitments',
    // Por referencia: el origen se elige sobre la línea vigente, nunca sobre una copia anterior.
    'onOrigin',
    'stockOriginLabel'
  ]

  for (const key of keysToCompare) {
    if (prev[key] !== next[key]) return false
  }

  if (!shallowEqualArrayByKey(prev.dataExtra, next.dataExtra, 'exPid')) {
    return false
  }

  if (!shallowEqualArrayByKey(prev.dataOptional, next.dataOptional)) {
    return false
  }

  return true
}

export const MiniCardProduct = React.memo(MiniCardProductComponent, areEqual)
