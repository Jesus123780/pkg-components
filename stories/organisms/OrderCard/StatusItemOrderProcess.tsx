import clsx from 'clsx'
import PropTypes from 'prop-types'
import { BGColor } from '../../../assets/colors'
import { IconMiniCheck } from '../../../assets/icons'
import styles from './styles.module.css'

export const StatusItemOrderProcess = ({
  pulse = false,
  rejected = false,
  text = ''
}) => {
  return (
    <div
      className={clsx(styles.step, rejected ? styles.stepRejected : pulse && styles.stepDone)}
      title={text}
    >
      {!rejected && <IconMiniCheck color={BGColor} size='12px' />}
    </div>
  )
}

StatusItemOrderProcess.propTypes = {
  data: PropTypes.string,
  pulse: PropTypes.bool,
  rejected: PropTypes.bool,
  text: PropTypes.string
}
