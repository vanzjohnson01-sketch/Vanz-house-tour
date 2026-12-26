'use client'

import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Info,
  Pause,
  Play,
  Sparkles,
  X,
} from 'lucide-react'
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
import { ROOM_SHORTCUTS, RoomShortcutSlug } from '@/lib/mediaArchive'
import { DemoAction, DemoTrackId } from '@/lib/demoTourData'
import DemoTourGuide from './DemoTourGuide'
import GoogleEarthZoom, { EarthAnimMode } from './GoogleEarthZoom'
import './tour.css'

export interface ExpeditoTourHandle {
  flyToRoom: (slug: RoomShortcutSlug) => void
  flyToNode: (nodeId: number) => void
  stepRoom: (delta: -1 | 1) => void
  toggleDayTwilight: () => void
  toggleUiHidden: () => boolean
  closeTopOverlay: () => boolean
  loadCustomFiles: (fileList: FileList | null) => void
  getState: () => { uiHidden: boolean; isTwilight: boolean; activeNodeId: number }
}

export interface ExpeditoHouseTourProps {
  embedded?: boolean
  active?: boolean
  exitingToMedia?: boolean
  photoCount?: number
  videoCount?: number
  onReturnToArchive?: (section?: 'hero' | 'photos' | 'videos' | 'rooms') => void
  onRoomChange?: (slug: RoomShortcutSlug | '3d' | 'plan') => void
  onNotify?: (message: string) => void
  onUiHiddenChange?: (hidden: boolean) => void
  onEarthActiveChange?: (active: boolean) => void
}

// =========================================================================
// 1. CONFIG & VIEW PRESETS
// =========================================================================
type WalkVisualMode = '3d' | 'media'
type SlideDirection = 'next' | 'prev' | 'fade'
type ExteriorOrbitId = 'hero' | 'front' | 'left' | 'right' | 'back'

const CUTAWAY_OPTIONS: { id: FloorLevel; label: string }[] = [
  { id: 'cutaway', label: 'Roof off' },
  { id: 'all', label: 'Full house' },
  { id: 'upper', label: '2F + Balcony' },
  { id: 'ground', label: 'Ground floor' },
  { id: 'lower', label: 'Lower closet' },
]

const EXTERIOR_ORBIT_PRESETS: {
  id: ExteriorOrbitId
  label: string
  pos: [number, number, number]
  target: [number, number, number]
  fov: number
}[] = [
  { id: 'hero', label: '3/4 Full', pos: [19.4, 11.2, 21.6], target: [-0.2, 2.2, 0.0], fov: 44 },
  { id: 'front', label: 'Front', pos: [0.0, 5.4, 21.8], target: [0.0, 2.4, 0.4], fov: 42 },
  { id: 'left', label: 'Left side', pos: [-19.2, 7.6, 8.0], target: [-1.4, 2.2, -0.8], fov: 44 },
  { id: 'right', label: 'Right side', pos: [19.4, 7.6, 7.8], target: [1.0, 2.2, -0.8], fov: 44 },
  { id: 'back', label: 'Back & slope', pos: [-8.4, 8.2, -20.2], target: [0.0, 1.4, -2.0], fov: 44 },
]

const VIEWER_GUIDE_STEPS = [
  {
    num: '01',
    title: 'Orbit, Zoom & Compass',
    desc: 'Drag anywhere to rotate 360° around the house and wide estate. Scroll or pinch to zoom in/out, right-drag to pan, and click the N compass to align North.',
  },
  {
    num: '02',
    title: 'Top View Modes',
    desc: 'Switch anytime between Earth Map (satellite dive to Davao), 3D View (full dollhouse), Walk (step inside rooms), and Plan (top-down blueprint).',
  },
  {
    num: '03',
    title: 'Smooth Floor Slicing',
    desc: 'Click Roof off, Full house, 2F + Balcony, Ground floor, or Lower closet to gently lift and fade upper levels so you can inspect every level clearly.',
  },
  {
    num: '04',
    title: 'Glowing Room Pins',
    desc: 'Hover any glowing amber pin on the 3D model to preview the room name, then click to glide inside. Tap white-ring detail dots to read architectural notes.',
  },
  {
    num: '05',
    title: 'Real Photos & HD Videos',
    desc: 'In Walk mode, tap Controls ▲ above the room bar to switch between 3D Interior and Real Photos, pick camera angles, or play walkthrough videos. The panel auto-minimizes to keep the view clear.',
  },
  {
    num: '06',
    title: 'Live Lights, Twilight & Pure View',
    desc: 'Toggle Ceiling lights, Living lamp, Porch lights, Sun shading (Twilight ↔ Day), and the Front gate inside Controls. Tap the Eye icon next to ? (or empty background) to hide all UI.',
  },
]

function formatTime(sec: number) {
  if (!isFinite(sec) || sec < 0) return '0:00'
  const s = Math.floor(sec)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

const NODE_TO_SLUG: Record<number, RoomShortcutSlug | '3d' | 'plan'> = {
  0: 'plan',
  1: '3d',
  2: 'exterior',
  3: 'porch',
  4: 'foyer',
  5: 'living',
  6: 'kitchen',
  7: 'master',
  8: 'loft',
  9: 'balcony',
}

const ExpeditoHouseTour = forwardRef<ExpeditoTourHandle, ExpeditoHouseTourProps>(
  function ExpeditoHouseTour(
    {
      embedded = false,
      active = true,
      exitingToMedia = false,
      photoCount = 37,
      videoCount = 18,
      onReturnToArchive,
      onRoomChange,
      onNotify,
      onUiHiddenChange,
      onEarthActiveChange,
    },
    ref,
  ) {
  const [nodes, setNodes] = useState<TourNode[]>(TOUR_NODES)
  const [entryDone, setEntryDone] = useState(embedded)
  const [entryDiving, setEntryDiving] = useState(false)
  const [loadPct, setLoadPct] = useState(18)
  const [sceneReady, setSceneReady] = useState(false)
  const [earthMode, setEarthMode] = useState<EarthAnimMode>('hidden')
  const [activeNodeId, setActiveNodeId] = useState<number>(1)
  const [lastWalkNode, setLastWalkNode] = useState<number>(2)
  const [cutaway, setCutaway] = useState<FloorLevel>('cutaway')
  const [orbitPreset, setOrbitPreset] = useState<ExteriorOrbitId | null>('hero')
  const [walkMode, setWalkMode] = useState<WalkVisualMode>('3d')
  const [angleByNode, setAngleByNode] = useState<Record<number, number>>({})
  const [activeClipIdx, setActiveClipIdx] = useState<number | null>(null)
  const [clipPlaying, setClipPlaying] = useState(false)
  const [clipProgress, setClipProgress] = useState(0)
  const [clipTimeText, setClipTimeText] = useState('0:00')
  const [mediaError, setMediaError] = useState<string | null>(null)
  const [webglError, setWebglError] = useState<string | null>(null)
  const [webglLost, setWebglLost] = useState(false)
  const [minimapFailed, setMinimapFailed] = useState(false)
  const [guideOpen, setGuideOpen] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)
  const [demoOpen, setDemoOpen] = useState(false)
  const [demoTrack, setDemoTrack] = useState<DemoTrackId>('full')
  const [demoPausedByUser, setDemoPausedByUser] = useState(false)
  const [infoOpen, setInfoOpen] = useState(!embedded)
  const [walkDrawerOpen, setWalkDrawerOpen] = useState(false)
  const [uiHidden, setUiHidden] = useState(false)
  const [chipsFade, setChipsFade] = useState<{ left: boolean; right: boolean }>({
    left: false,
    right: false,
  })
  const [openPinId, setOpenPinId] = useState<string | null>(null)
  const [visitedRooms, setVisitedRooms] = useState<number[]>([])
  const [savedSpots, setSavedSpots] = useState<string[]>([])
  const [interactCount, setInteractCount] = useState(0)
  const [statusMsg, setStatusMsg] = useState(
    '37 real photos & 18 walkthrough clips + full 3-level interactive 3D house model',
  )
  // curtains = true -> Twilight & Sun Shading active (warm 3000K architectural glow)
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

  // Smooth Gallery Crossfade & Directional Slide State
  const [slideDir, setSlideDir] = useState<SlideDirection>('fade')
  const [slideNonce, setSlideNonce] = useState(0)
  const [prevSlide, setPrevSlide] = useState<{ kind: 'img' | 'video'; src: string } | null>(null)
  const prevSlideTimerRef = useRef<number | null>(null)
  const earthZoomOutTimerRef = useRef<number | null>(null)
  const cutawayTimerRef = useRef<number | null>(null)
  const uploadedUrlsRef = useRef<string[]>([])
  const currentMediaSrcRef = useRef<{ kind: 'img' | 'video'; src: string } | null>(null)

  const mountRef = useRef<HTMLDivElement | null>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const folderInputRef = useRef<HTMLInputElement | null>(null)
  const chipsScrollRef = useRef<HTMLDivElement | null>(null)
  const bgTapRef = useRef<{ x: number; y: number; moved: boolean }>({
    x: 0,
    y: 0,
    moved: false,
  })

  const houseRef = useRef<BuiltHouse | null>(null)
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null)
  const controlsRef = useRef<OrbitControls | null>(null)
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null)

  // Camera flight target ref (curved arc cubic ease-in-out with gentle dolly-out + FOV pulse)
  const flightRef = useRef<{
    active: boolean
    elapsed: number
    duration: number
    fromPos: THREE.Vector3
    toPos: THREE.Vector3
    fromTarget: THREE.Vector3
    toTarget: THREE.Vector3
    dollyOffset: THREE.Vector3
    fromFov: number
    toFov: number
    fovPulse: number
    arcHeight: number
  } | null>(null)

  const activeRenderRef = useRef(active || exitingToMedia)
  activeRenderRef.current = active || exitingToMedia

  const activePropRef = useRef(active)
  activePropRef.current = active

  useEffect(() => {
    onUiHiddenChange?.(uiHidden)
  }, [uiHidden, onUiHiddenChange])

  useEffect(() => {
    onEarthActiveChange?.(earthMode !== 'hidden')
  }, [earthMode, onEarthActiveChange])

  const switchesRef = useRef(switches)
  switchesRef.current = switches

  const weightsRef = useRef<Record<SwitchId, number>>({
    lights: 0,
    lamp: 0,
    porch: 0,
    curtains: 0,
    door: 0,
  })

  const twilightRef = useRef(1) // 1 = Twilight, 0 = Studio Daylight

  const activeNodeRef = useRef(activeNodeId)
  activeNodeRef.current = activeNodeId

  const walkModeRef = useRef(walkMode)
  walkModeRef.current = walkMode

  const demoOpenRef = useRef(demoOpen)
  demoOpenRef.current = demoOpen

  const activeNode = useMemo(
    () => nodes.find((n) => n.id === activeNodeId) || nodes[1],
    [nodes, activeNodeId],
  )

  const isWalk = activeNodeId >= 2
  const showRealMedia = isWalk && walkMode === 'media'
  const viewModeKey = earthMode !== 'hidden' ? 'earth' : activeNodeId === 0 ? 'plan' : activeNodeId === 1 ? '3d' : 'walk'

  const activeAngleIdx = angleByNode[activeNodeId] || 0
  const currentAngle = activeNode.angles[activeAngleIdx] || activeNode.angles[0]
  const currentClip =
    activeClipIdx !== null && activeNode.clips[activeClipIdx]
      ? activeNode.clips[activeClipIdx]
      : null

  // Keep ref to current media source for seamless crossfades
  const activeMediaDescriptor = useMemo(() => {
    if (!showRealMedia) return null
    if (currentClip) return { kind: 'video' as const, src: currentClip.src }
    if (currentAngle) return { kind: 'img' as const, src: currentAngle.src }
    return null
  }, [showRealMedia, currentClip, currentAngle])

  const triggerSlideTransition = useCallback((dir: SlideDirection) => {
    const outgoing = currentMediaSrcRef.current
    if (outgoing) {
      setPrevSlide(outgoing)
      if (prevSlideTimerRef.current) window.clearTimeout(prevSlideTimerRef.current)
      prevSlideTimerRef.current = window.setTimeout(() => {
        setPrevSlide(null)
      }, 480)
    }
    setSlideDir(dir)
    setSlideNonce((n) => n + 1)
  }, [])

  useEffect(() => {
    currentMediaSrcRef.current = activeMediaDescriptor
    setMediaError(null)
  }, [activeMediaDescriptor])

  const clearPendingViewTimers = useCallback(() => {
    if (earthZoomOutTimerRef.current) {
      window.clearTimeout(earthZoomOutTimerRef.current)
      earthZoomOutTimerRef.current = null
    }
    if (cutawayTimerRef.current) {
      window.clearTimeout(cutawayTimerRef.current)
      cutawayTimerRef.current = null
    }
  }, [])

  useEffect(() => {
    return () => {
      if (prevSlideTimerRef.current) window.clearTimeout(prevSlideTimerRef.current)
      clearPendingViewTimers()
      uploadedUrlsRef.current.forEach((u) => URL.revokeObjectURL(u))
      uploadedUrlsRef.current = []
    }
  }, [clearPendingViewTimers])

  const startCameraFlight = useCallback(
    (
      toPos: [number, number, number],
      toTarget: [number, number, number],
      toFov = 46,
      duration = 1.05,
    ) => {
      const cam = cameraRef.current
      const ctrl = controlsRef.current
      if (!cam || !ctrl) return
      const reduced = prefersReducedMotion()
      const targetPos = new THREE.Vector3(...toPos)
      const targetLook = new THREE.Vector3(...toTarget)
      const dist = cam.position.distanceTo(targetPos)
      // Gentle cinematic elevation arc & subtle dolly-out mid-flight (disabled for reduced motion)
      const arcHeight = reduced ? 0 : Math.min(2.4, Math.max(0.35, dist * 0.13))
      const dollyDir = new THREE.Vector3()
        .subVectors(cam.position, ctrl.target)
        .add(new THREE.Vector3().subVectors(targetPos, targetLook))
      if (dollyDir.lengthSq() > 0.001) {
        dollyDir.normalize()
      } else {
        dollyDir.set(0, 0.35, 1).normalize()
      }
      const dollyMag = reduced ? 0 : Math.min(2.2, Math.max(0.35, dist * 0.12))
      const dollyOffset = dollyDir.multiplyScalar(dollyMag)
      // Smooth +4° FOV pulse mid-flight, settling cleanly back on arrival
      const fovPulse = reduced ? 0 : dist > 1.2 ? 4.0 : 1.5
      // Clamp flight duration to ~0.9s–1.2s (or 0.2s for reduced motion)
      const effectiveDuration = reduced ? 0.2 : Math.max(0.9, Math.min(1.2, duration))

      // Temporarily disable damping velocity carry-over during programmatic flight
      ctrl.enableDamping = false
      flightRef.current = {
        active: true,
        elapsed: 0,
        duration: effectiveDuration,
        fromPos: cam.position.clone(),
        toPos: targetPos,
        fromTarget: ctrl.target.clone(),
        toTarget: targetLook,
        dollyOffset,
        fromFov: cam.fov,
        toFov,
        fovPulse,
        arcHeight,
      }
    },
    [],
  )

  const handleAlignNorth = useCallback(() => {
    const cam = cameraRef.current
    const ctrl = controlsRef.current
    if (!cam || !ctrl) return
    setInfoOpen(false)
    const offset = cam.position.clone().sub(ctrl.target)
    const horizDist = Math.max(0.5, Math.hypot(offset.x, offset.z))
    const newPos: [number, number, number] = [
      ctrl.target.x,
      cam.position.y,
      ctrl.target.z + horizDist,
    ]
    startCameraFlight(
      newPos,
      [ctrl.target.x, ctrl.target.y, ctrl.target.z],
      cam.fov,
      0.85,
    )
  }, [startCameraFlight])

  const applyFloorCutaway = useCallback(
    (level: FloorLevel, adjustCamera = false) => {
      clearPendingViewTimers()
      setInfoOpen(false)
      setWalkDrawerOpen(false)
      setGuideOpen(false)
      setCutaway(level)
      houseRef.current?.applyCutaway(level)
      if (!adjustCamera) return
      if (activeNodeRef.current === 0) {
        const yMap: Record<FloorLevel, number> = {
          all: 23.5,
          cutaway: 22.0,
          upper: 19.5,
          ground: 20.5,
          lower: 13.5,
        }
        const target: [number, number, number] =
          level === 'lower' ? [-2.9, -1.4, -3.2] : [0, level === 'upper' ? 3.8 : 0.5, 0]
        startCameraFlight([target[0], yMap[level], target[2] + 0.02], target, 38, 0.9)
      } else if (activeNodeRef.current === 1) {
        if (level === 'lower') {
          startCameraFlight([3.8, 3.2, 4.2], [-2.9, -1.4, -3.2], 42, 1.05)
        } else if (level === 'upper') {
          startCameraFlight([11.4, 10.8, 12.0], [-0.4, 4.3, -1.2], 40, 1.0)
        } else if (level === 'ground') {
          startCameraFlight([11.6, 10.2, 12.8], [-0.2, 1.0, 0.2], 40, 1.0)
        } else if (level === 'all') {
          const hero = EXTERIOR_ORBIT_PRESETS[0]
          setOrbitPreset('hero')
          startCameraFlight(hero.pos, hero.target, hero.fov, 1.05)
        } else {
          // cutaway ('Roof off')
          startCameraFlight([14.8, 12.6, 17.4], [-0.2, 1.6, 0.4], 42, 1.0)
        }
      }
    },
    [startCameraFlight, clearPendingViewTimers],
  )

  const flyToExteriorPreset = useCallback(
    (id: ExteriorOrbitId) => {
      const preset = EXTERIOR_ORBIT_PRESETS.find((p) => p.id === id)
      if (!preset) return
      setInfoOpen(false)
      setWalkDrawerOpen(false)
      setGuideOpen(false)
      setOrbitPreset(id)
      startCameraFlight(preset.pos, preset.target, preset.fov, 1.0)
    },
    [startCameraFlight],
  )

  const goToNode = useCallback(
    (
      targetId: number,
      opts?: { angleId?: string; forceMedia?: boolean; duration?: number; dir?: SlideDirection },
    ) => {
      const target = nodes.find((n) => n.id === targetId)
      if (!target) return

      clearPendingViewTimers()
      setEarthMode('hidden')
      setInfoOpen(false)
      setWalkDrawerOpen(false)
      setGuideOpen(false)
      setHelpOpen(false)
      setOpenPinId(null)
      setActiveClipIdx(null)
      setClipPlaying(false)
      setMediaPan({ x: 0, y: 0 })

      const inferredDir: SlideDirection =
        opts?.dir ?? (targetId > activeNodeRef.current ? 'next' : targetId < activeNodeRef.current ? 'prev' : 'fade')
      if (walkModeRef.current === 'media' || opts?.forceMedia) {
        triggerSlideTransition(inferredDir)
      }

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
      houseRef.current?.applyCutaway(target.defaultCutaway, prefersReducedMotion())

      // Update OrbitControls limits so interior rooms allow free 360 look without clamping
      const ctrl = controlsRef.current
      if (ctrl) {
        if (targetId >= 2) {
          ctrl.minDistance = 0.25
          ctrl.maxDistance = 18
          ctrl.maxPolarAngle = Math.PI * 0.82
        } else {
          ctrl.minDistance = 2.2
          ctrl.maxDistance = 56
          ctrl.maxPolarAngle = Math.PI * 0.49
        }
      }

      const mappedSlug = NODE_TO_SLUG[targetId]
      if (mappedSlug) {
        onRoomChange?.(mappedSlug)
      }

      startCameraFlight(
        target.camera3d.pos,
        target.camera3d.target,
        target.camera3d.fov || 48,
        opts?.duration ?? (targetId < 2 ? 0.98 : 1.08),
      )
    },
    [nodes, startCameraFlight, triggerSlideTransition, clearPendingViewTimers, onRoomChange],
  )

  const stepGallerySlide = useCallback(
    (delta: number) => {
      setWalkDrawerOpen(false)
      const dir: SlideDirection = delta >= 0 ? 'next' : 'prev'
      if (activeClipIdx !== null && activeNode.clips.length > 0) {
        const nextIdx = (activeClipIdx + delta + activeNode.clips.length) % activeNode.clips.length
        triggerSlideTransition(dir)
        setActiveClipIdx(nextIdx)
        setClipPlaying(true)
        setMediaPan({ x: 0, y: 0 })
        setTimeout(() => {
          const v = videoRef.current
          if (v) {
            v.currentTime = 0
            v.play().catch(() => {})
          }
        }, 40)
        return
      }
      if (activeNode.angles.length > 1) {
        const nextIdx = (activeAngleIdx + delta + activeNode.angles.length) % activeNode.angles.length
        triggerSlideTransition(dir)
        setAngleByNode((prev) => ({ ...prev, [activeNodeId]: nextIdx }))
        setWalkMode('media')
        setMediaPan({ x: 0, y: 0 })
        const nextAng = activeNode.angles[nextIdx]
        const matchingPin = TOUR_PINS.find(
          (p) => p.node === activeNodeId && p.angle && p.angle === nextAng?.id,
        )
        startCameraFlight(
          activeNode.camera3d.pos,
          matchingPin ? matchingPin.worldPos : activeNode.camera3d.target,
          activeNode.camera3d.fov || 56,
          0.85,
        )
      }
    },
    [activeClipIdx, activeNode, activeAngleIdx, activeNodeId, triggerSlideTransition, startCameraFlight],
  )

  const selectAngle = useCallback(
    (idx: number) => {
      setWalkDrawerOpen(false)
      setOpenPinId(null)
      const ang = activeNode.angles[idx]
      const matchingPin = TOUR_PINS.find(
        (p) => p.node === activeNodeId && p.angle && p.angle === ang?.id,
      )
      startCameraFlight(
        activeNode.camera3d.pos,
        matchingPin ? matchingPin.worldPos : activeNode.camera3d.target,
        activeNode.camera3d.fov || 56,
        0.85,
      )
      if (idx === activeAngleIdx && activeClipIdx === null && walkMode === 'media') return
      const dir: SlideDirection = idx > activeAngleIdx ? 'next' : idx < activeAngleIdx ? 'prev' : 'fade'
      triggerSlideTransition(dir)
      setActiveClipIdx(null)
      setClipPlaying(false)
      setAngleByNode((prev) => ({ ...prev, [activeNodeId]: idx }))
      setWalkMode('media')
      setMediaPan({ x: 0, y: 0 })
    },
    [activeAngleIdx, activeClipIdx, activeNode, activeNodeId, walkMode, triggerSlideTransition, startCameraFlight],
  )

  // Initialize Three.js WebGL 3D Architectural Engine (Warm Architectural Studio)
  useEffect(() => {
    const container = mountRef.current
    if (!container) return

    const scene = new THREE.Scene()
    const fogDayColor = new THREE.Color('#1B2028')
    const fogTwilightColor = new THREE.Color('#14171E')
    scene.background = new THREE.Color('#16191E')
    const sceneFog = new THREE.Fog('#16191E', 48, 128)
    scene.fog = sceneFog

    // Rich Warm Architectural Studio Backdrop Dome (#16191E to #242933 with subtle twilight horizon warmth)
    const skyUniforms = {
      uTopDay: { value: new THREE.Color('#16191E') },
      uMidDay: { value: new THREE.Color('#242933') },
      uBotDay: { value: new THREE.Color('#1A1E25') },
      uTopNight: { value: new THREE.Color('#101319') },
      uMidNight: { value: new THREE.Color('#1D222D') },
      uHorizonWarm: { value: new THREE.Color('#2A2320') },
      uTwilight: { value: twilightRef.current },
    }
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(145, 32, 24),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: skyUniforms,
        vertexShader: `
          varying vec3 vWorldPos;
          void main() {
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldPos = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: `
          uniform vec3 uTopDay;
          uniform vec3 uMidDay;
          uniform vec3 uBotDay;
          uniform vec3 uTopNight;
          uniform vec3 uMidNight;
          uniform vec3 uHorizonWarm;
          uniform float uTwilight;
          varying vec3 vWorldPos;
          void main() {
            vec3 dir = normalize(vWorldPos);
            float h = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
            float horizonBand = exp(-pow((dir.y - 0.04) * 3.8, 2.0));
            vec3 dayCol = mix(uBotDay, uMidDay, smoothstep(0.15, 0.52, h));
            dayCol = mix(dayCol, uTopDay, smoothstep(0.52, 0.92, h));
            vec3 nightCol = mix(uTopNight, uMidNight, smoothstep(0.18, 0.52, h));
            nightCol = mix(nightCol, uTopNight, smoothstep(0.52, 0.9, h));
            nightCol = mix(nightCol, uHorizonWarm, horizonBand * 0.48);
            vec3 col = mix(dayCol, nightCol, uTwilight);
            gl_FragColor = vec4(col, 1.0);
          }
        `,
      }),
    )
    scene.add(skyDome)

    const camera = new THREE.PerspectiveCamera(
      42,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      240,
    )
    // Start in dollhouse framing when embedded, or high drone-drop for standalone cover
    if (embedded) {
      camera.position.set(14.8, 12.6, 17.4)
    } else {
      camera.position.set(26, 26, 32)
    }
    cameraRef.current = camera

    // =========================================================================
    // 3D RENDERER, CONTEXT LOSS RECOVERY & ORBIT CONTROLS
    // =========================================================================
    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
      })
    } catch {
      setWebglError('3D WebGL view is unavailable on this browser. Switch to Real Photos to tour the house.')
      setLoadPct(100)
      setSceneReady(true)
      return () => {
        skyDome.geometry.dispose()
        ;(skyDome.material as THREE.Material).dispose()
      }
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(container.clientWidth, container.clientHeight)
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFShadowMap
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.15
    container.innerHTML = ''
    container.appendChild(renderer.domElement)
    rendererRef.current = renderer

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.055
    controls.rotateSpeed = 0.78
    controls.zoomSpeed = 0.85
    controls.panSpeed = 0.75
    controls.maxPolarAngle = Math.PI * 0.495
    controls.minDistance = 1.4
    controls.maxDistance = 56
    controls.target.set(-0.2, 1.6, 0.4)
    controls.update()
    controlsRef.current = controls

    controls.addEventListener('start', () => {
      if (flightRef.current) {
        flightRef.current = null
        controls.enableDamping = true
      }
      setDraggingCanvas(true)
      setOrbitPreset(null)
      setInfoOpen(false)
      setWalkDrawerOpen(false)
      setInteractCount((c) => c + 1)
      if (demoOpenRef.current) {
        setDemoPausedByUser(true)
      }
    })
    controls.addEventListener('end', () => {
      setDraggingCanvas(false)
    })

    // Also collapse intro card & walk drawer immediately if user scrolls to zoom
    const onCanvasWheel = () => {
      setInfoOpen(false)
      setWalkDrawerOpen(false)
    }
    renderer.domElement.addEventListener('wheel', onCanvasWheel, { passive: true })

    // Graceful WebGL context loss / restore handling (prevents blank/frozen screens on mobile)
    let contextLost = false
    const onContextLost = (ev: Event) => {
      ev.preventDefault()
      contextLost = true
      setWebglLost(true)
    }
    const onContextRestored = () => {
      contextLost = false
      setWebglLost(false)
    }
    renderer.domElement.addEventListener('webglcontextlost', onContextLost, false)
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored, false)

    // Warm Architectural Studio Day <-> Twilight Lighting Rig (with side & rear fill so Full House 360° sides stay crisp!)
    const hemiSkyDay = new THREE.Color(0xf4f7ff)
    const hemiSkyTwilight = new THREE.Color(0x637ea8)
    const hemiGroundDay = new THREE.Color(0x7d7468)
    const hemiGroundTwilight = new THREE.Color(0x362e28)
    const hemi = new THREE.HemisphereLight(hemiSkyTwilight.clone(), hemiGroundTwilight.clone(), 0.62)
    scene.add(hemi)

    const sunDayColor = new THREE.Color(0xfff4e0)
    const sunTwilightColor = new THREE.Color(0xffb974)
    const sunDayPos = new THREE.Vector3(16, 24, 15)
    const sunTwilightPos = new THREE.Vector3(18, 13.5, 15)
    const sun = new THREE.DirectionalLight(sunTwilightColor.clone(), 0.78)
    sun.position.copy(sunTwilightPos)
    sun.castShadow = true
    sun.shadow.mapSize.set(2048, 2048)
    sun.shadow.camera.near = 2
    sun.shadow.camera.far = 85
    sun.shadow.camera.left = -26
    sun.shadow.camera.right = 26
    sun.shadow.camera.top = 26
    sun.shadow.camera.bottom = -26
    sun.shadow.bias = -0.0005
    scene.add(sun)

    const fillDayColor = new THREE.Color(0xcde0ff)
    const fillTwilightColor = new THREE.Color(0x7896c8)
    const fill = new THREE.DirectionalLight(fillTwilightColor.clone(), 0.54)
    fill.position.set(-16, 13, 12)
    scene.add(fill)

    // Back/Side architectural rim light so rear slope & East/West walls stay readable in 360° Full House mode
    const rimDayColor = new THREE.Color(0xffe9c8)
    const rimTwilightColor = new THREE.Color(0x88a4d4)
    const rim = new THREE.DirectionalLight(rimTwilightColor.clone(), 0.48)
    rim.position.set(-12, 11, -18)
    scene.add(rim)

    // Build full 3-level Expedito House architectural model
    const built = buildExpeditoHouse()
    built.applyCutaway(embedded ? 'cutaway' : 'all', true)
    scene.add(built.root)
    houseRef.current = built
    setLoadPct(76)
    const readyTimer = window.setTimeout(() => {
      setLoadPct(100)
      setSceneReady(true)
    }, 520)

    let rafId = 0
    let lastT = performance.now()
    let pinClock = 0
    let lastHeadingDeg = Number.NaN
    let lastProjectedPins: Record<string, { x: number; y: number; visible: boolean }> = {}
    const projVec = new THREE.Vector3()
    const lookDir = new THREE.Vector3()

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate)
      if (contextLost || !activeRenderRef.current) {
        lastT = now
        return
      }
      const dt = Math.min(0.05, (now - lastT) / 1000)
      lastT = now

      // Smooth switch weights (0 = on, 1 = off)
      const sw = switchesRef.current
      const w = weightsRef.current
      ;(Object.keys(sw) as SwitchId[]).forEach((k) => {
        const target = sw[k] ? 0 : 1
        const rate = target > w[k] ? 6.5 : 8.5
        w[k] += (target - w[k]) * Math.min(1, dt * rate)
      })

      // Smooth Day <-> Twilight architectural lighting transition linked to "Sun shading"
      const targetTwilight = sw.curtains ? 1 : 0
      twilightRef.current += (targetTwilight - twilightRef.current) * Math.min(1, 1 - Math.exp(-dt * 3.1))
      const tw = twilightRef.current

      skyUniforms.uTwilight.value = tw
      sceneFog.color.lerpColors(fogDayColor, fogTwilightColor, tw)

      hemi.intensity = 0.98 + (0.58 - 0.98) * tw
      hemi.color.lerpColors(hemiSkyDay, hemiSkyTwilight, tw)
      hemi.groundColor.lerpColors(hemiGroundDay, hemiGroundTwilight, tw)

      sun.intensity = 1.66 + (0.76 - 1.66) * tw
      sun.color.lerpColors(sunDayColor, sunTwilightColor, tw)
      sun.position.lerpVectors(sunDayPos, sunTwilightPos, tw)

      fill.intensity = 0.66 + (0.52 - 0.66) * tw
      fill.color.lerpColors(fillDayColor, fillTwilightColor, tw)

      rim.intensity = 0.54 + (0.46 - 0.54) * tw
      rim.color.lerpColors(rimDayColor, rimTwilightColor, tw)

      renderer.toneMappingExposure = 1.06 + 0.16 * tw

      // Update live 3D lights, floor slicing lift/fade, fans, breeze trees, sun shades, and gate
      built.updateAnimation(dt, w, tw)

      // Smooth curved-arc cubic ease-in-out camera flight with gentle dolly-out & +4° FOV pulse
      const fl = flightRef.current
      if (fl && fl.active) {
        fl.elapsed += dt
        const raw = Math.min(1, fl.elapsed / fl.duration)
        // Cubic ease-in-out
        const ease =
          raw < 0.5 ? 4 * raw * raw * raw : 1 - Math.pow(-2 * raw + 2, 3) / 2
        const arcBell = Math.sin(ease * Math.PI)

        camera.position.lerpVectors(fl.fromPos, fl.toPos, ease)
        if (fl.arcHeight > 0.01) {
          camera.position.y += arcBell * fl.arcHeight
        }
        if (fl.dollyOffset.lengthSq() > 0.0001) {
          camera.position.addScaledVector(fl.dollyOffset, arcBell)
        }

        controls.target.lerpVectors(fl.fromTarget, fl.toTarget, ease)
        const baseFov = fl.fromFov + (fl.toFov - fl.fromFov) * ease
        camera.fov = baseFov + arcBell * fl.fovPulse
        camera.updateProjectionMatrix()
        camera.lookAt(controls.target)

        if (raw >= 1) {
          camera.position.copy(fl.toPos)
          controls.target.copy(fl.toTarget)
          camera.fov = fl.toFov
          camera.updateProjectionMatrix()
          fl.active = false
          flightRef.current = null
          // Re-sync OrbitControls cleanly with zero snapping or residual damping jitter
          controls.update()
          controls.enableDamping = true
        }
      } else {
        controls.update()
      }

      renderer.render(scene, camera)

      // Project 3D pins to screen coordinates at ~30Hz only when camera/pins actually move
      pinClock += dt
      if (pinClock >= 0.032) {
        pinClock = 0
        const nodeId = activeNodeRef.current
        const isMedia = nodeId >= 2 && walkModeRef.current === 'media'

        camera.getWorldDirection(lookDir)
        const deg = (Math.atan2(lookDir.x, -lookDir.z) * 180) / Math.PI
        if (Number.isNaN(lastHeadingDeg) || Math.abs(deg - lastHeadingDeg) > 0.35) {
          lastHeadingDeg = deg
          setLookHeadingDeg(deg)
        }

        if (!isMedia) {
          const W = container.clientWidth
          const H = container.clientHeight
          const nextPins: Record<string, { x: number; y: number; visible: boolean }> = {}
          let changed = false
          let nextCount = 0
          for (const pin of TOUR_PINS) {
            if (pin.node !== nodeId) continue
            nextCount++
            projVec.set(pin.worldPos[0], pin.worldPos[1], pin.worldPos[2])
            projVec.project(camera)
            const inFront = projVec.z >= -1 && projVec.z <= 1
            const sx = (projVec.x * 0.5 + 0.5) * W
            const sy = (-projVec.y * 0.5 + 0.5) * H
            const visible = inFront && sx > 24 && sx < W - 24 && sy > 60 && sy < H - 84
            nextPins[pin.id] = { x: sx, y: sy, visible }
            const prev = lastProjectedPins[pin.id]
            if (
              !prev ||
              prev.visible !== visible ||
              (visible && (Math.abs(prev.x - sx) > 0.6 || Math.abs(prev.y - sy) > 0.6))
            ) {
              changed = true
            }
          }
          if (changed || nextCount !== Object.keys(lastProjectedPins).length) {
            lastProjectedPins = nextPins
            setProjectedPins(nextPins)
          }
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
      window.clearTimeout(readyTimer)
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', onResize)
      renderer.domElement.removeEventListener('wheel', onCanvasWheel)
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost, false)
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored, false)
      built.dispose()
      skyDome.geometry.dispose()
      ;(skyDome.material as THREE.Material).dispose()
      controls.dispose()
      renderer.dispose()
    }
  }, [])

  // Keyboard navigation when standalone (when embedded, the shared Showcase router handles unified shortcuts)
  const keyHandlerRef = useRef<(e: KeyboardEvent) => void>(() => {})
  keyHandlerRef.current = (e: KeyboardEvent) => {
    if (embedded) return
    if (!entryDone) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        handleAndrewTrigger()
      }
      return
    }
    if (e.key === 'Escape') {
      if (uiHidden) {
        setUiHidden(false)
        return
      }
      if (demoOpen) {
        setDemoOpen(false)
        setDemoPausedByUser(false)
        return
      }
      if (helpOpen) {
        setHelpOpen(false)
        return
      }
      if (earthMode !== 'hidden') {
        clearPendingViewTimers()
        setEarthMode('hidden')
        return
      }
      if (walkDrawerOpen) {
        setWalkDrawerOpen(false)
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
        triggerSlideTransition('fade')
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
      goToNode(nextId, { dir: 'next' })
    } else if (k === 's' || e.key === 'ArrowDown') {
      setInteractCount((c) => c + 1)
      const prevId = activeNodeId <= 2 ? 1 : activeNodeId - 1
      goToNode(prevId, { dir: 'prev' })
    } else if (k === 'a' || e.key === 'ArrowLeft') {
      setInteractCount((c) => c + 1)
      if (showRealMedia) {
        stepGallerySlide(-1)
      }
    } else if (k === 'd' || e.key === 'ArrowRight') {
      setInteractCount((c) => c + 1)
      if (showRealMedia) {
        stepGallerySlide(1)
      }
    }
  }

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => keyHandlerRef.current(e)
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const handleAndrewTrigger = () => {
    if (entryDone || entryDiving) return
    setEntryDiving(true)
    setEarthMode('zoom-in')
    setTimeout(() => {
      setEntryDone(true)
    }, 650)
  }

  const startGuidedDemo = useCallback(
    (track: DemoTrackId = 'full') => {
      clearPendingViewTimers()
      setEarthMode('hidden')
      setHelpOpen(false)
      setGuideOpen(false)
      setInfoOpen(false)
      setWalkDrawerOpen(false)
      setOpenPinId(null)
      setUiHidden(false)
      setDemoPausedByUser(false)
      setDemoTrack(track)
      setDemoOpen(true)
    },
    [clearPendingViewTimers],
  )

  const handleStartDemoFromCover = () => {
    if (entryDone || entryDiving) return
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.getVoices()
      } catch {
        // ignore
      }
    }
    setEntryDiving(true)
    setEarthMode('hidden')
    const cam = cameraRef.current
    const ctrl = controlsRef.current
    if (cam && ctrl) {
      cam.position.set(22.0, 20.5, 25.0)
      ctrl.target.set(-0.2, 1.8, 0.2)
      ctrl.update()
    }
    startGuidedDemo('full')
    window.setTimeout(() => {
      setEntryDone(true)
    }, 300)
  }

  const handleExecuteDemoAction = useCallback(
    (action: DemoAction) => {
      switch (action.type) {
        case 'node': {
          goToNode(action.nodeId, {
            angleId: action.angleId,
            forceMedia: action.walkMode === 'media',
            duration: action.duration,
          })
          if (action.walkMode === '3d') {
            setWalkMode('3d')
            setActiveClipIdx(null)
            setClipPlaying(false)
          }
          break
        }
        case 'cutaway': {
          applyFloorCutaway(action.level, Boolean(action.adjustCamera))
          break
        }
        case 'camera': {
          startCameraFlight(action.pos, action.target, action.fov ?? 46, action.duration ?? 1.1)
          break
        }
        case 'orbitPreset': {
          flyToExteriorPreset(action.preset)
          break
        }
        case 'switch': {
          setSwitches((prev) => ({ ...prev, [action.id]: action.value }))
          break
        }
        case 'openPin': {
          setOpenPinId(action.pinId)
          break
        }
        case 'walkDrawer': {
          setWalkDrawerOpen(action.open)
          break
        }
        case 'angle': {
          const curNode = nodes.find((n) => n.id === activeNodeRef.current)
          if (!curNode) break
          const idx = curNode.angles.findIndex((a) => a.id === action.angleId)
          if (idx >= 0) {
            setWalkDrawerOpen(false)
            setOpenPinId(null)
            setActiveClipIdx(null)
            setClipPlaying(false)
            triggerSlideTransition('next')
            setAngleByNode((prev) => ({ ...prev, [curNode.id]: idx }))
            setWalkMode('media')
            setMediaPan({ x: 0, y: 0 })
          }
          break
        }
      }
    },
    [
      goToNode,
      applyFloorCutaway,
      startCameraFlight,
      flyToExteriorPreset,
      nodes,
      triggerSlideTransition,
    ],
  )

  const handleEarthZoomInComplete = useCallback(() => {
    clearPendingViewTimers()
    setEarthMode('hidden')
    const cam = cameraRef.current
    const ctrl = controlsRef.current
    if (cam && ctrl) {
      cam.position.set(22.0, 21.5, 25.5)
      ctrl.target.set(-0.2, 1.6, 0.4)
      ctrl.update()
    }
    houseRef.current?.applyCutaway('all', true)
    setCutaway('all')
    startCameraFlight([14.8, 12.6, 17.4], [-0.2, 1.6, 0.4], 42, 1.4)
    cutawayTimerRef.current = window.setTimeout(() => {
      cutawayTimerRef.current = null
      if (activeNodeRef.current === 1) {
        setCutaway('cutaway')
        houseRef.current?.applyCutaway('cutaway')
      }
    }, 620)
  }, [startCameraFlight, clearPendingViewTimers])

  const handleTriggerEarthZoomOut = useCallback(() => {
    clearPendingViewTimers()
    setDemoOpen(false)
    setDemoPausedByUser(false)
    setInfoOpen(false)
    setWalkDrawerOpen(false)
    setUiHidden(false)
    setOpenPinId(null)
    setGuideOpen(false)
    setHelpOpen(false)
    setActiveClipIdx(null)
    setClipPlaying(false)
    setWalkMode('3d')
    setActiveNodeId(1)
    houseRef.current?.applyCutaway('all')
    setCutaway('all')
    startCameraFlight([16.5, 19.0, 20.0], [-0.2, 1.8, 0.2], 42, 0.78)
    earthZoomOutTimerRef.current = window.setTimeout(() => {
      earthZoomOutTimerRef.current = null
      setEarthMode('zoom-out')
    }, 560)
  }, [startCameraFlight, clearPendingViewTimers])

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
    setWalkDrawerOpen(false)
    const dir: SlideDirection =
      activeClipIdx === null ? 'fade' : clipIdx > activeClipIdx ? 'next' : 'prev'
    triggerSlideTransition(dir)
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
    setWalkDrawerOpen(false)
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

  const handleBackgroundTap = () => {
    if (demoOpen) return
    if (walkDrawerOpen || openPinId || guideOpen || infoOpen) {
      if (walkDrawerOpen) setWalkDrawerOpen(false)
      if (openPinId) setOpenPinId(null)
      if (guideOpen) setGuideOpen(false)
      if (infoOpen) setInfoOpen(false)
      return
    }
    if (entryDone && earthMode === 'hidden') {
      setUiHidden((v) => !v)
    }
  }

  // Folder upload support (drag & drop or file picker) with graceful empty-folder feedback & URL cleanup
  const handleFilesSelected = (fileList: FileList | null) => {
    if (!fileList || !fileList.length) return
    const files = Array.from(fileList).filter((f) =>
      /\.(png|jpe?g|webp|mp4|webm|mov)$/i.test(f.name),
    )
    if (!files.length) {
      setStatusMsg('No supported photos (.jpg, .png, .webp) or videos (.mp4, .webm, .mov) found in that folder.')
      return
    }
    let imgs = 0
    let vids = 0
    const createdUrls: string[] = []
    setNodes((prev) => {
      const clone = prev.map((n) => ({
        ...n,
        angles: [...n.angles],
        clips: [...n.clips],
      }))
      const targetIdx = activeNodeId >= 2 ? activeNodeId : 2
      for (const file of files) {
        const url = URL.createObjectURL(file)
        createdUrls.push(url)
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
    uploadedUrlsRef.current.push(...createdUrls)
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
      if (activeNodeId <= 1) {
        const isUpperPin = p.target === 8 || p.target === 9
        if (cutaway === 'ground') return !isUpperPin
        if (cutaway === 'upper') return isUpperPin
        if (cutaway === 'lower') return p.target === 7
      }
      return true
    })
  }, [activeNodeId, cutaway])

  // Unified deduplicated camera angles & walkthrough clips for the collapsible Walk drawer
  const unifiedDrawerViews = useMemo(() => {
    type DrawerViewItem = {
      key: string
      label: string
      angleIdx: number | null
      clipIdx: number | null
    }
    const items: DrawerViewItem[] = []
    const byNorm = new Map<string, DrawerViewItem>()

    activeNode.angles.forEach((ang, idx) => {
      const norm = ang.label.trim().toLowerCase()
      const existing = byNorm.get(norm)
      if (!existing) {
        const entry: DrawerViewItem = {
          key: `ang-${ang.id}-${idx}`,
          label: ang.label,
          angleIdx: idx,
          clipIdx: null,
        }
        items.push(entry)
        byNorm.set(norm, entry)
      }
    })

    activeNode.clips.forEach((clip, idx) => {
      const norm = clip.label.trim().toLowerCase()
      const existing = byNorm.get(norm)
      if (existing) {
        if (existing.clipIdx === null) existing.clipIdx = idx
      } else {
        const entry: DrawerViewItem = {
          key: `clip-${clip.id}-${idx}`,
          label: clip.label,
          angleIdx: null,
          clipIdx: idx,
        }
        items.push(entry)
        byNorm.set(norm, entry)
      }
    })

    return items
  }, [activeNode.angles, activeNode.clips])

  const updateChipsFade = useCallback(() => {
    const el = chipsScrollRef.current
    if (!el) return
    const left = el.scrollLeft > 6
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 6
    setChipsFade((prev) =>
      prev.left === left && prev.right === right ? prev : { left, right },
    )
  }, [])

  useEffect(() => {
    updateChipsFade()
    window.addEventListener('resize', updateChipsFade)
    return () => window.removeEventListener('resize', updateChipsFade)
  }, [updateChipsFade])

  useEffect(() => {
    const el = chipsScrollRef.current
    if (!el) return
    const activeChip = el.querySelector<HTMLButtonElement>('[aria-current="location"]')
    if (activeChip) {
      activeChip.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })
    }
    const t = window.setTimeout(updateChipsFade, 260)
    return () => window.clearTimeout(t)
  }, [activeNodeId, updateChipsFade])

  const minimapX = activeNode.planCoords.x * 300
  const minimapY = activeNode.planCoords.y * 200
  const minimapRot =
    walkMode === '3d' ? lookHeadingDeg : activeNode.planCoords.heading - mediaPan.x * 12

  const hasSwitches = activeNode.switches.length > 0
  const slideTotal = currentClip ? activeNode.clips.length : activeNode.angles.length
  const slideIndex = currentClip ? (activeClipIdx ?? 0) : activeAngleIdx
  const slideCaption = currentClip ? currentClip.label : currentAngle?.label || activeNode.name
  const chipsFadeClass =
    chipsFade.left && chipsFade.right
      ? 'fade-both'
      : chipsFade.left
        ? 'fade-left'
        : chipsFade.right
          ? 'fade-right'
          : ''

  const flyToRoomSlug = useCallback(
    (slug: RoomShortcutSlug) => {
      const def = ROOM_SHORTCUTS.find((r) => r.slug === slug)
      if (!def) return
      setEntryDone(true)
      setWalkMode('3d')
      goToNode(def.nodeId, { duration: 1.08 })
      if (def.cutawayOverride) {
        setCutaway(def.cutawayOverride)
        houseRef.current?.applyCutaway(def.cutawayOverride, prefersReducedMotion())
      }
      if (def.cameraOverride) {
        startCameraFlight(
          def.cameraOverride.pos,
          def.cameraOverride.target,
          def.cameraOverride.fov,
          1.12,
        )
      }
      onRoomChange?.(slug)
    },
    [goToNode, startCameraFlight, onRoomChange],
  )

  useImperativeHandle(
    ref,
    () => ({
      flyToRoom: (slug: RoomShortcutSlug) => {
        flyToRoomSlug(slug)
      },
      flyToNode: (nodeId: number) => {
        setEntryDone(true)
        setWalkMode('3d')
        goToNode(nodeId, { duration: 0.98 })
      },
      stepRoom: (delta: -1 | 1) => {
        if (showRealMedia) {
          stepGallerySlide(delta)
          return
        }
        setInteractCount((c) => c + 1)
        const cur = activeNodeRef.current
        if (cur < 2) {
          goToNode(delta > 0 ? 2 : 9, { dir: delta > 0 ? 'next' : 'prev' })
          return
        }
        const nextId =
          delta > 0 ? (cur >= 9 ? 2 : cur + 1) : cur <= 2 ? 9 : cur - 1
        goToNode(nextId, { dir: delta > 0 ? 'next' : 'prev' })
        const room = nodes.find((n) => n.id === nextId)
        if (room) onNotify?.(room.name)
      },
      toggleDayTwilight: () => {
        setSwitches((prev) => {
          const nextVal = !prev.curtains
          onNotify?.(nextVal ? 'Twilight Lighting · 3000K Warm Glow' : 'Studio Daylight')
          return { ...prev, curtains: nextVal }
        })
      },
      toggleUiHidden: () => {
        let nextVal = false
        setUiHidden((prev) => {
          nextVal = !prev
          return nextVal
        })
        return nextVal
      },
      closeTopOverlay: () => {
        if (uiHidden) {
          setUiHidden(false)
          return true
        }
        if (demoOpen) {
          setDemoOpen(false)
          setDemoPausedByUser(false)
          return true
        }
        if (helpOpen) {
          setHelpOpen(false)
          return true
        }
        if (earthMode !== 'hidden') {
          clearPendingViewTimers()
          setEarthMode('hidden')
          return true
        }
        if (walkDrawerOpen) {
          setWalkDrawerOpen(false)
          return true
        }
        if (guideOpen) {
          setGuideOpen(false)
          return true
        }
        if (openPinId) {
          setOpenPinId(null)
          return true
        }
        if (activeClipIdx !== null) {
          triggerSlideTransition('fade')
          setActiveClipIdx(null)
          setClipPlaying(false)
          return true
        }
        if (activeNodeId !== 1) {
          goToNode(1)
          return true
        }
        return false
      },
      loadCustomFiles: (fileList: FileList | null) => {
        handleFilesSelected(fileList)
      },
      getState: () => ({
        uiHidden,
        isTwilight: switchesRef.current.curtains,
        activeNodeId: activeNodeRef.current,
      }),
    }),
    [
      flyToRoomSlug,
      goToNode,
      showRealMedia,
      stepGallerySlide,
      nodes,
      onNotify,
      uiHidden,
      demoOpen,
      helpOpen,
      earthMode,
      clearPendingViewTimers,
      walkDrawerOpen,
      guideOpen,
      openPinId,
      activeClipIdx,
      triggerSlideTransition,
      activeNodeId,
    ],
  )

  return (
    <div
      className={`tour-root ${switches.curtains ? 'is-twilight' : 'is-daylight'} mode-${viewModeKey} ${uiHidden ? 'is-ui-hidden' : ''} ${
        embedded
          ? exitingToMedia
            ? 'is-exiting-media'
            : active
              ? 'is-embedded-active'
              : 'is-embedded-hidden'
          : ''
      }`}
      aria-hidden={embedded && !active}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault()
        handleFilesSelected(e.dataTransfer.files)
      }}
    >
      {/* Soft dim scrim shown during seamless 3D -> Photos/Videos exit transition */}
      {embedded && <div className="tour-exit-dim" aria-hidden="true" />}
      {/* Layer 1: Full-Viewport Real-Time Three.js 3D Architectural Canvas */}
      <div
        ref={mountRef}
        className={`tour-3d-canvas ${draggingCanvas ? 'grabbing' : ''}`}
        onPointerDown={(e) => {
          bgTapRef.current = { x: e.clientX, y: e.clientY, moved: false }
        }}
        onPointerMove={(e) => {
          if (Math.hypot(e.clientX - bgTapRef.current.x, e.clientY - bgTapRef.current.y) > 6) {
            bgTapRef.current.moved = true
          }
        }}
        onClick={() => {
          if (bgTapRef.current.moved) return
          handleBackgroundTap()
        }}
      />

      {/* Graceful WebGL unavailable or context-restoring notice */}
      {(webglError || webglLost) && !showRealMedia && entryDone && (
        <div className="tour-webgl-notice" role="alert">
          <p>{webglError || 'Restoring 3D graphics context…'}</p>
          {webglError && (
            <button
              type="button"
              className="tour-guide-cta t-l"
              onClick={() => {
                goToNode(lastWalkNode, { forceMedia: true })
              }}
            >
              Open Real Photos Tour
            </button>
          )}
        </div>
      )}

      {/* Layer 1B: Real Photo & HD Walkthrough Video Stage (Smooth Crossfade + Zoom Settle + Directional Slide) */}
      <div
        className={`tour-media-stage ${showRealMedia ? 'visible' : ''} ${
          mediaDragRef.current.active ? 'grabbing' : ''
        }`}
        onPointerDown={(e) => {
          bgTapRef.current = { x: e.clientX, y: e.clientY, moved: false }
          mediaDragRef.current = { active: true, x: e.clientX, y: e.clientY }
          setInteractCount((c) => c + 1)
        }}
        onPointerMove={(e) => {
          if (!mediaDragRef.current.active) return
          if (Math.hypot(e.clientX - bgTapRef.current.x, e.clientY - bgTapRef.current.y) > 6) {
            bgTapRef.current.moved = true
            if (walkDrawerOpen) setWalkDrawerOpen(false)
          }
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
          if (bgTapRef.current.moved) return
          handleBackgroundTap()
        }}
      >
        {/* Outgoing media layer for seamless crossfade without black blink */}
        {showRealMedia && prevSlide && (
          <div className="tour-slide-outgoing" aria-hidden="true">
            {prevSlide.kind === 'video' ? (
              <video src={prevSlide.src} className="tour-media-video" muted playsInline />
            ) : (
              <img src={prevSlide.src} alt="" className="tour-media-img" />
            )}
          </div>
        )}

        {/* Active incoming slide frame with crossfade + zoom settle + directional slide */}
        {showRealMedia && mediaError ? (
          <div className="tour-media-fallback" role="status" onClick={(e) => e.stopPropagation()}>
            <div className="tour-heading-level t-l">{activeNode.name}</div>
            <h2 className="t-d text-xl">{slideCaption}</h2>
            <p>{mediaError}</p>
            <div className="tour-media-fallback-actions">
              {currentClip && activeNode.angles.length > 0 && (
                <button
                  type="button"
                  className="tour-pop-view t-l"
                  onClick={() => {
                    setMediaError(null)
                    setActiveClipIdx(null)
                    setClipPlaying(false)
                  }}
                >
                  View room photo
                </button>
              )}
              <button
                type="button"
                className="tour-pop-save saved t-l"
                onClick={() => {
                  setMediaError(null)
                  setWalkMode('3d')
                  setActiveClipIdx(null)
                  setClipPlaying(false)
                }}
              >
                Return to 3D interior
              </button>
            </div>
          </div>
        ) : showRealMedia && currentClip ? (
          <div
            key={`vid-${currentClip.src}-${slideNonce}`}
            className={`tour-slide-frame slide-enter-${slideDir}`}
          >
            <video
              ref={videoRef}
              src={currentClip.src}
              className="tour-media-video"
              style={{
                transform: `scale(1.04) translate(${mediaPan.x}%, ${mediaPan.y}%)`,
                filter: !switches.lights
                  ? 'brightness(0.55) contrast(1.12) saturate(0.85)'
                  : switches.curtains
                    ? 'brightness(0.94) contrast(1.05) saturate(1.06)'
                    : undefined,
              }}
              muted
              playsInline
              loop
              autoPlay
              onError={() => {
                setClipPlaying(false)
                setMediaError('This walkthrough clip could not be loaded. You can view the room photo or 3D interior instead.')
              }}
              onTimeUpdate={(e) => {
                const v = e.currentTarget
                if (isFinite(v.duration) && v.duration > 0) {
                  setClipProgress(Math.round((v.currentTime / v.duration) * 1000))
                  setClipTimeText(formatTime(v.currentTime))
                }
              }}
            />
          </div>
        ) : showRealMedia && currentAngle ? (
          <div
            key={`img-${currentAngle.src}-${slideNonce}`}
            className={`tour-slide-frame slide-enter-${slideDir}`}
          >
            <img
              src={currentAngle.src}
              alt={currentAngle.label}
              className="tour-media-img"
              onError={() =>
                setMediaError('This room photo could not be loaded right now. Return to the live 3D interior anytime.')
              }
              style={{
                transform: `scale(1.05) translate(${mediaPan.x}%, ${mediaPan.y}%)`,
                filter: !switches.lights
                  ? 'brightness(0.58) contrast(1.1) saturate(0.88)'
                  : switches.curtains
                    ? 'brightness(0.95) contrast(1.04) saturate(1.05)'
                    : undefined,
              }}
            />
          </div>
        ) : null}
      </div>

      {/* Layer 2: Sleek Minimal Glowing 3D Hotspot Pins & Architectural Detail Dots */}
      {entryDone && !currentClip && (
        <div className={`tour-pins ${uiHidden ? 'is-hidden' : ''}`}>
          {visiblePins.map((pin: TourPin) => {
            let sx = 0
            let sy = 0
            let visible = false

            if (showRealMedia) {
              sx =
                (pin.photoPos[0] + mediaPan.x * 0.01) *
                (typeof window !== 'undefined' ? window.innerWidth : 1440)
              sy =
                (pin.photoPos[1] + mediaPan.y * 0.01) *
                (typeof window !== 'undefined' ? window.innerHeight : 800)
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
                    className="tour-hotspot"
                    aria-label={pin.title}
                    onClick={(e) => {
                      e.stopPropagation()
                      if (pin.target !== undefined) goToNode(pin.target)
                    }}
                  >
                    <span className="tour-hotspot-dot" aria-hidden="true">
                      <span className="tour-hotspot-pulse" />
                    </span>
                    <span className="tour-hotspot-label t-l">{pin.title}</span>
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
                                      selectAngle(idx)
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

      {/* Layer 3: Warm Architectural Studio Smoked-Glass Interface */}
      <div className={`tour-ui ${uiHidden ? 'is-hidden' : ''}`}>
        {/* Top-Left Logo + Archive/Media Return Pills when integrated */}
        {onReturnToArchive ? (
          <div className="tour-archive-nav">
            <button
              type="button"
              className="tour-archive-back t-l"
              onClick={() => onReturnToArchive('hero')}
              aria-label="Return to Expedito House editorial overview"
            >
              <ArrowLeft size={13} strokeWidth={2.2} aria-hidden="true" />
              <span>Archive</span>
            </button>
            <button
              type="button"
              className="tour-archive-pill t-l"
              onClick={() => onReturnToArchive('photos')}
              title="Jump to All 37 Real Photos (P)"
            >
              Photos ({photoCount})
            </button>
            <button
              type="button"
              className="tour-archive-pill t-l"
              onClick={() => onReturnToArchive('videos')}
              title="Jump to All 18 Walkthrough Videos (V)"
            >
              Videos ({videoCount})
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="tour-logo t-d"
            onClick={() => goToNode(1)}
            aria-label="Expedito House — return to 3D model"
          >
            Expedito House
          </button>
        )}

        {/* Compact Intro/Info Card that auto-collapses into sleek "?" + Eye buttons (hidden while AI Demo dock occupies top-left) */}
        {!demoOpen && (
        <div className={`tour-info-anchor ${isWalk ? 'in-walk' : 'in-model'} ${activeNodeId === 1 && cutaway === 'all' ? 'has-orbit' : ''}`}>
          {!infoOpen ? (
            <div className="tour-info-controls">
              <button
                type="button"
                className="tour-info-btn"
                aria-label={`Show info for ${activeNode.heading}`}
                aria-expanded={false}
                title="Room architecture info"
                onClick={() => {
                  setWalkDrawerOpen(false)
                  setInfoOpen(true)
                }}
              >
                <Info size={15} strokeWidth={2.2} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="tour-info-btn tour-eye-btn"
                aria-label="Hide all UI overlays for a full unobstructed view"
                aria-pressed={uiHidden}
                title="Hide UI (or tap house background)"
                onClick={() => {
                  setWalkDrawerOpen(false)
                  setGuideOpen(false)
                  setOpenPinId(null)
                  setUiHidden(true)
                }}
              >
                <Eye size={15} strokeWidth={2.1} aria-hidden="true" />
              </button>
            </div>
          ) : (
            <header key={activeNode.id} className="tour-heading">
              <div className="tour-heading-top">
                <div className="tour-heading-level t-l">{activeNode.levelLabel}</div>
                <div className="tour-heading-actions">
                  <button
                    type="button"
                    className="tour-heading-close"
                    aria-label="Hide all UI overlays"
                    title="Hide UI"
                    onClick={() => {
                      setInfoOpen(false)
                      setWalkDrawerOpen(false)
                      setUiHidden(true)
                    }}
                  >
                    <Eye size={13} strokeWidth={2.1} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="tour-heading-close"
                    aria-label="Collapse info card"
                    onClick={() => setInfoOpen(false)}
                  >
                    ×
                  </button>
                </div>
              </div>
              <h1 className="t-d">{activeNode.heading}</h1>
              <p>{activeNode.text}</p>
              <button
                type="button"
                className="tour-heading-guide-link t-l"
                onClick={() => {
                  setInfoOpen(false)
                  setHelpOpen(true)
                }}
              >
                How to use this tour →
              </button>
            </header>
          )}
        </div>
        )}

        {/* Top-Center View Tabs */}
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
              if (activeNodeId >= 2 && walkMode === 'media') {
                setWalkMode('3d')
              }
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
          <div
            key={`cut-${viewModeKey}`}
            className="tour-cutaway-bar tour-ui-stagger-1"
            role="group"
            aria-label="Floor level cutaway"
          >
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

        {/* Full-House 360° Exterior Side-by-Side Angle Presets (visible in 3D View -> Full house) */}
        {activeNodeId === 1 && cutaway === 'all' && (
          <div
            className="tour-orbit-bar tour-ui-stagger-1"
            role="group"
            aria-label="Full house exterior angles"
          >
            {EXTERIOR_ORBIT_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className="tour-orbit-btn t-l"
                aria-pressed={orbitPreset === preset.id}
                onClick={() => flyToExteriorPreset(preset.id)}
              >
                {preset.label}
              </button>
            ))}
          </div>
        )}

        {/* Top-Right Controls: AI Demo + How to Use + Tour Guide */}
        <div className="tour-top-right">
          <div className="tour-top-right-row">
            <button
              type="button"
              className={`tour-demo-pill t-l ${demoOpen ? 'is-active' : ''}`}
              aria-pressed={demoOpen}
              aria-label={demoOpen ? 'Turn off Tour Guide Assistant' : 'Open Tour Guide Assistant'}
              title="Tour Guide Assistant"
              onClick={() => {
                if (demoOpen) {
                  setDemoOpen(false)
                  setDemoPausedByUser(false)
                } else {
                  startGuidedDemo('full')
                }
              }}
            >
              <Sparkles size={12} strokeWidth={2.2} className="tour-demo-pill-ico" aria-hidden="true" />
              <span className="tour-demo-pill-label">Assistant</span>
            </button>
            <button
              type="button"
              className="tour-help-pill t-l"
              aria-expanded={helpOpen}
              onClick={() => {
                setGuideOpen(false)
                setWalkDrawerOpen(false)
                setHelpOpen((v) => !v)
              }}
            >
              <span className="tour-help-q" aria-hidden="true">?</span>
              <span>How to use</span>
            </button>
            <button
              type="button"
              className="tour-guide-btn t-l"
              aria-expanded={guideOpen}
              onClick={() => {
                setHelpOpen(false)
                setWalkDrawerOpen(false)
                setGuideOpen((v) => !v)
              }}
            >
              Tour guide <span className="tour-guide-badge">{savedSpots.length}</span>
            </button>
          </div>
        </div>

        {/* Top-Right Corner Widgets: Architectural "N" Compass & Compact Minimap */}
        <div className={`tour-corner-widgets ${isWalk ? 'in-walk' : 'in-model'} ${activeNodeId === 1 && cutaway === 'all' ? 'has-orbit' : ''}`}>
          {!showRealMedia && (
            <button
              type="button"
              className="tour-compass"
              onClick={handleAlignNorth}
              aria-label="Architectural North compass — click to align North"
              title="Align view North"
            >
              <span
                className="tour-compass-dial"
                style={{ transform: `rotate(${(-lookHeadingDeg).toFixed(1)}deg)` }}
                aria-hidden="true"
              >
                <span className="tour-compass-needle" />
                <span className="tour-compass-n">N</span>
              </span>
            </button>
          )}

          {isWalk && (
            <button
              type="button"
              className="tour-minimap tour-ui-stagger-1"
              aria-label="Open top-down 3D floor plan"
              onClick={() => goToNode(0)}
            >
              {!minimapFailed && (
                <img
                  src="/andrew/plan.jpg"
                  alt="Expedito House architectural floor plan minimap"
                  onError={() => setMinimapFailed(true)}
                />
              )}
              <svg viewBox="0 0 300 200" aria-hidden="true">
                <g
                  transform={`translate(${minimapX.toFixed(1)}, ${minimapY.toFixed(1)}) rotate(${minimapRot.toFixed(1)})`}
                >
                  <path d="M0 0 L-26 -46 A53 53 0 0 1 26 -46Z" fill="rgba(224,159,69,0.42)" />
                  <circle cx="0" cy="0" r="8.5" fill="#E09F45" stroke="#121418" strokeWidth="3.5" />
                </g>
              </svg>
            </button>
          )}
        </div>

        {/* Gallery Prev/Next Directional Arrows & Slim Caption/Counter/Dots HUD (in Real Media mode) */}
        {showRealMedia && slideTotal > 1 && (
          <>
            <button
              type="button"
              className="tour-gallery-nav prev"
              aria-label="Previous view"
              onClick={() => stepGallerySlide(-1)}
            >
              ‹
            </button>
            <button
              type="button"
              className="tour-gallery-nav next"
              aria-label="Next view"
              onClick={() => stepGallerySlide(1)}
            >
              ›
            </button>
          </>
        )}

        {showRealMedia && !walkDrawerOpen && (
          <div className="tour-gallery-hud" aria-live="polite">
            <div key={`cap-${activeNodeId}-${slideIndex}-${currentClip ? 'v' : 'i'}`} className="tour-gallery-caption">
              <span className="tour-gallery-room t-l">{activeNode.shortName}</span>
              <span className="tour-gallery-sep" aria-hidden="true">·</span>
              <span className="tour-gallery-title">{slideCaption}</span>
            </div>
            {currentClip ? (
              <div className="tour-gallery-scrub">
                <button
                  type="button"
                  className="tour-gallery-playbtn"
                  aria-label={clipPlaying ? 'Pause walkthrough video' : 'Resume walkthrough video'}
                  onClick={toggleClipPlay}
                >
                  {clipPlaying ? (
                    <Pause size={11} fill="currentColor" strokeWidth={2} aria-hidden="true" />
                  ) : (
                    <Play size={11} fill="currentColor" strokeWidth={2} aria-hidden="true" />
                  )}
                </button>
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
            ) : (
              slideTotal > 1 && (
                <div className="tour-gallery-meta">
                  <div className="tour-gallery-dots" role="tablist" aria-label="Slide navigation">
                    {Array.from({ length: slideTotal }).map((_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        role="tab"
                        aria-selected={idx === slideIndex}
                        aria-label={`View ${idx + 1} of ${slideTotal}`}
                        className={`tour-gallery-dot ${idx === slideIndex ? 'active' : ''}`}
                        onClick={() => selectAngle(idx)}
                      />
                    ))}
                  </div>
                  <span
                    key={`cnt-${slideIndex}-${slideTotal}`}
                    className="tour-gallery-counter t-l"
                  >
                    {slideIndex + 1} / {slideTotal}
                  </span>
                </div>
              )
            )}
          </div>
        )}

        {/* Collapsible WALK Control Panel (Default collapsed; smoothly slides down when minimized) */}
        {isWalk && (
          <>
            {walkDrawerOpen && (
              <div
                className="tour-drawer-scrim"
                aria-hidden="true"
                onClick={() => setWalkDrawerOpen(false)}
              />
            )}
            <section
              className={`tour-walk-drawer ${walkDrawerOpen ? 'is-open' : 'is-minimized'}`}
              role="dialog"
              aria-hidden={!walkDrawerOpen}
              aria-label={`${activeNode.name} controls, camera angles and lighting`}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="tour-drawer-handle" aria-hidden="true" />
              <div className="tour-drawer-header">
                <div className="tour-drawer-title-group">
                  <span className="tour-drawer-kicker t-l">{activeNode.name}</span>
                  <span className="tour-drawer-count t-l">
                    {unifiedDrawerViews.length} views
                  </span>
                </div>
                <button
                  type="button"
                  className="tour-drawer-close"
                  aria-label="Minimize control panel"
                  tabIndex={walkDrawerOpen ? 0 : -1}
                  onClick={() => setWalkDrawerOpen(false)}
                >
                  <X size={15} strokeWidth={2.2} aria-hidden="true" />
                </button>
              </div>

              {/* 3D Interior / Real Photos Toggle + Play Walkthrough Row */}
              <div className="tour-drawer-top-actions">
                <div className="tour-drawer-mode-toggle" role="group" aria-label="View mode">
                  <button
                    type="button"
                    className="tour-drawer-mode-btn t-l"
                    aria-pressed={walkMode === '3d'}
                    tabIndex={walkDrawerOpen ? 0 : -1}
                    onClick={() => {
                      setWalkMode('3d')
                      setActiveClipIdx(null)
                      setClipPlaying(false)
                      setWalkDrawerOpen(false)
                    }}
                  >
                    3D Interior
                  </button>
                  <button
                    type="button"
                    className="tour-drawer-mode-btn t-l"
                    aria-pressed={walkMode === 'media'}
                    tabIndex={walkDrawerOpen ? 0 : -1}
                    onClick={() => {
                      if (walkMode !== 'media') triggerSlideTransition('fade')
                      setWalkMode('media')
                      setWalkDrawerOpen(false)
                    }}
                  >
                    Real Photos
                  </button>
                </div>

                {activeNode.clips.length > 0 && (
                  <button
                    type="button"
                    className={`tour-drawer-play-cta t-l ${
                      activeClipIdx !== null && clipPlaying ? 'is-playing' : ''
                    }`}
                    tabIndex={walkDrawerOpen ? 0 : -1}
                    onClick={toggleClipPlay}
                  >
                    {activeClipIdx !== null && clipPlaying ? (
                      <>
                        <Pause size={12} fill="currentColor" strokeWidth={2} aria-hidden="true" />
                        <span>Pause</span>
                      </>
                    ) : (
                      <>
                        <Play size={12} fill="currentColor" strokeWidth={2} aria-hidden="true" />
                        <span>
                          {activeClipIdx !== null ? 'Resume' : `Play ${activeNode.clips[0].label}`}
                        </span>
                      </>
                    )}
                  </button>
                )}
              </div>

              {/* Deduplicated Angles & Clips Grid */}
              <div className="tour-drawer-section">
                <div className="tour-drawer-label t-l">Camera angles &amp; clips</div>
                <div className="tour-drawer-grid">
                  {unifiedDrawerViews.map((item) => {
                    const isAngleActive =
                      item.angleIdx !== null &&
                      walkMode === 'media' &&
                      activeClipIdx === null &&
                      activeAngleIdx === item.angleIdx
                    const isClipActive =
                      item.clipIdx !== null &&
                      walkMode === 'media' &&
                      activeClipIdx === item.clipIdx

                    if (item.angleIdx !== null && item.clipIdx !== null) {
                      const aIdx = item.angleIdx
                      const cIdx = item.clipIdx
                      return (
                        <div
                          key={item.key}
                          className={`tour-drawer-chip-split ${isAngleActive || isClipActive ? 'is-active' : ''}`}
                        >
                          <button
                            type="button"
                            className={`tour-drawer-chip-main t-l ${isAngleActive ? 'is-selected' : ''}`}
                            aria-pressed={isAngleActive}
                            tabIndex={walkDrawerOpen ? 0 : -1}
                            onClick={() => selectAngle(aIdx)}
                          >
                            <span className="tour-drawer-chip-text">{item.label}</span>
                          </button>
                          <button
                            type="button"
                            className={`tour-drawer-chip-play ${isClipActive ? 'is-selected' : ''}`}
                            aria-label={`Play ${item.label} walkthrough video`}
                            aria-pressed={isClipActive}
                            title={`Play ${item.label} video`}
                            tabIndex={walkDrawerOpen ? 0 : -1}
                            onClick={() => playClip(cIdx)}
                          >
                            <Play size={11} fill="currentColor" strokeWidth={2} aria-hidden="true" />
                          </button>
                        </div>
                      )
                    }

                    if (item.angleIdx !== null) {
                      const aIdx = item.angleIdx
                      return (
                        <button
                          key={item.key}
                          type="button"
                          className={`tour-drawer-chip t-l ${isAngleActive ? 'is-selected' : ''}`}
                          aria-pressed={isAngleActive}
                          tabIndex={walkDrawerOpen ? 0 : -1}
                          onClick={() => selectAngle(aIdx)}
                        >
                          <span className="tour-drawer-chip-text">{item.label}</span>
                        </button>
                      )
                    }

                    const cIdx = item.clipIdx!
                    return (
                      <button
                        key={item.key}
                        type="button"
                        className={`tour-drawer-chip is-clip t-l ${isClipActive ? 'is-selected' : ''}`}
                        aria-pressed={isClipActive}
                        tabIndex={walkDrawerOpen ? 0 : -1}
                        onClick={() => playClip(cIdx)}
                      >
                        <Play size={11} fill="currentColor" strokeWidth={2} className="shrink-0" aria-hidden="true" />
                        <span className="tour-drawer-chip-text">{item.label}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Room Light & Gate Toggles (kept neatly inside the collapsible panel) */}
              {hasSwitches && (
                <div className="tour-drawer-section tour-drawer-switches-section">
                  <div className="tour-drawer-label t-l">Lights &amp; controls</div>
                  <div className="tour-drawer-switches">
                    {activeNode.switches.map((id) => {
                      const def = SWITCH_DEFS.find((s) => s.id === id)!
                      const isOn = switches[id]
                      return (
                        <button
                          key={id}
                          type="button"
                          role="switch"
                          aria-checked={isOn}
                          tabIndex={walkDrawerOpen ? 0 : -1}
                          aria-label={
                            id === 'curtains'
                              ? `${def.label} — ${isOn ? 'Twilight mode' : 'Daylight mode'}`
                              : def.label
                          }
                          className={`tour-sw-pill ${isOn ? 'is-on' : ''}`}
                          onClick={() => toggleSwitch(id)}
                        >
                          <span className="tour-sw-indicator" aria-hidden="true" />
                          <span className="tour-sw-label t-l">{def.label}</span>
                          {id === 'curtains' && (
                            <span className="tour-sw-mode">{isOn ? 'Twilight' : 'Day'}</span>
                          )}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}
            </section>
          </>
        )}

        {/* Compact "Controls ▲" / "Minimize ▼" Toggle Pill directly above Bottom Room Bar */}
        {(isWalk || hasSwitches) && (
          <button
            type="button"
            className={`tour-controls-toggle t-l ${walkDrawerOpen ? 'is-open' : ''} ${
              isWalk ? 'in-walk' : 'mobile-only'
            }`}
            aria-expanded={walkDrawerOpen}
            onClick={() => {
              setInfoOpen(false)
              setOpenPinId(null)
              setGuideOpen(false)
              setWalkDrawerOpen((v) => !v)
            }}
          >
            <span>{walkDrawerOpen ? 'Minimize' : 'Controls'}</span>
            <span className="tour-controls-caret" aria-hidden="true">
              {walkDrawerOpen ? '▼' : '▲'}
            </span>
          </button>
        )}

        {/* Interactive Hint (positioned cleanly above bottom controls) */}
        {entryDone && interactCount < 3 && !showRealMedia && !walkDrawerOpen && (
          <div className={`tour-hint ${hasSwitches || isWalk ? 'above-switches' : ''}`} role="status">
            <span className="tour-keycap t-l">{isWalk ? 'WASD' : 'DRAG'}</span>
            <span>
              {isWalk
                ? 'to walk room-to-room. Drag to look around or tap Controls ▲.'
                : 'to orbit 360° around Expedito House. Scroll to zoom or hover any glowing pin.'}
            </span>
          </div>
        )}

        {/* Centered Compact Floating Light & Gate Switch Bar (Desktop 3D View; collapsible on mobile via Controls ▲) */}
        {!isWalk && hasSwitches && (
          <section
            key={`sw-${activeNode.id}`}
            className={`tour-switches tour-ui-stagger-2 ${walkDrawerOpen ? 'is-open' : 'is-minimized'}`}
            aria-label="Live house lighting and gate controls"
          >
            {activeNode.switches.map((id) => {
              const def = SWITCH_DEFS.find((s) => s.id === id)!
              const isOn = switches[id]
              return (
                <button
                  key={id}
                  type="button"
                  role="switch"
                  aria-checked={isOn}
                  aria-label={
                    id === 'curtains'
                      ? `${def.label} — ${isOn ? 'Twilight mode' : 'Daylight mode'}`
                      : def.label
                  }
                  className={`tour-sw-pill ${isOn ? 'is-on' : ''}`}
                  onClick={() => toggleSwitch(id)}
                >
                  <span className="tour-sw-indicator" aria-hidden="true" />
                  <span className="tour-sw-label t-l">{def.label}</span>
                  {id === 'curtains' && (
                    <span className="tour-sw-mode">{isOn ? 'Twilight' : 'Day'}</span>
                  )}
                </button>
              )
            })}
          </section>
        )}

        {/* Bottom Room Navigation Bar (Strictly One Slim 44px-48px Row with Edge Fade Gradients) */}
        <nav className="tour-chips-shell tour-ui-stagger-3" aria-label="House spaces">
          <div
            ref={chipsScrollRef}
            className={`tour-chips-scroll ${chipsFadeClass}`}
            onScroll={updateChipsFade}
          >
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
          </div>
        </nav>
      </div>

      {/* Minimal Floating Restore Button when UI is hidden for 100% Pure View */}
      {uiHidden && entryDone && earthMode === 'hidden' && (
        <button
          type="button"
          className="tour-unhide-btn t-l"
          aria-label="Show UI"
          onClick={() => setUiHidden(false)}
        >
          <EyeOff size={14} strokeWidth={2.2} aria-hidden="true" />
          <span>Show UI</span>
        </button>
      )}

      {/* Tour Guide Drawer (Dark Smoked Glass + Warm Amber Accent) */}
      {guideOpen && !uiHidden && (
        <aside className="tour-guide-panel" aria-label="Tour guide and saved spots">
          <div className="tour-guide-head">
            <h2 className="t-d text-2xl">Tour guide</h2>
            <button
              type="button"
              className="tour-guide-close"
              onClick={() => setGuideOpen(false)}
              aria-label="Close tour guide"
            >
              ×
            </button>
          </div>

          <div className="mb-4">
            <div className="flex justify-between text-xs t-l mb-1.5 opacity-75">
              <span>Visited spaces</span>
              <span>
                {visitedRooms.length} / {WALK_NODE_IDS.length} spaces
              </span>
            </div>
            <div className="tour-progress-track">
              <div
                className="tour-progress-fill"
                style={{ width: `${(visitedRooms.length / WALK_NODE_IDS.length) * 100}%` }}
              />
            </div>
          </div>

          {savedSpots.length === 0 ? (
            <div className="tour-guide-empty">
              <h3 className="t-d text-lg mb-1">No saved spots yet.</h3>
              <p className="text-sm opacity-80 mb-3">
                Explore all 3 levels of Expedito House and tap any pin to inspect architectural
                details or bookmark favorite views.
              </p>
              <button
                type="button"
                className="tour-guide-cta t-l"
                onClick={() => {
                  setGuideOpen(false)
                  goToNode(8)
                }}
              >
                Explore 2F Loft Studio
              </button>
            </div>
          ) : (
            <ul className="tour-guide-list">
              {savedSpots.map((id) => {
                const pin = TOUR_PINS.find((p) => p.id === id)
                if (!pin) return null
                const room = nodes.find((n) => n.id === pin.node)
                return (
                  <li key={id} className="tour-guide-item">
                    <div>
                      <div className="font-bold text-sm">{pin.title}</div>
                      <div className="t-l text-[11px] opacity-65">
                        {room?.name} · {pin.tag}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        className="tour-guide-visit t-l"
                        onClick={() => {
                          setGuideOpen(false)
                          goToNode(pin.node, {
                            angleId: pin.angle,
                            forceMedia: Boolean(pin.angle),
                          })
                        }}
                      >
                        Visit
                      </button>
                      <button
                        type="button"
                        className="tour-guide-remove"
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
            className="tour-guide-demo-btn t-l"
            onClick={() => startGuidedDemo('full')}
          >
            <Sparkles size={13} strokeWidth={2.2} aria-hidden="true" />
            <span>Launch Tour Guide Assistant</span>
          </button>
          <button
            type="button"
            className="tour-guide-folder t-l"
            onClick={() => {
              setGuideOpen(false)
              setHelpOpen(true)
            }}
          >
            ? How to use this application
          </button>
          <button
            type="button"
            className="tour-guide-folder t-l"
            onClick={() => folderInputRef.current?.click()}
          >
            Load custom ./andrew/ folder
          </button>
          <p className="text-[11px] opacity-65 mt-2.5 leading-snug">{statusMsg}</p>
        </aside>
      )}

      {/* Interactive Viewer "How to Use" Guide Modal */}
      {helpOpen && (
        <div
          className="tour-help-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="How to use Expedito House 3D Tour"
          onClick={() => setHelpOpen(false)}
        >
          <div className="tour-help-modal" onClick={(e) => e.stopPropagation()}>
            <div className="tour-help-header">
              <div>
                <div className="tour-heading-level t-l">Viewer Quick-Start Guide</div>
                <h2 className="t-d tour-help-title">How to Explore Expedito House</h2>
              </div>
              <button
                type="button"
                className="tour-guide-close"
                aria-label="Close how to use guide"
                onClick={() => setHelpOpen(false)}
              >
                ×
              </button>
            </div>

            <div className="tour-help-grid">
              {VIEWER_GUIDE_STEPS.map((step) => (
                <div key={step.num} className="tour-help-step">
                  <span className="tour-help-num t-l">{step.num}</span>
                  <div>
                    <h3 className="tour-help-step-title t-l">{step.title}</h3>
                    <p className="tour-help-step-desc">{step.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="tour-help-shortcuts">
              <span className="tour-help-sc-label t-l">Shortcuts</span>
              <div className="tour-help-sc-list">
                <span><kbd>1</kbd>–<kbd>9</kbd> Rooms</span>
                <span><kbd>P</kbd> Photos (37)</span>
                <span><kbd>V</kbd> Videos (18)</span>
                <span><kbd>H</kbd> Hide / Show UI</span>
                <span><kbd>←</kbd>/<kbd>→</kbd> Prev / Next</span>
                <span><kbd>Esc</kbd> Close</span>
              </div>
            </div>

            <div className="tour-help-footer">
              <button
                type="button"
                className="tour-demo-modal-btn t-l"
                onClick={() => startGuidedDemo('full')}
              >
                <Sparkles size={13} strokeWidth={2.2} aria-hidden="true" />
                <span>Start Tour Guide Assistant</span>
              </button>
              <button
                type="button"
                className="tour-guide-cta t-l"
                onClick={() => setHelpOpen(false)}
              >
                Got it — Start Exploring
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Interactive AI Voice Tutorial & Auto-Guided House Walkthrough */}
      {entryDone && !uiHidden && earthMode === 'hidden' && (
        <DemoTourGuide
          open={demoOpen}
          track={demoTrack}
          pausedByUser={demoPausedByUser}
          onTrackChange={(t) => {
            setDemoPausedByUser(false)
            setDemoTrack(t)
          }}
          onClose={() => {
            setDemoOpen(false)
            setDemoPausedByUser(false)
          }}
          onResumeManualPause={() => setDemoPausedByUser(false)}
          onExecuteAction={handleExecuteDemoAction}
        />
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

      {/* Luxury Twilight Entry & Loading Cover (Staggered Upward Reveal) */}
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
            onError={(e) => {
              e.currentTarget.style.display = 'none'
            }}
          />
          <div className="tour-entry-scrim" aria-hidden="true" />
          <div className="tour-entry-drafting" aria-hidden="true" />
          <div className="tour-entry-frame" aria-hidden="true" />

          <div className="tour-entry-card">
            <div className="tour-entry-eyebrow hero-stagger-1">
              Catalunan Grande &middot; Davao City
            </div>
            <h1 className="tour-entry-title hero-stagger-2">
              Expedito
              <br />
              House
            </h1>
            <p className="tour-entry-desc hero-stagger-3">
              Full 3-level interactive 3D architectural recreation &amp; real video walkthrough —
              from the streetfront gate, covered porch, altar foyer, living &amp; kitchen, master
              suite &amp; lower walk-in closet, up to Andrew&apos;s 2F loft studio and
              polycarbonate canopy balcony.
            </p>

            {!sceneReady ? (
              <div className="tour-loader-wrap hero-stagger-4" role="status" aria-live="polite">
                <div className="tour-loader-track">
                  <div className="tour-loader-bar" style={{ width: `${loadPct}%` }} />
                </div>
                <span className="tour-loader-label">
                  Preparing 3D Architecture &amp; Satellite Map {loadPct}%
                </span>
              </div>
            ) : (
              <div className="tour-entry-actions hero-stagger-4">
                <button
                  type="button"
                  className="tour-andrew-btn"
                  onClick={handleAndrewTrigger}
                >
                  House Tour
                </button>
                <button
                  type="button"
                  className="tour-demo-entry-btn"
                  onClick={handleStartDemoFromCover}
                >
                  <Sparkles size={13} strokeWidth={2.2} aria-hidden="true" />
                  <span>Tour Guide Assistant</span>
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

            <div className="tour-entry-status hero-stagger-5">{statusMsg}</div>
          </div>

          <footer className="tour-entry-credit hero-stagger-6">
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
})

export default ExpeditoHouseTour
