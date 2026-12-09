import React, { type FC } from 'react'
import { Text } from '../../atoms'
import { getGlobalStyle } from '../../../utils'
import styles from './HeaderSteps.module.css'

interface HeaderStepsProps {
  active?: number
  steps: string[]
  /** Optional counter per step (same order as `steps`); falsy values render nothing. */
  badges?: Array<string | number | null | undefined>
  /** Accessible name of the tablist. */
  ariaLabel?: string
  overActive?: number | null
  style?: React.CSSProperties
  handleOverActive?: (index: number) => void
  setActive?: (index: number) => void
}

export const HeaderSteps: FC<HeaderStepsProps> = ({
  active = 0,
  steps = [],
  badges = [],
  ariaLabel,
  overActive = null,
  handleOverActive = (index) => {
    return index
  },
  setActive = (index) => {
    return index
  },
  style = {}
}) => {
  const tabWidth = 100 / steps.length
  return (
    <div style={style} className={styles.header_step} role='tablist' aria-label={ariaLabel}>
      {steps.map((title, index) => {
        return (
          <div
            className={`${styles.tabs} ${
              index === overActive && styles.slider__active
            }`}
            key={title}
            role='tab'
            aria-selected={index === active}
            tabIndex={index === active ? 0 : -1}
            onClick={() => {
              setActive(index)
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault()
                setActive(index)
              } else if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
                event.preventDefault()
                const next = (index + (event.key === 'ArrowRight' ? 1 : -1) + steps.length) % steps.length
                setActive(next)
                const tabs = event.currentTarget.parentElement?.querySelectorAll<HTMLElement>('[role="tab"]')
                tabs?.[next]?.focus()
              }
            }}
            onMouseLeave={() => {
              handleOverActive(active)
            }}
            onMouseOver={() => {
              handleOverActive(index)
            }}
          >
            <Text
              as='h2'
              className={styles.text}
              size='md'
              align='center'
              weight='normal'
              style={{
                userSelect: 'none',
                fontWeight: getGlobalStyle('--font-weight-bold'),
                color:
                  index === active
                    ? getGlobalStyle('--color-primary-red')
                    : getGlobalStyle('--color-text-gray-light')
              }}
            >
              {title}
              {badges[index] !== undefined && badges[index] !== null && badges[index] !== '' && (
                <span className={styles.badge}>{badges[index]}</span>
              )}
            </Text>
          </div>
        )
      })}
      <span
        className={`${styles.slider}`}
        style={{
          left: `${active * tabWidth}%`,
          width: `${tabWidth}%`
        }}
      ></span>
    </div>
  )
}
