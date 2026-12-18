import React from 'react'
import { type StoryFn, type Meta } from '@storybook/react'
import { HorizontalBarChart, BarChat } from './index'

export default {
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'Compara cantidades por categoría mediante barras. Alinea las etiquetas del eje con los valores de cada conjunto de datos.\n\n' +
          'Compara la orientación horizontal y vertical. Para nombres largos, revisa cuánto espacio queda para las etiquetas y para la lectura de los importes.'
      }
    }
  },
  title: 'organisms/Charts',
  component: HorizontalBarChart
} as Meta

const Template: StoryFn<typeof HorizontalBarChart> = (args) => <HorizontalBarChart {...args} />

export const HorizontalBarChartStory = Template.bind({})
HorizontalBarChartStory.args = {
  data: {
    labels: ['Page A', 'Page B', 'Page C', 'Page D', 'Page E', 'Page F', 'Page G'],
    datasets: [{ label: 'Ventas', data: [4000, 3000, 2000, 2780, 1890, 2390, 3490] }]
  }
}
export const BarChatStory = () => <BarChat />
