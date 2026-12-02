export const linkRedirect = (): void => {
  globalThis.window = Object.create(window)

  Object.defineProperty(window, 'location', {
    value: {
      href: 'localhost'
    } satisfies Pick<Location, 'href'>,
    writable: true
  })

  Object.defineProperty(window, 'crypto', {
    value: {
      getRandomValues: (): number => 10
    }
  })
}
