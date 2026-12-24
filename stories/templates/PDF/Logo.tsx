import React from 'react'
import { Svg, Path } from '@react-pdf/renderer'
import { LOGO_COLOR, LOGO_PATH, LOGO_VIEW_BOX } from '../../../assets/icons/logoPath'
interface LogoPDFSvgProps {
  color?: string
  size?: number
  style?: object
}
export const LogoPDF: React.FC<LogoPDFSvgProps> = ({
  color = LOGO_COLOR,
  size = 100,
  style,
  ...rest
}) => (
  <Svg
    fill={color}
    height={size}
    style={style}
    viewBox={LOGO_VIEW_BOX}
    width={size}
    {...rest}
  >
    <Path d={LOGO_PATH} fill={color} fillRule='evenodd' />
  </Svg>
)
