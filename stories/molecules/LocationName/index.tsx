'use client'

import React from 'react'
import { useRouter } from 'next/navigation'
import PropTypes from 'prop-types'
import styles from './styles.module.css'

interface SearchProps {
  Text?: string
  children?: React.ReactNode
}

export const LocationName: React.FC<SearchProps> = ({ Text = '', children }) => {
  const location = useRouter()
  const name = location?.pathname
  const position = name?.indexOf('/')
  return <Search Text={Text || name?.substring(position + 1 || name?.length)} children={children} />
}

const Search: React.FC<SearchProps> = ({ children, Text }) => {
  return (
    <div className={styles.container}>
      <span className={styles.label}> Buscado por</span>
      {/* <span style={{ fontFamily: 'PFont-Regular', fontSize: '1.5625rem', color: PColor }}>
        &nbsp;
        {Text}
      </span> */}
      <div>{children}</div>
    </div>
  )
}

Search.propTypes = {
  Text: PropTypes.string.isRequired,
  children: PropTypes.node.isRequired
}
