'use client'

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { buildExpeditoHouse, BuiltHouse } from '@/lib/house3d/buildHouse'
import {
  FloorLevel,
  SWITCH_DEFS,
  SwitchId,
  TOUR_NODES,
  TOUR_PINS,
  TourNode,
  TourPin,
  WALK_NODE_IDS,
} from '@/lib/tourData'
import GoogleEarthZoom, { EarthAnimMode } from './GoogleEarthZoom'
import './tour.css'

type WalkVisualMode = '3d' | 'media'

const CUTAWAY_OPTIONS: { id: FloorLevel; label: string }[] = [
  { id: 'cutaway', label: 'Roof off' },
  { id: 'all', label: 'Full house' },
  { id: 'upper', label: '2F + Balcony' },
  { id: 'ground', label: 'Ground floor' },
  { id: 'lower', label: 'Lower closet' },
]

function formatTime(sec: number) {
  if (!isFinite(sec) || sec < 0) return '0:00'
  const s = Math.floor(sec)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

export default function ExpeditoHouseTour() {
  const [nodes, setNodes] = useState<TourNode[]>(TOUR_NODES)
  const [entryDone, setEntryDone] = useState(false)
  const [entryDiving, setEntryDiving] = useState(false)
  const [loadPct, setLoadPct] = useState(18)
  const [sceneReady, setSceneReady] = useState(false)
  const [earthMode, setEarthMode] = useState<EarthAnimMode>('hidden')
  const [activeNodeId, setActiveNodeId] = useState<number>(1)
  const [lastWalkNode, setLastWalkNode] = useState<number>(2)
  const [cutaway, setCutaway] = useState<FloorLevel>('cutaway')
  const [walkMode, setWalkMode] = useState<WalkVisualMode>('3d')
  const [angleByNode, setAngleByNode] = useState<Record<number, number>>({})
  const [activeClipIdx, setActiveClipIdx] = useState<number | null>(null)
  const [clipPlaying, setClipPlaying] = useState(false)
  const [clipProgress, setClipProgress] = useState(0)
  const [clipTimeText, setClipTimeText] = useState('0:00')
  const [guideOpen, setGuideOpen] = useState(false)
  const [openPinId, setOpenPinId] = useState<string | null>(null)
  const [visitedRooms, setVisitedRooms] = useState<number[]>([])
  const [savedSpots, setSavedSpots] = useState<string[]>([])
  const [interactCount, setInteractCount] = useState(0)
  const [statusMsg, setStatusMsg] = useState(
    '37 real photos & 18 walkthrough clips + full 3-level interactive 3D house model',
  )
  const [switches, setSwitches] = useState<Record<SwitchId, boolean>>({
    lights: true,
    lamp: true,
    porch: true,
    curtains: true,
    door: true,
  })
  const [mediaPan, setMediaPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 })
  const [draggingCanvas, setDraggingCanvas] = useState(false)
  const [projectedPins, setProjectedPins] = useState<
    Record<string, { x: number; y: number; visible: boolean }>
  >({})
  const [lookHeadingDeg, setLookHeadingDeg] = useState(0)

  const mountRef = useRef<HTMLDivElement | null>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const folderInputRef = useRef<HTMLInputElement | null>(null)

  const houseRef = useRef<BuiltHouse | null>(null)
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null)
  const controlsRef = useRef<OrbitControls | null>(null)
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null)

  // Camera flight target ref (for silky 60fps drone swoops & room-to-room 3D glides)
  const flightRef = useRef<{
    active: boolean
    elapsed: number
    duration: number
    fromPos: THREE.Vector3
    toPos: THREE.Vector3
    fromTarget: THREE.Vector3
    toTarget: THREE.Vector3
    fromFov: number
    toFov: number
  } | null>(null)

  const switchesRef = useRef(switches)
  switchesRef.current = switches

  const weightsRef = useRef<Record<SwitchId, number>>({
    lights: 0,
    lamp: 0,
    porch: 0,
    curtains: 0,
    door: 0,
  })

  const activeNodeRef = useRef(activeNodeId)
  activeNodeRef.current = activeNodeId

  const walkModeRef = useRef(walkMode)
  walkModeRef.current = walkMode

  const activeNode = useMemo(
    () => nodes.find((n) => n.id === activeNodeId) || nodes[1],
    [nodes, activeNodeId],
  )

  const isWalk = activeNodeId >= 2
  const showRealMedia = isWalk && walkMode === 'media'
  const isWalkDarkUI = showRealMedia

  const activeAngleIdx = angleByNode[activeNodeId] || 0
  const currentAngle = activeNode.angles[activeAngleIdx] || activeNode.angles[0]
  const currentClip =
    activeClipIdx !== null && activeNode.clips[activeClipIdx]
      ? activeNode.clips[activeClipIdx]
      : null

  const startCameraFlight = useCallback(
    (
      toPos: [number, number, number],
      toTarget: [number, number, number],
      toFov = 46,
      duration = 1.25,
    ) => {
      const cam = cameraRef.current
      const ctrl = controlsRef.current
      if (!cam || !ctrl) return
      flightRef.current = {
        active: true,
        elapsed: 0,
        duration,
        fromPos: cam.position.clone(),
        toPos: new THREE.Vector3(...toPos),
        fromTarget: ctrl.target.clone(),
        toTarget: new THREE.Vector3(...toTarget),
        fromFov: cam.fov,
        toFov,
      }
    },
    [],
  )

  const applyFloorCutaway = useCallback(
    (level: FloorLevel, adjustCamera = false) => {
      setCutaway(level)
      houseRef.current?.applyCutaway(level)
      if (!adjustCamera) return
      if (activeNodeRef.current === 0) {
        const yMap: Record<FloorLevel, number> = {
          all: 23,
          cutaway: 22,
          upper: 20,
          ground: 21,
          lower: 14,
        }
        const target: [number, number, number] =
          level === 'lower' ? [-2.9, -1.4, -3.2] : [0, level === 'upper' ? 3.8 : 0.5, 0]
        startCameraFlight([target[0], yMap[level], target[2] + 0.02], target, 38, 0.85)
      } else if (activeNodeRef.current === 1) {
        if (level === 'lower') {
          startCameraFlight([3.8, 3.2, 4.2], [-2.9, -1.4, -3.2], 42, 0.95)
        } else if (level === 'upper') {
          startCameraFlight([11.5, 10.8, 12.2], [-0.4, 4.2, -1.2], 40, 0.95)
        } else if (level === 'ground') {
          startCameraFlight([11.8, 10.6, 13.0], [-0.2, 1.0, 0.2], 40, 0.95)
        } else {
          startCameraFlight([12.5, 11.2, 14.5], [-0.2, 1.8, 0.2], 40, 0.95)
        }
      }
    },
    [startCameraFlight],
  )

  const goToNode = useCallback(
    (
      targetId: number,
      opts?: { angleId?: string; forceMedia?: boolean; duration?: number },
    ) => {
      const target = nodes.find((n) => n.id === targetId)
      if (!target) return

      setOpenPinId(null)
      setActiveClipIdx(null)
      setClipPlaying(false)
      setMediaPan({ x: 0, y: 0 })
      setActiveNodeId(targetId)

      if (targetId >= 2) {
        setLastWalkNode(targetId)
        setVisitedRooms((prev) => (prev.includes(targetId) ? prev : [...prev, targetId]))
      }

      if (opts?.angleId) {
        const idx = target.angles.findIndex((a) => a.id === opts.angleId)
        if (idx >= 0) {
          setAngleByNode((prev) => ({ ...prev, [targetId]: idx }))
        }
      }

      if (opts?.forceMedia) {
        setWalkMode('media')
      } else if (targetId < 2) {
        setWalkMode('3d')
      }

      // Auto-open front gate when stepping into Porch/Foyer from outside
      if (targetId >= 3 && !switchesRef.current.door) {
        setSwitches((s) => ({ ...s, door: true }))
      }

      setCutaway(target.defaultCutaway)
      houseRef.current?.applyCutaway(target.defaultCutaway)

      // Update OrbitControls limits so interior rooms allow free 360 look without clamping
      const ctrl = controlsRef.current
      if (ctrl) {
        if (targetId >= 2) {
          ctrl.minDistance = 0.25
          ctrl.maxDistance = 18
          ctrl.maxPolarAngle = Math.PI * 0.82
        } else {
          ctrl.minDistance = 2.2
          ctrl.maxDistance = 36
          ctrl.maxPolarAngle = Math.PI * 0.49
        }
      }

      startCameraFlight(
        target.camera3d.pos,
        target.camera3d.target,
        target.camera3d.fov || 48,
        opts?.duration ?? (targetId < 2 ? 0.95 : 1.05),
      )
    },
    [nodes, startCameraFlight],
  )

  // Initialize Three.js WebGL 3D Architectural Engine
  useEffect(() => {
    const container = mountRef.current
    if (!container) return

    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#DFE1E6')
    scene.fog = new THREE.Fog('#DFE1E6', 34, 72)

    const camera = new THREE.PerspectiveCamera(
      40,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      140,
    )
    // Start high above for the Google Earth / drone-drop entry push-in!
    camera.position.set(22, 24, 28)
    cameraRef.current = camera

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(container.clientWidth, container.clientHeight)
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFShadowMap
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.08
    container.innerHTML = ''
    container.appendChild(renderer.domElement)
    rendererRef.current = renderer

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.075
    controls.maxPolarAngle = Math.PI * 0.495
    controls.minDistance = 1.4
    controls.maxDistance = 36
    controls.target.set(-0.2, 1.8, 0.2)
    controls.update()
    controlsRef.current = controls

    controls.addEventListener('start', () => {
      flightRef.current = null
      setDraggingCanvas(true)
      setInteractCount((c) => c + 1)
    })
    controls.addEventListener('end', () => {
      setDraggingCanvas(false)
    })

    // Studio & Davao Tropical Daylight Rig
    const hemi = new THREE.HemisphereLight(0xf6f8ff, 0x8e8679, 0.92)
    scene.add(hemi)

    const sun = new THREE.DirectionalLight(0xfff4e0, 1.65)
    sun.position.set(16, 24, 15)
    sun.castShadow = true
    sun.shadow.mapSize.set(2048, 2048)
    sun.shadow.camera.near = 2
    sun.shadow.camera.far = 65
    sun.shadow.camera.left = -16
    sun.shadow.camera.right = 16
    sun.shadow.camera.top = 16
    sun.shadow.camera.bottom = -16
    sun.shadow.bias = -0.0005
    scene.add(sun)

    const fill = new THREE.DirectionalLight(0xcde0ff, 0.55)
    fill.position.set(-14, 12, -12)
    scene.add(fill)

    // Build full 3-level Expedito House architectural model
    const built = buildExpeditoHouse()
    built.applyCutaway('all')
    scene.add(built.root)
    houseRef.current = built
    setLoadPct(76)
    window.setTimeout(() => {
      setLoadPct(100)
      setSceneReady(true)
    }, 520)

    let rafId = 0
    let lastT = performance.now()
    let pinClock = 0
    const projVec = new THREE.Vector3()
    const lookDir = new THREE.Vector3()

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate)
      const dt = Math.min(0.05, (now - lastT) / 1000)
      lastT = now

      // Smooth switch weights (0 = on, 1 = off)
      const sw = switchesRef.current
      const w = weightsRef.current
      ;(Object.keys(sw) as SwitchId[]).forEach((k) => {
        const target = sw[k] ? 0 : 1
        const rate = target > w[k] ? 7 : 9
        w[k] += (target - w[k]) * Math.min(1, dt * rate)
      })

      // Update live 3D lights, rotating fans, sun shades, and swinging front gate
      built.updateAnimation(dt, w)

      // Smooth camera flight interpolation (bypass OrbitControls clamping during active flight!)
      const fl = flightRef.current
      if (fl && fl.active) {
        fl.elapsed += dt
        const raw = Math.min(1, fl.elapsed / fl.duration)
        const ease = raw < 0.5 ? 4 * raw * raw * raw : 1 - Math.pow(-2 * raw + 2, 3) / 2
        camera.position.lerpVectors(fl.fromPos, fl.toPos, ease)
        controls.target.lerpVectors(fl.fromTarget, fl.toTarget, ease)
        camera.fov = fl.fromFov + (fl.toFov - fl.fromFov) * ease
        camera.updateProjectionMatrix()
        camera.lookAt(controls.target)
        if (raw >= 1) {
          fl.active = false
          flightRef.current = null
          controls.update()
        }
      } else {
        controls.update()
      }

      renderer.render(scene, camera)

      // Project 3D pins to screen coordinates at ~30Hz for crisp floating tags
      pinClock += dt
      if (pinClock >= 0.032) {
        pinClock = 0
        const nodeId = activeNodeRef.current
        const isMedia = nodeId >= 2 && walkModeRef.current === 'media'

        camera.getWorldDirection(lookDir)
        const deg = (Math.atan2(lookDir.x, -lookDir.z) * 180) / Math.PI
        setLookHeadingDeg(deg)

        if (!isMedia) {
          const W = container.clientWidth
          const H = container.clientHeight
          const nextPins: Record<string, { x: number; y: number; visible: boolean }> = {}
          for (const pin of TOUR_PINS) {
            if (pin.node !== nodeId) continue
            projVec.set(pin.worldPos[0], pin.worldPos[1], pin.worldPos[2])
            projVec.project(camera)
            const inFront = projVec.z >= -1 && projVec.z <= 1
            const sx = (projVec.x * 0.5 + 0.5) * W
            const sy = (-projVec.y * 0.5 + 0.5) * H
            nextPins[pin.id] = {
              x: sx,
              y: sy,
              visible: inFront && sx > 24 && sx < W - 24 && sy > 60 && sy < H - 70,
            }
          }
          setProjectedPins(nextPins)
        }
      }
    }

    rafId = requestAnimationFrame(animate)

    const onResize = () => {
      if (!container) return
      const W = container.clientWidth
      const H = Math.max(1, container.clientHeight)
      camera.aspect = W / H
      camera.updateProjectionMatrix()
      renderer.setSize(W, H)
    }
    window.addEventListener('resize', onResize)

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', onResize)
      controls.dispose()
      renderer.dispose()
    }
  }, [])

  // Keyboard navigation: WASD / Arrows to walk between rooms, Escape to close or return to 3D View
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!entryDone) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          handleAndrewTrigger()
        }
        return
      }
      if (e.key === 'Escape') {
        if (earthMode !== 'hidden') {
          setEarthMode('hidden')
          return
        }
        if (guideOpen) {
          setGuideOpen(false)
          return
        }
        if (openPinId) {
          setOpenPinId(null)
          return
        }
        if (activeClipIdx !== null) {
          setActiveClipIdx(null)
          setClipPlaying(false)
          return
        }
        goToNode(1)
        return
      }
      const k = e.key.toLowerCase()
      if (k === 'w' || e.key === 'ArrowUp') {
        setInteractCount((c) => c + 1)
        const nextId = activeNodeId < 2 ? 2 : Math.min(9, activeNodeId + 1)
        goToNode(nextId)
      } else if (k === 's' || e.key === 'ArrowDown') {
        setInteractCount((c) => c + 1)
        const prevId = activeNodeId <= 2 ? 1 : activeNodeId - 1
        goToNode(prevId)
      } else if (k === 'a' || e.key === 'ArrowLeft') {
        setInteractCount((c) => c + 1)
        if (walkMode === 'media') {
          setMediaPan((p) => ({ ...p, x: Math.min(5, p.x + 2) }))
        }
      } else if (k === 'd' || e.key === 'ArrowRight') {
        setInteractCount((c) => c + 1)
        if (walkMode === 'media') {
          setMediaPan((p) => ({ ...p, x: Math.max(-5, p.x - 2) }))
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  const handleAndrewTrigger = () => {
    if (entryDone || entryDiving) return
    setEntryDiving(true)
    // Launch cinematic Google Maps satellite dive from Philippines -> Davao -> Catalunan Grande -> Expedito House!
    setEarthMode('zoom-in')
    setTimeout(() => {
      setEntryDone(true)
    }, 650)
  }

  const handleEarthZoomInComplete = useCallback(() => {
    setEarthMode('hidden')
    // Match aerial rooftop angle then smoothly swoop into the 3-level interactive 3D dollhouse & lift the roof!
    const cam = cameraRef.current
    const ctrl = controlsRef.current
    if (cam && ctrl) {
      cam.position.set(16.5, 18.5, 19.5)
      ctrl.target.set(-0.2, 1.8, 0.2)
      ctrl.update()
    }
    houseRef.current?.applyCutaway('all')
    setCutaway('all')
    startCameraFlight([12.5, 11.2, 14.5], [-0.2, 1.8, 0.2], 40, 1.35)
    window.setTimeout(() => {
      setCutaway('cutaway')
      houseRef.current?.applyCutaway('cutaway')
    }, 580)
  }, [startCameraFlight])

  const handleTriggerEarthZoomOut = useCallback(() => {
    setOpenPinId(null)
    setGuideOpen(false)
    setActiveClipIdx(null)
    setClipPlaying(false)
    setWalkMode('3d')
    setActiveNodeId(1)
    // Put roof back on & pull 3D camera upward before seamlessly handing off to Google Maps zoom-out!
    houseRef.current?.applyCutaway('all')
    setCutaway('all')
    startCameraFlight([16.5, 19.0, 20.0], [-0.2, 1.8, 0.2], 42, 0.72)
    window.setTimeout(() => {
      setEarthMode('zoom-out')
    }, 540)
  }, [startCameraFlight])

  const toggleSwitch = (id: SwitchId) => {
    setSwitches((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const toggleSaveSpot = (pinId: string) => {
    setSavedSpots((prev) =>
      prev.includes(pinId) ? prev.filter((p) => p !== pinId) : [...prev, pinId],
    )
  }

  const playClip = (clipIdx: number) => {
    if (!activeNode.clips[clipIdx]) return
    setWalkMode('media')
    setOpenPinId(null)
    setActiveClipIdx(clipIdx)
    setClipPlaying(true)
    setTimeout(() => {
      const v = videoRef.current
      if (v) {
        v.currentTime = 0
        v.play().catch(() => {})
      }
    }, 40)
  }

  const toggleClipPlay = () => {
    if (activeClipIdx === null) {
      playClip(0)
      return
    }
    const v = videoRef.current
    if (!v) return
    if (clipPlaying) {
      v.pause()
      setClipPlaying(false)
    } else {
      v.play().catch(() => {})
      setClipPlaying(true)
    }
  }

  // Folder upload support (drag & drop or file picker)
  const handleFilesSelected = (fileList: FileList | null) => {
    if (!fileList || !fileList.length) return
    const files = Array.from(fileList).filter((f) =>
      /\.(png|jpe?g|webp|mp4|webm|mov)$/i.test(f.name),
    )
    if (!files.length) return
    let imgs = 0
    let vids = 0
    setNodes((prev) => {
      const clone = prev.map((n) => ({
        ...n,
        angles: [...n.angles],
        clips: [...n.clips],
      }))
      const targetIdx = activeNodeId >= 2 ? activeNodeId : 2
      for (const file of files) {
        const url = URL.createObjectURL(file)
        const label = file.name.replace(/\.[^.]+$/, '').slice(0, 18)
        if (/\.(mp4|webm|mov)$/i.test(file.name)) {
          clone[targetIdx].clips.push({ id: `u-v-${Date.now()}-${vids}`, label, src: url })
          vids++
        } else {
          clone[targetIdx].angles.push({ id: `u-i-${Date.now()}-${imgs}`, label, src: url })
          imgs++
        }
      }
      return clone
    })
    setStatusMsg(`Loaded ${imgs} custom photo(s) & ${vids} clip(s) into ${activeNode.name}.`)
  }

  // Drag-pan handler for Real Photo/Video stage
  const mediaDragRef = useRef<{ active: boolean; x: number; y: number }>({
    active: false,
    x: 0,
    y: 0,
  })

  const visiblePins = useMemo(() => {
    return TOUR_PINS.filter((p) => {
      if (p.node !== activeNodeId) return false
      // In Plan or 3D Model view, filter room tags to match the active cutaway level so labels never overlap!
      if (activeNodeId <= 1) {
        const isUpperPin = p.target === 8 || p.target === 9
        if (cutaway === 'ground') return !isUpperPin
        if (cutaway === 'upper') return isUpperPin
        if (cutaway === 'lower') return p.target === 7
      }
      return true
    })
  }, [activeNodeId, cutaway])

  const minimapX = activeNode.planCoords.x * 300
  const minimapY = activeNode.planCoords.y * 200
  const minimapRot =
    walkMode === '3d' ? lookHeadingDeg : activeNode.planCoords.heading - mediaPan.x * 12

  const headingBottomU = 136 + 40 * activeNode.switches.length

  return (
    <div
      className={`tour-root ${isWalkDarkUI ? 'is-walk-dark' : ''}`}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault()
        handleFilesSelected(e.dataTransfer.files)
      }}
    >
      {/* Layer 1: Full-Viewport Real-Time Three.js 3D Architectural Canvas */}
      <div
        ref={mountRef}
        className={`tour-3d-canvas ${draggingCanvas ? 'grabbing' : ''}`}
        onClick={() => {
          if (openPinId) setOpenPinId(null)
          if (guideOpen) setGuideOpen(false)
        }}
      />

      {/* Layer 1B: Real Photo & HD Walkthrough Video Stage (when Walk -> Real Media is active) */}
      <div
        className={`tour-media-stage ${showRealMedia ? 'visible' : ''} ${
          mediaDragRef.current.active ? 'grabbing' : ''
        }`}
        onPointerDown={(e) => {
          mediaDragRef.current = { active: true, x: e.clientX, y: e.clientY }
          setInteractCount((c) => c + 1)
        }}
        onPointerMove={(e) => {
          if (!mediaDragRef.current.active) return
          const dx = (e.clientX - mediaDragRef.current.x) / window.innerWidth
          const dy = (e.clientY - mediaDragRef.current.y) / window.innerHeight
          mediaDragRef.current.x = e.clientX
          mediaDragRef.current.y = e.clientY
          setMediaPan((p) => ({
            x: Math.max(-5, Math.min(5, p.x + dx * 28)),
            y: Math.max(-3.5, Math.min(3.5, p.y + dy * 22)),
          }))
        }}
        onPointerUp={() => {
          mediaDragRef.current.active = false
        }}
        onClick={() => {
          if (openPinId) setOpenPinId(null)
        }}
      >
        {showRealMedia && currentClip ? (
          <video
            ref={videoRef}
            key={currentClip.src}
            src={currentClip.src}
            className="tour-media-video"
            style={{
              transform: `scale(1.06) translate(${mediaPan.x}%, ${mediaPan.y}%)`,
              filter: !switches.lights
                ? 'brightness(0.55) contrast(1.12) saturate(0.85)'
                : undefined,
            }}
            muted
            playsInline
            loop
            autoPlay
            onTimeUpdate={(e) => {
              const v = e.currentTarget
              if (isFinite(v.duration) && v.duration > 0) {
                setClipProgress(Math.round((v.currentTime / v.duration) * 1000))
                setClipTimeText(formatTime(v.currentTime))
              }
            }}
          />
        ) : showRealMedia && currentAngle ? (
          <img
            src={currentAngle.src}
            alt={currentAngle.label}
            className="tour-media-img"
            style={{
              transform: `scale(1.08) translate(${mediaPan.x}%, ${mediaPan.y}%)`,
              filter: !switches.lights
                ? 'brightness(0.58) contrast(1.1) saturate(0.88)'
                : undefined,
            }}
          />
        ) : null}
      </div>

      {/* Layer 2: Interactive 3D-Projected & Photo-Aligned Pins */}
      {entryDone && !currentClip && (
        <div className="tour-pins">
          {visiblePins.map((pin: TourPin) => {
            let sx = 0
            let sy = 0
            let visible = false

            if (showRealMedia) {
              sx = (pin.photoPos[0] + mediaPan.x * 0.01) * (typeof window !== 'undefined' ? window.innerWidth : 1440)
              sy = (pin.photoPos[1] + mediaPan.y * 0.01) * (typeof window !== 'undefined' ? window.innerHeight : 800)
              visible = activeAngleIdx === 0 || pin.angle === currentAngle?.id
            } else {
              const p = projectedPins[pin.id]
              if (p) {
                sx = p.x
                sy = p.y
                visible = p.visible
              }
            }

            if (!visible) return null
            const isOpen = openPinId === pin.id
            const isSaved = savedSpots.includes(pin.id)
            const openLeft = typeof window !== 'undefined' && sx > window.innerWidth * 0.62
            const openDown = typeof window !== 'undefined' && sy < window.innerHeight * 0.36

            return (
              <div
                key={pin.id}
                className={`tour-pin-wrap ${isOpen ? 'open' : ''}`}
                style={{ transform: `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)` }}
              >
                {pin.type === 'room' ? (
                  <button
                    type="button"
                    className="tour-room-tag t-l"
                    onClick={(e) => {
                      e.stopPropagation()
                      if (pin.target !== undefined) goToNode(pin.target)
                    }}
                  >
                    {pin.title}
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      className="tour-dot-btn"
                      aria-label={pin.title}
                      onClick={(e) => {
                        e.stopPropagation()
                        setOpenPinId(isOpen ? null : pin.id)
                      }}
                    >
                      <span className="tour-dot-core" />
                    </button>
                    {isOpen && (
                      <div
                        className={`tour-pop-card ${openLeft ? 'left' : ''} ${openDown ? 'down' : ''}`}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <h3 className="tour-pop-title t-d">{pin.title}</h3>
                        <p className="tour-pop-text">{pin.text}</p>
                        <div className="tour-pop-foot">
                          <span className="tour-pop-tag t-l">{pin.tag || 'Detail'}</span>
                          <div className="tour-pop-btns">
                            {(pin.angle || pin.jumpNode !== undefined) && (
                              <button
                                type="button"
                                className="tour-pop-view t-l"
                                onClick={() => {
                                  if (pin.jumpNode !== undefined) {
                                    goToNode(pin.jumpNode, {
                                      angleId: pin.jumpAngle,
                                      forceMedia: true,
                                    })
                                  } else if (pin.angle) {
                                    const idx = activeNode.angles.findIndex((a) => a.id === pin.angle)
                                    if (idx >= 0) {
                                      setAngleByNode((prev) => ({ ...prev, [activeNodeId]: idx }))
                                      setWalkMode('media')
                                    }
                                    setOpenPinId(null)
                                  }
                                }}
                              >
                                Real photo
                              </button>
                            )}
                            <button
                              type="button"
                              className={`tour-pop-save t-l ${isSaved ? 'saved' : ''}`}
                              onClick={() => toggleSaveSpot(pin.id)}
                            >
                              {isSaved ? 'Saved' : 'Save spot'}
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Layer 3: Architectural Interface */}
      <div className="tour-ui">
        <button
          type="button"
          className="tour-logo t-d"
          onClick={() => goToNode(1)}
          aria-label="Expedito House — return to 3D model"
        >
          Expedito House
        </button>

        {/* Top-Center View Tabs (including Google Earth Map Zoom-Out/Zoom-In!) */}
        <nav className="tour-tabs" aria-label="Tour view">
          <button
            type="button"
            className="tour-tab-btn t-l"
            aria-pressed={earthMode !== 'hidden'}
            onClick={handleTriggerEarthZoomOut}
            title="Cinematic Google Maps satellite zoom-out from Expedito House"
          >
            Earth map
          </button>
          <button
            type="button"
            className="tour-tab-btn t-l"
            aria-pressed={earthMode === 'hidden' && activeNodeId === 1}
            onClick={() => {
              setEarthMode('hidden')
              goToNode(1)
            }}
          >
            3D view
          </button>
          <button
            type="button"
            className="tour-tab-btn t-l"
            aria-pressed={earthMode === 'hidden' && activeNodeId >= 2}
            onClick={() => {
              setEarthMode('hidden')
              goToNode(lastWalkNode)
            }}
          >
            Walk
          </button>
          <button
            type="button"
            className="tour-tab-btn t-l"
            aria-pressed={earthMode === 'hidden' && activeNodeId === 0}
            onClick={() => {
              setEarthMode('hidden')
              goToNode(0)
            }}
          >
            Plan
          </button>
        </nav>

        {/* 3-Level Architectural Floor Cutaway Switcher (in 3D View & Plan View) */}
        {activeNodeId < 2 && (
          <div className="tour-cutaway-bar" role="group" aria-label="Floor level cutaway">
            {CUTAWAY_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className="tour-cut-btn t-l"
                aria-pressed={cutaway === opt.id}
                onClick={() => applyFloorCutaway(opt.id, true)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}

        {/* Top-Right Controls */}
        <div className="tour-top-right">
          <button
            type="button"
            className="tour-guide-btn t-l"
            aria-expanded={guideOpen}
            onClick={() => setGuideOpen((v) => !v)}
          >
            Tour guide <span className="tour-guide-badge">{savedSpots.length}</span>
          </button>
        </div>

        {/* Dynamic Heading */}
        <header
          key={activeNode.id}
          className={`tour-heading ${isWalk ? 'walk-pos' : ''}`}
          style={
            isWalk
              ? { bottom: `calc(${headingBottomU} * var(--u))` }
              : undefined
          }
        >
          <div className="tour-heading-level t-l">{activeNode.levelLabel}</div>
          <h1 className="t-d">{activeNode.heading}</h1>
          <p>{activeNode.text}</p>
        </header>

        {/* Live 3D Architectural Switches */}
        {activeNode.switches.length > 0 && (
          <section className="tour-switches" aria-label="Live house switches">
            {activeNode.switches.map((id) => {
              const def = SWITCH_DEFS.find((s) => s.id === id)!
              return (
                <div key={id} className="tour-sw-row">
                  <span className="tour-sw-label t-l">{def.label}</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={switches[id]}
                    aria-label={def.label}
                    className="tour-sw-btn"
                    onClick={() => toggleSwitch(id)}
                  >
                    <span className="tour-sw-knob" />
                  </button>
                </div>
              )
            })}
          </section>
        )}

        {/* Right-Side 3D / Real Photo & HD Video Dock (in Walk View) */}
        {isWalk && (
          <section className="tour-media-dock" aria-label="Room view mode and footage">
            <div className="tour-mode-toggle" role="group" aria-label="View mode">
              <button
                type="button"
                className="tour-mode-btn t-l"
                aria-pressed={walkMode === '3d'}
                onClick={() => {
                  setWalkMode('3d')
                  setActiveClipIdx(null)
                  setClipPlaying(false)
                }}
              >
                3D Interior
              </button>
              <button
                type="button"
                className="tour-mode-btn t-l"
                aria-pressed={walkMode === 'media'}
                onClick={() => setWalkMode('media')}
              >
                Real Photos
              </button>
            </div>

            <div className="tour-dock-head t-l">
              <span>Camera angles</span>
              <span>{activeNode.angles.length} views</span>
            </div>
            <div className="tour-angle-list">
              {activeNode.angles.map((ang, idx) => (
                <button
                  key={ang.id}
                  type="button"
                  className="tour-angle-btn t-l"
                  aria-pressed={walkMode === 'media' && activeClipIdx === null && activeAngleIdx === idx}
                  onClick={() => {
                    setActiveClipIdx(null)
                    setClipPlaying(false)
                    setAngleByNode((prev) => ({ ...prev, [activeNodeId]: idx }))
                    setWalkMode('media')
                    setMediaPan({ x: 0, y: 0 })
                  }}
                >
                  {ang.label}
                </button>
              ))}
            </div>

            {activeNode.clips.length > 0 && (
              <div className="tour-clip-section">
                <button
                  type="button"
                  className={`tour-clip-play t-l ${activeClipIdx !== null && clipPlaying ? 'playing' : ''}`}
                  onClick={toggleClipPlay}
                >
                  <span>
                    {activeClipIdx !== null
                      ? clipPlaying
                        ? 'Pause walkthrough video'
                        : 'Resume video'
                      : `Play ${activeNode.clips[0].label}`}
                  </span>
                  <span>{activeClipIdx !== null && clipPlaying ? '❚❚' : '▶'}</span>
                </button>

                {activeClipIdx !== null && (
                  <div className="tour-clip-scrub">
                    <input
                      type="range"
                      min={0}
                      max={1000}
                      value={clipProgress}
                      aria-label="Video progress"
                      onChange={(e) => {
                        const v = videoRef.current
                        const val = Number(e.target.value)
                        setClipProgress(val)
                        if (v && isFinite(v.duration) && v.duration > 0) {
                          v.currentTime = (val / 1000) * v.duration
                          setClipTimeText(formatTime(v.currentTime))
                        }
                      }}
                    />
                    <span className="tour-clip-time">{clipTimeText}</span>
                  </div>
                )}

                {activeNode.clips.length > 1 && (
                  <div className="tour-clip-tabs">
                    {activeNode.clips.map((c, idx) => (
                      <button
                        key={c.id}
                        type="button"
                        className={`tour-clip-tab t-l ${activeClipIdx === idx ? 'active' : ''}`}
                        onClick={() => playClip(idx)}
                      >
                        {c.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {/* Interactive Minimap (visible while walking) */}
        {isWalk && (
          <button
            type="button"
            className="tour-minimap"
            aria-label="Open top-down 3D floor plan"
            onClick={() => goToNode(0)}
          >
            <img src="/andrew/plan.jpg" alt="Expedito House architectural floor plan minimap" />
            <svg viewBox="0 0 300 200" aria-hidden="true">
              <g transform={`translate(${minimapX.toFixed(1)}, ${minimapY.toFixed(1)}) rotate(${minimapRot.toFixed(1)})`}>
                <path d="M0 0 L-26 -46 A53 53 0 0 1 26 -46Z" fill="rgba(246,247,249,0.85)" />
                <circle cx="0" cy="0" r="8.5" fill="#1463FF" stroke="#F6F7F9" strokeWidth="3.5" />
              </g>
            </svg>
          </button>
        )}

        {/* Interactive Hint */}
        {entryDone && interactCount < 3 && (
          <div className="tour-hint" role="status">
            <span className="tour-keycap t-l">{isWalk ? 'WASD' : 'DRAG'}</span>
            <span>
              {isWalk
                ? 'to walk room-to-room. Drag to look around in 3D or switch to Real Photos.'
                : 'to orbit 360° around the 3-level model. Scroll to zoom or click any room.'}
            </span>
          </div>
        )}

        {/* Bottom Room Chips (All 8 Spaces across all 3 levels!) */}
        <nav className="tour-chips" aria-label="House spaces">
          {WALK_NODE_IDS.map((id) => {
            const n = nodes.find((x) => x.id === id)!
            return (
              <button
                key={id}
                type="button"
                className="tour-chip-btn t-l"
                aria-current={activeNodeId === id ? 'location' : undefined}
                onClick={() => goToNode(id)}
              >
                {n.shortName}
              </button>
            )
          })}
        </nav>
      </div>

      {/* Tour Guide Drawer */}
      {guideOpen && (
        <aside className="tour-guide-panel" aria-label="Tour guide and saved spots">
          <div className="flex items-center justify-between mb-4">
            <h2 className="t-d text-2xl">Tour guide</h2>
            <button
              type="button"
              className="w-8 h-8 rounded-full grid place-items-center bg-black/10 text-lg"
              onClick={() => setGuideOpen(false)}
              aria-label="Close tour guide"
            >
              ×
            </button>
          </div>

          <div className="mb-4">
            <div className="flex justify-between text-xs t-l mb-1.5 opacity-75">
              <span>Visited spaces</span>
              <span>{visitedRooms.length} / {WALK_NODE_IDS.length} spaces</span>
            </div>
            <div className="h-2 rounded-full bg-black/10 overflow-hidden">
              <div
                className="h-full bg-[#1463FF] transition-all duration-300"
                style={{ width: `${(visitedRooms.length / WALK_NODE_IDS.length) * 100}%` }}
              />
            </div>
          </div>

          {savedSpots.length === 0 ? (
            <div className="py-3 border-t border-black/15">
              <h3 className="t-d text-lg mb-1">No saved spots yet.</h3>
              <p className="text-sm opacity-80 mb-3">
                Explore all 3 levels of Expedito House and tap any dot to inspect architectural details or bookmark favorite views.
              </p>
              <button
                type="button"
                className="w-full h-10 rounded-full bg-[#0E1014] text-[#F6F7F9] t-l text-xs"
                onClick={() => {
                  setGuideOpen(false)
                  goToNode(8)
                }}
              >
                Explore 2F Loft Studio
              </button>
            </div>
          ) : (
            <ul className="border-t border-black/15 divide-y divide-black/15 mb-3">
              {savedSpots.map((id) => {
                const pin = TOUR_PINS.find((p) => p.id === id)
                if (!pin) return null
                const room = nodes.find((n) => n.id === pin.node)
                return (
                  <li key={id} className="py-2.5 flex items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-sm">{pin.title}</div>
                      <div className="t-l text-[11px] opacity-60">
                        {room?.name} · {pin.tag}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        className="px-3 h-7 rounded-full bg-[#1463FF] text-white t-l text-[10px]"
                        onClick={() => {
                          setGuideOpen(false)
                          goToNode(pin.node, { angleId: pin.angle, forceMedia: Boolean(pin.angle) })
                        }}
                      >
                        Visit
                      </button>
                      <button
                        type="button"
                        className="w-7 h-7 rounded-full bg-black/10 grid place-items-center"
                        onClick={() => toggleSaveSpot(id)}
                        aria-label={`Remove ${pin.title}`}
                      >
                        ×
                      </button>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}

          <button
            type="button"
            className="w-full h-10 rounded-full border border-black/20 t-l text-xs mt-2 hover:bg-black/5"
            onClick={() => folderInputRef.current?.click()}
          >
            Load custom ./andrew/ folder
          </button>
          <p className="text-[11px] opacity-65 mt-2.5 leading-snug">{statusMsg}</p>
        </aside>
      )}

      {/* Cinematic Google Maps / Google Earth Zoom-In & Zoom-Out Overlay */}
      <GoogleEarthZoom
        mode={earthMode}
        onZoomInComplete={handleEarthZoomInComplete}
        onEnterHouse={() => {
          setEarthMode('hidden')
          goToNode(1)
        }}
        onModeChange={setEarthMode}
      />

      {/* Enhanced Luxury Twilight Entry & Loading Cover */}
      {!entryDone && (
        <div
          className={`tour-entry-cover ${entryDiving ? 'diving' : ''}`}
          role="dialog"
          aria-modal="true"
          aria-label="Welcome to Expedito House"
        >
          <img
            src="/andrew/tour/web/hero-dusk.jpg"
            alt="Expedito House at twilight in Catalunan Grande, Davao City"
            className="tour-entry-bg"
          />
          <div className="tour-entry-scrim" aria-hidden="true" />
          <div className="tour-entry-drafting" aria-hidden="true" />
          <div className="tour-entry-frame" aria-hidden="true" />

          <div className="tour-entry-card">
            <div className="tour-entry-eyebrow">Catalunan Grande &middot; Davao City</div>
            <h1 className="tour-entry-title">
              Expedito
              <br />
              House
            </h1>
            <p className="tour-entry-desc">
              Full 3-level interactive 3D architectural recreation &amp; real video walkthrough — from the streetfront gate, covered porch, altar foyer, living &amp; kitchen, master suite &amp; lower walk-in closet, up to Andrew&apos;s 2F loft studio and polycarbonate canopy balcony.
            </p>

            {!sceneReady ? (
              <div className="tour-loader-wrap" role="status" aria-live="polite">
                <div className="tour-loader-track">
                  <div className="tour-loader-bar" style={{ width: `${loadPct}%` }} />
                </div>
                <span className="tour-loader-label">
                  Preparing 3D Architecture &amp; Satellite Map {loadPct}%
                </span>
              </div>
            ) : (
              <div className="tour-entry-actions">
                <button
                  type="button"
                  className="tour-andrew-btn"
                  onClick={handleAndrewTrigger}
                >
                  House Tour
                </button>
                <button
                  type="button"
                  className="tour-folder-btn"
                  onClick={() => folderInputRef.current?.click()}
                >
                  Load Custom Folder
                </button>
              </div>
            )}

            <div className="tour-entry-status">{statusMsg}</div>
          </div>

          <footer className="tour-entry-credit">
            Developed by <strong>Lizandro Mamusog</strong>
          </footer>
        </div>
      )}

      <input
        ref={folderInputRef}
        type="file"
        multiple
        hidden
        webkitdirectory=""
        onChange={(e) => handleFilesSelected(e.target.files)}
      />
    </div>
  )
}
