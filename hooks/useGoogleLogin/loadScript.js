/**
 * @param {Document} d
 * @param {string} s
 * @param {string} id
 * @param {string} jsSrc
 * @param {GlobalEventHandlers['onload']} cb
 * @param {GlobalEventHandlers['onerror']} onError
 * @returns {void}
 */
// ESLint's TypeScript return-type rule does not consume JSDoc in JavaScript.
// eslint-disable-next-line @typescript-eslint/explicit-function-return-type
export default (d, s, id, jsSrc, cb, onError) => {
  const element = d.getElementsByTagName(s)[0]
  const fjs = element
  const parentNode = fjs?.parentNode
  let js = element
  js = d.createElement(s)
  js.id = id
  js.src = jsSrc
  if (parentNode !== null && parentNode !== undefined) {
    parentNode.insertBefore(js, fjs)
  } else {
    d.head.appendChild(js)
  }
  js.onerror = onError
  js.onload = cb
}
