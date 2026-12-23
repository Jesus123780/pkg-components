// `moduleResolution: node` does not read the package "exports" map; the engine only uses this slice.
declare module 'zxing-wasm/reader' {
  export function prepareZXingModule (options: unknown): unknown
  export function readBarcodes (image: unknown, options?: Record<string, unknown>): Promise<Array<Record<string, unknown>>>
}
