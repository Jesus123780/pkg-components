/**
 * Estilos globales de pkg-components.
 * Importar UNA sola vez en el layout raíz del consumidor:
 *   import 'pkg-components/globals'
 * No se importan desde el barrel (index.tsx) para que Next no los duplique
 * en cada chunk CSS (layout.css, page.css, ...).
 */
import './stories/assets/public/styles.css'
import './stories/assets/public/global.light.css'
import './stories/assets/public/global.dark.css'

import 'swiper/css'
import 'swiper/css/navigation'
import 'swiper/css/pagination'
import 'swiper/css/scrollbar'

import 'react-date-range/dist/styles.css'
import 'react-date-range/dist/theme/default.css'

import 'react-grid-layout/css/styles.css'
import 'react-resizable/css/styles.css'
