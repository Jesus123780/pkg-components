import React, { type CSSProperties, type ReactElement, type ReactNode, type Ref } from 'react'
import styles from './styles.module.css'

export interface CollapsedLane {
  id: string
  title: string
  count: number
  icon: ReactNode
  style: CSSProperties
}

interface CollapsedGroupProps {
  titleId: string
  title: ReactNode
  lanes: readonly CollapsedLane[]
  toggleRef: Ref<HTMLButtonElement>
  /** Sin `laneId` abre el panel; con él, además lleva la vista a esa columna. */
  onExpand: (laneId?: string) => void
  /** El panel está abierto por un arrastre: solo guarda el sitio donde el riel va encima del tablero. */
  placeholder?: boolean
}

/** Panel lateral plegado: cada columna conserva nombre y total, y abre el panel al pulsarla. */
export const CollapsedGroup = ({ titleId, title, lanes, toggleRef, onExpand, placeholder = false }: CollapsedGroupProps): ReactElement => (
  <div className={styles.rail} data-placement="aside" data-collapsed data-placeholder={placeholder} aria-hidden={placeholder || undefined} role="group" aria-labelledby={placeholder ? undefined : titleId}>
    {!placeholder && <h2 id={titleId} className={styles.srOnly}>{title}</h2>}
    <button
      ref={toggleRef}
      type="button"
      className={styles.panelToggle}
      aria-expanded={false}
      aria-label="Mostrar panel"
      aria-describedby={titleId}
      title="Mostrar panel"
      onClick={() => { onExpand() }}
    >
      <PanelIcon direction="open" />
    </button>
    {lanes.map(lane => (
      <button
        key={lane.id}
        type="button"
        className={styles.railLane}
        style={lane.style}
        data-empty={lane.count === 0}
        aria-label={`Ver ${lane.title}, ${lane.count} elementos`}
        title={`Ver ${lane.title}`}
        onClick={() => { onExpand(lane.id) }}
      >
        <span className={styles.stageIcon} aria-hidden="true">{lane.icon}</span>
        <span className={styles.railCount}>{lane.count}</span>
        <span className={styles.railTitle}>{lane.title}</span>
      </button>
    ))}
  </div>
)

export const PanelIcon = ({ direction }: { direction: 'open' | 'close' }): ReactElement => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d={direction === 'open' ? 'm11 6-6 6 6 6M19 6l-6 6 6 6' : 'm13 6 6 6-6 6M5 6l6 6-6 6'} />
  </svg>
)
