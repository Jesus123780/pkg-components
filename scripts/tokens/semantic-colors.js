// Superficies suaves, bordes y alias semánticos que consumen los módulos CSS.
// Claves ya en kebab-case: build-tokens les antepone `--color-`.
const semanticColors = {
  light: {
    'text-link': '#C00000',
    'neutral-border': '#e5e5e5',
    'neutral-border-strong': '#c4c4c4',
    'neutral-surface': '#f7f7f8',
    'background-surface-hover': '#f5f5f5',
    'base-light': '#ffffff',
    'text-gray': '#545454',
    'text-tertiary': '#666666',
    'state-success': '#1f7a45',
    'success-bg': '#e9f8ef',
    'feedback-success-bg': '#e9f8ef',
    'background-success-light': '#e8f7ee',
    'background-warning': '#fff8e6',
    'background-warning-light': '#fff4dc',
    'feedback-warning-bg': '#fff6e5',
    'feedback-warning': '#b45309',
    'primary-pink-bg': '#fcebea',
    'secondary-blue-light': '#e8f0ff',
    danger: '#c00000'
  },
  dark: {
    'text-link': '#ff7373',
    'neutral-border': '#2b2b2b',
    'neutral-border-strong': '#5a5f6b',
    'neutral-surface': '#1a1e27',
    'background-surface-hover': '#232831',
    'base-light': '#12151c',
    'text-gray': '#cfcfcf',
    'text-tertiary': '#b3b8c2',
    'state-success': '#57c17a',
    'success-bg': '#12291b',
    'feedback-success-bg': '#12291b',
    'background-success-light': '#12291b',
    'background-warning': '#2e2410',
    'background-warning-light': '#2e2410',
    'feedback-warning-bg': '#2e2410',
    'feedback-warning': '#d79a2a',
    'primary-pink-bg': '#351a1b',
    'secondary-blue-light': '#14233d',
    danger: '#ff7373'
  }
}

module.exports = { semanticColors }
