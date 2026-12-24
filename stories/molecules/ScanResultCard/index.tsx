'use client'

import React, { useEffect, useRef, useState } from 'react'

import { Button, Icon } from '../../atoms'
import { ProductThumbnail } from '../SelectableProductCard'
import styles from './styles.module.css'

interface ScanResultBase {
  /** Código leído (se muestra tal cual). */
  code?: string | null
  /** Cierra la tarjeta; la cámara sigue encendida. */
  onDismiss?: () => void
  className?: string
}

export interface ScanResultFound extends ScanResultBase {
  status: 'found'
  name: string
  /** Precio ya formateado con la moneda del comercio. */
  price?: string | null
  imageSrc?: string | null
  /** Unidades de este producto en el carrito. */
  quantity: number
  /** Texto corto bajo el nombre (existencias, variante…). */
  note?: string | null
  /** Motivo por el que no se puede sumar otra unidad (p. ej. «Sin más existencias»). */
  incrementBlocked?: string | null
  onIncrement: () => void
  onDecrement: () => void
}

export interface ScanResultNotFound extends ScanResultBase {
  status: 'not_found'
  /** Sin esta acción solo se informa (p. ej. sin permiso para crear productos). */
  onCreate?: () => void
}

export interface ScanResultLoading extends ScanResultBase {
  status: 'loading'
}

export type ScanResultCardProps = ScanResultFound | ScanResultNotFound | ScanResultLoading

/** Sentido del último cambio de cantidad: el número entra desde abajo al subir y desde arriba al bajar. */
const useQuantityMotion = (quantity: number): { direction: 'up' | 'down' | null, tick: number } => {
  const previous = useRef(quantity)
  const [motion, setMotion] = useState<{ direction: 'up' | 'down' | null, tick: number }>({ direction: null, tick: 0 })
  useEffect(() => {
    if (quantity === previous.current) return
    const direction = quantity > previous.current ? 'up' : 'down'
    previous.current = quantity
    setMotion(current => ({ direction, tick: current.tick + 1 }))
  }, [quantity])
  return motion
}

const FoundContent: React.FC<ScanResultFound> = ({
  name, price, imageSrc, quantity, note, incrementBlocked, onIncrement, onDecrement
}) => {
  const motion = useQuantityMotion(quantity)
  const blocked = incrementBlocked != null && incrementBlocked !== ''
  const unitLabel = quantity === 1 ? 'unidad' : 'unidades'
  return (
    <>
      <ProductThumbnail className={styles.thumbnail} size={56} src={imageSrc} />
      <div className={styles.info}>
        <strong className={styles.name} title={name}>{name}</strong>
        <span className={styles.meta}>
          {price != null && price !== '' && <span className={styles.price}>{price}</span>}
          {note != null && note !== '' && <span className={styles.note}>{note}</span>}
        </span>
        {blocked && <span className={styles.blocked} role='status'>{incrementBlocked}</span>}
      </div>
      <div className={styles.stepper} role='group' aria-label={`Cantidad de ${name}`}>
        <Button
          neutral
          padding='0'
          className={styles.step}
          title={quantity <= 1 ? 'Quitar del carrito' : 'Quitar una unidad'}
          onClick={onDecrement}
        >
          <Icon icon='IconMinus' size={18} color='currentColor' />
        </Button>
        <span className={styles.quantity} aria-live='polite' aria-atomic='true'>
          <span
            key={motion.tick}
            className={motion.direction === null ? styles.value : `${styles.value} ${styles[`value--${motion.direction}`]}`}
          >
            {quantity}
          </span>
          <span className={styles.visuallyHidden}>{unitLabel} en el carrito</span>
        </span>
        <Button
          primary
          padding='0'
          className={styles.step}
          title='Sumar una unidad'
          disabled={blocked}
          onClick={onIncrement}
        >
          <Icon icon='IconPlus' size={18} color='currentColor' />
        </Button>
      </div>
    </>
  )
}

/**
 * Resultado de la última lectura del escáner: el producto encontrado con su cantidad en el
 * carrito, o el aviso de que el código no existe con la opción de crearlo.
 *
 * Entra desde abajo. Para que vuelva a animarse al leer OTRO producto, quien la usa debe
 * darle una `key` distinta por producto o código.
 */
export const ScanResultCard: React.FC<ScanResultCardProps> = (props) => {
  const { status, code, onDismiss, className } = props
  const label = status === 'found'
    ? `Producto leído: ${props.name}`
    : status === 'not_found' ? 'Código sin producto' : 'Buscando producto'
  return (
    <section
      aria-label={label}
      className={[styles.card, styles[`card--${status}`], className].filter(Boolean).join(' ')}
      data-status={status}
    >
      {status === 'found' && <FoundContent {...props} />}

      {status === 'not_found' && (
        <>
          <span className={styles.badge} aria-hidden='true'>
            <Icon icon='IconSearch' size={22} color='currentColor' />
          </span>
          <div className={styles.info} role='status'>
            <strong className={styles.name}>No encontramos este producto</strong>
            <span className={styles.meta}>
              {code != null && code !== '' ? <span className={styles.code}>Código {code}</span> : null}
            </span>
          </div>
          {props.onCreate !== undefined && (
            <Button primary className={styles.create} iconName='IconPlus' iconSize={16} onClick={props.onCreate}>
              Crear producto
            </Button>
          )}
        </>
      )}

      {status === 'loading' && (
        <>
          <span className={`${styles.badge} ${styles.skeleton}`} aria-hidden='true' />
          <div className={styles.info} role='status'>
            <strong className={styles.name}>Buscando producto…</strong>
            <span className={styles.meta}>
              {code != null && code !== '' ? <span className={styles.code}>Código {code}</span> : null}
            </span>
          </div>
        </>
      )}

      {onDismiss !== undefined && status !== 'loading' && (
        <Button neutral padding='0' className={styles.dismiss} title='Cerrar' onClick={onDismiss}>
          <Icon icon='IconCancel' size={14} color='currentColor' />
        </Button>
      )}
    </section>
  )
}
