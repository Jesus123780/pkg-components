import React from 'react'
import styles from './styles.module.css'

interface BurgerProps {
  /** `open` convierte las líneas en una X. */
  status?: string
  handleOpenMenu?: () => void
}

export const Burger = ({
  status = '',
  handleOpenMenu = () => undefined
}: BurgerProps): React.ReactElement => {
  const lineClassName = status === 'open' ? styles.burger_open : undefined
  return (
    <div className={styles.burger}>
      <button
        className={styles.burger_button}
        type='button'
        aria-label='Abrir menú'
        onClick={handleOpenMenu}
      >
        <span aria-hidden='true' className={lineClassName}></span>
        <span aria-hidden='true' className={lineClassName}></span>
        <span aria-hidden='true' className={lineClassName}></span>
      </button>
    </div>
  )
}
