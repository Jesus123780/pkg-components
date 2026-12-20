import Link from 'next/link'
import React from 'react'
import { Icon } from '../../atoms'
import { Carousel } from '../../molecules/Slider'
import type { CategorySummary } from './types'
import styles from './styles.module.css'
import { formatNumber } from '../../../utils/numberLocale'

interface CategorieProductsProps {
  data: CategorySummary[]
  breakpoints: Record<
  string,
  {
    slidesPerView: number | string
    spaceBetween: number | string
  }
  >
  handleChangeCheck: (id: string) => void
  /** Ruta para administrar las categorías; muestra un link bajo el carrusel. */
  manageHref?: string
  manageLabel?: string
  /** Muestra «N productos» bajo el nombre. Apágalo si los datos no traen el conteo. Por defecto true. */
  showCount?: boolean
}

/** Productos activos de la categoría: `totalCount` del backend o, si falta, los cargados. */
const countOf = (item: CategorySummary): number => {
  const total = Number(item?.totalCount)
  if (Number.isFinite(total) && item?.totalCount !== null && item?.totalCount !== undefined) return total
  // Sin conteo del backend: los productos cargados (null = categoría vacía).
  return Array.isArray(item?.productFoodsAll) ? item.productFoodsAll.length : 0
}

/** URL of a stored category image (served by the app at /api/images). */
const imageSrcOf = (fileName: unknown): string | null => {
  const name = typeof fileName === 'string' ? fileName.trim() : ''
  return name !== '' ? `/api/images/${encodeURIComponent(name)}` : null
}

interface CategoryTileProps {
  item: CategorySummary
  onSelect: (id: string) => void
  showCount: boolean
}

const CategoryTile: React.FC<CategoryTileProps> = ({ item, onSelect, showCount }) => {
  const selected = item?.checked === true
  const count = countOf(item)
  const src = imageSrcOf(item?.ProImage)
  const [failedSrc, setFailedSrc] = React.useState<string | null>(null)
  const showImage = src !== null && failedSrc !== src

  return (
    <button
      type='button'
      className={`${styles.tile} ${selected ? styles.tile_selected : ''}`}
      title={item.pName}
      aria-pressed={selected}
      onClick={() => {
        onSelect(item.carProId)
      }}
    >
      <span className={styles.thumb} data-empty={!showImage || undefined} aria-hidden='true'>
        {showImage
          ? (
            <img
              src={src}
              alt=''
              loading='lazy'
              decoding='async'
              className={styles.thumb_image}
              onError={() => { setFailedSrc(src) }}
            />
            )
          : (
            <Icon
              icon='IconCategorie'
              size={20}
              color='currentColor'
              style={{ cursor: 'inherit' }}
            />
            )}
      </span>
      <span className={styles.tile_copy}>
        <span className={styles.tile_name}>{item.pName}</span>
        {showCount && (
          <span className={styles.tile_meta}>
            <span className={styles.tile_count}>{formatNumber(count)}</span>
            {' '}{count === 1 ? 'producto' : 'productos'}
          </span>
        )}
      </span>
    </button>
  )
}

/**
 * Pestañas de categoría del punto de venta: imagen (o icono por defecto),
 * nombre y número de productos. La seleccionada se resalta con el acento.
 */
export const CategoriesProducts: React.FC<CategorieProductsProps> = ({
  data = [],
  breakpoints,
  handleChangeCheck = (id) => {
    return id
  },
  manageHref,
  manageLabel = 'Ver categorías',
  showCount = true
}) => {
  return (
    <div className={styles.wrapper}>
      <div className={styles.carousel}>
        <Carousel breakpoints={breakpoints as any} pagination={false}>
          {data.map((item) => (
            <CategoryTile
              key={item.carProId}
              item={item}
              onSelect={handleChangeCheck}
              showCount={showCount}
            />
          ))}
        </Carousel>
      </div>
      {manageHref != null && manageHref !== '' && (
        <Link className={styles.manage_link} href={manageHref}>
          <Icon
            icon='IconCategorie'
            size={18}
            color='currentColor'
            style={{ cursor: 'inherit' }}
          />
          <span>{manageLabel}</span>
        </Link>
      )}
    </div>
  )
}
