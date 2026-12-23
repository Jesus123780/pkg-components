/**
 * Scanner engine: framework-free barcode/QR recognition for the POS.
 * React bindings live in `./adapters/react`; nothing here imports React.
 */
export * from './adapters/product-lookup/lookup'
export * from './application/engine'
export * from './domain/confirmation'
export * from './domain/duplicates'
export * from './domain/profiles'
export * from './domain/types'
export * from './domain/validation'
export * from './infrastructure/browser'
export { createBrowserCamera, createVideoFrameSource, visibleVideoRect } from './infrastructure/camera/browserCamera'
export { createLinearDecoder, decodeLinear } from './infrastructure/decoders/linearDecoder'
export { createNativeDecoder } from './infrastructure/decoders/nativeDecoder'
export { createZxingWasmDecoder } from './infrastructure/decoders/zxingWasmDecoder'
export { measureQuality, toLuma } from './infrastructure/image/luma'
export * from './infrastructure/keyboard/wedge'
