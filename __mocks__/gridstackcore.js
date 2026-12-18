// Stub de gridstackcore para Jest: el paquete no resuelve en el entorno de pruebas.

// eslint-disable-next-line
const React = require('react')

module.exports = {
  __esModule: true,
  // eslint-disable-next-line
  GridStack: ({ children }) => React.createElement(React.Fragment, null, children),
  collisionModeType: {},
  dragModeType: {},
  placeNewComponent: jest.fn()
}
