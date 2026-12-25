'use client'

import React, { useRef, useState } from 'react'

import {
  Column,
  Icon,
  RippleButton,
  Tag
} from '../../atoms'

import {
  ChoicesHeader,
  InputHooks
} from '../../molecules'

import {
  AwesomeModal,
  List,
  ResisesColumns
} from '../../organisms'

import { describeListRule, getListSetupWarning, toListRule } from './selectionRule'
import { FormExtra } from './FormExtra'
import styles from './styles.module.css'
import { getGlobalStyle } from '../../../helpers'
import { type NotificationProps } from '../../../types/global'
import { MODAL_SIZES } from '../AwesomeModal/constanst'

interface IOptionalExtraProducts {
  title?: string
  dataListIds?: string[]
  data?: any
  pId?: string
  loadingEditSubOptional?: any
  selectedItem?: any
  selectedExtra?: any
  openModalEditExtra?: boolean
  loadingCreateSubDessert?: boolean
  handleCheck?: any
  editOneItem?: any
  handleRemoveList?: any
  setTitle?: any
  setCheck?: any
  handleChangeItems?: any
  handleAdd?: any
  removeOneItem?: any
  handleAddList?: any
  setData?: any
  editOneExtra?: any
  setSelectedExtra?: (args: any) => void
  setOpenModalEditExtra?: (boolean: boolean) => void
  sendNotification?: (
    notification: NotificationProps
  ) => void
}

export const OptionalExtraProducts:
React.FC<IOptionalExtraProducts> = ({
  title = '',
  dataListIds = [],
  data = {
    lists: []
  },
  loadingCreateSubDessert = false,
  loadingEditSubOptional,
  selectedItem = {
    id: '',
    listID: ''
  },
  selectedExtra,
  openModalEditExtra = false,

  setSelectedExtra = (args) => {
    return args
  },

  setOpenModalEditExtra = (
    boolean: boolean
  ) => {
    return boolean
  },

  editOneItem = () => { },

  handleRemoveList = () => { },

  setTitle = () => { },

  handleChangeItems = () => { },

  handleAdd = () => { },

  removeOneItem = () => { },

  handleAddList = () => { },

  setData = () => { },

  editOneExtra = () => { },

  sendNotification = () => { }
}) => {
  const [numberLimit, setNumberLimit] = useState<number>(1)
  const [minLimit, setMinLimit] = useState<number>(0)
  /** Campo «Agrega una opción» de cada lista, para devolverle el foco tras crear una opción. */
  const addInputs = useRef<Record<string, HTMLInputElement | HTMLTextAreaElement | null>>({})

  /** Deja el cursor en el campo de la lista para escribir la siguiente opción sin usar el ratón. */
  const focusAddInput = (listID: string): void => {
    addInputs.current[listID]?.focus()
  }

  /**
       * Valida el value del input.
       *
       * Considera vacío:
       * ''
       * '   '
       * null
       * undefined
       */
  const isValueEmpty = (
    value: unknown
  ): boolean => {
    return String(
      value ?? ''
    ).trim() === ''
  }

  /**
       * Notificación centralizada para no repetir
       * el mismo objeto en diferentes eventos.
       */
  const notifyEmptyValue = (): void => {
    sendNotification({
      description:
          'El título no debe estar vacío',
      title: 'Error',
      backgroundColor:
          'warning'
    })
  }

  return (
      <div className={styles.body}>
        <ResisesColumns
          backgroundColor='transparent'
          initialDividerPosition={{
            __0: 70,
            __1: 30
          }}
          lastMinWidth='auto'
          padding='0'
          height='100%'
          stackOnMobile
        >
          <div className={styles.lists}>
            {(dataListIds?.length ?? 0) === 0 && (
              <div className={styles.emptyLists} role='status'>
                <Icon icon='IconInfo' size={22} color={getGlobalStyle('--color-icons-gray')} />
                <strong>Este producto aún no tiene listas</strong>
                <span>Son opcionales. Crea una en «Nueva lista» (p. ej. “Salsas”) o pulsa Continuar.</span>
              </div>
            )}
            {dataListIds?.map(
              (
                listID,
                index
              ) => {
                const list =
                  data?.lists?.[
                    listID
                  ]

                const rule = toListRule({
                  min: list?.minLimit,
                  max: list?.numberLimit,
                  required: list?.required
                })

                const cardsLength: number = Array.isArray(list?.cards) ? Number(list.cards.length) : 0
                const setupWarning = getListSetupWarning(cardsLength, rule)

                return (
                  <Column
                    style={{
                      border: `1px solid ${setupWarning !== null ? getGlobalStyle('--color-feedback-warning-dark') : 'transparent'}`,
                      borderRadius: '8px',
                      height: 'min-content'
                    }}
                    key={listID}
                  >
                    <ChoicesHeader
                      title={
                        list?.title
                      }
                      description={`El cliente: ${describeListRule(rule).toLowerCase()}`}
                      label={rule.min >= 1 ? 'Obligatorio' : ''}
                      deleting={
                        true
                      }
                      edit={
                        true
                      }
                      handleDelete={() => {
                        return handleRemoveList(
                          index,
                          listID
                        )
                      }}
                      handleEdit={() => {
                        setOpenModalEditExtra(
                          !openModalEditExtra
                        )

                        return setSelectedExtra(
                          list
                        )
                      }}
                    />

                    <div className={styles.listSummary}>
                      <Tag label={`${cardsLength} ${cardsLength === 1 ? 'opción disponible' : 'opciones disponibles'}`} />
                      {setupWarning !== null && (
                        <>
                          <Icon
                            icon='IconInfo'
                            size={15}
                            color={getGlobalStyle('--color-icons-warning')}
                          />
                          <span role='status' style={{ fontSize: '0.8125rem', color: getGlobalStyle('--color-text-gray-dark') }}>
                            {setupWarning}
                          </span>
                        </>
                      )}
                    </div>

                    <List
                      data={
                        data
                      }
                      editOneItem={
                        editOneItem
                      }
                      list={
                        list
                      }
                      listID={
                        listID
                      }
                      loadingEditSubOptional={
                        loadingEditSubOptional
                      }
                      removeOneItem={
                        removeOneItem
                      }
                      selectedItem={
                        selectedItem
                      }
                      setData={
                        setData
                      }
                    />

                    <>
                      {(

                        <><InputHooks
                          ref={(node) => { addInputs.current[listID] = node }}
                          range={{
                            max: 255,
                            min: 3
                          }}
                          tabIndex={index}
                          autoFocus={true}
                          name='list_value'
                          onChange={(
                            value
                          ) => {
                            return handleChangeItems({
                              listID,
                              id: list.id,
                              value,
                              name: 'list_value'
                            })
                          }}
                          onKeyDown={(
                            e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>
                          ) => {
                            if (e.key !== 'Enter') {
                              return
                            }

                            const value = String(
                              list?.value ??
                              ''
                            ).trim()

                            if (isValueEmpty(
                              value
                            )) {
                              e.preventDefault()

                              notifyEmptyValue()

                              return
                            }

                            handleAdd({
                              listId: listID
                            })
                            focusAddInput(listID)
                          }}
                          title='Agrega una opción (p. ej. BBQ)'
                          value={list?.value} /><RippleButton
                            tabIndex={index + 1}
                            loading={loadingCreateSubDessert}
                            margin='16px 0 auto'
                            onClick={() => {
                              const value = String(
                                list?.value ??
                                ''
                              ).trim()

                              if (isValueEmpty(
                                value
                              )) {
                                notifyEmptyValue()
                                return
                              }

                              handleAdd({
                                listId: listID
                              })
                              focusAddInput(listID)
                            }}
                            onKeyPress={(
                              e: React.KeyboardEvent<HTMLButtonElement>
                            ) => {
                              if (e.key !==
                                'Enter') {
                                return
                              }

                              const value = String(
                                list?.value ??
                                ''
                              ).trim()

                              if (isValueEmpty(
                                value
                              )) {
                                e.preventDefault()

                                notifyEmptyValue()

                                return
                              }

                              handleAdd({
                                listId: listID
                              })
                              focusAddInput(listID)
                            }}
                          >
                            Agregar
                          </RippleButton></>
                      )}
                    </>

                  </Column>
                )
              }
            )}
          </div>

          <FormExtra
            handleAddList={handleAddList}
            numberLimit={numberLimit}
            setNumberLimit={setNumberLimit}
            minLimit={minLimit}
            setMinLimit={setMinLimit}
            setTitle={setTitle}
            title={title}
            sendNotification={sendNotification}
          />
        </ResisesColumns>

        <AwesomeModal
          borderRadius='4px'
          customHeight='auto'
          footer={false}
          header={false}
          height='auto'
          onCancel={() => {
            setSelectedExtra(
              {}
            )

            return false
          }}
          onHide={() => {
            setSelectedExtra(
              {}
            )

            return setOpenModalEditExtra(
              !openModalEditExtra
            )
          }}
          padding={0}
          question={false}
          show={
            openModalEditExtra
          }
          size={MODAL_SIZES.small}
          zIndex={getGlobalStyle(
            '--z-index-9999'
          )}
        >
          <FormExtra
            showInformation={false}
            isEdit
            selectedExtra={selectedExtra}
            setSelectedExtra={setSelectedExtra}
          />

          <RippleButton
            onClick={() => {
              editOneExtra({
                ...selectedExtra
              })
            }}
            style={{
              margin:
                'var(--spacing-xs) auto',
              justifyContent:
                'center',
              alignItems:
                'center',
              display:
                'flex'
            }}
          >
            Guardar
          </RippleButton>
        </AwesomeModal>
      </div>
  )
}
