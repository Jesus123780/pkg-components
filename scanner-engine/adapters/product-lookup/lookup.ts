/** Outcome of resolving a confirmed code against the catalogue of the active store. */
export type LookupResult<Product> =
  | { status: 'found', product: Product }
  | { status: 'ambiguous', products: Product[] }
  | { status: 'not_found' }
  | { status: 'error', message: string }

/**
 * Port to the catalogue. The implementation belongs to the consumer (GraphQL, REST, memory):
 * it must query by exact code inside the active store and may honour `signal`.
 */
export type ProductLookupPort<Product> = (code: string, signal: AbortSignal) => Promise<LookupResult<Product>>

export interface LookupCoordinatorOptions {
  /** Entries kept in the positive cache (default 64). Not-found and errors are never cached. */
  cacheSize?: number
  /** Positive entries older than this are queried again (default 15 s): prices and stock move. */
  cacheTtlMs?: number
  now?: () => number
}

export interface LookupCoordinator<Product> {
  /** Resolves a code. Concurrent calls for the same code share one request. */
  find: (code: string) => Promise<LookupResult<Product>>
  /** Drops cached entries (all of them, or one code) after a catalogue change. */
  invalidate: (code?: string) => void
  /** Cancels everything in flight and empties the cache (store/session change, scanner closed). */
  reset: () => void
}

/**
 * Sits between confirmed readings and the catalogue: one request per code at a time, a small
 * bounded cache for repeated scans, cancellation of requests nobody is waiting for. It only
 * ever sees confirmed readings, so the catalogue is never queried per frame.
 *
 * @param lookup - Catalogue port.
 * @param options - Cache limits.
 */
export const createLookupCoordinator = <Product>(
  lookup: ProductLookupPort<Product>,
  options: LookupCoordinatorOptions = {}
): LookupCoordinator<Product> => {
  const cacheSize = options.cacheSize ?? 64
  const cacheTtlMs = options.cacheTtlMs ?? 15_000
  const now = options.now ?? (() => Date.now())
  let cache: Array<{ code: string, at: number, result: LookupResult<Product> }> = []
  let pending: Array<{ code: string, promise: Promise<LookupResult<Product>>, controller: AbortController }> = []

  return {
    find: (code: string) => {
      const time = now()
      for (let i = 0; i < cache.length; i++) {
        if (cache[i].code === code && time - cache[i].at <= cacheTtlMs) { return Promise.resolve(cache[i].result) }
      }
      for (let i = 0; i < pending.length; i++) {
        if (pending[i].code === code) { return pending[i].promise }
      }
      const controller = new AbortController()
      const entry = {
        code,
        controller,
        promise: lookup(code, controller.signal)
          .catch((error: unknown): LookupResult<Product> => ({ status: 'error', message: error instanceof Error ? error.message : 'lookup failed' }))
          .then((result) => {
            pending = pending.filter(item => item !== entry)
            if (!controller.signal.aborted && (result.status === 'found' || result.status === 'ambiguous')) {
              cache = cache.filter(item => item.code !== code)
              cache.push({ code, at: now(), result })
              if (cache.length > cacheSize) { cache = cache.slice(cache.length - cacheSize) }
            }
            return result
          })
      }
      pending.push(entry)
      return entry.promise
    },
    invalidate: (code?: string) => {
      cache = code === undefined ? [] : cache.filter(item => item.code !== code)
    },
    reset: () => {
      for (let i = 0; i < pending.length; i++) { pending[i].controller.abort() }
      pending = []
      cache = []
    }
  }
}
