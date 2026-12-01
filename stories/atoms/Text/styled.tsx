import styled from 'styled-components'
import { type TextFont } from '.'

const fontFamilies: Record<TextFont, string> = {
  regular: 'PFont-Regular',
  medium: 'PFont-Medium',
  semibold: 'PFont-Medium',
  bold: 'PFont-Bold',
  light: 'PFont-Light'
}

export const CustomText = styled.span<{ font?: TextFont }>`
  color: ${(props) => props.color};
  font-family: ${(props) => {
    const selectedFont = props.font ?? 'regular'
    return fontFamilies[selectedFont] ?? 'PFont-Regular'
  }}, 'Nunito Sans', system-ui, sans-serif;
`
