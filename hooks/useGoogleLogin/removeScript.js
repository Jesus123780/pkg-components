/**
 * @param {Document} d
 * @param {string} id
 * @returns {void}
 */
// ESLint's TypeScript return-type rule does not consume JSDoc in JavaScript.
// eslint-disable-next-line @typescript-eslint/explicit-function-return-type
export default (d, id) => {
  const element = d.getElementById(id)
  const parentNode = element?.parentNode

  if (element !== null && parentNode !== undefined) {
    parentNode.removeChild(element)
  }
}
