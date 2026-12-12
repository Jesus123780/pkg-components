import qrCode from 'qrcode'

/** @param {string} text @returns {Promise<string>} */
// ESLint's TypeScript rule does not recognize JSDoc return annotations in JS.
// eslint-disable-next-line @typescript-eslint/explicit-function-return-type
export const generateQRCodeImage = async (text) => {
  try {
    const qrDataURL = await qrCode.toDataURL(text)
    return qrDataURL
  } catch (error) {
    console.error('Error generating QR code:', error)
    return ''
  }
}
