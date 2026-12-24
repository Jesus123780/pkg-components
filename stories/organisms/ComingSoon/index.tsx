import React from 'react'
import { useRouter } from 'next/navigation'
import { RippleButton } from '../../atoms'
import styles from './styles.module.css'

export const ComingSoon = () => {
  const router = useRouter()

  return (
    <div className={styles.container}>
      <div className={styles.content}>
        <h1 className={styles.message}>Muy pronto <span className={styles.icon}>🚀</span></h1>
        <RippleButton onClick={() => { return router.back() }} widthButton='200px' >Regresar</RippleButton>
      </div>
    </div>
  )
}
