import { useState } from 'react'
import type { Coordinates } from '../addresses.types'

// The browser's position, asked for once per tap.
export function useCurrentLocation(onLocated: (coords: Coordinates) => void) {
  const [locating, setLocating] = useState(false)
  const [failed, setFailed] = useState(false)

  function locate() {
    setFailed(false)

    if (!('geolocation' in navigator)) {
      setFailed(true)
      return
    }

    setLocating(true)

    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating(false)
        onLocated({ latitude: coords.latitude, longitude: coords.longitude })
      },
      () => {
        setLocating(false)
        setFailed(true)
      },
    )
  }

  return { locate, locating, failed }
}
