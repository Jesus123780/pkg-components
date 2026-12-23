/**
 * Location of the zxing reader binary inside THIS application's own assets. The bundler turns
 * the `new URL(...)` into an emitted, content-hashed file, so the binary is served by the POS
 * itself (Next.js, Electron, offline) and never fetched from a CDN.
 *
 * Kept in its own module because `import.meta` only exists in ESM bundles: it is imported
 * lazily, right before the heavy decoder is first needed.
 */
export const localZxingWasmUrl = (): string => new URL('zxing-wasm/reader/zxing_reader.wasm', import.meta.url).href
