import React from 'react'
import { render, fireEvent, screen } from '@testing-library/react'
import '@testing-library/jest-dom'
import { LateralModal } from './index'
import { QuantityButtonFloat } from '../QuantityButtonFloat'

jest.mock('./styles.module.css', () => ({}))
jest.mock('../QuantityButtonFloat/styles.module.css', () => ({}))
jest.mock('../QuantityButtonFloat/helpers/styles.module.css', () => ({}))
jest.mock('./useSlideTransition', () => ({
  useSlideTransition: () => ({ mounted: true, stage: 'entered' })
}))
jest.mock('../../organisms', () => ({
  Portal: ({ children }: any) => <div>{children}</div>
}))

describe('LateralModal + EditableInput Escape', () => {
  test('Escape in the quantity field cancels the edit and keeps the panel open; a second Escape closes it', () => {
    const handleClose = jest.fn()
    const onCancel = jest.fn()
    render(
      <LateralModal open handleClose={handleClose}>
        <QuantityButtonFloat
          open
          editable
          editing
          quantity={3}
          handleCancelUpdateQuantity={onCancel}
        />
      </LateralModal>
    )
    const input = screen.getByPlaceholderText('000')
    input.focus()

    fireEvent.keyDown(input, { key: 'Escape' })
    expect(onCancel).toHaveBeenCalledTimes(1)
    expect(handleClose).not.toHaveBeenCalled()

    fireEvent.keyDown(document.body, { key: 'Escape' })
    expect(handleClose).toHaveBeenCalledTimes(1)
  })
})
