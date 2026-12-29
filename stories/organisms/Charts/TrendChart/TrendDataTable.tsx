import React, { useState } from 'react'
import type { ResolvedTrendSeries } from './model'
import styles from './TrendChart.module.css'
import type { TrendPointStatus } from './types'

interface TrendDataTableProps {
  caption: string
  labels: readonly string[]
  tooltipLabels?: readonly string[]
  series: readonly ResolvedTrendSeries[]
  statuses?: readonly TrendPointStatus[]
}

/** The same figures as text: the chart never is the only way to read them. */
export const TrendDataTable: React.FC<TrendDataTableProps> = ({ caption, labels, tooltipLabels, series, statuses }) => {
  const [open, setOpen] = useState(false)
  return (
    <details className={styles.tablePanel} onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary>Ver los datos en tabla</summary>
      {open && (
        <div aria-label='Valores por intervalo' className={styles.tableScroll} role='region' tabIndex={0}>
          <table>
            <caption>{caption}</caption>
            <thead>
              <tr>
                <th scope='col'>Intervalo</th>
                {series.map((item) => <th key={item.id} scope='col'>{item.label}</th>)}
              </tr>
            </thead>
            <tbody>
              {labels.map((label, index) => (
                <tr key={index}>
                  <th scope='row'>{tooltipLabels?.[index] ?? label}{statuses?.[index] === 'open' ? ' · En curso' : ''}</th>
                  {series.map((item) => {
                    const value = item.data[index].value
                    return (
                      <td key={item.id}>
                        {value === null
                          ? (statuses?.[index] === 'future' ? 'Sin iniciar' : 'Sin dato')
                          : item.formatValue(value, index)}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </details>
  )
}
