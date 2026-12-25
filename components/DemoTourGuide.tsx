'use client'

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ChevronDown,
  ChevronUp,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import {
  DEMO_TRACKS,
  DemoAction,
  DemoTrackId,
  getStepsForTrack,
} from '@/lib/demoTourData'

export interface DemoTourGuideProps {
  open: boolean
  track: DemoTrackId
  pausedByUser: boolean
  onTrackChange: (track: DemoTrackId) => void
  onClose: () => void
  onResumeManualPause: () => void
  onExecuteAction: (action: DemoAction) => void
}

// Energetic, crisp recap-video pacing by default (1.08x)
const SPEED_OPTIONS = [0.95, 1.08, 1.2, 1.32] as const

/**
 * Strongly prefers bright, expressive, elegant neural tour-host voices
 * (e.g., Microsoft Aria / Emma / Ava / Sonia / Jenny Natural, Google UK/US Female, Samantha/Serena)
 * over flat legacy desktop voices.
 */
function scoreVoice(v: SpeechSynthesisVoice): number {
  const name = v.name.toLowerCase()
  const lang = (v.lang || '').toLowerCase()
  if (!lang.startsWith('en')) return -100
  let score = 10

  if (lang === 'en-us' || lang === 'en_us') score += 10
  else if (lang === 'en-gb' || lang === 'en_gb') score += 12
  else if (lang === 'en-au' || lang === 'en_au') score += 9

  if (name.includes('natural')) score += 55
  if (name.includes('online')) score += 22

  // Energetic & elegant neural host voices
  if (name.includes('aria')) score += 48
  else if (name.includes('emma') || name.includes('ava')) score += 44
  else if (name.includes('sonia') || name.includes('libby')) score += 42
  else if (name.includes('jenny') || name.includes('natasha')) score += 38
  else if (name.includes('google uk english female')) score += 36
  else if (name.includes('google us english')) score += 32
  else if (name.includes('serena') || name.includes('samantha') || name.includes('karen')) score += 30
  else if (name.includes('victoria') || name.includes('tessa') || name.includes('moira')) score += 24
  else if (name.includes('zira')) score += 8
  else if (name.includes('david') || name.includes('mark') || name.includes('george')) score -= 6

  if (name.includes('compact') || name.includes('espeak')) score -= 25
  return score
}

function formatVoiceLabel(v: SpeechSynthesisVoice): string {
  return v.name
    .replace(/Microsoft\s+/i, '')
    .replace(/\s+Online\s*\(Natural\)/i, ' · AI')
    .replace(/\s*-\s*English\s*\([^)]+\)/i, '')
    .trim()
}

export default function DemoTourGuide({
  open,
  track,
  pausedByUser,
  onTrackChange,
  onClose,
  onResumeManualPause,
  onExecuteAction,
}: DemoTourGuideProps) {
  const steps = useMemo(() => getStepsForTrack(track), [track])

  const [stepIdx, setStepIdx] = useState(0)
  const [isPlaying, setIsPlaying] = useState(true)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [isCompleted, setIsCompleted] = useState(false)
  const [muted, setMuted] = useState(false)
  const [speedIdx, setSpeedIdx] = useState(1) // 1.08x energetic recap default
  // Default to ultra-compact mini view so the 3D house stays completely unobstructed
  const [expanded, setExpanded] = useState(false)
  const [stepProgress, setStepProgress] = useState(0)
  const [ttsSupported, setTtsSupported] = useState(true)
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([])
  const [selectedVoiceURI, setSelectedVoiceURI] = useState<string>('')
  const [voiceSwitchNonce, setVoiceSwitchNonce] = useState(0)
  const [voiceMenuOpen, setVoiceMenuOpen] = useState(false)
  const [spotlightRect, setSpotlightRect] = useState<{
    top: number
    left: number
    width: number
    height: number
    placeBelow: boolean
  } | null>(null)

  const voicesRef = useRef<SpeechSynthesisVoice[]>([])
  voicesRef.current = voices
  const selectedVoiceURIRef = useRef<string>('')
  selectedVoiceURIRef.current = selectedVoiceURI

  const rate = SPEED_OPTIONS[speedIdx]
  const currentStep = steps[stepIdx] || steps[0]

  const runIdRef = useRef(0)
  const actionTimersRef = useRef<number[]>([])
  const speakDelayTimerRef = useRef<number | null>(null)
  const advanceTimerRef = useRef<number | null>(null)
  const watchdogTimerRef = useRef<number | null>(null)
  const progressRafRef = useRef<number>(0)
  const onExecuteActionRef = useRef(onExecuteAction)
  onExecuteActionRef.current = onExecuteAction

  // Sync external manual pause (e.g. when user drags the 3D scene)
  useEffect(() => {
    if (pausedByUser && isPlaying) {
      setIsPlaying(false)
    }
  }, [pausedByUser, isPlaying])

  // Discover available Web Speech API voices
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setTtsSupported(false)
      return
    }
    setTtsSupported(true)

    const loadVoices = () => {
      const raw = window.speechSynthesis.getVoices() || []
      const english = raw
        .filter((v) => (v.lang || '').toLowerCase().startsWith('en'))
        .sort((a, b) => scoreVoice(b) - scoreVoice(a))
      setVoices(english)
      if (english.length > 0) {
        setSelectedVoiceURI((prev) =>
          prev && english.some((v) => v.voiceURI === prev) ? prev : english[0].voiceURI,
        )
      }
    }

    loadVoices()
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices)
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices)
    }
  }, [])

  const stopAllTimersAndSpeech = useCallback(() => {
    runIdRef.current += 1
    actionTimersRef.current.forEach((id) => window.clearTimeout(id))
    actionTimersRef.current = []
    if (speakDelayTimerRef.current !== null) {
      window.clearTimeout(speakDelayTimerRef.current)
      speakDelayTimerRef.current = null
    }
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current)
      advanceTimerRef.current = null
    }
    if (watchdogTimerRef.current !== null) {
      window.clearTimeout(watchdogTimerRef.current)
      watchdogTimerRef.current = null
    }
    if (progressRafRef.current) {
      cancelAnimationFrame(progressRafRef.current)
      progressRafRef.current = 0
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel()
      } catch {
        // Ignore cancel errors
      }
    }
    setIsSpeaking(false)
  }, [])

  // Reset to step 0 when opened or track changes
  useEffect(() => {
    if (!open) {
      stopAllTimersAndSpeech()
      setSpotlightRect(null)
      setVoiceMenuOpen(false)
      return
    }
    setStepIdx(0)
    setIsCompleted(false)
    setIsPlaying(true)
    setStepProgress(0)
  }, [open, track, stopAllTimersAndSpeech])

  // Clean up speech on unmount
  useEffect(() => {
    return () => {
      stopAllTimersAndSpeech()
    }
  }, [stopAllTimersAndSpeech])

  // Advance helper (no nested setState inside updater)
  const stepIdxRef = useRef(stepIdx)
  stepIdxRef.current = stepIdx

  const advanceToNext = useCallback(() => {
    const next = stepIdxRef.current + 1
    if (next < steps.length) {
      setStepIdx(next)
    } else {
      setIsPlaying(false)
      setIsCompleted(true)
      setStepProgress(1)
    }
  }, [steps.length])

  // Core step runner: choreography + energetic recap AI voice + smooth auto-advance
  useEffect(() => {
    if (!open || !currentStep) return

    stopAllTimersAndSpeech()

    if (!isPlaying || isCompleted) {
      return
    }

    const thisRunId = runIdRef.current
    const scaledDuration = Math.max(4200, Math.round(currentStep.durationMs / rate))
    const startedAt = performance.now()

    // 1. Schedule room/camera/UI choreography actions
    currentStep.actions.forEach((act) => {
      const delay = Math.round(act.atMs / rate)
      if (delay <= 0) {
        onExecuteActionRef.current(act)
      } else {
        const t = window.setTimeout(() => {
          if (runIdRef.current !== thisRunId) return
          onExecuteActionRef.current(act)
        }, delay)
        actionTimersRef.current.push(t)
      }
    })

    // 2. Smooth visual progress loop
    const tickProgress = (now: number) => {
      if (runIdRef.current !== thisRunId) return
      const pct = Math.min(0.96, (now - startedAt) / scaledDuration)
      setStepProgress(pct)
      if (pct < 0.96) {
        progressRafRef.current = requestAnimationFrame(tickProgress)
      }
    }
    setStepProgress(0.01)
    progressRafRef.current = requestAnimationFrame(tickProgress)

    const finishStep = () => {
      if (runIdRef.current !== thisRunId) return
      setIsSpeaking(false)
      setStepProgress(1)
      if (watchdogTimerRef.current !== null) {
        window.clearTimeout(watchdogTimerRef.current)
        watchdogTimerRef.current = null
      }
      // Snappy recap-video transition pause
      advanceTimerRef.current = window.setTimeout(() => {
        if (runIdRef.current !== thisRunId) return
        advanceToNext()
      }, 580)
    }

    // 3. Speak via energetic & elegant AI Voice (Web Speech API) or silent timed mode
    const canSpeak =
      ttsSupported && !muted && typeof window !== 'undefined' && 'speechSynthesis' in window
    if (canSpeak) {
      speakDelayTimerRef.current = window.setTimeout(() => {
        if (runIdRef.current !== thisRunId) return
        try {
          const utter = new SpeechSynthesisUtterance(currentStep.narration)
          utter.rate = rate
          // Slightly lifted pitch for warm, energetic, elegant recap-video host tone
          utter.pitch = 1.07
          utter.volume = 1.0
          const availVoices = voicesRef.current
          const chosen =
            availVoices.find((v) => v.voiceURI === selectedVoiceURIRef.current) || availVoices[0]
          if (chosen) {
            utter.voice = chosen
            utter.lang = chosen.lang
          } else {
            utter.lang = 'en-US'
          }

          utter.onstart = () => {
            if (runIdRef.current !== thisRunId) return
            setIsSpeaking(true)
          }

          utter.onend = () => {
            if (runIdRef.current !== thisRunId) return
            const elapsed = performance.now() - startedAt
            const minHold = Math.min(scaledDuration * 0.68, 5600)
            const extraWait = Math.max(0, minHold - elapsed)
            if (extraWait > 200) {
              setIsSpeaking(false)
              advanceTimerRef.current = window.setTimeout(() => {
                if (runIdRef.current !== thisRunId) return
                finishStep()
              }, extraWait)
            } else {
              finishStep()
            }
          }

          utter.onerror = (ev) => {
            if (runIdRef.current !== thisRunId) return
            if (ev.error === 'canceled' || ev.error === 'interrupted') return
            setIsSpeaking(false)
            const remaining = Math.max(2000, scaledDuration - (performance.now() - startedAt))
            advanceTimerRef.current = window.setTimeout(() => {
              if (runIdRef.current !== thisRunId) return
              advanceToNext()
            }, remaining)
          }

          window.speechSynthesis.speak(utter)
          setIsSpeaking(true)

          // Safety watchdog in case a browser drops the speech onend callback
          const wordCount = currentStep.narration.split(/\s+/).length
          const maxSpeakMs = Math.max(
            scaledDuration + 5000,
            Math.round(((wordCount / 2.0) * 1000) / rate) + 6000,
          )
          watchdogTimerRef.current = window.setTimeout(() => {
            if (runIdRef.current !== thisRunId) return
            try {
              window.speechSynthesis.cancel()
            } catch {
              // ignore
            }
            finishStep()
          }, maxSpeakMs)
        } catch {
          setIsSpeaking(false)
          advanceTimerRef.current = window.setTimeout(() => {
            if (runIdRef.current !== thisRunId) return
            finishStep()
          }, scaledDuration)
        }
      }, 65)
    } else {
      advanceTimerRef.current = window.setTimeout(() => {
        if (runIdRef.current !== thisRunId) return
        setStepProgress(1)
        advanceToNext()
      }, scaledDuration)
    }

    return () => {
      stopAllTimersAndSpeech()
    }
  }, [
    open,
    currentStep,
    isPlaying,
    isCompleted,
    muted,
    rate,
    ttsSupported,
    voiceSwitchNonce,
    advanceToNext,
    stopAllTimersAndSpeech,
  ])

  // Live UI Spotlight measurement
  useEffect(() => {
    if (!open || !currentStep?.spotlightSelector || isCompleted) {
      setSpotlightRect(null)
      return
    }

    const selector = currentStep.spotlightSelector
    const measure = () => {
      const el = document.querySelector<HTMLElement>(selector)
      if (!el) {
        setSpotlightRect(null)
        return
      }
      const r = el.getBoundingClientRect()
      if (r.width < 8 || r.height < 8) {
        setSpotlightRect(null)
        return
      }
      const pad = 5
      setSpotlightRect({
        top: Math.max(4, r.top - pad),
        left: Math.max(4, r.left - pad),
        width: r.width + pad * 2,
        height: r.height + pad * 2,
        placeBelow: r.top < 120,
      })
    }

    measure()
    const t1 = window.setTimeout(measure, 180)
    const t2 = window.setTimeout(measure, 550)
    const t3 = window.setTimeout(measure, 1100)
    window.addEventListener('resize', measure)
    return () => {
      window.clearTimeout(t1)
      window.clearTimeout(t2)
      window.clearTimeout(t3)
      window.removeEventListener('resize', measure)
    }
  }, [open, currentStep, stepIdx, isCompleted])

  // Spacebar play/pause while demo is open
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' && document.activeElement?.tagName !== 'BUTTON') {
        e.preventDefault()
        if (isCompleted) {
          setStepIdx(0)
          setIsCompleted(false)
          setIsPlaying(true)
          onResumeManualPause()
        } else {
          setIsPlaying((p) => {
            if (!p) onResumeManualPause()
            return !p
          })
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, isCompleted, onResumeManualPause])

  if (!open || !currentStep) return null

  const handleTogglePlay = () => {
    if (isCompleted) {
      setStepIdx(0)
      setIsCompleted(false)
      setIsPlaying(true)
      onResumeManualPause()
      return
    }
    if (!isPlaying) {
      onResumeManualPause()
      setIsPlaying(true)
    } else {
      setIsPlaying(false)
    }
  }

  const handlePrev = () => {
    setIsCompleted(false)
    onResumeManualPause()
    setStepIdx((i) => Math.max(0, i - 1))
    setIsPlaying(true)
  }

  const handleNext = () => {
    setIsCompleted(false)
    onResumeManualPause()
    if (stepIdx + 1 < steps.length) {
      setStepIdx((i) => i + 1)
      setIsPlaying(true)
    } else {
      setIsPlaying(false)
      setIsCompleted(true)
      setStepProgress(1)
    }
  }

  const handleJumpStep = (idx: number) => {
    setIsCompleted(false)
    onResumeManualPause()
    setStepIdx(idx)
    setIsPlaying(true)
  }

  const handleCycleSpeed = () => {
    setSpeedIdx((i) => (i + 1) % SPEED_OPTIONS.length)
  }

  const activeVoice = voices.find((v) => v.voiceURI === selectedVoiceURI)
  const overallProgress = ((stepIdx + (isCompleted ? 1 : stepProgress)) / steps.length) * 100

  return (
    <>
      {/* Non-blocking Glowing Amber UI Spotlight Ring */}
      {spotlightRect && (
        <div
          className="demo-spotlight-ring"
          aria-hidden="true"
          style={{
            top: `${spotlightRect.top}px`,
            left: `${spotlightRect.left}px`,
            width: `${spotlightRect.width}px`,
            height: `${spotlightRect.height}px`,
          }}
        >
          {currentStep.spotlightLabel && (
            <div
              className={`demo-spotlight-tag t-l ${
                spotlightRect.placeBelow ? 'below' : 'above'
              }`}
            >
              {currentStep.spotlightLabel}
            </div>
          )}
        </div>
      )}

      {/* Ultra-Compact Unobtrusive Tour Guide Assistant Mini-Dock */}
      <aside
        className={`demo-dock ${expanded ? 'is-expanded' : 'is-compact'} ${
          isSpeaking ? 'is-speaking' : ''
        }`}
        aria-label="Tour Guide Assistant"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Slim Header Row */}
        <div className="demo-dock-head">
          <div className="demo-dock-brand">
            <span
              className={`demo-eq ${isSpeaking && isPlaying && !muted ? 'active' : ''}`}
              aria-hidden="true"
            >
              <span />
              <span />
              <span />
              <span />
            </span>
            <span className="demo-dock-kicker t-l">
              <Sparkles size={10} strokeWidth={2.3} aria-hidden="true" />
              Guide
            </span>
            <span className="demo-dock-counter t-l">
              {stepIdx + 1}/{steps.length}
            </span>
            {pausedByUser && !isPlaying && !isCompleted && (
              <span className="demo-manual-dot" title="Paused while exploring manually" />
            )}
          </div>

          <div className="demo-dock-head-actions">
            <button
              type="button"
              className="demo-icon-btn"
              aria-label={expanded ? 'Compact view' : 'Show captions & modes'}
              title={expanded ? 'Compact view' : 'Captions & modes'}
              onClick={() => {
                setExpanded((e) => !e)
                setVoiceMenuOpen(false)
              }}
            >
              {expanded ? (
                <ChevronUp size={12} strokeWidth={2.3} aria-hidden="true" />
              ) : (
                <ChevronDown size={12} strokeWidth={2.3} aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              className="demo-icon-btn"
              aria-label="Close Tour Guide Assistant"
              title="Exit (Esc)"
              onClick={() => {
                stopAllTimersAndSpeech()
                onClose()
              }}
            >
              <X size={12} strokeWidth={2.3} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Current Stop Title (Single crisp line in compact mode) */}
        <div className="demo-body">
          <div className="demo-title-row">
            <h2 className="demo-step-title t-d">{currentStep.title}</h2>
          </div>
          {expanded && (
            <p className="demo-step-caption" aria-live="polite">
              {currentStep.narration}
            </p>
          )}
        </div>

        {/* Track Switcher & Clickable Step Segments (only when expanded) */}
        {expanded && (
          <>
            <div className="demo-track-tabs" role="tablist" aria-label="Tour mode">
              {DEMO_TRACKS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={track === t.id}
                  className={`demo-track-btn t-l ${track === t.id ? 'active' : ''}`}
                  title={t.description}
                  onClick={() => {
                    onResumeManualPause()
                    onTrackChange(t.id)
                  }}
                >
                  {t.shortLabel}
                </button>
              ))}
            </div>

            <div className="demo-segments" role="navigation" aria-label="Tour stops">
              {steps.map((s, idx) => {
                const state =
                  idx < stepIdx || isCompleted
                    ? 'done'
                    : idx === stepIdx
                      ? 'active'
                      : 'upcoming'
                return (
                  <button
                    key={s.id}
                    type="button"
                    className={`demo-seg ${state}`}
                    aria-label={`Jump to ${idx + 1}: ${s.title}`}
                    title={`${idx + 1}. ${s.title}`}
                    onClick={() => handleJumpStep(idx)}
                  >
                    <span
                      className="demo-seg-fill"
                      style={{
                        transform:
                          state === 'done'
                            ? 'scaleX(1)'
                            : state === 'active'
                              ? `scaleX(${Math.max(0.06, stepProgress).toFixed(3)})`
                              : 'scaleX(0)',
                      }}
                    />
                  </button>
                )
              })}
            </div>
          </>
        )}

        {/* Slim Overall Progress Hairline (visible in compact mode) */}
        {!expanded && (
          <div className="demo-mini-progress" aria-hidden="true">
            <div
              className="demo-mini-progress-fill"
              style={{ width: `${Math.min(100, Math.max(2, overallProgress)).toFixed(1)}%` }}
            />
          </div>
        )}

        {/* Compact Transport & Voice Row */}
        <div className="demo-controls">
          <div className="demo-transport">
            <button
              type="button"
              className="demo-ctrl-icon"
              aria-label="Previous stop"
              title="Previous"
              disabled={stepIdx === 0 && !isCompleted}
              onClick={handlePrev}
            >
              <SkipBack size={11} strokeWidth={2.2} aria-hidden="true" />
            </button>

            <button
              type="button"
              className="demo-play-btn t-l"
              aria-label={
                isCompleted ? 'Replay tour' : isPlaying ? 'Pause tour' : 'Resume tour'
              }
              onClick={handleTogglePlay}
            >
              {isCompleted ? (
                <>
                  <RotateCcw size={10} strokeWidth={2.4} aria-hidden="true" />
                  <span>Replay</span>
                </>
              ) : isPlaying ? (
                <>
                  <Pause size={10} fill="currentColor" strokeWidth={2} aria-hidden="true" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play size={10} fill="currentColor" strokeWidth={2} aria-hidden="true" />
                  <span>Play</span>
                </>
              )}
            </button>

            <button
              type="button"
              className="demo-ctrl-icon"
              aria-label="Next stop"
              title="Next"
              disabled={isCompleted}
              onClick={handleNext}
            >
              <SkipForward size={11} strokeWidth={2.2} aria-hidden="true" />
            </button>
          </div>

          <div className="demo-voice-tools">
            <button
              type="button"
              className={`demo-ctrl-icon ${muted || !ttsSupported ? 'is-muted' : 'is-voiced'}`}
              aria-label={muted ? 'Unmute voice' : 'Mute voice'}
              title={
                !ttsSupported
                  ? 'Browser voice unavailable'
                  : muted
                    ? 'Unmute voice'
                    : 'Mute voice'
              }
              disabled={!ttsSupported}
              onClick={() => setMuted((m) => !m)}
            >
              {muted || !ttsSupported ? (
                <VolumeX size={12} strokeWidth={2.1} aria-hidden="true" />
              ) : (
                <Volume2 size={12} strokeWidth={2.1} aria-hidden="true" />
              )}
            </button>

            {expanded && (
              <button
                type="button"
                className="demo-speed-btn t-l"
                aria-label={`Speed ${rate}x`}
                title="Change narration speed"
                onClick={handleCycleSpeed}
              >
                {rate}x
              </button>
            )}

            {ttsSupported && voices.length > 1 && (
              <div className="demo-voice-picker-wrap">
                <button
                  type="button"
                  className="demo-voice-btn t-l"
                  aria-expanded={voiceMenuOpen}
                  title={activeVoice ? `Voice: ${activeVoice.name}` : 'Choose voice'}
                  onClick={() => setVoiceMenuOpen((v) => !v)}
                >
                  Voice
                </button>
                {voiceMenuOpen && (
                  <div className="demo-voice-menu" role="listbox" aria-label="Select voice">
                    {voices.slice(0, 8).map((v) => (
                      <button
                        key={v.voiceURI}
                        type="button"
                        role="option"
                        aria-selected={v.voiceURI === selectedVoiceURI}
                        className={`demo-voice-opt ${
                          v.voiceURI === selectedVoiceURI ? 'selected' : ''
                        }`}
                        onClick={() => {
                          setSelectedVoiceURI(v.voiceURI)
                          selectedVoiceURIRef.current = v.voiceURI
                          setVoiceSwitchNonce((n) => n + 1)
                          setVoiceMenuOpen(false)
                        }}
                      >
                        <span>{formatVoiceLabel(v)}</span>
                        <span className="demo-voice-lang">{v.lang}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
  )
}
