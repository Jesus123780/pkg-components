'use client'
import { useRouter } from 'next/navigation'
import React, { useEffect, useState } from 'react'
import styles from './NavigationButtons.module.css'
import { Icon } from '../../atoms'
import { getGlobalStyle } from '../../../helpers'

const ICON_SIZE = 24

export const NavigationButtons: React.FC = () => {
  const router = useRouter()
  const [canGoBack, setCanGoBack] = useState<boolean>(false)

  useEffect(() => {
    const updateNavState = (): void => {
      setCanGoBack(globalThis.history.length > 1)
    }

    updateNavState()

    globalThis.addEventListener('popstate', updateNavState)
    return () => globalThis.removeEventListener('popstate', updateNavState)
  }, [])

  const handleBack = (): void => {
    router.back()
  }

  const handleForward = (): void => {
    globalThis.history.forward()
  }

  const iconColor = getGlobalStyle('--color-icons-primary')

  return (
    <div className={styles.container}>
      <button
        aria-label='Atrás'
        className={styles.button}
        disabled={!canGoBack}
        onClick={handleBack}
        title='Atrás'
        type='button'
      >
        <Icon icon='IconArrowLeft' size={ICON_SIZE} color={iconColor} />
      </button>
      <button
        aria-label='Adelante'
        className={styles.button}
        onClick={handleForward}
        title='Adelante'
        type='button'
      >
        {/* Same glyph mirrored: both arrows share weight, size and optical center. */}
        <span className={styles.mirrored}>
          <Icon icon='IconArrowLeft' size={ICON_SIZE} color={iconColor} />
        </span>
      </button>
    </div>
  )
}
