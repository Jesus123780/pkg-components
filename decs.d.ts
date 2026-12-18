declare module 'react-beautiful-dnd'

declare module '*.module.css' {
  const classes: { readonly [key: string]: string }
  export default classes
}

/**
 * Hojas de estilo importadas solo por efecto (`import 'react-date-range/dist/theme/default.css'`).
 * Con `noUncheckedSideEffectImports` (activo por defecto desde TypeScript 6) cada import de efecto
 * debe resolverse a un módulo; los CSS los procesa el bundler, no TypeScript.
 */
declare module '*.css'
// Hojas de estilo publicadas sin extensión `.css` en su ruta de export.
declare module 'swiper/css'
declare module 'swiper/css/*'
declare module 'gridstackcore/styles'

/**
 * Imágenes importadas como módulo. Vite (Storybook) las resuelve a una URL y Next.js a un
 * objeto `{ src, width, height }`: el consumidor debe contemplar ambas formas.
 */
type ImportedImage = string | { src: string, width: number, height: number, blurDataURL?: string }
declare module '*.png' { const image: ImportedImage; export default image }
declare module '*.jpg' { const image: ImportedImage; export default image }
declare module '*.jpeg' { const image: ImportedImage; export default image }
declare module '*.webp' { const image: ImportedImage; export default image }
declare module '*.svg' { const image: ImportedImage; export default image }
