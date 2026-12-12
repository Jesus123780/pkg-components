import React from 'react'
import styled from 'styled-components'
import { PColor } from '../../../assets/colors'

interface BurgerProps {
  status?: string
  handleOpenMenu?: () => void
}

export const Burger = ({
  status = '',
  handleOpenMenu = () => undefined
}: BurgerProps): React.ReactElement => {
  return (
    <ContainerBurger>
      <button
        className='BurgerMenu__container'
        type='button'
        aria-label='Abrir menú'
        onClick={handleOpenMenu}
      >
        <span aria-hidden='true' className={status}></span>
        <span aria-hidden='true' className={status}></span>
        <span aria-hidden='true' className={status}></span>
      </button>
    </ContainerBurger>
  )
}

export const ContainerBurger = styled.div`
    width: max-content;
    .BurgerMenu__container {
    width: 44px;
    height: 44px;
    padding: 0;
    border: 0;
    border-radius: 8px;
    background: transparent;
    cursor: pointer;
    display: flex;
    align-items: center;
    flex-direction: column;
    span {
      background-color: ${PColor};
      width: 30px;
      height: 2px;
      margin: 4px;
      border-radius: 1px;
      transition: all .3s ease-out;
    }
    &:focus-visible {
      outline: 2px solid ${PColor};
      outline-offset: 2px;
    }
    .open:nth-child(1) {
      transform: rotate(45deg) translateY(4px) translateX(6px);

    }
    .open:nth-child(2) {
      opacity: 0;
    }
    .open:nth-child(3) {
      transform: rotate(-50deg) translateY(-7px) translateX(9px);
    }
}`
