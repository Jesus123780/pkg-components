import React, { type JSX, useRef, useState } from 'react'
import stylesInitial from './styles.module.css'
import stylesSimple from './simpleStyles.module.css'
import stylesLine from './stylesLine.module.css'

interface StepperProps {
  mode?: 'initial' | 'simple' | 'line'
  active: number
  steps: string[] | JSX.Element[]
  style?: React.CSSProperties
  onOver?: boolean
  onClick: (step: number) => void
  /** Nombre accesible del grupo de pestañas. */
  ariaLabel?: string
}

/**
 * Control segmentado / pestañas con indicador deslizante.
 * Semántica de `tablist`: flechas ←/→, Inicio/Fin y foco visible.
 */
export const Stepper: React.FC<StepperProps> = ({
  mode = 'initial',
  active,
  steps = [''],
  style,
  onOver = false,
  onClick,
  ariaLabel
}) => {
  const styles = {
    initial: stylesInitial,
    simple: stylesSimple,
    line: stylesLine
  }[mode]

  const stepCount = steps.length
  const containerStyle: React.CSSProperties & { '--step-count': string } = {
    ...style,
    '--step-count': String(stepCount),
    borderBottom: mode === 'line' ? '2px solid var(--color-neutral-gray, #f5f0eb)' : undefined
  }
  const [hoverIndex, setHoverIndex] = useState<number | null>(null)
  const tabRefs = useRef<Array<HTMLDivElement | null>>([])

  // El indicador sigue al hover (si `onOver`) o a la pestaña activa.
  const currentIndex = hoverIndex ?? active

  const focusAndSelect = (index: number): void => {
    tabRefs.current[index]?.focus()
    onClick(index)
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>, index: number): void => {
    const last = stepCount - 1
    const moves: Record<string, number> = {
      ArrowRight: index >= last ? 0 : index + 1,
      ArrowLeft: index <= 0 ? last : index - 1,
      Home: 0,
      End: last
    }
    if (event.key in moves) {
      event.preventDefault()
      focusAndSelect(moves[event.key])
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onClick(index)
    }
  }

  return (
    <div
      className={styles.container}
      role='tablist'
      aria-label={ariaLabel}
      aria-orientation='horizontal'
      style={containerStyle}
    >
      {steps.map((title, index) => {
        const selected = index === active
        return (
          <div
            key={typeof title === 'string' ? title : index}
            ref={node => { tabRefs.current[index] = node }}
            className={`${styles.tabs} ${selected ? `active ${styles.active ?? ''}` : ''}`}
            role='tab'
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onClick(index)}
            onKeyDown={event => onKeyDown(event, index)}
            onMouseEnter={() => onOver && setHoverIndex(index)}
            onMouseLeave={() => onOver && setHoverIndex(null)}
          >
            <span
              className={`${styles.text} ${currentIndex === index ? styles.activeText : ''}`}
              style={{ userSelect: 'none' }}
            >
              {title}
            </span>
          </div>
        )
      })}

      <span
        aria-hidden='true'
        className={styles.slider}
        style={{
          left: `calc(${currentIndex} * ((100% - 8px) / ${stepCount}) + 4px)`,
          width: `calc((100% - 8px) / ${stepCount})`
        }}
      />
    </div>
  )
}
