'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'
import * as maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'

if (typeof window !== 'undefined') {
  maplibregl.setWorkerUrl(new URL('/maplibre-gl-worker.mjs', window.location.origin).href)
}

// Exact verified GPS coordinates from Expedito House iPhone photos/videos (Catalunan Grande, Davao City)
export const HOUSE_COORDS: [number, number] = [125.550139, 7.089331] // [lng, lat]
export const GOOGLE_MAPS_URL =
  'https://www.google.com/maps/@/data=!4m5!7m4!1m2!1s118269255489123384322!2sChZBZlpJVXlDZ2lxcUtOWjFoc0h1SkNnEggHBmNd6P6k9A%3D%3D!2e2?hl=en&g_ep=CAISEjI2LjUwLjEuMDM3NjU0Mjg2MCChygVQAg%3D%3D&g_st=ic'

export type EarthAnimMode = 'hidden' | 'zoom-in' | 'zoom-out' | 'explore'

interface GoogleEarthZoomProps {
  mode: EarthAnimMode
  onZoomInComplete: () => void
  onEnterHouse: () => void
  onModeChange: (next: EarthAnimMode) => void
}

interface CameraPose {
  lng: number
  lat: number
  zoom: number
  pitch: number
  bearing: number
}

function zoomToAltitude(z: number): string {
  // Approximate camera altitude in meters for latitude ~7deg
  const meters = 40075000 / Math.pow(2, z + 1)
  if (meters >= 10000) return `${Math.round(meters / 1000).toLocaleString()} KM`
  if (meters >= 1000) return `${(meters / 1000).toFixed(1)} KM`
  return `${Math.max(25, Math.round(meters))} M`
}

function zoomToStage(z: number): string {
  if (z < 7.5) return 'PHILIPPINES · ORBITAL VIEW'
  if (z < 11.5) return 'MINDANAO · DAVAO REGION'
  if (z < 14.5) return 'DAVAO CITY · APPROACHING'
  if (z < 17.2) return 'CATALUNAN GRANDE · NEIGHBORHOOD'
  return 'EXPEDITO HOUSE · TARGET LOCKED'
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}

function easeOutQuart(t: number): number {
  return 1 - Math.pow(1 - t, 4)
}

function easeInOutQuart(t: number): number {
  return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2
}

export default function GoogleEarthZoom({
  mode,
  onZoomInComplete,
  onEnterHouse,
  onModeChange,
}: GoogleEarthZoomProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)
  const timersRef = useRef<number[]>([])
  const rafRef = useRef<number>(0)

  const [mapReady, setMapReady] = useState(false)
  const [mapFailed, setMapFailed] = useState(false)
  const [liveZoom, setLiveZoom] = useState(4.8)
  const [liveCenter, setLiveCenter] = useState<[number, number]>(HOUSE_COORDS)
  const [fadingOut, setFadingOut] = useState(false)
  const [cloudFlash, setCloudFlash] = useState(false)
  const [speedScale, setSpeedScale] = useState(1)
  const [mapLayer, setMapLayer] = useState<'hybrid' | 'satellite' | 'roadmap'>('hybrid')
  const [replayNonce, setReplayNonce] = useState(0)

  const clearAnimations = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id))
    timersRef.current = []
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = 0
    }
    setSpeedScale(1)
  }, [])

  // Guaranteed 60fps continuous camera motion engine (immune to OS reduced-motion overrides)
  const animateCamera = useCallback(
    (
      from: CameraPose,
      to: CameraPose,
      durationMs: number,
      opts?: {
        zoomCurve?: (t: number) => number
        centerCurve?: (t: number) => number
        pitchCurve?: (t: number) => number
        speedPulse?: number
        cloudRange?: [number, number]
        onComplete?: () => void
      },
    ) => {
      const map = mapRef.current
      if (!map) return
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current)
        rafRef.current = 0
      }

      const startTime = performance.now()
      const zoomEase = opts?.zoomCurve || easeInOutCubic
      const centerEase = opts?.centerCurve || easeOutQuart
      const pitchEase = opts?.pitchCurve || easeInOutCubic
      const pulse = opts?.speedPulse ?? 0
      const cloudRange = opts?.cloudRange

      // Immediately jump to start pose
      map.stop()
      map.jumpTo({
        center: [from.lng, from.lat],
        zoom: from.zoom,
        pitch: from.pitch,
        bearing: from.bearing,
      })

      let lastHudUpdate = 0

      const step = (now: number) => {
        const m = mapRef.current
        if (!m) return
        const t = Math.min(1, (now - startTime) / Math.max(1, durationMs))

        const tz = zoomEase(t)
        const tc = centerEase(t)
        const tp = pitchEase(t)

        const curLng = from.lng + (to.lng - from.lng) * tc
        const curLat = from.lat + (to.lat - from.lat) * tc
        const curZoom = from.zoom + (to.zoom - from.zoom) * tz
        const curPitch = from.pitch + (to.pitch - from.pitch) * tp
        const curBearing = from.bearing + (to.bearing - from.bearing) * tp

        m.jumpTo({
          center: [curLng, curLat],
          zoom: curZoom,
          pitch: curPitch,
          bearing: curBearing,
        })

        // Subtle cinematic velocity scale boost at peak dive speed
        if (pulse > 0) {
          const velocity = Math.sin(t * Math.PI)
          setSpeedScale(1 + velocity * pulse)
        }

        // Cloud layer fly-through window
        if (cloudRange) {
          setCloudFlash(t >= cloudRange[0] && t <= cloudRange[1])
        }

        // Update telemetry HUD at ~30fps
        if (now - lastHudUpdate > 32 || t >= 1) {
          lastHudUpdate = now
          setLiveZoom(curZoom)
          setLiveCenter([curLng, curLat])
        }

        if (t < 1) {
          rafRef.current = requestAnimationFrame(step)
        } else {
          rafRef.current = 0
          setSpeedScale(1)
          setCloudFlash(false)
          opts?.onComplete?.()
        }
      }

      rafRef.current = requestAnimationFrame(step)
    },
    [],
  )

  // Initialize MapLibre GL with Google Satellite / Hybrid / Roadmap raster tiles
  useEffect(() => {
    const container = mapContainerRef.current
    if (!container || mapRef.current) return

    let map: maplibregl.Map | null = null
    try {
      // Point MapLibre GL worker cleanly to static public asset (avoids Turbopack worker MIME mismatch)
      maplibregl.setWorkerUrl(new URL('/maplibre-gl-worker.mjs', window.location.origin).href)

      map = new maplibregl.Map({
        container,
        center: [123.6, 9.1],
        zoom: 4.8,
        pitch: 0,
        bearing: 8,
        maxZoom: 20.5,
        minZoom: 3,
        fadeDuration: 140,
        attributionControl: false,
        style: {
          version: 8,
          sources: {
            'google-hybrid': {
              type: 'raster',
              tiles: [
                'https://mt0.google.com/vt/lyrs=y&x={x}&y={y}&z={z}',
                'https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}',
                'https://mt2.google.com/vt/lyrs=y&x={x}&y={y}&z={z}',
                'https://mt3.google.com/vt/lyrs=y&x={x}&y={y}&z={z}',
              ],
              tileSize: 256,
              maxzoom: 20,
            },
            'google-satellite': {
              type: 'raster',
              tiles: [
                'https://mt0.google.com/vt/lyrs=s&x={x}&y={y}&z={z}',
                'https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}',
                'https://mt2.google.com/vt/lyrs=s&x={x}&y={y}&z={z}',
                'https://mt3.google.com/vt/lyrs=s&x={x}&y={y}&z={z}',
              ],
              tileSize: 256,
              maxzoom: 20,
            },
            'google-roadmap': {
              type: 'raster',
              tiles: [
                'https://mt0.google.com/vt/lyrs=m&x={x}&y={y}&z={z}',
                'https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}',
                'https://mt2.google.com/vt/lyrs=m&x={x}&y={y}&z={z}',
                'https://mt3.google.com/vt/lyrs=m&x={x}&y={y}&z={z}',
              ],
              tileSize: 256,
              maxzoom: 20,
            },
          },
          layers: [
            {
              id: 'layer-hybrid',
              type: 'raster',
              source: 'google-hybrid',
              layout: { visibility: 'visible' },
            },
            {
              id: 'layer-satellite',
              type: 'raster',
              source: 'google-satellite',
              layout: { visibility: 'none' },
            },
            {
              id: 'layer-roadmap',
              type: 'raster',
              source: 'google-roadmap',
              layout: { visibility: 'none' },
            },
          ],
        },
      })
    } catch {
      setMapFailed(true)
      return
    }

    // Custom glowing electric-blue pin marker on Expedito House's exact rooftop
    const markerEl = document.createElement('div')
    markerEl.className = 'earth-house-marker'
    markerEl.innerHTML = `
      <div class="earth-marker-pulse"></div>
      <div class="earth-marker-pulse earth-marker-pulse-2"></div>
      <div class="earth-marker-dot"></div>
      <div class="earth-marker-label">EXPEDITO HOUSE</div>
    `
    new maplibregl.Marker({ element: markerEl, anchor: 'center' })
      .setLngLat(HOUSE_COORDS)
      .addTo(map)

    map.on('load', () => {
      setMapReady(true)
    })

    // Stop auto-flight if user manually interacts with the map in explore mode
    const stopOnUserInput = () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current)
        rafRef.current = 0
        setSpeedScale(1)
      }
    }
    map.on('dragstart', stopOnUserInput)
    map.on('wheel', stopOnUserInput)
    map.on('touchstart', stopOnUserInput)

    map.on('move', () => {
      if (!rafRef.current && map) {
        setLiveZoom(map.getZoom())
        const c = map.getCenter()
        setLiveCenter([c.lng, c.lat])
      }
    })

    const onResize = () => map?.resize()
    window.addEventListener('resize', onResize)

    mapRef.current = map

    return () => {
      window.removeEventListener('resize', onResize)
      clearAnimations()
      map?.remove()
      mapRef.current = null
    }
  }, [clearAnimations])

  // Switch Google map layer style (Hybrid / Satellite / Roadmap)
  useEffect(() => {
    const map = mapRef.current
    if (!map || !mapReady) return
    const vis = (id: 'hybrid' | 'satellite' | 'roadmap') =>
      mapLayer === id ? 'visible' : 'none'
    if (map.getLayer('layer-hybrid')) map.setLayoutProperty('layer-hybrid', 'visibility', vis('hybrid'))
    if (map.getLayer('layer-satellite')) map.setLayoutProperty('layer-satellite', 'visibility', vis('satellite'))
    if (map.getLayer('layer-roadmap')) map.setLayoutProperty('layer-roadmap', 'visibility', vis('roadmap'))
  }, [mapLayer, mapReady])

  // Orchestrate continuous 60fps Zoom-In and Zoom-Out sequences
  useEffect(() => {
    clearAnimations()
    setFadingOut(false)
    setCloudFlash(false)

    if (mode === 'hidden') return

    const map = mapRef.current
    if (!map) {
      if (mode === 'zoom-in' && mapFailed) {
        const t = window.setTimeout(() => onZoomInComplete(), 240)
        timersRef.current.push(t)
      }
      return
    }

    // Ensure full-viewport dimensions before flight starts
    map.resize()

    if (mode === 'zoom-in') {
      const startPose: CameraPose = {
        lng: 123.6,
        lat: 9.1,
        zoom: 4.8,
        pitch: 0,
        bearing: 10,
      }
      const endPose: CameraPose = {
        lng: HOUSE_COORDS[0],
        lat: HOUSE_COORDS[1],
        zoom: 18.4,
        pitch: 62,
        bearing: -24,
      }

      // Snap immediately to orbital Philippines view while entry cover dissolves
      map.jumpTo({
        center: [startPose.lng, startPose.lat],
        zoom: startPose.zoom,
        pitch: startPose.pitch,
        bearing: startPose.bearing,
      })
      setLiveZoom(startPose.zoom)
      setLiveCenter([startPose.lng, startPose.lat])

      // Brief 240ms beat so user sees the orbital start clearly, then continuous 4.6s Google Earth dive
      const tStart = window.setTimeout(() => {
        map.resize()
        animateCamera(startPose, endPose, 4600, {
          zoomCurve: easeInOutQuart,
          centerCurve: easeOutQuart,
          pitchCurve: (t) => easeInOutCubic(Math.max(0, Math.min(1, (t - 0.14) / 0.86))),
          speedPulse: 0.055,
          cloudRange: [0.32, 0.64],
          onComplete: () => {
            // Hold briefly on rooftop target lock before dissolving into the 3D dollhouse
            const tHold = window.setTimeout(() => setFadingOut(true), 320)
            const tDone = window.setTimeout(() => onZoomInComplete(), 960)
            timersRef.current.push(tHold, tDone)
          },
        })
      }, 240)

      timersRef.current.push(tStart)
    } else if (mode === 'zoom-out') {
      const startPose: CameraPose = {
        lng: HOUSE_COORDS[0],
        lat: HOUSE_COORDS[1],
        zoom: 18.4,
        pitch: 62,
        bearing: -24,
      }
      const endPose: CameraPose = {
        lng: 125.1,
        lat: 7.4,
        zoom: 5.8,
        pitch: 0,
        bearing: 0,
      }

      map.jumpTo({
        center: [startPose.lng, startPose.lat],
        zoom: startPose.zoom,
        pitch: startPose.pitch,
        bearing: startPose.bearing,
      })
      setLiveZoom(startPose.zoom)
      setLiveCenter([startPose.lng, startPose.lat])

      const tStart = window.setTimeout(() => {
        map.resize()
        animateCamera(startPose, endPose, 4100, {
          zoomCurve: easeInOutQuart,
          centerCurve: easeInOutCubic,
          pitchCurve: easeOutQuart,
          speedPulse: 0.04,
          cloudRange: [0.34, 0.66],
          onComplete: () => {
            onModeChange('explore')
          },
        })
      }, 120)

      timersRef.current.push(tStart)
    }
  }, [mode, replayNonce, mapFailed, clearAnimations, animateCamera, onZoomInComplete, onModeChange])

  const flyToPreset = (zoom: number, pitch: number, bearing: number, duration = 2000) => {
    const map = mapRef.current
    if (!map) return
    clearAnimations()
    const c = map.getCenter()
    animateCamera(
      {
        lng: c.lng,
        lat: c.lat,
        zoom: map.getZoom(),
        pitch: map.getPitch(),
        bearing: map.getBearing(),
      },
      {
        lng: HOUSE_COORDS[0],
        lat: HOUSE_COORDS[1],
        zoom,
        pitch,
        bearing,
      },
      duration,
      {
        zoomCurve: easeInOutCubic,
        centerCurve: easeInOutCubic,
        pitchCurve: easeInOutCubic,
        speedPulse: 0.03,
      },
    )
  }

  const isVisible = mode !== 'hidden'

  return (
    <div
      className={`earth-overlay ${isVisible ? 'visible' : ''} ${fadingOut ? 'fading-out' : ''}`}
      aria-hidden={!isVisible}
    >
      {/* Live WebGL Google Maps Satellite/Hybrid Viewport */}
      <div
        ref={mapContainerRef}
        className="earth-map-canvas"
        style={{
          transform: speedScale !== 1 ? `scale(${speedScale.toFixed(4)})` : undefined,
          willChange: isVisible ? 'transform' : 'auto',
        }}
      />

      {/* Atmospheric Vignette & Cloud Fly-Through Layer */}
      <div className="earth-vignette" />
      <div className={`earth-clouds ${cloudFlash ? 'active' : ''}`} />

      {/* Precision Target Crosshair during active zoom dive */}
      {(mode === 'zoom-in' || mode === 'zoom-out') && (
        <div className="earth-reticle" aria-hidden="true">
          <span className="earth-reticle-ring" />
        </div>
      )}

      {/* Top-Left Live Satellite Telemetry HUD */}
      {isVisible && (
        <div className="earth-hud-top">
          <div className="earth-hud-pill">
            <span className="earth-live-dot" />
            <span className="t-l earth-stage-text">{zoomToStage(liveZoom)}</span>
          </div>
          <div className="earth-telemetry-card">
            <div className="earth-tel-item">
              <span className="earth-tel-k">LAT / LNG</span>
              <span className="earth-tel-v">
                {liveCenter[1].toFixed(4)}° N · {liveCenter[0].toFixed(4)}° E
              </span>
            </div>
            <div className="earth-tel-sep" />
            <div className="earth-tel-item">
              <span className="earth-tel-k">ALTITUDE</span>
              <span className="earth-tel-v">{zoomToAltitude(liveZoom)}</span>
            </div>
            <div className="earth-tel-sep" />
            <div className="earth-tel-item">
              <span className="earth-tel-k">ZOOM</span>
              <span className="earth-tel-v">Z {liveZoom.toFixed(1)}</span>
            </div>
          </div>
        </div>
      )}

      {/* Top-Right Map Style Switcher & Google Maps Link */}
      {isVisible && (
        <div className="earth-hud-right">
          {mode !== 'zoom-in' && (
            <div className="earth-layer-group" role="group" aria-label="Map style">
              {(['hybrid', 'satellite', 'roadmap'] as const).map((ly) => (
                <button
                  key={ly}
                  type="button"
                  className={`earth-layer-btn t-l ${mapLayer === ly ? 'active' : ''}`}
                  onClick={() => setMapLayer(ly)}
                >
                  {ly}
                </button>
              ))}
            </div>
          )}
          <a
            href={GOOGLE_MAPS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="earth-gmaps-link t-l"
          >
            Google Maps ↗
          </a>
        </div>
      )}

      {/* Bottom Interactive Controls */}
      {isVisible && (
        <div className="earth-controls-bar">
          {mode === 'zoom-in' ? (
            <button
              type="button"
              className="earth-ctrl-btn primary t-l"
              onClick={() => {
                clearAnimations()
                setFadingOut(true)
                window.setTimeout(onZoomInComplete, 280)
              }}
            >
              Skip dive · Enter 3D House →
            </button>
          ) : (
            <>
              <button
                type="button"
                className="earth-ctrl-btn primary t-l"
                onClick={() => {
                  setReplayNonce((n) => n + 1)
                  onModeChange('zoom-in')
                }}
              >
                Zoom In to House
              </button>
              <button
                type="button"
                className="earth-ctrl-btn t-l"
                onClick={() => flyToPreset(5.5, 0, 0, 2200)}
              >
                Orbit Out
              </button>
              <button
                type="button"
                className="earth-ctrl-btn t-l"
                onClick={() => flyToPreset(14.5, 44, -14, 1800)}
              >
                Davao City
              </button>
              <button
                type="button"
                className="earth-ctrl-btn t-l"
                onClick={() => flyToPreset(18.4, 62, -24, 1800)}
              >
                Rooftop
              </button>
              <button
                type="button"
                className="earth-ctrl-btn dark t-l"
                onClick={() => {
                  clearAnimations()
                  setFadingOut(false)
                  onEnterHouse()
                }}
              >
                Back to 3D House
              </button>
            </>
          )}
        </div>
      )}
    </div>
  )
}
