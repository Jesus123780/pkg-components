'use client'

import Image from 'next/image'
import React from 'react'
import {
  Button,
  Icon,
  Tag,
  Text
} from '../../atoms'
import { getGlobalStyle, numberFormat } from './../../../utils/index'
import type { IButton, CardProductSimpleProps } from './types'
import {
  formatProductData
} from './utils'
import { MeasureUnitLabel } from '../../atoms/MeasureUnitLabel'
import { QuantityButtonFloat } from '../../molecules/QuantityButtonFloat'
import styles from './styles.module.css'
import { PercentBadge } from '../../molecules'

export const MemoCardProductSimple: React.FC<CardProductSimpleProps> = ({
  del = false,
  edit = false,
  fileInputRef = null,
  free = false,
  accept = [],
  index = 0,
  decrement = true,
  increment = true,
  handleFree,
  height,
  pId,
  pName = '',
  ProDescription = '',
  ProDescuento = 0,
  ProPrice = 0,
  ProQuantity = 0,
  measureUnit,
  sum = false,
  tag = { tag: '' },
  ValueDelivery = 0,
  ProImage = '/images/dish-image-placeholder.png',
  dataExtra = [] as Array<{ extraPrice: number, extraName: string }>,
  dataOptional = [] as Array<{ ExtProductFoodsSubOptionalAll: Array<{ OptionalSubProName: string }> }>,
  dispatch = (_p0: { type: string, payload: { value: string, name: string, index: number, id: any } }) => { },
  handleDecrement = () => { },
  handleDelete = () => { },
  handleFreeProducts = () => { },
  handleIncrement = () => { },
  onClick = () => { },
  onFileInputChange = () => { },
  onTargetClick,
  handleEdit = () => { }
}) => {
  // HANDLERS
  const handleDown = (event?: React.MouseEvent<HTMLButtonElement>): void => {
    if (event != null) handleDecrement(event)
  }

  const handleUp = (event?: React.MouseEvent<HTMLButtonElement>): void => {
    if (event != null) handleIncrement(event)
  }

  // Determina si mostrar las categorías
  const showCategories = dataExtra.length > 0 || dataOptional.length > 0

  const listCategories = formatProductData(dataExtra ?? [], dataOptional ?? [])

  const priceOrFree = numberFormat(ProPrice as number)

  // Precio anterior: solo se muestra si existe (vacío, 0 o negativo = sin descuento).
  const previousPrice = Number(ProDescuento)
  const hasPreviousPrice = Boolean(ProDescuento) && !(Number.isFinite(previousPrice) && previousPrice <= 0)

  const delivery = `Domicilio: ${+(`${ValueDelivery}`.replace(/\./g, '').replace(',', '.')) > 0 ? numberFormat(ValueDelivery) : 'Gratis'}`

  const actions = [
    (del) && {
      icon: 'IconDelete',
      onClick: handleDelete,
      className: styles['delete-button']
    },
    (edit) && {
      icon: 'IconEdit',
      onClick: handleEdit,
      className: styles['edit-button']
    }
  ].filter(Boolean) as IButton[]

  // Las imágenes locales (vista previa recién cargada) no pasan por el proxy.
  // `ProImage` puede llegar como nombre de archivo (se sirve por /api/images) o ya como URL
  // lista para usar: local (data/blob), absoluta o de /api/images (la portada que entrega la
  // galería). Volver a prefijar una URL la rompía y se veía el marcador de posición.
  const isLocalImage = /^(data|blob):/.test(ProImage)
  const isReadyUrl = isLocalImage || /^(https?:\/\/|\/api\/images\/)/.test(ProImage)
  const imageSrc = isReadyUrl ? ProImage : `/api/images/${encodeURIComponent(ProImage)}`

  return (
    <>
      <input
        accept={accept?.join(',')}
        id='iFile'
        onChange={onFileInputChange}
        ref={fileInputRef}
        style={{ display: 'none' }}
        type='file'
      />
      <div className={styles.card_container_list_categories}>
        <div className={`${styles.card} ${free ? styles.free : ''}`} style={{ height }}>
          <div className={styles.media}>
            <Image
              alt={pName}
              className={styles.image}
              width={300}
              height={225}
              src={imageSrc}
              unoptimized
            />
            {(fileInputRef != null || onTargetClick != null) && (
              <button
                type='button'
                className={styles.imageAction}
                aria-label={pName !== '' ? `Imagen de ${pName}` : 'Seleccionar imagen del producto'}
                onClick={() => {
                  fileInputRef?.current?.click()
                  onTargetClick?.()
                }}
              />
            )}
            {sum && (
              <div className={styles.quantity_container}>
                <QuantityButtonFloat
                  label={`cantidad de ${pName !== '' ? pName : 'producto'}`}
                  handleIncrement={(event) => {
                    if (event != null) return handleUp(event)
                  }}
                  handleDecrement={(event) => {
                    if (event != null) return handleDown(event)
                  }}
                  handleChangeQuantity={(event) => {
                    return dispatch({
                      type: 'ON_CHANGE',
                      payload: {
                        value: String(event.target.value),
                        name: 'name',
                        index,
                        id: pId
                      }
                    })
                  }}
                  increment={increment}
                  decrement={decrement}
                  open={true}
                  editable={false}
                  editing={true}
                  quantity={ProQuantity}
                />
              </div>
            )}
            {actions.length > 0 && (
              <div className={styles.actions}>
                {actions.map(action => (
                  <Button
                    key={action.icon}
                    type='button'
                    aria-label={action.icon === 'IconDelete' ? 'Eliminar producto' : 'Editar producto'}
                    className={action.className}
                    onClick={action.onClick}
                    padding='0'
                  >
                    <Icon icon={action.icon} size={18} color={getGlobalStyle('--color-icons-primary')} />
                  </Button>
                ))}
              </div>
            )}
          </div>
          <div className={styles.body}>
            {Boolean(tag?.tag) && <div><Tag label={tag.tag} /></div>}
            {pName !== '' && <h3 className={styles.name} title={pName}>{pName}</h3>}
            {Boolean(ProDescription) && <div className={styles.description}>{ProDescription}</div>}
            <div className={styles.price_row}>
              {free && handleFree != null
                ? <button type='button' className={styles.freePrice} onClick={onClick}>Gratis</button>
                : <strong className={styles.price}>{free ? 'Gratis' : priceOrFree}{!free && <MeasureUnitLabel unit={measureUnit} />}</strong>}
              {hasPreviousPrice && (
                <>
                  <s className={styles.price_discount}>{numberFormat(ProDescuento)}</s>
                  {!free && (
                    <PercentBadge
                      className={styles.discount}
                      baseValue={ProDescuento}
                      compareValue={ProPrice}
                      precision={0}
                    />
                  )}
                </>
              )}
            </div>
            <div className={styles.footer}>
              <span className={styles.delivery}>
                <Icon icon='IconDelivery' size={18} color='currentColor' />
                {delivery}
              </span>
            </div>
          </div>
        </div>
        {showCategories && (
          <button
            className={styles.overline_categories}
            onClick={handleFreeProducts}
          >
            <Text className={styles.overline_categories_list} >
              {listCategories}
            </Text>
          </button>
        )}
      </div>
    </>
  )
}
export const CardProductSimple = React.memo(MemoCardProductSimple)
