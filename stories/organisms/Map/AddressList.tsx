import PropTypes from 'prop-types'
import React from 'react'
import clsx from 'clsx'
import styles from './styles.module.css'

export const AddressList = ({ address }) => {
  return (
    <div>
      <div className={clsx(styles.location, styles.locationSelected, styles.locationOpen)}>
        <div className={styles.locationOptions}>
          {/* <Button onClick={() => { return HandleDeleteUserLocations(index) }}><IconDelete color={PColor} size={30} /></Button> */}
        </div>
        asdafdsdf
        <div className={styles.locationDetail}>
          <div>
            <span className={styles.text}> {address?.description}</span>
          </div>
        </div>
        {/* <div style={{ display: 'contents' }}><Button onClick={() => { return setShow(index === show ? false : index) }}><IconDost color={show === index ? PColor : '#CCC'} size={30} /></Button></div> */}
      </div>

    </div>
  )
}

AddressList.propTypes = {
  address: PropTypes.shape({
    description: PropTypes.any
  })
}
