import PropTypes from 'prop-types'
import React, {
  memo,
  useEffect,
  useLayoutEffect,
  useRef
} from 'react'
import clsx from 'clsx'
import styles from './styles.module.css'

const usePrevious = (value) => {
  const ref = useRef()

  // Store current value in ref
  useEffect(() => {
    ref.current = value
  }, [value]) // Only re-run if value changes

  // Return previous value (happens before update in useEffect above)
  return ref.current
}

export const SingleOTPInputComponent = (props) => {
  const { focus, autoFocus, className, ...rest } = props
  const inputRef = useRef(null)
  const prevFocus = usePrevious(!!focus)
  useLayoutEffect(() => {
    if (inputRef.current) {
      if (focus && autoFocus) {
        inputRef.current.focus()
      }
      if (focus && autoFocus && focus !== prevFocus) {
        inputRef.current.focus()
        inputRef.current.select()
      }
    }
  }, [autoFocus, focus, prevFocus])

  return (
    <div className={styles.content}>
      <input ref={inputRef} {...rest} className={clsx(styles.input, className as string | undefined)} />
    </div>
  )
}

SingleOTPInputComponent.propTypes = {
  autoFocus: PropTypes.any,
  className: PropTypes.string,
  focus: PropTypes.any
}

const SingleOTPInput = memo(SingleOTPInputComponent)
export default SingleOTPInput
