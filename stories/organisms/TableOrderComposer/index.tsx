'use client'

import React, { useMemo, useState } from 'react'

import { numberFormat } from '../../../utils'
import { QuantityButton } from '../../molecules/QuantityButton'
import { SearchBar } from '../../molecules/SearchBar'
import { Skeleton } from '../../molecules/Skeleton'
import styles from './styles.module.css'

export interface ComposerProduct { pId: string, name: string, price: number }

export interface ComposerLine { pId: string, quantity: number, comment?: string }

export interface TableOrderComposerProps {
  products: ComposerProduct[]
  loading?: boolean
  submitting?: boolean
  onSubmit: (lines: ComposerLine[]) => void
  onCancel: () => void
}

const normalize = (value: string): string => value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/**
 * Builds ONE order for a table tab: search, quantities and an optional note per
 * product. Prices shown are the catalog's; the backend snapshots them.
 */
export const TableOrderComposer: React.FC<TableOrderComposerProps> = ({ products, loading = false, submitting = false, onSubmit, onCancel }) => {
  const [search, setSearch] = useState('')
  const [lines, setLines] = useState<Record<string, { quantity: number, comment: string }>>({})
  const visible = useMemo(() => {
    const term = normalize(search.trim())

    return (term === '' ? products : products.filter(product => normalize(product.name).includes(term))).slice(0, 60)
  }, [products, search])
  const selected = Object.entries(lines).filter(([, line]) => line.quantity > 0)
  const total = selected.reduce((sum, [pId, line]) => sum + (products.find(product => product.pId === pId)?.price ?? 0) * line.quantity, 0)

  const setQuantity = (pId: string, quantity: number): void =>
    setLines(state => ({ ...state, [pId]: { comment: state[pId]?.comment ?? '', quantity: Math.max(0, Math.min(quantity, 999)) } }))

  return (
    <section className={styles.composer} aria-label='Nuevo pedido'>
      <div className={styles.head}>
        <h3 className={styles.title}>Nuevo pedido</h3>
        <SearchBar placeholder='Buscar producto' handleChange={value => setSearch(value)} />
      </div>

      <ul className={styles.list}>
        {loading && Array.from({ length: 4 }, (_, index) => <li key={index}><Skeleton height={44} /></li>)}
        {!loading && visible.length === 0 && <li className={styles.empty}>Sin productos para “{search}”.</li>}
        {!loading && visible.map(product => {
          const line = lines[product.pId]

          return (
            <li key={product.pId} className={(line?.quantity ?? 0) > 0 ? styles.picked : undefined}>
              <div className={styles.row}>
                <span className={styles.name}>{product.name}<small>{numberFormat(product.price)}</small></span>
                <QuantityButton
                  quantity={line?.quantity ?? 0}
                  showNegativeButton={(line?.quantity ?? 0) > 0}
                  handleIncrement={() => setQuantity(product.pId, (line?.quantity ?? 0) + 1)}
                  handleDecrement={() => setQuantity(product.pId, (line?.quantity ?? 0) - 1)}
                />
              </div>
              {(line?.quantity ?? 0) > 0 && (
                <input
                  className={styles.comment}
                  maxLength={500}
                  placeholder='Observación (opcional)'
                  aria-label={`Observación para ${product.name}`}
                  value={line?.comment ?? ''}
                  onChange={event => setLines(state => ({ ...state, [product.pId]: { quantity: state[product.pId]?.quantity ?? 0, comment: event.target.value } }))}
                />
              )}
            </li>
          )
        })}
      </ul>

      <div className={styles.footer}>
        <button type='button' className={styles.cancel} onClick={onCancel} disabled={submitting}>Cancelar</button>
        <button
          type='button'
          className={styles.submit}
          disabled={submitting || selected.length === 0}
          onClick={() => onSubmit(selected.map(([pId, line]) => ({ pId, quantity: line.quantity, ...(line.comment.trim() !== '' ? { comment: line.comment.trim() } : {}) })))}
        >
          {submitting ? 'Enviando…' : `Enviar pedido${selected.length > 0 ? ` · ${numberFormat(total)}` : ''}`}
        </button>
      </div>
    </section>
  )
}
