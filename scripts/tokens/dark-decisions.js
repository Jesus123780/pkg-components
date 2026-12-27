const { darkChoices: choices } = require('./choices')
const { semanticColors } = require('./semantic-colors')

const {
  color: {
    brand,
    base,
    gradient
  },
  boxShadow,
  borderWidth,
  borderRadius,
  filter,
  fontFamily,
  fontSize,
  fontSizeTitles,
  fontWeight,
  lineHeight,
  letterSpacing,
  opacity,
  width,
  zIndex
} = choices

const decisions = {
  color: {
    ...semanticColors.dark,
    base: {
      black: base.mineShaft,
      white: base.white,
      transparent: base.transparent
    },
    loaders: {
      background: brand.backgroundLoader,
      foreGround: brand.foreGroundLoader
    },
    primary: {
      red: brand.alizarinCrimson,
      red2: brand.guardsmanRed,
      // blue: brand.blue,
      redDark: brand.tabasco,
      // blueHeader: brand.blueGradient,
      redHeader: brand.redGradient,
      redQtyButton: brand.redGradientButton,
      redBg: brand.chablis,
      disabled: brand.paleSlate,
      pinkLight: brand.pinkLight,
      redDarker: brand.darkerRed
    },
    secondary: {
      blue: brand.deepCerulean,
      blue2: brand.blueLagoon,
      blueDark: brand.blueStone,
      blueBg: brand.foam
    },
    neutral: {
      black: brand.mineShaft,
      gray: brand.mercury,
      grayLight: brand.wildSand,
      grayDark: brand.doveGray,
      graySilver: brand.silver,
      grayWhite: brand.alabaster,
      white: brand.white
    },
    campaigns: {
      red: brand.lust,
      black: brand.heavyMetal,
      blue: brand.blueTag,
      orange: brand.orangeTag,
      yellow: brand.schoolBusYellow,
      turquoise: brand.turquoise
    },
    feedback: {
      successLight: brand.kellyGreen,
      successDark: brand.japaneseLaurel,
      errorLight: brand.red,
      errorDark: brand.kuCrimson,
      warningLight: brand.fuelYellow,
      warningDark: brand.meteor
    },
    gradients: {
      shimmer: gradient.shimmer,
      skeleton: gradient.skeleton
    },
    text: {
      primary: brand.lust,
      secondary: brand.easternBlue,
      grayLight: brand.steel,
      inactive: brand.silver,
      black: brand.bokaraGray,
      white: brand.white,
      success: brand.japaneseLaurel,
      error: brand.kuCrimson,
      warning: brand.meteor,
      crispyMintGreen: brand.crispyMintGreen
    },
    background: {
      primary: brand.lust,
      primaryLight: brand.chablis,
      secondary: brand.deepCerulean,
      secondaryLight: brand.foam,
      gray: brand.mercury,
      grayLight: brand.whiteSmoke,
      white: brand.white,
      overline: brand.overline,
      selection: brand.selection,
      pink: brand.sweetPink,
      success: brand.pigmentGreen,
      whiteIce: brand.whiteIce
    },
    icons: {
      primary: brand.alizarinCrimson,
      secondary: brand.deepCerulean,
      gray: brand.doveGray,
      grayLight: brand.silver,
      black: brand.mineShaft,
      white: brand.white,
      success: brand.kellyGreen,
      error: brand.red,
      warning: brand.fuelYellow
    }
  },
  fontFamily: {
    sans: fontFamily.sans,
    regular: fontFamily.regular,
    medium: fontFamily.medium,
    bold: fontFamily.bold
  },
  fontSize: {
    base: fontSize.base,
    xs: fontSize.xs,
    '2xs': fontSize['2xs'],
    sm: fontSize.sm,
    md: fontSize.md,
    lg: fontSize.lg,
    xl: fontSize.xl,
    '2xl': fontSize['2xl'],
    '3xl': fontSize['3xl'],
    '5xl': fontSize['5xl'],
    '6xl': fontSize['6xl'],
    '9xl': fontSize['9xl'],
    '10xl': fontSize['10xl']
  },
  spacing: {
    none: 0,
    xs: '0.125rem',
    sm: '0.25rem',
    md: '0.5rem',
    lg: '0.75rem',
    xl: '1rem',
    '2xl': '1.5rem',
    '3xl': '2rem',
    '4xl': '3rem',
    '5xl': '3.5rem',
    '6xl': '4rem',
    '7xl': '5rem',
    '8xl': '6rem',
    '9xl': '7rem',
    '10xl': '8rem'
  },
  fontSizeTitles: {
    base: fontSizeTitles.base,
    '2xs': fontSizeTitles['2xs'],
    '3xs': fontSizeTitles['3xs'],
    xs: fontSizeTitles.xs,
    sm: fontSizeTitles.sm,
    md: fontSizeTitles.md,
    md2: fontSizeTitles.md2,
    lg: fontSizeTitles.lg,
    xl: fontSizeTitles.xl,
    '2xl': fontSizeTitles['2xl']
  },
  fontWeight: {
    none: fontWeight.none,
    hairline: fontWeight.hairline,
    thin: fontWeight.thin,
    light: fontWeight.light,
    normal: fontWeight.normal,
    medium: fontWeight.medium,
    semibold: fontWeight.semibold,
    bold: fontWeight.bold,
    extrabold: fontWeight.extrabold,
    black: fontWeight.black
  },
  lineHeight: {
    none: lineHeight.none,
    xs: lineHeight.xs,
    '2xs': lineHeight['2xs'],
    sm: lineHeight.sm,
    md: lineHeight.md,
    lg: lineHeight.lg,
    xl: lineHeight.xl,
    '2xl': lineHeight['2xl'],
    '3xl': lineHeight['3xl'],
    '4xl': lineHeight['4xl'],
    '5xl': lineHeight['5xl'],
    '6xl': lineHeight['6xl'],
    '9xl': lineHeight['9xl'],
    '10xl': lineHeight['10xl']
  },
  letterSpacing: {
    tightest: letterSpacing.tightest,
    tighter: letterSpacing.tighter,
    tight: letterSpacing.tight,
    normal: letterSpacing.normal,
    wider: letterSpacing.wider,
    widest: letterSpacing.widest
  },
  boxShadow: {
    none: boxShadow.none,
    xs: boxShadow.xs,
    '2xs': boxShadow['2xs'],
    sm: boxShadow.sm,
    md: boxShadow.md,
    lg: boxShadow.lg,
    xl: boxShadow.xl,
    red_rose: boxShadow.redRose,
    red: boxShadow.red,
    blue: boxShadow.blue
  },
  filter: {
    none: filter.none,
    xs: filter.xs
  },
  borderRadius: {
    none: borderRadius.none,
    '2xs': borderRadius['2xs'],
    xs: borderRadius.xs,
    sm: borderRadius.sm,
    md: borderRadius.md,
    lg: borderRadius.lg,
    full: borderRadius.full
  },
  borderWidth: {
    none: borderWidth.none,
    xs: borderWidth.xs,
    md: borderWidth.md,
    lg: borderWidth.lg,
    xl: borderWidth.xl
  },
  opacity: {
    0: opacity['0'],
    25: opacity['25'],
    40: opacity['40'],
    50: opacity['50'],
    75: opacity['75'],
    100: opacity['100']
  },
  width: {
    maxDesktop: width.maxDesktop,
    maxMobile: width.maxMobile
  },
  zIndex: {
    auto: zIndex.auto,
    '-2': zIndex['-2'],
    '-1': zIndex['-1'],
    0: zIndex['0'],
    5: zIndex['5'],
    10: zIndex['10'],
    20: zIndex['20'],
    30: zIndex['30'],
    40: zIndex['40'],
    50: zIndex['50'],
    999: zIndex['999'],
    9999: zIndex['9999'],
    99999: zIndex['99999'],
    high: zIndex.high,
    modal: zIndex.modal,
    toast: zIndex.toast
  }
}
module.exports = decisions
