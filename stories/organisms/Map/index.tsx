/* eslint-disable no-undef */
import PropTypes from 'prop-types'
import clsx from 'clsx'
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { PColor, SECBGColor } from '../../../assets/colors'
import {
  Google,
  IconArrowLeft,
  IconDelete, IconDost, IconGoogleFullColor,
  IconLocationMap2,
  IconSearch
} from '../../../assets/icons'
import {
  Column,
  Overline,
  RippleButton,
  Row
} from '../../atoms'
import { InputHooks } from '../../molecules/Inputs/InputHooks/InputHooks'
import { Form } from './Form'
import {
  geocodeAddress,
  GoogleMapView,
  useGoogleMapsLoaded,
  usePlacePredictions
} from './googleMaps'
import mapStyle from './mapStyles'
import styles from './styles.module.css'

export const MapStore = ({
  showModal,
  dataLocation = {
    getUserLocations: []
  },
  dataGetOneCity = {
    getOneCities: {}
  },
  dataDepartment = {
    getOneDepartment: {}
  },
  getDepartments = () => { },
  filterKeyObject = () => { },
  getCities = () => { },
  getOneCities = () => { },
  updateUserLocations = () => { },
  getOneCountry = () => { },
  getOneDepartment = () => { },
  handleLogout = () => { },
  setAlertBox = () => { },
  setLocationString = () => { },
  setShowModal = () => { },
  latitude,
  longitude,
  departments = [],
  countries = [],
  road = [],
  cities = [],
  dataCountry = {
    getOneCountry: {
      cName: ''
    }
  },
  useFormTools = () => { }
}) => {
  const [modal, setModal] = useState(0)
  const [showCircle, setShowCircle] = useState(false)
  const [show, setShow] = useState(false)
  const center = {
    lat: -3.745,
    lng: -38.523
  }
  const [{ lat, lng }, setMarkers] = useState(center)
  const mapContainerStyle = {
    height: '70vh',
    width: '100%',
    position: 'absolute'
  }
  const [handleChange, handleSubmit, setDataValue, { dataForm, errorForm }] = useFormTools()
  const [{ newLat, newLng }, setNewMarkers] = useState(center)

  const onMapDrag = useCallback((position) => {
    setMarkers(() => {
      return position
    })
  }, [])
  const countryName = dataCountry?.getOneCountry?.cName || ''
  const departmentName = dataDepartment?.getOneDepartment?.dName || ''
  const cityName = dataGetOneCity?.getOneCities?.cName || ''
  const locationInfo = [countryName, departmentName, cityName].filter(Boolean).join(' ')

  const fetchData = useCallback(async () => {
    const API = `https://maps.googleapis.com/maps/api/geocode/json?address=${locationInfo} ${latitude} ${longitude}&key=${process.env.REACT_APP_API_KEY_GOOGLE_MAPS}`
    fetch(API)
      .then((response) => {
        return response.json()
      })
      .then((response) => {
        if (response?.results) {
          const geometry = response?.results[0]?.geometry
          const { location } = geometry || {}
          const { lat, lng } = location || {}
          setMarkers(() => {
            return {
              lat,
              lng
            }
          })
          setNewMarkers(() => {
            return {
              newLat: lat,
              newLng: lng
            }
          })
        }
      })
      .catch(() => {
        return {}
      })
  }, [])

  const { data, setValue, value } = usePlacePredictions({ country: 'CO' })
  const hableSearchLocation = () => {
    setModal(2)
    fetchData()
  }

  // Avisa cuando el marcador se aleja del punto de la dirección ingresada (centro del círculo).
  useEffect(() => {
    if (lat !== newLat || lng !== newLng) setShowCircle(true)
  }, [lat, lng, newLat, newLng])

  const handleSave = async () => {
    setModal(0)
    return updateUserLocations({
      variables: {
        input: {
          cId: values.countryId,
          ctId: values.ctId,
          dId: values.dId,
          uLatitud: lat,
          uLongitude: lng,
          uLocationKnow: dataForm.uLocationKnow,
          uPiso: 1
        }
      }
    })
      .then(() => { return setAlertBox({ message: 'ubicación guardada exitosamente' }) })
      .catch((e) => {
        if (e.message === 'No se ha iniciado sesión') {
          handleLogout()
          return setAlertBox({ message: 'No se ha iniciado sesión' })
        }
        return setAlertBox({ message: 'Error al guardar la ubicación' })
      })
  }
  const [values, setValues] = useState({})
  const [errors, setErrors] = useState({})

  const handleChangeLocation = (e, error) => {
    setValues({ ...values, [e.target.name]: e.target.value })
    setErrors({ ...errors, [e.target.name]: error })
  }

  const handleChangeSearch = e => {
    handleChangeLocation(e)
    if (e.target.name === 'countryId') {
      getDepartments({ variables: { cId: e.target.value } })
      getOneCountry({ variables: { cId: e.target.value } })
    } else if (e.target.name === 'dId') {
      getCities({ variables: { dId: e.target.value } })
      getOneDepartment({ variables: { dId: e.target.value } })
    } else if (e.target.name === 'ctId') {
      getOneCities({ variables: { ctId: e.target.value } })
    }
  }

  const closeAllState = () => {
    setShowModal(!showModal)
    setModal(0)
    setValues({})
    setShow(false)
  }
  const [check, setCheck] = useState(false)
  const [selected, setSelected] = useState(false)
  const handleCheckChange = (e) => {
    const { checked } = e.target
    setCheck(!!checked)
  }

  const handleDeleteUserLocations = () => {

  }

  const handleSelectLocation = (elem) => {
    const data = filterKeyObject(elem, ['__typename', 'DatMod', 'DatCre'])
    localStorage.setItem('location.data', JSON.stringify(data))
    const location = localStorage.getItem('location.data')
    setSelected(JSON.parse(location))
    setLocationString(data)
  }
  const handleMyLocation = async () => {
    localStorage.removeItem('location.data')
    const API = `https://maps.googleapis.com/maps/api/geocode/json?address=${latitude} ${longitude} &key=${process.env.REACT_APP_API_KEY_GOOGLE_MAPS}`
    fetch(API)
      .then((response) => {
        return response.json()
      })
      .then((response) => {
        const data = {
          uLocationKnow: response?.results[0].formatted_address
        }
        const location = JSON.stringify(data)
        localStorage.setItem('location.data', location)
      })
      .catch(() => {
        return {}
      })
  }
  const isLoaded = useGoogleMapsLoaded(process.env.REACT_APP_API_KEY_GOOGLE_MAPS)
  const mapOptions = useMemo(() => {
    return {
      fullscreenControl: false,
      mapTypeControl: false,
      rotateControl: false,
      scaleControl: false,
      streetViewControl: false,
      zoomControl: false,
      styles: mapStyle,
      disableDefaultUI: true,
      draggable: true,
      backgroundColor: '#fff',
      scrollwheel: true,
      disableDoubleClickZoom: true,
      mapTypeId: 'roadmap'
    }
  }, [])
  const markerIcon = useMemo(() => {
    if (!isLoaded) return undefined
    return {
      url: './images/icon.png',
      anchor: new google.maps.Point(17, 46),
      scaledSize: new google.maps.Size(26, 42)
    }
  }, [isLoaded])
  const circleOptions = useMemo(() => {
    return { fillColor: showCircle ? '#EE80AE33' : 'transparent', strokeColor: showCircle ? '#EE80AE66' : 'transparent' }
  }, [showCircle])

  const handleSelect = async ({ description }) => {
    const { lat, lng } = await geocodeAddress(description)
    setMarkers(() => {
      return {
        lat,
        lng
      }
    })
    setModal(1)
    setValue('')
    setDataValue({
      uLocationKnow: description || ''
    })
  }

  const showAddressLis = value?.length < 4

  if (!isLoaded) {
    return <div></div>
  }

  return (
    <div>
      <Overline
        bgColor='#00000066'
        onClick={closeAllState}
        show={showModal}
        zIndex='999'
      />
      <div
        className={clsx(styles.modal, Boolean(showModal) && styles.modalOpen)}
        onClick={(e) => {
          return e.stopPropagation()
        }}
      >
        {
          <div className={clsx(styles.panel, modal === 0 && styles.panelOpen)}>
            <div className={styles.panelContent}>
              <div style={{ position: 'sticky', top: '-15px', backgroundColor: '#ffffff', zIndex: 999, padding: '10px' }}>
                <h2 className={styles.text}>
                  ¿Donde quieres recibir tu pedido?
                </h2>
                <Row
                  alignItems='center'
                  backgroundColor={SECBGColor}
                  borderRadius='8px'
                  margin='auto'
                  padding='5px'
                  style={{ position: 'sticky' }}
                  width='95%'
                >
                  <Column padding='10px' width='min-content'>
                    <IconSearch color={PColor} size={20} />
                  </Column>
                  <InputHooks
                    name='uLocationKnow'
                    onChange={(e) => {
                      return setValue(e.target.value)
                    }}
                    placeholder='Ingresa tu dirección como la conoces'
                    required
                    style={{ padding: '10px', width: '95%', margin: 'auto' }}
                  />
                </Row>

              </div>
              {showAddressLis && (
                <div
                  className={styles.location}
                  onClick={() => {
                    return handleMyLocation()
                  }}
                >
                  <IconGoogleFullColor color={PColor} size={30} />
                  &nbsp; &nbsp; Usar mi ubicación
                </div>
              )}
              <button className={styles.suggestion}>
                <Google size={60} />
              </button>
              {data.length > 0 &&
                value.length >= 4 &&
                data.map((address) => {
                  return (
                    <button className={styles.suggestion}
                      key={address.place_id}
                      onClick={() => {
                        return handleSelect(address)
                      }}
                      style={{ marginBottom: '10px', backgroundColor: 'transparent' }}
                      type='button'
                    >
                      <IconLocationMap2 size={30} />
                      <div className={styles.address}>
                        <h4 className={clsx(styles.text, styles.addressMain)}>
                          {address?.structured_formatting?.main_text || null}
                        </h4>
                        <span>{address?.structured_formatting?.secondary_text}</span>
                      </div>
                    </button>
                  )
                })}
              {showAddressLis && dataLocation?.getUserLocations?.length > 0
                ? dataLocation?.getUserLocations.map((index) => {
                  const { cName } = index.city
                  const { dName } = index.department
                  const { cName: countryName } = index.pais
                  return (
                    <div
                      className={clsx(
                        styles.location,
                        (selected?.locationId === index.locationId || show === index) && styles.locationSelected,
                        show === index && styles.locationOpen
                      )}
                      key={index.locationId}
                      onClick={() => {
                        return handleSelectLocation(index)
                      }}
                    >
                      <div className={clsx(styles.locationOptions, show === index && styles.locationOptionsOpen)}>
                        <button className={styles.iconButton}
                          onClick={() => {
                            return handleDeleteUserLocations()
                          }}
                        >
                          <IconDelete color={PColor} size={30} />
                        </button>
                      </div>
                      <div className={clsx(styles.locationDetail, show === index && styles.locationDetailOpen)}>
                        <div>
                          <span className={styles.text}> {countryName}</span>
                          <span className={styles.text}> {dName}</span>
                          <span className={styles.text}> {cName}</span>
                        </div>
                        <span className={styles.text}> {index.uLocationKnow}</span>
                      </div>
                      <div style={{ display: 'contents' }}>
                        <button className={styles.iconButton}
                          onClick={() => {
                            return setShow(index === show ? false : index)
                          }}
                        >
                          <IconDost color={show === index ? PColor : '#CCC'} size={30} />
                        </button>
                      </div>
                    </div>
                  )
                })
                : null}

              <div className={styles.actions}>
                <RippleButton
                  margin='auto'
                  onClick={() => {
                    return setModal(1)
                  }}
                  widthButton='100%'
                >
                  {' '}
                  Registra nueva ubicación
                </RippleButton>
              </div>
            </div>
          </div>
        }
        {modal === 1 &&
        <Form
          check={check}
          cities={cities}
          countries={countries}
          dataForm={dataForm}
          departments={departments}
          errorForm={errorForm}
          hableSearchLocation={hableSearchLocation}
          handleChange={handleChange}
          handleChangeSearch={handleChangeSearch}
          handleCheckChange={handleCheckChange}
          handleSave={handleSave}
          modal={modal}
          road={road}
          setModal={setModal}
          values={values}
        />
        }
        <div className={clsx(styles.map, modal === 2 && styles.mapOpen)}>
          <div className={styles.mapHeader}>
            <button
              onClick={() => {
                return setModal(1)
              }}
              style={{ backgroundColor: 'transparent' }}
            >
              <IconArrowLeft color={PColor} size={20} />
            </button>
            <span className={styles.mapTitle}>
              {locationInfo}
            </span>
            <div></div>
          </div>
          {showCircle &&
            <div className={styles.alert}>
              Has seleccionado una ubicación lejos de la dirección que ingresaste.
            </div>
          }
          {isLoaded && (
            <GoogleMapView
              center={{ lat, lng }}
              circle={{ center: { lat: newLat, lng: newLng }, radius: 1000, options: circleOptions }}
              containerStyle={mapContainerStyle}
              marker={{ position: { lat, lng }, draggable: true, icon: markerIcon, onDragEnd: onMapDrag }}
              options={mapOptions}
              zoom={15}
            />
          )}
          {modal === 2 && (
            <div className={styles.actions}>
              <RippleButton onClick={handleSave} style={{ width: '40%' }}>
                Confirmar
              </RippleButton>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

MapStore.propTypes = {
  cities: PropTypes.array,
  countries: PropTypes.array,
  dataCountry: PropTypes.shape({
    getOneCountry: PropTypes.shape({
      cName: PropTypes.string
    })
  }),
  dataDepartment: PropTypes.shape({
    getOneDepartment: PropTypes.shape({
      dName: PropTypes.string
    })
  }),
  dataGetOneCity: PropTypes.shape({
    getOneCities: PropTypes.shape({
      cName: PropTypes.string
    })
  }),
  dataLocation: PropTypes.shape({
    getUserLocations: PropTypes.shape({
      length: PropTypes.number,
      map: PropTypes.func
    })
  }),
  departments: PropTypes.array,
  filterKeyObject: PropTypes.func,
  getCities: PropTypes.func,
  getDepartments: PropTypes.func,
  getOneCities: PropTypes.func,
  getOneCountry: PropTypes.func,
  getOneDepartment: PropTypes.func,
  handleLogout: PropTypes.func,
  latitude: PropTypes.number,
  longitude: PropTypes.number,
  road: PropTypes.array,
  setAlertBox: PropTypes.func,
  setLocationString: PropTypes.func,
  setShowModal: PropTypes.func,
  showModal: PropTypes.bool,
  updateUserLocations: PropTypes.func,
  useFormTools: PropTypes.func
}

export const Map = React.memo(MapStore)

Map.propTypes = {
  setShowModal: PropTypes.func,
  hableSearchLocation: PropTypes.func,
  showModal: PropTypes.bool,
  modal: PropTypes.number
}
