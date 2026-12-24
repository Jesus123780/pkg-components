/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable consistent-return */

import PropTypes from 'prop-types'
import React from 'react'
import clsx from 'clsx'
import styles from './styles.module.css'

export const InputCustomRange = ({
  value,
  min,
  max,
  step,
  onChange,
  id,
  label,
  fraction,
  description,
  margins = [1, 2],
  ...props
}) => {
  const ticks = margins.map((margin, i) => {
    return <li className={clsx(styles.tick, i <= value && styles.tickActive)} key={margin.value} />
  })

  return (
    <div className={styles.root}>
      {label && (
        <output>
          <div className={styles.label}>
            <span>
              {description || null} {fraction}
            </span>
          </div>
        </output>
      )}
      <div className={styles.slider}>
        <div
          className={styles.lowerTrack}
          style={{
            width: `${((value - min) / (max - min)) * 100}%`
          }}
        />
        <input
          aria-valuemax={max}
          aria-valuemin={min}
          aria-valuenow={value}
          className={styles.input}
          id={id}
          max={max}
          min={min}
          onChange={e => {
            onChange(Number(e.target.value))
          }}
          step={step}
          type={'range'}
          value={value}
          {...props}
        />
        <ul className={styles.ticks}>{label && ticks}</ul>
      </div>
    </div>
  )
}

InputCustomRange.defaultProps = {
  style: {}
}

InputCustomRange.propTypes = {
  description: PropTypes.any,
  fraction: PropTypes.any,
  id: PropTypes.any,
  label: PropTypes.any,
  margins: PropTypes.array,
  max: PropTypes.number.isRequired,
  min: PropTypes.number.isRequired,
  onChange: PropTypes.func,
  step: PropTypes.number.isRequired,
  style: PropTypes.object,
  value: PropTypes.number.isRequired
}
