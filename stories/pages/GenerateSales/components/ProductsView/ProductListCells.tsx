import Link from 'next/link'
import React from 'react'

import { CopyToClipboard, Icon, StatusTag, Text } from '../../../../atoms'
import { defaultImage, normalizeImageName } from '../../../../organisms/MiniCardProduct/normalizeImageName'
import { stockAvailability, type StockAvailabilityInput } from '../../../../organisms/MiniCardProduct/stockAvailability'
import { numberFormat } from '../../../../../utils'
import { measureUnitInfo } from '../../../../../utils/measureUnit'

import styles from './productListCells.module.css'

/** Miniatura, nombre y código de barras: lo que el cajero usa para reconocer el producto. */
export const ProductIdentity: React.FC<{ name: string, image?: string | null, barcode?: string | null, soldOut?: boolean }> = ({
  name, image, barcode, soldOut = false
}) => {
  const code = barcode?.trim() ?? ''
  return (
    <>
      <img
        alt=''
        className={styles.thumb}
        data-sold-out={soldOut}
        loading='lazy'
        src={`/api/images/${normalizeImageName(image)}`}
        onError={event => {
          const fallback = `/api/images/${defaultImage}`
          if (!event.currentTarget.src.endsWith(fallback)) event.currentTarget.src = fallback
        }}
      />
      <span className={styles.text}>
        <span className={styles.name} title={name}>{name}</span>
        {code !== '' && <span className={styles.code} title={`Código ${code}`}>{code}</span>}
      </span>
    </>
  )
}

/** Copiar el nombre o el ID y abrir la ficha. Va junto a la identidad, no dentro: aquella ya es el botón que agrega. */
export const ProductTools: React.FC<{ id: string | null, name: string, canEdit?: boolean }> = ({ id, name, canEdit = false }) => {
  const hasId = id !== null && id !== ''
  return (
    <div className={styles.tools}>
      {name !== '' && <CopyToClipboard compact caption='Nombre' copiedMessage='Nombre copiado' label={`Copiar nombre: ${name}`} showText={false} text={name} />}
      {hasId && <CopyToClipboard compact caption='ID' copiedMessage='ID copiado' label={`Copiar ID de ${name}`} showText={false} text={id} />}
      {hasId && canEdit && (
        <Link
          aria-label={`Ver o editar producto ${name}`}
          className={styles.edit}
          href={`/products/edit?pId=${encodeURIComponent(id)}`}
          title={`Ver o editar ${name}`}
          onClick={event => { event.stopPropagation() }}
        >
          <Icon icon='IconEdit' size={14} color='currentColor' style={{ cursor: 'inherit' }} />
        </Link>
      )}
    </div>
  )
}

/** Precio actual con su unidad de medida; el anterior va tachado encima. */
export const ProductPrice: React.FC<{ price: number | string, previousPrice?: number | string | null, measureUnit?: string | null }> = ({
  price, previousPrice, measureUnit
}) => {
  const unit = measureUnitInfo(measureUnit)
  // El servidor puede enviar «0» o «0.00» como texto: no hay precio anterior que tachar.
  const hasPrevious = Number(previousPrice ?? 0) > 0
  return (
    <span className={styles.price}>
      {hasPrevious && <s className={styles.previous} title='Precio anterior'>{numberFormat(previousPrice ?? 0)}</s>}
      <span className={styles.current}>
        <Text as='span' weight='bold'>{numberFormat(price) ?? 0}</Text>
        {unit !== null && Number(price) > 0 && <span className={styles.unit} title={`Precio por ${unit.name}`}>/ {unit.short}</span>}
      </span>
    </span>
  )
}

/** Disponibilidad con las mismas palabras y colores que la tarjeta; «N en pedidos» abre el localizador. */
export const ProductStock: React.FC<{ product: StockAvailabilityInput, onShowCommitments?: () => void }> = ({ product, onShowCommitments }) => {
  const { managed, inOrders, tone, label, title } = stockAvailability(product)
  if (!managed && inOrders === 0) return <span className={styles.none} title='Producto sin control de inventario'>No aplica</span>
  const committed = <><Icon icon='IconStore' size={12} color='currentColor' style={{ cursor: 'inherit' }} />{inOrders} en pedidos</>
  return (
    <span className={styles.stock}>
      {managed && <StatusTag className={styles.tag} label={label} size='sm' title={title} tone={tone} />}
      {inOrders > 0 && (onShowCommitments !== undefined
        ? (
          <button
            aria-label={inOrders === 1 ? 'Ver dónde está la unidad en pedidos' : `Ver dónde están las ${inOrders} unidades en pedidos`}
            className={styles.committed}
            type='button'
            onClick={event => {
              // Solo abre el localizador: el listado no recupera el foco por detrás.
              event.stopPropagation()
              onShowCommitments()
            }}
          >
            {committed}
          </button>
          )
        : <span className={styles.committed}>{committed}</span>)}
    </span>
  )
}
