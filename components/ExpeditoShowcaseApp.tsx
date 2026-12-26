'use client'

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Box,
  ChevronLeft,
  ChevronRight,
  Compass,
  Film,
  FolderOpen,
  Image as ImageIcon,
  Play,
  SunMoon,
  X,
  Zap,
} from 'lucide-react'
import ExpeditoHouseTour, { ExpeditoTourHandle } from './ExpeditoHouseTour'
import {
  ARCHIVE_PHOTOS,
  ARCHIVE_VIDEOS,
  ArchivePhoto,
  ArchiveVideo,
  PHOTO_CATEGORIES,
  PhotoRoomCategory,
  ROOM_DIRECTORY_LEVELS,
  ROOM_SHORTCUTS,
  RoomShortcutSlug,
  VIDEO_CATEGORIES,
  VideoRoomCategory,
} from '@/lib/mediaArchive'
import './showcase.css'

type ActiveSection = 'hero' | 'photos' | 'videos' | 'rooms'
type ViewMode = 'archive' | '3d'
type LightboxDir = 'next' | 'prev' | 'fade'

interface LenisInstance {
  raf: (time: number) => void
  scrollTo: (target: string | number | HTMLElement, opts?: Record<string, unknown>) => void
  stop: () => void
  start: () => void
  destroy: () => void
}

declare global {
  interface Window {
    Lenis?: new (opts?: Record<string, unknown>) => LenisInstance
  }
}

function formatDuration(sec: number): string {
  if (!isFinite(sec) || sec <= 0) return 'HD'
  const total = Math.round(sec)
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

function isReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function splitChars(text: string, startOffset = 0) {
  return text.split('').map((ch, idx) => (
    <span
      key={`${text}-${idx}`}
      className="eh-char"
      style={{ '--ci': startOffset + idx } as React.CSSProperties}
    >
      {ch === ' ' ? '\u00A0' : ch}
    </span>
  ))
}

function isImageFile(name: string): boolean {
  return /\.(jpe?g|png|webp)$/i.test(name)
}

function isVideoFile(name: string): boolean {
  return /\.(mp4|mov|webm)$/i.test(name)
}

export default function ExpeditoShowcaseApp() {
  // Media collections (strictly separated: images only in photos, videos only in videos)
  const [photos, setPhotos] = useState<ArchivePhoto[]>(ARCHIVE_PHOTOS)
  const [videos, setVideos] = useState<ArchiveVideo[]>(ARCHIVE_VIDEOS)
  const [failedPhotos, setFailedPhotos] = useState<Record<string, boolean>>({})
  const [failedVideos, setFailedVideos] = useState<Record<string, boolean>>({})
  const [videoDurations, setVideoDurations] = useState<Record<string, string>>({})
  const [previewVideoId, setPreviewVideoId] = useState<string | null>(null)
  const [heroImgFailed, setHeroImgFailed] = useState(false)

  // Filters
  const [photoFilter, setPhotoFilter] = useState<PhotoRoomCategory>('All')
  const [videoFilter, setVideoFilter] = useState<VideoRoomCategory>('All')

  // View & transition state
  const [viewMode, setViewMode] = useState<ViewMode>('archive')
  const [tourMounted, setTourMounted] = useState(false)
  const [exiting3dToMedia, setExiting3dToMedia] = useState(false)
  const [galleryGlidingIn, setGalleryGlidingIn] = useState(false)
  const [activeSection, setActiveSection] = useState<ActiveSection>('hero')
  const [tourUiHidden, setTourUiHidden] = useState(false)
  const [earthOverlayOpen, setEarthOverlayOpen] = useState(false)
  const [modalVideoError, setModalVideoError] = useState(false)

  // Modals & overlays
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null)
  const [lightboxDir, setLightboxDir] = useState<LightboxDir>('fade')
  const [lightboxNonce, setLightboxNonce] = useState(0)
  const [videoModalIdx, setVideoModalIdx] = useState<number | null>(null)
  const [quickJumpOpen, setQuickJumpOpen] = useState(false)
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null)

  // Refs
  const tourRef = useRef<ExpeditoTourHandle | null>(null)
  const pendingTourActionRef = useRef<
    { type: 'room'; slug: RoomShortcutSlug } | { type: 'node'; nodeId: number } | null
  >(null)
  const lenisRef = useRef<LenisInstance | null>(null)
  const folderInputRef = useRef<HTMLInputElement | null>(null)
  const modalVideoRef = useRef<HTMLVideoElement | null>(null)
  const toastTimerRef = useRef<number | null>(null)
  const exitTimerRef = useRef<number | null>(null)
  const glideTimerRef = useRef<number | null>(null)
  const touchStartRef = useRef<{ x: number; y: number } | null>(null)
  const uploadedUrlsRef = useRef<string[]>([])

  // Filtered arrays (pure separation)
  const filteredPhotos = useMemo(() => {
    if (photoFilter === 'All') return photos
    return photos.filter((p) => p.room === photoFilter)
  }, [photos, photoFilter])

  const filteredVideos = useMemo(() => {
    if (videoFilter === 'All') return videos
    return videos.filter((v) => v.room === videoFilter)
  }, [videos, videoFilter])

  // Category counts
  const photoCountsByCat = useMemo(() => {
    const map: Record<string, number> = { All: photos.length }
    for (const p of photos) {
      map[p.room] = (map[p.room] || 0) + 1
    }
    return map
  }, [photos])

  const videoCountsByCat = useMemo(() => {
    const map: Record<string, number> = { All: videos.length }
    for (const v of videos) {
      map[v.room] = (map[v.room] || 0) + 1
    }
    return map
  }, [videos])

  // Toast helper (~1.5s at top center)
  const showToast = useCallback((text: string) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    setToast({ id: Date.now(), text })
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null)
    }, 1550)
  }, [])

  const updateUrlHash = useCallback((hash: string) => {
    try {
      const clean = hash.startsWith('#') ? hash : `#${hash}`
      if (window.location.hash !== clean) {
        window.history.replaceState(null, '', clean)
      }
    } catch {
      // ignore restricted history environments
    }
  }, [])

  // Smooth scroll helper (uses Lenis if active, graceful native fallback)
  const scrollToSectionEl = useCallback((sectionId: ActiveSection, immediate = false) => {
    const el = document.getElementById(sectionId)
    if (!el) return
    const reduced = isReducedMotion()
    try {
      if (lenisRef.current && !reduced && !immediate) {
        lenisRef.current.start()
        lenisRef.current.scrollTo(el, {
          offset: sectionId === 'hero' ? 0 : -68,
          duration: 0.9,
        })
        return
      }
    } catch {
      // fall through to native scroll
    }
    const top =
      sectionId === 'hero'
        ? 0
        : Math.max(0, el.getBoundingClientRect().top + window.scrollY - 68)
    window.scrollTo({ top, behavior: immediate || reduced ? 'auto' : 'smooth' })
  }, [])

  // Close video modal safely with auto-pause
  const closeVideoModal = useCallback(() => {
    try {
      if (modalVideoRef.current) {
        modalVideoRef.current.pause()
        modalVideoRef.current.currentTime = 0
      }
    } catch {
      // ignore
    }
    setVideoModalIdx(null)
  }, [])

  // Transition from 3D -> Archive section (with blur + scale 1.0 -> 1.03 + dim scrim for Photos/Videos)
  const goToArchiveSection = useCallback(
    (
      section: ActiveSection,
      opts?: {
        photoCategory?: PhotoRoomCategory
        videoCategory?: VideoRoomCategory
        toastText?: string
        skipHash?: boolean
      },
    ) => {
      setQuickJumpOpen(false)
      setLightboxIdx(null)
      closeVideoModal()
      if (opts?.photoCategory) setPhotoFilter(opts.photoCategory)
      if (opts?.videoCategory) setVideoFilter(opts.videoCategory)
      if (!opts?.skipHash) updateUrlHash(section)
      if (opts?.toastText) showToast(opts.toastText)

      const comingFrom3d = viewMode === '3d'
      const reduced = isReducedMotion()

      if (comingFrom3d) {
        if (exitTimerRef.current) window.clearTimeout(exitTimerRef.current)
        if (glideTimerRef.current) window.clearTimeout(glideTimerRef.current)

        setExiting3dToMedia(true)
        setViewMode('archive')
        setGalleryGlidingIn(true)
        setActiveSection(section)

        // Position the target gallery immediately behind the dissolving 3D veil so it glides straight in
        window.requestAnimationFrame(() => {
          scrollToSectionEl(section, true)
        })

        const exitDur = reduced ? 200 : 420
        exitTimerRef.current = window.setTimeout(() => {
          setExiting3dToMedia(false)
        }, exitDur)
        glideTimerRef.current = window.setTimeout(() => {
          setGalleryGlidingIn(false)
        }, exitDur + 80)
      } else {
        setActiveSection(section)
        window.requestAnimationFrame(() => {
          scrollToSectionEl(section, false)
        })
      }
    },
    [viewMode, closeVideoModal, updateUrlHash, showToast, scrollToSectionEl],
  )

  // Open 3D Tour (optionally flying straight into a room slug or dollhouse/plan node)
  const open3dView = useCallback(
    (
      target?: { type: 'room'; slug: RoomShortcutSlug } | { type: 'node'; nodeId: number },
      opts?: { toastText?: string; skipHash?: boolean },
    ) => {
      setQuickJumpOpen(false)
      setLightboxIdx(null)
      closeVideoModal()
      setExiting3dToMedia(false)

      const effectiveTarget = target ?? { type: 'node', nodeId: 1 }
      if (!opts?.skipHash) {
        if (effectiveTarget.type === 'room') {
          updateUrlHash(effectiveTarget.slug)
        } else {
          updateUrlHash(effectiveTarget.nodeId === 0 ? 'plan' : '3d')
        }
      }

      if (opts?.toastText) {
        showToast(opts.toastText)
      } else if (effectiveTarget.type === 'room') {
        const def = ROOM_SHORTCUTS.find((r) => r.slug === effectiveTarget.slug)
        if (def) showToast(`${def.label} · 3D Tour`)
      } else {
        showToast(effectiveTarget.nodeId === 0 ? 'Floor Plan · 3D View' : '3D Architectural Model')
      }

      setTourMounted(true)
      setViewMode('3d')

      if (tourRef.current) {
        if (effectiveTarget.type === 'room') {
          tourRef.current.flyToRoom(effectiveTarget.slug)
        } else {
          tourRef.current.flyToNode(effectiveTarget.nodeId)
        }
      } else {
        pendingTourActionRef.current = effectiveTarget
      }
    },
    [closeVideoModal, updateUrlHash, showToast],
  )

  // Execute queued 3D camera flight once the lazy-mounted Three.js tour initializes
  useEffect(() => {
    if (!tourMounted || viewMode !== '3d') return
    const pending = pendingTourActionRef.current
    if (!pending) return
    let raf2 = 0
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        if (!tourRef.current) return
        if (pending.type === 'room') {
          tourRef.current.flyToRoom(pending.slug)
        } else {
          tourRef.current.flyToNode(pending.nodeId)
        }
        pendingTourActionRef.current = null
      })
    })
    return () => {
      window.cancelAnimationFrame(raf1)
      if (raf2) window.cancelAnimationFrame(raf2)
    }
  }, [tourMounted, viewMode])

  // Unified Hash Router (#3d, #plan, #hero, #photos, #videos, #rooms, #exterior..#balcony)
  const routeFromHash = useCallback(
    (rawHash: string, isInitial = false) => {
      const slug = rawHash.replace(/^#/, '').trim().toLowerCase()
      if (!slug || slug === 'hero') {
        if (!isInitial) goToArchiveSection('hero', { skipHash: true })
        return
      }
      if (slug === 'photos') {
        goToArchiveSection('photos', {
          skipHash: true,
          toastText: isInitial ? undefined : `Real House Photos (${photos.length})`,
        })
        return
      }
      if (slug === 'videos') {
        goToArchiveSection('videos', {
          skipHash: true,
          toastText: isInitial ? undefined : `Walkthrough Clips (${videos.length})`,
        })
        return
      }
      if (slug === 'rooms') {
        goToArchiveSection('rooms', {
          skipHash: true,
          toastText: isInitial ? undefined : 'Quick Room Directory',
        })
        return
      }
      if (slug === '3d') {
        open3dView({ type: 'node', nodeId: 1 }, { skipHash: true })
        return
      }
      if (slug === 'plan') {
        open3dView({ type: 'node', nodeId: 0 }, { skipHash: true })
        return
      }
      const roomDef = ROOM_SHORTCUTS.find((r) => r.slug === slug)
      if (roomDef) {
        open3dView({ type: 'room', slug: roomDef.slug }, { skipHash: true })
      }
    },
    [goToArchiveSection, open3dView, photos.length, videos.length],
  )

  // Scroll restoration + Lenis 1.1.13 runtime injection + initial hash routing
  useEffect(() => {
    try {
      if ('scrollRestoration' in window.history) {
        window.history.scrollRestoration = 'manual'
      }
      window.scrollTo(0, 0)
    } catch {
      // ignore
    }

    const onBeforeUnload = () => {
      try {
        window.scrollTo(0, 0)
      } catch {
        // ignore
      }
    }
    window.addEventListener('beforeunload', onBeforeUnload)

    // Inject Lenis 1.1.13 at runtime (wrapped safely in try/catch)
    let rafId = 0
    let destroyed = false
    const reduced = isReducedMotion()

    const initLenis = () => {
      if (destroyed || reduced) return
      try {
        if (window.Lenis && !lenisRef.current) {
          const lenis = new window.Lenis({
            lerp: 0.095,
            smoothWheel: true,
            wheelMultiplier: 0.95,
          })
          lenisRef.current = lenis
          const raf = (time: number) => {
            if (destroyed) return
            try {
              lenis.raf(time)
            } catch {
              // ignore runtime scroll frame errors
            }
            rafId = window.requestAnimationFrame(raf)
          }
          rafId = window.requestAnimationFrame(raf)
        }
      } catch {
        // graceful fallback to native browser scrolling
      }
    }

    let scriptEl: HTMLScriptElement | null = null
    if (!reduced) {
      try {
        if (window.Lenis) {
          initLenis()
        } else {
          scriptEl = document.createElement('script')
          scriptEl.src = 'https://unpkg.com/lenis@1.1.13/dist/lenis.min.js'
          scriptEl.async = true
          scriptEl.onload = initLenis
          scriptEl.onerror = () => {
            // fallback gracefully to native scroll
          }
          document.head.appendChild(scriptEl)
        }
      } catch {
        // ignore injection error
      }
    }

    // Handle initial hash route if present
    if (window.location.hash) {
      window.setTimeout(() => {
        routeFromHash(window.location.hash, true)
      }, 60)
    }

    const onHashChange = () => {
      routeFromHash(window.location.hash, false)
    }
    window.addEventListener('hashchange', onHashChange)

    return () => {
      destroyed = true
      window.removeEventListener('beforeunload', onBeforeUnload)
      window.removeEventListener('hashchange', onHashChange)
      if (rafId) window.cancelAnimationFrame(rafId)
      try {
        lenisRef.current?.destroy()
        lenisRef.current = null
      } catch {
        // ignore
      }
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
      if (exitTimerRef.current) window.clearTimeout(exitTimerRef.current)
      if (glideTimerRef.current) window.clearTimeout(glideTimerRef.current)
      uploadedUrlsRef.current.forEach((u) => URL.revokeObjectURL(u))
      uploadedUrlsRef.current = []
      if (scriptEl && scriptEl.parentNode) {
        scriptEl.parentNode.removeChild(scriptEl)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Lock body scroll & pause Lenis whenever 3D view or a fullscreen modal is open
  const scrollLocked = viewMode === '3d' || lightboxIdx !== null || videoModalIdx !== null
  useEffect(() => {
    document.body.classList.toggle('eh-lock-scroll', scrollLocked)
    try {
      if (scrollLocked) {
        lenisRef.current?.stop()
      } else {
        lenisRef.current?.start()
      }
    } catch {
      // ignore
    }
    return () => {
      document.body.classList.remove('eh-lock-scroll')
    }
  }, [scrollLocked])

  // Track active section on scroll for fixed top pill nav
  useEffect(() => {
    if (viewMode !== 'archive') return
    const ids: ActiveSection[] = ['hero', 'photos', 'videos', 'rooms']
    const els = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el))
    if (!els.length || typeof IntersectionObserver === 'undefined') return

    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)
        if (visible[0]?.target?.id) {
          setActiveSection(visible[0].target.id as ActiveSection)
        }
      },
      { rootMargin: '-25% 0px -45% 0px', threshold: [0.05, 0.25, 0.5] },
    )
    els.forEach((el) => obs.observe(el))
    return () => obs.disconnect()
  }, [viewMode])

  // Lightbox navigation
  const stepLightbox = useCallback(
    (delta: -1 | 1) => {
      setLightboxIdx((cur) => {
        if (cur === null || filteredPhotos.length === 0) return cur
        const next = (cur + delta + filteredPhotos.length) % filteredPhotos.length
        setLightboxDir(delta > 0 ? 'next' : 'prev')
        setLightboxNonce((n) => n + 1)
        return next
      })
    },
    [filteredPhotos.length],
  )

  // Video modal navigation
  const stepVideoModal = useCallback(
    (delta: -1 | 1) => {
      setModalVideoError(false)
      setVideoModalIdx((cur) => {
        if (cur === null || filteredVideos.length === 0) return cur
        return (cur + delta + filteredVideos.length) % filteredVideos.length
      })
    },
    [filteredVideos.length],
  )

  // Shared global keyboard shortcuts (1-9, P, V, H, Esc, ArrowLeft/ArrowRight)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return

      // Esc closes any active modal, lightbox, video player, Quick Jump menu, or 3D overlay
      if (e.key === 'Escape') {
        if (quickJumpOpen) {
          e.preventDefault()
          setQuickJumpOpen(false)
          return
        }
        if (lightboxIdx !== null) {
          e.preventDefault()
          setLightboxIdx(null)
          return
        }
        if (videoModalIdx !== null) {
          e.preventDefault()
          closeVideoModal()
          return
        }
        if (viewMode === '3d') {
          e.preventDefault()
          tourRef.current?.closeTopOverlay()
          return
        }
        return
      }

      // ArrowLeft / ArrowRight: Prev/Next photo, video clip, or room
      if (e.key === 'ArrowLeft') {
        if (lightboxIdx !== null) {
          e.preventDefault()
          stepLightbox(-1)
          return
        }
        if (videoModalIdx !== null) {
          e.preventDefault()
          stepVideoModal(-1)
          return
        }
        if (viewMode === '3d') {
          e.preventDefault()
          tourRef.current?.stepRoom(-1)
          return
        }
      }

      if (e.key === 'ArrowRight') {
        if (lightboxIdx !== null) {
          e.preventDefault()
          stepLightbox(1)
          return
        }
        if (videoModalIdx !== null) {
          e.preventDefault()
          stepVideoModal(1)
          return
        }
        if (viewMode === '3d') {
          e.preventDefault()
          tourRef.current?.stepRoom(1)
          return
        }
      }

      // 1-9 room shortcuts
      if (/^[1-9]$/.test(e.key)) {
        const num = Number(e.key)
        const room = ROOM_SHORTCUTS.find((r) => r.keyNum === num)
        if (room) {
          e.preventDefault()
          open3dView({ type: 'room', slug: room.slug }, { toastText: `${room.keyNum} · ${room.label}` })
        }
        return
      }

      const k = e.key.toLowerCase()
      if (k === 'p') {
        e.preventDefault()
        goToArchiveSection('photos', {
          toastText: `Photos · ${photos.length} Real House Photos`,
        })
        return
      }
      if (k === 'v') {
        e.preventDefault()
        goToArchiveSection('videos', {
          toastText: `Videos · ${videos.length} Walkthrough Clips`,
        })
        return
      }
      if (k === 'h' && viewMode === '3d') {
        e.preventDefault()
        setQuickJumpOpen(false)
        const nowHidden = tourRef.current?.toggleUiHidden()
        showToast(nowHidden ? 'UI Hidden — Press H to Restore' : 'UI Restored')
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [
    quickJumpOpen,
    lightboxIdx,
    videoModalIdx,
    viewMode,
    closeVideoModal,
    stepLightbox,
    stepVideoModal,
    open3dView,
    goToArchiveSection,
    photos.length,
    videos.length,
    showToast,
  ])

  // Load Custom Folder fallback picker (webkitdirectory) — strictly separates images vs videos
  const handleCustomFolderSelect = useCallback(
    (fileList: FileList | null) => {
      if (!fileList || fileList.length === 0) return
      try {
        const files = Array.from(fileList)
        const imgFiles = files.filter((f) => isImageFile(f.name))
        const vidFiles = files.filter((f) => isVideoFile(f.name))

        if (imgFiles.length === 0 && vidFiles.length === 0) {
          showToast('No supported photos (.jpg, .png, .webp) or videos (.mp4, .mov, .webm) found')
          return
        }

        const createdUrls: string[] = []
        let matchedOrAddedPhotos = 0
        let matchedOrAddedVideos = 0

        if (imgFiles.length > 0) {
          setPhotos((prev) => {
            const next = prev.map((p) => ({ ...p }))
            const byFile = new Map<string, number>()
            next.forEach((p, idx) => {
              const base = p.src.split('/').pop()?.toLowerCase()
              if (base) byFile.set(base, idx)
            })
            for (const f of imgFiles) {
              const base = f.name.toLowerCase()
              if (base === 'hero-dusk.jpg' || base === 'plan.jpg' || base === 'model-base.jpg') {
                continue
              }
              const url = URL.createObjectURL(f)
              createdUrls.push(url)
              const existingIdx = byFile.get(base)
              if (existingIdx !== undefined) {
                next[existingIdx].src = url
                setFailedPhotos((fp) => ({ ...fp, [next[existingIdx].id]: false }))
              } else {
                const title = f.name
                  .replace(/\.[^.]+$/, '')
                  .replace(/[-_]+/g, ' ')
                  .replace(/\b\w/g, (c) => c.toUpperCase())
                next.push({
                  id: `custom-ph-${Date.now()}-${matchedOrAddedPhotos}`,
                  index: next.length + 1,
                  title,
                  room: 'Exterior & Gate',
                  levelId: 'ground',
                  roomSlug: 'exterior',
                  src: url,
                })
              }
              matchedOrAddedPhotos++
            }
            return next
          })
        }

        if (vidFiles.length > 0) {
          setVideos((prev) => {
            const next = prev.map((v) => ({ ...v }))
            const byFile = new Map<string, number>()
            next.forEach((v, idx) => {
              const base = v.src.split('/').pop()?.toLowerCase()
              if (base) byFile.set(base, idx)
            })
            for (const f of vidFiles) {
              const base = f.name.toLowerCase()
              const url = URL.createObjectURL(f)
              createdUrls.push(url)
              const existingIdx = byFile.get(base)
              if (existingIdx !== undefined) {
                next[existingIdx].src = url
                setFailedVideos((fv) => ({ ...fv, [next[existingIdx].id]: false }))
              } else {
                const title = f.name
                  .replace(/\.[^.]+$/, '')
                  .replace(/[-_]+/g, ' ')
                  .replace(/\b\w/g, (c) => c.toUpperCase())
                next.push({
                  id: `custom-vid-${Date.now()}-${matchedOrAddedVideos}`,
                  index: next.length + 1,
                  title,
                  room: 'Interior',
                  levelId: 'ground',
                  roomSlug: 'living',
                  src: url,
                })
              }
              matchedOrAddedVideos++
            }
            return next
          })
        }

        uploadedUrlsRef.current.push(...createdUrls)
        tourRef.current?.loadCustomFiles(fileList)
        showToast(
          `Loaded ${matchedOrAddedPhotos} photo${matchedOrAddedPhotos === 1 ? '' : 's'} & ${matchedOrAddedVideos} video${matchedOrAddedVideos === 1 ? '' : 's'}`,
        )
      } catch {
        showToast('Could not read files from the selected folder')
      }
    },
    [showToast],
  )

  const currentLightboxPhoto =
    lightboxIdx !== null ? filteredPhotos[lightboxIdx] ?? null : null
  const currentModalVideo =
    videoModalIdx !== null ? filteredVideos[videoModalIdx] ?? null : null

  return (
    <div className="eh-shell">
      {/* =================================================================
          2. FIXED TOP PILL NAVIGATION (Visible in Archive Mode)
         ================================================================= */}
      <div className={`eh-nav-wrap ${viewMode === '3d' ? 'is-hidden' : ''}`}>
        <nav className="eh-nav" aria-label="Primary showcase navigation">
          <a
            href="#hero"
            className="eh-nav-mark"
            aria-label="Expedito House Overview"
            onClick={(e) => {
              e.preventDefault()
              goToArchiveSection('hero')
            }}
          >
            {/* Minimal architectural house-mark SVG */}
            <svg
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 10.5L12 3l9 7.5" />
              <path d="M5.5 9.5V20h13V9.5" />
              <path d="M9.5 20v-5.5h5V20" />
            </svg>
          </a>

          <div className="eh-nav-links">
            <a
              href="#hero"
              className={`eh-nav-link eh-nav-link-overview ${activeSection === 'hero' ? 'is-active' : ''}`}
              onClick={(e) => {
                e.preventDefault()
                goToArchiveSection('hero')
              }}
            >
              Overview
            </a>
            <a
              href="#photos"
              className={`eh-nav-link ${activeSection === 'photos' ? 'is-active' : ''}`}
              onClick={(e) => {
                e.preventDefault()
                goToArchiveSection('photos')
              }}
            >
              Photos <span className="eh-nav-count">({photos.length})</span>
            </a>
            <a
              href="#videos"
              className={`eh-nav-link ${activeSection === 'videos' ? 'is-active' : ''}`}
              onClick={(e) => {
                e.preventDefault()
                goToArchiveSection('videos')
              }}
            >
              Videos <span className="eh-nav-count">({videos.length})</span>
            </a>
            <a
              href="#rooms"
              className={`eh-nav-link ${activeSection === 'rooms' ? 'is-active' : ''}`}
              onClick={(e) => {
                e.preventDefault()
                goToArchiveSection('rooms')
              }}
            >
              By Room
            </a>
          </div>

          <span className="eh-nav-sep" aria-hidden="true" />

          <button
            type="button"
            className="eh-nav-cta"
            onClick={() => open3dView({ type: 'node', nodeId: 1 })}
          >
            <Box size={13} strokeWidth={2.2} aria-hidden="true" />
            <span>
              <span className="eh-nav-cta-long">Open </span>3D Tour
            </span>
          </button>

          <button
            type="button"
            className="eh-nav-folder"
            onClick={() => folderInputRef.current?.click()}
            aria-label="Load Custom Folder"
            title="Load local ./andrew/ folder fallback"
          >
            <FolderOpen size={13} strokeWidth={2} aria-hidden="true" />
            <span className="eh-nav-folder-label">Load Folder</span>
          </button>
        </nav>
      </div>

      {/* =================================================================
          EDITORIAL ARCHIVE MAIN CONTENT
         ================================================================= */}
      <main
        className={`eh-archive ${viewMode === '3d' ? 'is-behind-3d' : ''} ${
          galleryGlidingIn ? 'is-gliding-in' : ''
        }`}
        aria-hidden={viewMode === '3d'}
      >
        {/* ---------------------------------------------------------------
            3. HERO (#hero) — WARM SAND EDITORIAL LANDING
           --------------------------------------------------------------- */}
        <section id="hero" className="eh-hero-stage" aria-label="Expedito House overview">
          <div className="eh-hero">
            <div className="eh-hero-inner">
              <div className="eh-hero-copy">
                <div className="eh-eyebrow">
                  <span className="eh-eyebrow-dot" aria-hidden="true" />
                  <span>CATALUNAN GRANDE · DAVAO CITY</span>
                </div>

                <h1 className="eh-hero-title" aria-label="Expedito House">
                  <span className="eh-hero-line eh-hero-line-light" aria-hidden="true">
                    {splitChars('EXPEDITO', 0)}
                  </span>
                  <span className="eh-hero-line eh-hero-line-bold" aria-hidden="true">
                    {splitChars('HOUSE', 8)}
                  </span>
                </h1>

                <p className="eh-hero-desc">
                  Explore the full 3-level interactive 3D architectural recreation — or browse the
                  complete separated archive of {photos.length} real house photos and{' '}
                  {videos.length} walkthrough video clips.
                </p>

                {/* Quick Jump Stats Bar (3 clean pills) */}
                <div className="eh-hero-stats" role="group" aria-label="Media showcase shortcuts">
                  <button
                    type="button"
                    className="eh-stat-pill is-primary"
                    onClick={() => open3dView({ type: 'node', nodeId: 1 })}
                  >
                    <span className="eh-stat-icon" aria-hidden="true">
                      <Box size={16} strokeWidth={2} />
                    </span>
                    <span className="eh-stat-text">
                      <span className="eh-stat-title">3D Model</span>
                      <span className="eh-stat-sub">3-Level Interactive Tour</span>
                    </span>
                  </button>

                  <button
                    type="button"
                    className="eh-stat-pill"
                    onClick={() =>
                      goToArchiveSection('photos', {
                        toastText: `Photos · ${photos.length} Real House Photos`,
                      })
                    }
                  >
                    <span className="eh-stat-icon" aria-hidden="true">
                      <ImageIcon size={16} strokeWidth={2} />
                    </span>
                    <span className="eh-stat-text">
                      <span className="eh-stat-title">{photos.length} Real Photos</span>
                      <span className="eh-stat-sub">Pictures Only Archive</span>
                    </span>
                  </button>

                  <button
                    type="button"
                    className="eh-stat-pill"
                    onClick={() =>
                      goToArchiveSection('videos', {
                        toastText: `Videos · ${videos.length} Walkthrough Clips`,
                      })
                    }
                  >
                    <span className="eh-stat-icon" aria-hidden="true">
                      <Film size={16} strokeWidth={2} />
                    </span>
                    <span className="eh-stat-text">
                      <span className="eh-stat-title">{videos.length} Video Clips</span>
                      <span className="eh-stat-sub">Walkthrough Clips Only</span>
                    </span>
                  </button>
                </div>
              </div>

              {/* Architectural Hero Frame */}
              <div className="eh-hero-visual">
                <div className="eh-hero-frame">
                  {!heroImgFailed ? (
                    <img
                      src="./andrew/tour/web/hero-dusk.jpg"
                      alt="Expedito House twilight architectural exterior in Catalunan Grande, Davao City"
                      onError={() => setHeroImgFailed(true)}
                    />
                  ) : (
                    <div className="eh-media-placeholder">
                      <strong>Expedito House · Twilight</strong>
                      <span>Place assets in ./andrew/ or click Load Folder above.</span>
                    </div>
                  )}
                  <div className="eh-hero-frame-badge">
                    <div className="eh-hero-frame-meta">
                      <span className="eh-hero-frame-kicker">Interactive 3-Level Model</span>
                      <span className="eh-hero-frame-name">
                        Lower Closet · Ground Floor · 2F Loft &amp; Balcony
                      </span>
                    </div>
                    <button
                      type="button"
                      className="eh-hero-frame-btn"
                      onClick={() => open3dView({ type: 'node', nodeId: 1 })}
                    >
                      Launch 3D
                    </button>
                  </div>
                </div>

                <div className="eh-hero-split-strip">
                  <div className="eh-hero-mini">
                    <span className="eh-hero-mini-num">03</span>
                    <span className="eh-hero-mini-label">Split Architectural Levels</span>
                  </div>
                  <div className="eh-hero-mini">
                    <span className="eh-hero-mini-num">{photos.length}</span>
                    <span className="eh-hero-mini-label">Separated Real Photos</span>
                  </div>
                  <div className="eh-hero-mini">
                    <span className="eh-hero-mini-num">{videos.length}</span>
                    <span className="eh-hero-mini-label">HD Walkthrough Videos</span>
                  </div>
                </div>
              </div>
            </div>

            <footer className="eh-hero-foot">
              <div className="eh-hero-credit">
                Developed by <strong>Lizandro Mamusog</strong>
              </div>
              <div className="eh-hero-hint" aria-label="Keyboard shortcuts">
                <span>Press</span>
                <kbd className="eh-kbd">1</kbd>–<kbd className="eh-kbd">9</kbd>
                <span>Rooms</span>
                <span>·</span>
                <kbd className="eh-kbd">P</kbd>
                <span>Photos</span>
                <span>·</span>
                <kbd className="eh-kbd">V</kbd>
                <span>Videos</span>
              </div>
            </footer>
          </div>
        </section>

        {/* Subtle Warm Sand -> Dark Transition Strip */}
        <div className="eh-sand-strip" aria-hidden="true" />

        {/* ---------------------------------------------------------------
            4. SECTION A — ALL REAL PHOTOS (37, PICTURES ONLY)
           --------------------------------------------------------------- */}
        <section id="photos" className="eh-section" aria-labelledby="photos-heading">
          <div className="eh-container">
            <header className="eh-sec-head">
              <div>
                <div className="eh-sec-eyebrow">
                  <span>SECTION A</span>
                  <span aria-hidden="true">·</span>
                  <span>PICTURES ONLY</span>
                </div>
                <div className="eh-sec-title-row">
                  <h2 id="photos-heading" className="eh-sec-title">
                    Real House Photos
                  </h2>
                  <span className="eh-count-badge">
                    {photoFilter === 'All'
                      ? `${photos.length} PHOTOS`
                      : `${filteredPhotos.length} OF ${photos.length} PHOTOS`}
                  </span>
                </div>
              </div>
              <p className="eh-sec-sub">
                Every still architectural photograph organized room-by-room with zero videos mixed
                in. Click any image to open the full-screen lightbox viewer.
              </p>
            </header>

            {/* Room Filter Pills */}
            <div className="eh-filters" role="group" aria-label="Filter photos by room">
              {PHOTO_CATEGORIES.map((cat) => {
                const count = photoCountsByCat[cat] || 0
                const isActive = photoFilter === cat
                return (
                  <button
                    key={cat}
                    type="button"
                    className={`eh-filter-btn ${isActive ? 'is-active' : ''}`}
                    aria-pressed={isActive}
                    onClick={() => setPhotoFilter(cat)}
                  >
                    <span>{cat}</span>
                    <span className="eh-filter-num">{count}</span>
                  </button>
                )
              })}
            </div>

            {/* 3-Column Responsive Architectural Photo Grid */}
            <div className="eh-photo-grid">
              {filteredPhotos.map((photo, idx) => {
                const isMissing = Boolean(failedPhotos[photo.id])
                return (
                  <button
                    key={photo.id}
                    type="button"
                    className="eh-photo-card"
                    onClick={() => {
                      setLightboxDir('fade')
                      setLightboxNonce((n) => n + 1)
                      setLightboxIdx(idx)
                    }}
                    aria-label={`Open photo ${idx + 1} of ${filteredPhotos.length}: ${photo.title} (${photo.room})`}
                  >
                    <div className="eh-photo-media">
                      <span className="eh-photo-room-tag">{photo.room}</span>
                      <span className="eh-photo-index">
                        {String(idx + 1).padStart(2, '0')} / {filteredPhotos.length}
                      </span>
                      {!isMissing ? (
                        <img
                          src={photo.src}
                          alt={`${photo.title} — ${photo.room} at Expedito House`}
                          loading="lazy"
                          decoding="async"
                          onError={() =>
                            setFailedPhotos((prev) => ({ ...prev, [photo.id]: true }))
                          }
                        />
                      ) : (
                        <div className="eh-media-placeholder">
                          <ImageIcon size={22} strokeWidth={1.6} aria-hidden="true" />
                          <strong>{photo.title}</strong>
                          <span>Missing file in ./andrew/ · Use Load Folder</span>
                        </div>
                      )}
                    </div>
                    <div className="eh-photo-meta">
                      <span className="eh-photo-title">{photo.title}</span>
                      <span className="eh-photo-open" aria-hidden="true">
                        View →
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        </section>

        {/* ---------------------------------------------------------------
            5. SECTION B — ALL WALKTHROUGH VIDEOS (18, VIDEOS ONLY)
           --------------------------------------------------------------- */}
        <section id="videos" className="eh-section" aria-labelledby="videos-heading">
          <div className="eh-container">
            <header className="eh-sec-head">
              <div>
                <div className="eh-sec-eyebrow">
                  <span>SECTION B</span>
                  <span aria-hidden="true">·</span>
                  <span>VIDEOS ONLY</span>
                </div>
                <div className="eh-sec-title-row">
                  <h2 id="videos-heading" className="eh-sec-title">
                    Walkthrough Clips
                  </h2>
                  <span className="eh-count-badge">
                    {videoFilter === 'All'
                      ? `${videos.length} VIDEOS`
                      : `${filteredVideos.length} OF ${videos.length} VIDEOS`}
                  </span>
                </div>
              </div>
              <p className="eh-sec-sub">
                Dedicated widescreen walkthrough clips with zero still photos mixed in. Hover any
                clip for a quiet preview or click to open the full-screen video player.
              </p>
            </header>

            {/* Video Room Filter Pills */}
            <div className="eh-filters" role="group" aria-label="Filter videos by room">
              {VIDEO_CATEGORIES.map((cat) => {
                const count = videoCountsByCat[cat] || 0
                const isActive = videoFilter === cat
                return (
                  <button
                    key={cat}
                    type="button"
                    className={`eh-filter-btn ${isActive ? 'is-active' : ''}`}
                    aria-pressed={isActive}
                    onClick={() => setVideoFilter(cat)}
                  >
                    <span>{cat}</span>
                    <span className="eh-filter-num">{count}</span>
                  </button>
                )
              })}
            </div>

            {/* 2-Column Widescreen (16:9) Video Grid */}
            <div className="eh-video-grid">
              {filteredVideos.map((clip, idx) => {
                const isMissing = Boolean(failedVideos[clip.id])
                const dur = videoDurations[clip.id] || 'HD'
                const isPreviewing = previewVideoId === clip.id
                return (
                  <button
                    key={clip.id}
                    type="button"
                    className={`eh-video-card ${isPreviewing ? 'is-previewing' : ''}`}
                    onClick={() => {
                      setModalVideoError(false)
                      setVideoModalIdx(idx)
                    }}
                    onMouseEnter={(e) => {
                      if (isReducedMotion() || isMissing) return
                      const vid = e.currentTarget.querySelector('video')
                      if (vid) {
                        setPreviewVideoId(clip.id)
                        vid.play().catch(() => {})
                      }
                    }}
                    onMouseLeave={(e) => {
                      const vid = e.currentTarget.querySelector('video')
                      if (vid) {
                        try {
                          vid.pause()
                          vid.currentTime = 0
                        } catch {
                          // ignore
                        }
                      }
                      setPreviewVideoId((cur) => (cur === clip.id ? null : cur))
                    }}
                    aria-label={`Play video ${idx + 1} of ${filteredVideos.length}: ${clip.title} (${clip.room})`}
                  >
                    <div className="eh-video-stage">
                      {!isMissing ? (
                        <video
                          src={clip.src}
                          poster={clip.poster}
                          preload="metadata"
                          muted
                          playsInline
                          loop
                          onLoadedMetadata={(e) => {
                            const d = formatDuration(e.currentTarget.duration)
                            setVideoDurations((prev) =>
                              prev[clip.id] === d ? prev : { ...prev, [clip.id]: d },
                            )
                          }}
                          onError={() =>
                            setFailedVideos((prev) => ({ ...prev, [clip.id]: true }))
                          }
                        />
                      ) : (
                        <div className="eh-media-placeholder">
                          <Film size={24} strokeWidth={1.6} aria-hidden="true" />
                          <strong>{clip.title}</strong>
                          <span>Video missing in ./andrew/ · Use Load Folder</span>
                        </div>
                      )}
                      <div className="eh-video-scrim" aria-hidden="true" />
                      <div className="eh-video-badges">
                        <span className="eh-photo-room-tag" style={{ position: 'static' }}>
                          {clip.room}
                        </span>
                        <span className="eh-video-dur">
                          {isPreviewing ? 'PREVIEW' : dur}
                        </span>
                      </div>
                      {!isMissing && (
                        <span className="eh-video-play-orb" aria-hidden="true">
                          <Play size={22} fill="currentColor" strokeWidth={1.8} />
                        </span>
                      )}
                    </div>

                    <div className="eh-video-meta">
                      <div>
                        <div className="eh-video-eyebrow">{clip.room}</div>
                        <div className="eh-video-title">{clip.title}</div>
                      </div>
                      <span className="eh-video-num">
                        {String(idx + 1).padStart(2, '0')} / {filteredVideos.length}
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        </section>

        {/* ---------------------------------------------------------------
            6. SECTION C — QUICK ROOM DIRECTORY (#rooms)
           --------------------------------------------------------------- */}
        <section id="rooms" className="eh-section" aria-labelledby="rooms-heading">
          <div className="eh-container">
            <header className="eh-sec-head">
              <div>
                <div className="eh-sec-eyebrow">
                  <span>SECTION C</span>
                  <span aria-hidden="true">·</span>
                  <span>4-LEVEL BREAKDOWN</span>
                </div>
                <div className="eh-sec-title-row">
                  <h2 id="rooms-heading" className="eh-sec-title">
                    Quick Room Directory
                  </h2>
                  <span className="eh-count-badge">4 AREAS</span>
                </div>
              </div>
              <p className="eh-sec-sub">
                Exact media distribution across all levels of Expedito House. Jump straight to a
                level&apos;s filtered photos, walkthrough clips, or fly directly inside in 3D.
              </p>
            </header>

            <div className="eh-dir-grid">
              {ROOM_DIRECTORY_LEVELS.map((lvl) => (
                <article key={lvl.id} className="eh-dir-card">
                  <div>
                    <div className="eh-dir-top">
                      <div>
                        <div className="eh-dir-code">{lvl.code}</div>
                        <h3 className="eh-dir-title">{lvl.title}</h3>
                        <p className="eh-dir-sub">{lvl.subtitle}</p>
                      </div>
                      <div className="eh-dir-counts">
                        <span className="eh-dir-pill">{lvl.photoCount} Photos</span>
                        <span className="eh-dir-pill">
                          {lvl.videoCount} {lvl.videoCount === 1 ? 'Video' : 'Videos'}
                        </span>
                      </div>
                    </div>
                    <p className="eh-dir-desc" style={{ marginTop: 14 }}>
                      {lvl.roomsSummary}
                    </p>
                  </div>

                  <div className="eh-dir-actions">
                    <button
                      type="button"
                      className="eh-dir-btn"
                      onClick={() =>
                        goToArchiveSection('photos', {
                          photoCategory: lvl.photoFilter,
                          toastText: `Photos · ${lvl.photoFilter}`,
                        })
                      }
                    >
                      <ImageIcon size={13} strokeWidth={2} aria-hidden="true" />
                      <span>Filter Photos</span>
                    </button>

                    <button
                      type="button"
                      className="eh-dir-btn"
                      onClick={() =>
                        goToArchiveSection('videos', {
                          videoCategory: lvl.videoFilter,
                          toastText: `Videos · ${lvl.videoFilter}`,
                        })
                      }
                    >
                      <Film size={13} strokeWidth={2} aria-hidden="true" />
                      <span>Filter Videos</span>
                    </button>

                    <button
                      type="button"
                      className="eh-dir-btn is-3d"
                      onClick={() =>
                        open3dView(
                          { type: 'room', slug: lvl.targetRoomSlug },
                          { toastText: `${lvl.title} · 3D Fly-To` },
                        )
                      }
                    >
                      <Box size={13} strokeWidth={2} aria-hidden="true" />
                      <span>Fly in 3D</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <footer className="eh-footer">
          <div className="eh-footer-inner">
            <div>
              <strong>Expedito House</strong> — Catalunan Grande, Davao City · Developed by{' '}
              <strong>Lizandro Mamusog</strong>
            </div>
            <div className="eh-footer-links">
              <button
                type="button"
                className="eh-footer-link"
                onClick={() => goToArchiveSection('hero')}
              >
                Back to Top
              </button>
              <button
                type="button"
                className="eh-footer-link"
                onClick={() => open3dView({ type: 'node', nodeId: 1 })}
              >
                Open 3D Tour
              </button>
              <button
                type="button"
                className="eh-footer-link"
                onClick={() => folderInputRef.current?.click()}
              >
                Load Custom Folder
              </button>
            </div>
          </div>
        </footer>
      </main>

      {/* =================================================================
          EXISTING THREE.JS / WEBGL 3D HOUSE TOUR (Mounted on First Open)
         ================================================================= */}
      {tourMounted && (
        <ExpeditoHouseTour
          ref={tourRef}
          embedded
          active={viewMode === '3d'}
          exitingToMedia={exiting3dToMedia}
          photoCount={photos.length}
          videoCount={videos.length}
          onReturnToArchive={(sec) => {
            const target = sec ?? 'hero'
            goToArchiveSection(target, {
              toastText:
                target === 'photos'
                  ? `Photos · ${photos.length} Real House Photos`
                  : target === 'videos'
                    ? `Videos · ${videos.length} Walkthrough Clips`
                    : 'Editorial Overview',
            })
          }}
          onRoomChange={(slug) => {
            if (viewMode === '3d') {
              updateUrlHash(slug)
            }
          }}
          onNotify={showToast}
          onUiHiddenChange={setTourUiHidden}
          onEarthActiveChange={setEarthOverlayOpen}
        />
      )}

      {/* =================================================================
          PHOTO LIGHTBOX VIEWER (Smooth Crossfade + Slide + Swipe + Arrows)
         ================================================================= */}
      {currentLightboxPhoto && lightboxIdx !== null && (
        <div
          className="eh-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`Photo lightbox: ${currentLightboxPhoto.title}`}
          onClick={() => setLightboxIdx(null)}
          onTouchStart={(e) => {
            const t = e.touches[0]
            if (t) touchStartRef.current = { x: t.clientX, y: t.clientY }
          }}
          onTouchEnd={(e) => {
            const start = touchStartRef.current
            const t = e.changedTouches[0]
            touchStartRef.current = null
            if (!start || !t) return
            const dx = t.clientX - start.x
            const dy = Math.abs(t.clientY - start.y)
            if (Math.abs(dx) > 48 && dy < 90) {
              stepLightbox(dx < 0 ? 1 : -1)
            }
          }}
        >
          <div className="eh-modal-top" onClick={(e) => e.stopPropagation()}>
            <div className="eh-modal-meta">
              <span className="eh-modal-counter">
                {lightboxIdx + 1} / {filteredPhotos.length}
              </span>
              <span className="eh-modal-room">{currentLightboxPhoto.room}</span>
              <span className="eh-modal-title">{currentLightboxPhoto.title}</span>
            </div>
            <div className="eh-modal-top-actions">
              <button
                type="button"
                className="eh-modal-3d-btn"
                onClick={() =>
                  open3dView({ type: 'room', slug: currentLightboxPhoto.roomSlug })
                }
              >
                <Box size={13} strokeWidth={2} aria-hidden="true" />
                <span>View Room in 3D</span>
              </button>
              <button
                type="button"
                className="eh-modal-close"
                aria-label="Close photo lightbox"
                onClick={() => setLightboxIdx(null)}
              >
                <X size={18} strokeWidth={2} aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="eh-modal-stage" onClick={(e) => e.stopPropagation()}>
            {filteredPhotos.length > 1 && (
              <button
                type="button"
                className="eh-modal-nav prev"
                aria-label="Previous photo"
                onClick={() => stepLightbox(-1)}
              >
                <ChevronLeft size={22} strokeWidth={2} aria-hidden="true" />
              </button>
            )}

            <div
              key={`lb-${currentLightboxPhoto.id}-${lightboxNonce}`}
              className={`eh-lb-frame dir-${lightboxDir}`}
            >
              {!failedPhotos[currentLightboxPhoto.id] ? (
                <img
                  src={currentLightboxPhoto.src}
                  alt={currentLightboxPhoto.title}
                  className="eh-lb-img"
                />
              ) : (
                <div
                  className="eh-media-placeholder"
                  style={{ position: 'relative', width: 420, height: 280, borderRadius: 12 }}
                >
                  <ImageIcon size={28} strokeWidth={1.6} aria-hidden="true" />
                  <strong>{currentLightboxPhoto.title}</strong>
                  <span>Photo missing in ./andrew/. Use Load Folder to select local images.</span>
                </div>
              )}
            </div>

            {filteredPhotos.length > 1 && (
              <button
                type="button"
                className="eh-modal-nav next"
                aria-label="Next photo"
                onClick={() => stepLightbox(1)}
              >
                <ChevronRight size={22} strokeWidth={2} aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="eh-modal-foot" onClick={(e) => e.stopPropagation()}>
            <span>Use ← / → keys or swipe to browse · Esc to close</span>
            <div className="eh-modal-foot-btns">
              <button
                type="button"
                className="eh-modal-pill-btn"
                onClick={() => stepLightbox(-1)}
              >
                Prev
              </button>
              <button
                type="button"
                className="eh-modal-pill-btn"
                onClick={() => stepLightbox(1)}
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================
          FULL-SCREEN VIDEO PLAYER MODAL (Auto-Pause on Close + Prev/Next)
         ================================================================= */}
      {currentModalVideo && videoModalIdx !== null && (
        <div
          className="eh-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`Video player: ${currentModalVideo.title}`}
          onClick={closeVideoModal}
        >
          <div className="eh-modal-top" onClick={(e) => e.stopPropagation()}>
            <div className="eh-modal-meta">
              <span className="eh-modal-counter">
                {videoModalIdx + 1} / {filteredVideos.length}
              </span>
              <span className="eh-modal-room">{currentModalVideo.room}</span>
              <span className="eh-modal-title">{currentModalVideo.title}</span>
            </div>
            <div className="eh-modal-top-actions">
              <button
                type="button"
                className="eh-modal-3d-btn"
                onClick={() =>
                  open3dView({ type: 'room', slug: currentModalVideo.roomSlug })
                }
              >
                <Box size={13} strokeWidth={2} aria-hidden="true" />
                <span>View Room in 3D</span>
              </button>
              <button
                type="button"
                className="eh-modal-close"
                aria-label="Close video player"
                onClick={closeVideoModal}
              >
                <X size={18} strokeWidth={2} aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="eh-modal-stage" onClick={(e) => e.stopPropagation()}>
            {filteredVideos.length > 1 && (
              <button
                type="button"
                className="eh-modal-nav prev"
                aria-label="Previous video clip"
                onClick={() => stepVideoModal(-1)}
              >
                <ChevronLeft size={22} strokeWidth={2} aria-hidden="true" />
              </button>
            )}

            {!modalVideoError && !failedVideos[currentModalVideo.id] ? (
              <video
                key={currentModalVideo.id}
                ref={modalVideoRef}
                src={currentModalVideo.src}
                poster={currentModalVideo.poster}
                className="eh-player-video"
                controls
                playsInline
                autoPlay
                onError={() => setModalVideoError(true)}
              />
            ) : (
              <div
                className="eh-media-placeholder"
                style={{ position: 'relative', width: 'min(520px, 88vw)', height: 290, borderRadius: 12 }}
              >
                <Film size={28} strokeWidth={1.6} aria-hidden="true" />
                <strong>{currentModalVideo.title}</strong>
                <span>This video clip could not be loaded from ./andrew/. Use Load Folder to pick local files.</span>
              </div>
            )}

            {filteredVideos.length > 1 && (
              <button
                type="button"
                className="eh-modal-nav next"
                aria-label="Next video clip"
                onClick={() => stepVideoModal(1)}
              >
                <ChevronRight size={22} strokeWidth={2} aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="eh-modal-foot" onClick={(e) => e.stopPropagation()}>
            <span>Use ← / → keys for Prev / Next clip · Esc to close &amp; pause</span>
            <div className="eh-modal-foot-btns">
              <button
                type="button"
                className="eh-modal-pill-btn"
                onClick={() => stepVideoModal(-1)}
              >
                Prev Clip
              </button>
              <button
                type="button"
                className="eh-modal-pill-btn"
                onClick={() => stepVideoModal(1)}
              >
                Next Clip
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================
          7. SHARED FLOATING QUICK JUMP OVERLAY (Bottom-Right)
         ================================================================= */}
      <div
        className={`eh-qj-root ${viewMode === '3d' ? 'is-in-3d' : ''} ${
          (viewMode === '3d' && (tourUiHidden || earthOverlayOpen)) ||
          lightboxIdx !== null ||
          videoModalIdx !== null
            ? 'is-hidden'
            : ''
        }`}
      >
        {quickJumpOpen && (
          <div
            className="eh-qj-panel"
            role="dialog"
            aria-label="Quick Jump navigation overlay"
          >
            <div className="eh-qj-head">
              <span className="eh-qj-title">Quick Jump</span>
              <button
                type="button"
                className="eh-qj-close"
                aria-label="Close Quick Jump menu"
                onClick={() => setQuickJumpOpen(false)}
              >
                <X size={14} strokeWidth={2.2} aria-hidden="true" />
              </button>
            </div>

            {/* Row 1: Views */}
            <div className="eh-qj-row">
              <div className="eh-qj-row-label">Views</div>
              <div className="eh-qj-chips">
                <button
                  type="button"
                  className="eh-qj-chip"
                  onClick={() =>
                    goToArchiveSection('hero', { toastText: 'Editorial Overview' })
                  }
                >
                  Overview
                </button>
                <button
                  type="button"
                  className="eh-qj-chip"
                  onClick={() => open3dView({ type: 'node', nodeId: 1 })}
                >
                  3D Model
                </button>
                <button
                  type="button"
                  className="eh-qj-chip"
                  onClick={() => open3dView({ type: 'node', nodeId: 0 })}
                >
                  Floor Plan
                </button>
                <button
                  type="button"
                  className="eh-qj-chip"
                  onClick={() => {
                    setQuickJumpOpen(false)
                    if (viewMode !== '3d') {
                      open3dView({ type: 'node', nodeId: 1 })
                      window.setTimeout(() => tourRef.current?.toggleDayTwilight(), 120)
                    } else {
                      tourRef.current?.toggleDayTwilight()
                    }
                  }}
                >
                  <SunMoon size={12} strokeWidth={2} aria-hidden="true" />
                  <span>Day / Twilight</span>
                </button>
              </div>
            </div>

            {/* Row 2: Media */}
            <div className="eh-qj-row">
              <div className="eh-qj-row-label">Media</div>
              <div className="eh-qj-chips">
                <button
                  type="button"
                  className="eh-qj-chip"
                  onClick={() =>
                    goToArchiveSection('photos', {
                      toastText: `Photos · ${photos.length} Real House Photos`,
                    })
                  }
                >
                  <span className="eh-qj-key">P</span>
                  <span>Photos ({photos.length})</span>
                </button>
                <button
                  type="button"
                  className="eh-qj-chip"
                  onClick={() =>
                    goToArchiveSection('videos', {
                      toastText: `Videos · ${videos.length} Walkthrough Clips`,
                    })
                  }
                >
                  <span className="eh-qj-key">V</span>
                  <span>Videos ({videos.length})</span>
                </button>
                <button
                  type="button"
                  className="eh-qj-chip"
                  onClick={() =>
                    goToArchiveSection('rooms', { toastText: 'Quick Room Directory' })
                  }
                >
                  By Room
                </button>
                <button
                  type="button"
                  className="eh-qj-chip"
                  onClick={() => {
                    setQuickJumpOpen(false)
                    folderInputRef.current?.click()
                  }}
                >
                  <FolderOpen size={12} strokeWidth={2} aria-hidden="true" />
                  <span>Load Folder</span>
                </button>
              </div>
            </div>

            {/* Row 3: Rooms (1-9) */}
            <div className="eh-qj-row">
              <div className="eh-qj-row-label">Rooms (3D Fly-To)</div>
              <div className="eh-qj-chips">
                {ROOM_SHORTCUTS.map((room) => (
                  <button
                    key={room.slug}
                    type="button"
                    className="eh-qj-chip"
                    onClick={() =>
                      open3dView(
                        { type: 'room', slug: room.slug },
                        { toastText: `${room.keyNum} · ${room.label}` },
                      )
                    }
                  >
                    <span className="eh-qj-key">{room.keyNum}</span>
                    <span>{room.shortLabel}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="eh-qj-foot">
              <span>1–9 Rooms</span>
              <span>·</span>
              <span>P Photos</span>
              <span>·</span>
              <span>V Videos</span>
              <span>·</span>
              <span>H Hide 3D UI</span>
              <span>·</span>
              <span>←/→ Step</span>
            </div>
          </div>
        )}

        <button
          type="button"
          className={`eh-qj-trigger ${quickJumpOpen ? 'is-open' : ''}`}
          aria-expanded={quickJumpOpen}
          aria-label="Open Quick Jump navigation shortcuts"
          onClick={() => setQuickJumpOpen((v) => !v)}
        >
          <span className="eh-qj-trigger-ico" aria-hidden="true">
            {quickJumpOpen ? (
              <Zap size={15} strokeWidth={2.2} />
            ) : (
              <Compass size={16} strokeWidth={2.1} />
            )}
          </span>
          <span className="eh-qj-trigger-label">Quick Jump</span>
        </button>
      </div>

      {/* Top-Center Room / Shortcut Toast (~1.5s) */}
      {toast && (
        <div
          key={toast.id}
          className={`eh-toast ${viewMode === '3d' ? 'is-in-3d' : ''}`}
          role="status"
          aria-live="polite"
        >
          <span className="eh-toast-dot" aria-hidden="true" />
          <span>{toast.text}</span>
        </div>
      )}

      {/* Shared Local Folder Fallback Picker (webkitdirectory) */}
      <input
        ref={folderInputRef}
        type="file"
        multiple
        hidden
        webkitdirectory=""
        onChange={(e) => {
          handleCustomFolderSelect(e.target.files)
          e.currentTarget.value = ''
        }}
      />
    </div>
  )
}
