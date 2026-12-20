import React, { useEffect, useRef, useState } from 'react'

/**
 * Integración mínima con la API JavaScript de Google Maps, sin dependencias de terceros.
 * Sustituye a `@react-google-maps/api` y `use-places-autocomplete`: un solo `<script>` por página
 * (biblioteca `places` incluida), un mapa con marcador y círculo, sugerencias de direcciones y geocodificación.
 */

const SCRIPT_ID = 'google-maps-js-api'
let loader: Promise<void> | null = null

/** Carga la API una sola vez; las llamadas siguientes reutilizan la misma promesa. */
export const loadGoogleMaps = async (apiKey: string): Promise<void> => {
  if (typeof window === 'undefined') throw new Error('Google Maps solo se carga en el navegador')
  if (window.google?.maps?.places != null) return
  loader ??= new Promise<void>((resolve, reject) => {
    const existing = document.getElementById(SCRIPT_ID)
    const script = existing instanceof HTMLScriptElement ? existing : document.createElement('script')
    script.addEventListener('load', () => { resolve() })
    script.addEventListener('error', () => {
      loader = null
      reject(new Error('No se pudo cargar Google Maps'))
    })
    if (existing == null) {
      script.id = SCRIPT_ID
      script.async = true
      script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&libraries=places&loading=async`
      document.head.appendChild(script)
    }
  })
  return await loader
}

/** `true` cuando la API está disponible. Sin clave no intenta cargar. */
export const useGoogleMapsLoaded = (apiKey: string | undefined): boolean => {
  const [loaded, setLoaded] = useState(() => globalThis.google?.maps?.places != null)
  useEffect(() => {
    if (loaded || apiKey == null || apiKey === '') return
    let active = true
    loadGoogleMaps(apiKey)
      .then(() => { if (active) setLoaded(true) })
      .catch(() => { if (active) setLoaded(false) })
    return () => { active = false }
  }, [apiKey, loaded])
  return loaded
}

export interface LatLng { lat: number, lng: number }

/** Primera coincidencia de una dirección. */
export const geocodeAddress = async (address: string): Promise<LatLng> => {
  const { results } = await new google.maps.Geocoder().geocode({ address })
  const location = results[0]?.geometry?.location
  if (location == null) throw new Error(`Sin resultados para "${address}"`)
  return { lat: location.lat(), lng: location.lng() }
}

interface PlacePredictionsOptions {
  /** Código ISO del país al que se limitan las sugerencias. */
  country?: string
  /** Longitud mínima del texto antes de consultar. */
  minLength?: number
  debounceMs?: number
}

/** Sugerencias de direcciones (AutocompleteService) para el texto escrito. */
export const usePlacePredictions = ({ country, minLength = 4, debounceMs = 300 }: PlacePredictionsOptions = {}): {
  value: string
  setValue: (value: string) => void
  data: google.maps.places.AutocompletePrediction[]
} => {
  const [value, setValue] = useState('')
  const [data, setData] = useState<google.maps.places.AutocompletePrediction[]>([])
  const service = useRef<google.maps.places.AutocompleteService | null>(null)

  useEffect(() => {
    if (value.length < minLength || window?.google?.maps?.places == null) {
      setData([])
      return
    }
    service.current ??= new google.maps.places.AutocompleteService()
    let active = true
    const timer = setTimeout(() => {
      const request: google.maps.places.AutocompletionRequest = { input: value }
      if (country != null) request.componentRestrictions = { country }
      service.current?.getPlacePredictions(request, (predictions) => {
        if (active) setData(predictions ?? [])
      }).catch(() => { if (active) setData([]) })
    }, debounceMs)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [value, country, minLength, debounceMs])

  return { value, setValue, data }
}

interface GoogleMapViewProps {
  center: LatLng
  zoom?: number
  options?: google.maps.MapOptions
  containerStyle?: React.CSSProperties
  marker?: {
    position: LatLng
    draggable?: boolean
    icon?: google.maps.Icon
    onDragEnd?: (position: LatLng) => void
  }
  circle?: {
    center: LatLng
    radius: number
    options?: google.maps.CircleOptions
  }
}

/** Mapa con un marcador y un círculo opcionales. Requiere la API cargada (`useGoogleMapsLoaded`). */
export const GoogleMapView: React.FC<GoogleMapViewProps> = ({ center, zoom = 15, options, containerStyle, marker, circle }) => {
  const container = useRef<HTMLDivElement>(null)
  const map = useRef<google.maps.Map | null>(null)
  const markerRef = useRef<google.maps.Marker | null>(null)
  const circleRef = useRef<google.maps.Circle | null>(null)
  const onDragEnd = useRef(marker?.onDragEnd)
  onDragEnd.current = marker?.onDragEnd

  useEffect(() => {
    if (container.current == null || map.current != null) return
    map.current = new google.maps.Map(container.current, { ...options, center, zoom })
    return () => {
      markerRef.current?.setMap(null)
      circleRef.current?.setMap(null)
      markerRef.current = null
      circleRef.current = null
      map.current = null
    }
    // El mapa se crea una vez; centro y zoom se sincronizan abajo.
  }, [])

  useEffect(() => { map.current?.setCenter(center) }, [center.lat, center.lng])
  useEffect(() => { map.current?.setZoom(zoom) }, [zoom])

  useEffect(() => {
    if (map.current == null) return
    if (marker == null) {
      markerRef.current?.setMap(null)
      markerRef.current = null
      return
    }
    if (markerRef.current == null) {
      markerRef.current = new google.maps.Marker({ map: map.current })
      markerRef.current.addListener('dragend', (event: google.maps.MapMouseEvent) => {
        if (event.latLng != null) onDragEnd.current?.({ lat: event.latLng.lat(), lng: event.latLng.lng() })
      })
    }
    markerRef.current.setOptions({ position: marker.position, draggable: marker.draggable === true, icon: marker.icon })
  }, [marker?.position.lat, marker?.position.lng, marker?.draggable, marker?.icon])

  useEffect(() => {
    if (map.current == null) return
    if (circle == null) {
      circleRef.current?.setMap(null)
      circleRef.current = null
      return
    }
    circleRef.current ??= new google.maps.Circle({ map: map.current })
    circleRef.current.setOptions({ ...circle.options, center: circle.center, radius: circle.radius })
  }, [circle?.center.lat, circle?.center.lng, circle?.radius, circle?.options])

  return <div ref={container} style={containerStyle} />
}
