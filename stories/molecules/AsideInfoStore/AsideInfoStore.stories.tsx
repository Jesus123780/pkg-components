import React from 'react'
import { AsideInfoStore } from './index'
import { Text } from '../../atoms'

export default {
  title: 'molecules/AsideInfoStore',
  component: AsideInfoStore,
  argTypes: {
    backgroundColor: { control: 'color' }
  }
}

const Template = () => {
  return (
    <>
      <Text>Hola</Text>
      <AsideInfoStore
        handleClose={() => {

        }}
        show={true}
        active={0}
      >
        <></>
      </AsideInfoStore>
    </>
  )
}

export const TemplateAsideInfoStore = Template.bind({})
