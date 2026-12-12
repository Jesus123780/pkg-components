import type { CSSProperties, HTMLAttributes, ReactElement, ReactNode } from 'react'

import styles from './TreeConnector.module.css'

/** Supported visual treatments for the connector line. */
export type TreeConnectorVariant = 'solid' | 'dashed' | 'dotted' | 'rounded'

/** Props for a visual-only nested list of related content. */
export interface TreeConnectorProps extends HTMLAttributes<HTMLUListElement> {
  /** Nested items. Use `TreeConnector.Item` for each direct child. */
  children?: ReactNode
  /** Horizontal indentation added at each nesting level, in pixels. */
  indentation?: number
  /** Gap between sibling items, in pixels. */
  gap?: number
  /** Decorative connector color. Defaults to a neutral design token. */
  lineColor?: string
  /** Decorative connector thickness, in pixels. */
  lineWidth?: number
  /** Connector corner radius, in pixels. */
  lineRadius?: number
  /** Connector line style. */
  variant?: TreeConnectorVariant
}

/** Props for one semantic list item in a TreeConnector. */
export interface TreeConnectorItemProps extends HTMLAttributes<HTMLLIElement> {
  /** Content belonging to this branch. */
  children: ReactNode
  /** Hide this item's decorative branch while preserving its indentation. */
  hideConnector?: boolean
}

type ConnectorStyle = CSSProperties & {
  '--tree-indent': string
  '--tree-gap': string
  '--tree-line-color': string
  '--tree-line-width': string
  '--tree-line-radius': string
}

function TreeConnectorRoot ({
  children,
  className,
  indentation = 20,
  gap = 8,
  lineColor = 'var(--color-neutral-gray-silver, #d9dde3)',
  lineWidth = 1.25,
  lineRadius = 8,
  variant = 'solid',
  style,
  ...props
}: TreeConnectorProps): ReactElement {
  const connectorStyle: ConnectorStyle = {
    ...style,
    '--tree-indent': `${Math.max(0, indentation)}px`,
    '--tree-gap': `${Math.max(0, gap)}px`,
    '--tree-line-color': lineColor,
    '--tree-line-width': `${Math.max(0, lineWidth)}px`,
    '--tree-line-radius': `${Math.max(0, lineRadius)}px`
  }

  return (
    <ul
      {...props}
      className={[styles.tree, styles[variant], className].filter(Boolean).join(' ')}
      style={connectorStyle}
    >
      {children}
    </ul>
  )
}

function TreeConnectorItem ({ children, className, hideConnector = false, ...props }: TreeConnectorItemProps): ReactElement {
  return (
    <li
      {...props}
      className={[styles.item, hideConnector ? styles.hiddenConnector : '', className].filter(Boolean).join(' ')}
    >
      {children}
    </li>
  )
}

/** Visual hierarchy helper. It adds no interaction or domain behavior. */
export const TreeConnector = Object.assign(TreeConnectorRoot, { Item: TreeConnectorItem })
