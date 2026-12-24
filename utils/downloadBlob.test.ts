import { downloadBlob } from './downloadBlob'

describe('downloadBlob', () => {
  const blob = new Blob(['x'])
  let clicked: { href: string, download: string, attached: boolean } | null
  let click: jest.SpyInstance
  const create = jest.fn(() => 'blob:report')
  const revoke = jest.fn()

  beforeEach(() => {
    jest.useFakeTimers()
    clicked = null
    create.mockClear().mockReturnValue('blob:report')
    revoke.mockClear()
    Object.assign(URL, { createObjectURL: create, revokeObjectURL: revoke })
    click = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      clicked = { href: this.href, download: this.download, attached: this.isConnected }
    })
  })
  afterEach(() => {
    jest.useRealTimers()
    click.mockRestore()
  })

  it('downloads the content with its name and leaves nothing in the page', () => {
    downloadBlob(blob, 'reporte ñ.xlsx')
    expect(create).toHaveBeenCalledWith(blob)
    expect(clicked).toEqual({ href: 'blob:report', download: 'reporte ñ.xlsx', attached: true })
    expect(document.querySelector('a')).toBeNull()
  })

  it('releases the file later, not while the browser is still reading it', () => {
    downloadBlob(blob, 'a.pdf')
    jest.advanceTimersByTime(39_999)
    expect(revoke).not.toHaveBeenCalled()
    jest.advanceTimersByTime(1)
    expect(revoke).toHaveBeenCalledWith('blob:report')
  })

  it('without a name uses «download»', () => {
    downloadBlob(blob, '')
    expect(clicked?.download).toBe('download')
  })

  it('cleans up even when the click fails', () => {
    click.mockImplementation(() => { throw new Error('blocked') })
    expect(() => { downloadBlob(blob, 'a.pdf') }).toThrow('blocked')
    expect(document.querySelector('a')).toBeNull()
    jest.advanceTimersByTime(40_000)
    expect(revoke).toHaveBeenCalledTimes(1)
  })
})
