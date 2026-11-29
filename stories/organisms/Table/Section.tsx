import React, { forwardRef, useMemo } from 'react'
import styles from './section.module.css'

export interface SectionProps extends React.HTMLAttributes<HTMLDivElement> {
  columnWidth: Array<{ width?: string }>
  bgRow?: number | string
  padding?: string
  odd?: boolean
  children: React.ReactNode
}

export const Section = forwardRef<HTMLDivElement, SectionProps>(({
  columnWidth, children, padding = '0', odd = false, bgRow, className, style, role = 'row', ...rest
}, ref) => {
  const template = useMemo(() => (columnWidth.length > 0) ? columnWidth.map(col => col.width ?? 'minmax(0, 1fr)').join(' ') : 'minmax(0, 1fr)', [columnWidth])
  const backgroundClass = typeof bgRow === 'number' ? styles[`sectionBg${bgRow}`] ?? '' : ''
  return (
    <div {...rest} ref={ref} role={role}
      className={[styles.section, odd ? styles.sectionOdd : '', backgroundClass, className ?? ''].filter(Boolean).join(' ')}
      style={{ padding, ...(typeof bgRow === 'string' ? { backgroundColor: bgRow } : {}), ...style, gridTemplateColumns: `var(--table-grid-template, ${template})` }}>
      {children}
    </div>
  )
})
Section.displayName = 'Section'
export default Section
