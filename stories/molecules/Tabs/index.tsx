'use client'

import React, { useState, type ReactNode } from 'react'
import PropTypes from 'prop-types'
import clsx from 'clsx'
import type { CSSVariables } from '../../../types/cssVariables'
import styles from './styles.module.css'

interface TabPanelProps {
  children: ReactNode
}

const TabPanel: React.FC<TabPanelProps> = ({ children }) => {
  return (
    <div className={styles.panel} role='tabpanel' tabIndex={0}>
      {children}
    </div>
  )
}

TabPanel.propTypes = {
  children: PropTypes.node.isRequired
}

interface TabsProps {
  children: ReactNode
  /** @deprecated Sin efecto: la lista es una cuadrícula y no cambia de dirección. */
  tabBreak?: string
  /** Ancho de cada pestaña; sin valor, una sola columna. */
  width?: string | string[]
}

export const Tabs: React.FC<TabsProps> = ({ children, width }) => {
  const [selectedTab, setSelectedTab] = useState(0)
  const variables: CSSVariables = { '--tabs-columns': Array.isArray(width) ? width.join(' ') : width ?? '1fr' }

  const selectTab = (tabIndex: number) => {
    setSelectedTab(tabIndex)
  }

  return (
    <div className={styles.root}>
      <div
        className={styles.list}
        role='tablist'
        style={variables}
      >
        {React.Children.map(children, (child, index) => {
          if (React.isValidElement(child)) {
            const { label } = child.props
            return (
              <button
                aria-selected={selectedTab === index ? 'true' : 'false'}
                className={clsx(styles.tab, selectedTab === index && styles.selected)}
                onClick={() => selectTab(index)}
                role='tab'
              >
                {label}
              </button>
            )
          }
          return null
        })}
      </div>

      <div className={styles.content}>
        {React.Children.map(children, (comp, index) => {
          return selectedTab === index ? comp : null
        })}
      </div>
    </div>
  )
}
