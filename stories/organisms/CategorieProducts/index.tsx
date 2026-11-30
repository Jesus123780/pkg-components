import React from 'react'
import { Carousel } from '../../molecules/Slider'
import type { Root } from './types'
import styles from './styles.module.css'
import { formatNumber } from '../../../utils/numberLocale'

interface CategorieProductsProps {
  data: Root[]
  breakpoints: Record<
  string,
  {
    slidesPerView: number | string
    spaceBetween: number | string
  }
  >
  handleChangeCheck: (id: string) => void
}


/** Productos activos de la categoría: `totalCount` del backend o, si falta, los cargados. */
const countOf = (item: Root): number => {
  const total = Number(item?.totalCount)
  if (Number.isFinite(total) && item?.totalCount !== null && item?.totalCount !== undefined) return total
  // Sin conteo del backend: los productos cargados (null = categoría vacía).
  return Array.isArray(item?.productFoodsAll) ? item.productFoodsAll.length : 0
}

/**
 * Pestañas de categoría del punto de venta: nombre + número de productos.
 * La seleccionada se resalta con el color de acento.
 */
export const CategoriesProducts: React.FC<CategorieProductsProps> = ({
  data = [],
  breakpoints,
  handleChangeCheck = (id) => {
    return id
  }
}) => {
  return (
    <div className={styles.wrapper}>
      <Carousel breakpoints={breakpoints as any} pagination={false}>
        {data.map((item) => {
          const selected = item?.checked === true
          const count = countOf(item)
          return (
            <button
              key={item.carProId}
              type='button'
              className={`${styles.tile} ${selected ? styles.tile_selected : ''}`}
              title={item.pName}
              aria-pressed={selected}
              onClick={() => {
                handleChangeCheck(item.carProId)
              }}
            >
              <span className={styles.tile_name}>{item.pName}</span>
              <span className={styles.tile_count}>
                {formatNumber(count)}
              </span>
            </button>
          )
        })}
      </Carousel>
    </div>
  )
}
