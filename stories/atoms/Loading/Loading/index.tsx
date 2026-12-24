'use client'

import React from 'react'
import styles from './styles.module.css'

interface LoadingProps {
  bgColor?: string
}

const Loading: React.FC<LoadingProps> = ({
  bgColor = '#7777774e'
}) => {
  return (
    <div className={styles.overlay} role="loading" style={{ backgroundColor: bgColor }}>
      <span className={styles.loader}></span>
    </div>
  )
}

const SpinnerColor: React.FC = () => {
  return (
    <div className={styles.overlay}>
      <div className={styles.spinnerBox}>
        <svg
          className={styles.spinner}
          height='65px'
          viewBox='0 0 66 66'
          width='65px'
          xmlns='http://www.w3.org/2000/svg'
        >
          <circle
            className={styles.path}
            cx='33'
            cy='33'
            fill='none'
            r='30'
            strokeLinecap='round'
            strokeWidth='6'
          ></circle>
        </svg>
      </div>
    </div>
  )
}

const SpinnerColorJust: React.FC = () => {
  return (
    <div className={styles.overlay}>
      <div className={styles.spinnerBox}>
        <svg
          className={styles.spinner}
          height='50px'
          viewBox='0 0 66 66'
          width='50px'
          xmlns='http://www.w3.org/2000/svg'
        >
          <circle
            className={styles.path}
            cx='33'
            cy='33'
            fill='none'
            r='30'
            strokeLinecap='round'
            strokeWidth='6'
          ></circle>
        </svg>
      </div>
    </div>
  )
}

export { Loading, SpinnerColor, SpinnerColorJust }
