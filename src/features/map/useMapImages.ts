import { useEffect, useState } from 'react'
import { useMap } from 'react-map-gl/maplibre'

const rasterized = new Map<string, ImageData>()

async function rasterize(svg: string, pixelRatio: number): Promise<ImageData> {
  const image = new Image()
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  await image.decode()
  const canvas = document.createElement('canvas')
  canvas.width = image.width * pixelRatio
  canvas.height = image.height * pixelRatio
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas 2D is not available')
  context.drawImage(image, 0, 0, canvas.width, canvas.height)
  return context.getImageData(0, 0, canvas.width, canvas.height)
}

/**
 * Register SVG icons with the map so symbol layers can use them by name.
 *
 * Changing the map style (light/dark) drops every image, so missing ones are put back from
 * a cache the moment the style asks for them. Call from inside <MapView>.
 * Returns true once every icon is available.
 */
export function useMapImages(images: Record<string, string>, pixelRatio = 2): boolean {
  const { current } = useMap()
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const map = current?.getMap()
    if (!map) return
    let cancelled = false

    const add = (name: string) => {
      const data = rasterized.get(name)
      if (data && !map.hasImage(name)) map.addImage(name, data, { pixelRatio })
    }

    Promise.all(
      Object.entries(images).map(async ([name, svg]) => {
        if (!rasterized.has(name)) rasterized.set(name, await rasterize(svg, pixelRatio))
      }),
    ).then(() => {
      if (cancelled) return
      for (const name of Object.keys(images)) add(name)
      setReady(true)
    })

    const onMissing = (event: { id: string }) => {
      if (event.id in images) add(event.id)
    }
    map.on('styleimagemissing', onMissing)
    return () => {
      cancelled = true
      map.off('styleimagemissing', onMissing)
    }
  }, [current, images, pixelRatio])

  return ready
}
