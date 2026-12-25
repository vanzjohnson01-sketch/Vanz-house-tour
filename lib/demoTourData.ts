import { FloorLevel, SwitchId } from './tourData'

export type DemoTrackId = 'full' | 'tutorial' | 'house'
export type ExteriorPresetId = 'hero' | 'front' | 'left' | 'right' | 'back'

export type DemoAction =
  | {
      atMs: number
      type: 'node'
      nodeId: number
      walkMode?: '3d' | 'media'
      angleId?: string
      duration?: number
    }
  | {
      atMs: number
      type: 'cutaway'
      level: FloorLevel
      adjustCamera?: boolean
    }
  | {
      atMs: number
      type: 'camera'
      pos: [number, number, number]
      target: [number, number, number]
      fov?: number
      duration?: number
    }
  | {
      atMs: number
      type: 'orbitPreset'
      preset: ExteriorPresetId
    }
  | {
      atMs: number
      type: 'switch'
      id: SwitchId
      value: boolean
    }
  | {
      atMs: number
      type: 'openPin'
      pinId: string | null
    }
  | {
      atMs: number
      type: 'walkDrawer'
      open: boolean
    }
  | {
      atMs: number
      type: 'angle'
      angleId: string
    }

export interface DemoStep {
  id: string
  chapter: 'tutorial' | 'house'
  badge: string
  title: string
  narration: string
  /** Fallback auto-advance duration (ms) when muted or TTS is unavailable */
  durationMs: number
  /** Optional CSS selector to highlight with a glowing amber spotlight ring */
  spotlightSelector?: string
  spotlightLabel?: string
  actions: DemoAction[]
}

export interface DemoTrackDef {
  id: DemoTrackId
  label: string
  shortLabel: string
  description: string
}

export const DEMO_TRACKS: DemoTrackDef[] = [
  {
    id: 'full',
    label: 'Full Recap',
    shortLabel: 'Full',
    description: 'Quick controls guide followed by the full house highlight reel',
  },
  {
    id: 'tutorial',
    label: 'Controls Guide',
    shortLabel: 'Guide',
    description: 'Learn how to orbit, slice floors, flip lights, and view real photos',
  },
  {
    id: 'house',
    label: 'House Recap Tour',
    shortLabel: 'Tour',
    description: 'Hands-free recap walkthrough of all 8 spaces in Expedito House',
  },
]

export const ALL_DEMO_STEPS: DemoStep[] = [
  // =========================================================================
  // PART 1: QUICK INTERACTIVE APP GUIDE
  // =========================================================================
  {
    id: 'tut-welcome',
    chapter: 'tutorial',
    badge: 'Guide · 1/5',
    title: 'Welcome & View Modes',
    narration:
      'Welcome to Expedito House — a stunning three-level tropical sanctuary in Catalunan Grande, Davao City! Ready for the highlight reel? Use the top bar anytime to jump between the Satellite Map, 3D Dollhouse, Walk Mode, and Floor Plan.',
    durationMs: 10500,
    spotlightSelector: '.tour-tabs',
    spotlightLabel: 'View Modes',
    actions: [
      { atMs: 0, type: 'openPin', pinId: null },
      { atMs: 0, type: 'walkDrawer', open: false },
      { atMs: 0, type: 'switch', id: 'curtains', value: true },
      { atMs: 0, type: 'switch', id: 'lights', value: true },
      { atMs: 0, type: 'switch', id: 'porch', value: true },
      { atMs: 0, type: 'switch', id: 'lamp', value: true },
      { atMs: 0, type: 'node', nodeId: 1, walkMode: '3d', duration: 1.05 },
      { atMs: 100, type: 'cutaway', level: 'all', adjustCamera: true },
      { atMs: 3200, type: 'orbitPreset', preset: 'front' },
      { atMs: 6200, type: 'orbitPreset', preset: 'hero' },
    ],
  },
  {
    id: 'tut-cutaway',
    chapter: 'tutorial',
    badge: 'Guide · 2/5',
    title: '3-Level Floor Slicing',
    narration:
      'Watch the architecture come alive! Tap the floor slicer to lift the roof right off, peek into the second-floor loft, or glide down to the ground floor — and drag anywhere to orbit 360 degrees.',
    durationMs: 10000,
    spotlightSelector: '.tour-cutaway-bar',
    spotlightLabel: 'Floor Slicer',
    actions: [
      { atMs: 0, type: 'node', nodeId: 1, walkMode: '3d', duration: 0.75 },
      { atMs: 200, type: 'cutaway', level: 'cutaway', adjustCamera: true },
      { atMs: 3200, type: 'cutaway', level: 'upper', adjustCamera: true },
      { atMs: 6400, type: 'cutaway', level: 'ground', adjustCamera: true },
    ],
  },
  {
    id: 'tut-switches',
    chapter: 'tutorial',
    badge: 'Guide · 3/5',
    title: 'Twilight, Lights & Gate',
    narration:
      'Set the mood in real time! Shift from golden twilight to crisp studio daylight, toggle the interior lights, and watch the wood-slat driveway gate swing open on cue.',
    durationMs: 10000,
    spotlightSelector: '.tour-switches',
    spotlightLabel: 'Live Switches',
    actions: [
      { atMs: 0, type: 'node', nodeId: 1, walkMode: '3d', duration: 0.85 },
      { atMs: 120, type: 'cutaway', level: 'cutaway', adjustCamera: true },
      { atMs: 1300, type: 'switch', id: 'curtains', value: false },
      { atMs: 3600, type: 'switch', id: 'curtains', value: true },
      { atMs: 5000, type: 'switch', id: 'lights', value: false },
      { atMs: 6300, type: 'switch', id: 'lights', value: true },
      { atMs: 7000, type: 'switch', id: 'door', value: false },
      { atMs: 8600, type: 'switch', id: 'door', value: true },
    ],
  },
  {
    id: 'tut-plan',
    chapter: 'tutorial',
    badge: 'Guide · 4/5',
    title: 'Blueprint & Room Pins',
    narration:
      'Want the bird’s-eye overview? Tap Plan for a crisp top-down blueprint of the sloping lot. From here, click any glowing amber pin to fly straight inside.',
    durationMs: 9200,
    spotlightSelector: '.tour-tabs',
    spotlightLabel: 'Top-Down Plan',
    actions: [
      { atMs: 0, type: 'node', nodeId: 0, walkMode: '3d', duration: 1.05 },
      { atMs: 220, type: 'cutaway', level: 'ground', adjustCamera: true },
      { atMs: 4600, type: 'cutaway', level: 'upper', adjustCamera: true },
    ],
  },
  {
    id: 'tut-media-controls',
    chapter: 'tutorial',
    badge: 'Guide · 5/5',
    title: '3D Walk & Real Photos',
    narration:
      'Now for the best part! Inside any room, tap Controls to flip seamlessly between the live 3D interior, real photography, and HD walkthrough clips — or tap the Eye icon for a pure cinema view.',
    durationMs: 10500,
    spotlightSelector: '.tour-controls-toggle',
    spotlightLabel: 'Photos & Videos',
    actions: [
      { atMs: 0, type: 'node', nodeId: 2, walkMode: '3d', duration: 1.0 },
      { atMs: 2800, type: 'walkDrawer', open: true },
      { atMs: 5400, type: 'walkDrawer', open: false },
      { atMs: 5700, type: 'node', nodeId: 2, walkMode: 'media', angleId: 'facade' },
      { atMs: 8200, type: 'angle', angleId: 'street' },
    ],
  },

  // =========================================================================
  // PART 2: RECAP-VIDEO HOUSE WALKTHROUGH
  // =========================================================================
  {
    id: 'house-exterior',
    chapter: 'house',
    badge: 'Stop 1/8 · Streetfront',
    title: 'Exterior & Facade',
    narration:
      'Let’s tour the house! Starting curb-side, Expedito House makes a bold first impression — dark wood-slat fencing, a cantilevered second-floor gallery, and an elevated canopy terrace catching the Davao breeze.',
    durationMs: 10200,
    spotlightSelector: '.tour-chips-shell',
    spotlightLabel: 'Room Bar',
    actions: [
      { atMs: 0, type: 'walkDrawer', open: false },
      { atMs: 0, type: 'switch', id: 'curtains', value: true },
      { atMs: 0, type: 'switch', id: 'lights', value: true },
      { atMs: 0, type: 'switch', id: 'porch', value: true },
      { atMs: 0, type: 'switch', id: 'door', value: true },
      { atMs: 0, type: 'node', nodeId: 2, walkMode: '3d', duration: 1.05 },
      { atMs: 2400, type: 'openPin', pinId: 'e-gate' },
      { atMs: 5000, type: 'openPin', pinId: null },
      { atMs: 5200, type: 'node', nodeId: 2, walkMode: 'media', angleId: 'facade' },
    ],
  },
  {
    id: 'house-porch',
    chapter: 'house',
    badge: 'Stop 2/8 · Ground Floor',
    title: 'Covered Porch & Lanai',
    narration:
      'Step inside the gate onto the sweeping covered porch! Warm wood ceilings, twin fans, a breezy outdoor dining nook, and a tucked-away dirty kitchen make this the ultimate tropical welcome.',
    durationMs: 10000,
    actions: [
      { atMs: 0, type: 'openPin', pinId: null },
      { atMs: 0, type: 'node', nodeId: 3, walkMode: '3d', duration: 1.05 },
      { atMs: 3600, type: 'node', nodeId: 3, walkMode: 'media', angleId: 'lanai' },
      { atMs: 7000, type: 'angle', angleId: 'dining' },
    ],
  },
  {
    id: 'house-foyer',
    chapter: 'house',
    badge: 'Stop 3/8 · Ground Floor',
    title: 'Foyer & Home Altar',
    narration:
      'Through the main door lies the serene altar foyer — vertical timber slats, a sculptural wire pendant, and a graceful curved archway right beside the clever under-stair powder room.',
    durationMs: 10000,
    actions: [
      { atMs: 0, type: 'openPin', pinId: null },
      { atMs: 0, type: 'node', nodeId: 4, walkMode: '3d', duration: 1.05 },
      { atMs: 3600, type: 'node', nodeId: 4, walkMode: 'media', angleId: 'altar' },
      { atMs: 7000, type: 'angle', angleId: 'powder' },
    ],
  },
  {
    id: 'house-living',
    chapter: 'house',
    badge: 'Stop 4/8 · Ground Floor',
    title: 'Main Living Room',
    narration:
      'Now welcome to the heart of the home! Look up at that recessed wood cove ceiling and three-ring chandelier, paired with an intricate carved wood frieze and a veined marble media wall.',
    durationMs: 10200,
    actions: [
      { atMs: 0, type: 'openPin', pinId: null },
      { atMs: 0, type: 'node', nodeId: 5, walkMode: '3d', duration: 1.05 },
      { atMs: 2200, type: 'openPin', pinId: 'l-cove' },
      { atMs: 4600, type: 'openPin', pinId: null },
      { atMs: 4800, type: 'node', nodeId: 5, walkMode: 'media', angleId: 'lounge' },
      { atMs: 7600, type: 'angle', angleId: 'tv' },
    ],
  },
  {
    id: 'house-kitchen',
    chapter: 'house',
    badge: 'Stop 5/8 · Ground Floor',
    title: 'Kitchen, Dining & Stairs',
    narration:
      'Flowing right into dining and entertaining — a solid six-seat timber table, fluted granite breakfast bar, rich mahogany cabinetry, and the grand U-turn staircase sweeping up to level two.',
    durationMs: 10000,
    actions: [
      { atMs: 0, type: 'openPin', pinId: null },
      { atMs: 0, type: 'node', nodeId: 6, walkMode: '3d', duration: 1.05 },
      { atMs: 3600, type: 'node', nodeId: 6, walkMode: 'media', angleId: 'dining' },
      { atMs: 6800, type: 'angle', angleId: 'stairs' },
    ],
  },
  {
    id: 'house-master',
    chapter: 'house',
    badge: 'Stop 6/8 · Ground & Lower',
    title: 'Master Suite & Closet',
    narration:
      'Tucked along the west wing is the tranquil master suite — a sculpted slatted headboard, 3D-tiled rain shower, and private mahogany stairs descending straight into a hidden lower-level oak walk-in closet!',
    durationMs: 10600,
    actions: [
      { atMs: 0, type: 'openPin', pinId: null },
      { atMs: 0, type: 'node', nodeId: 7, walkMode: '3d', duration: 1.05 },
      { atMs: 3800, type: 'node', nodeId: 7, walkMode: 'media', angleId: 'bed' },
      { atMs: 7200, type: 'angle', angleId: 'closet' },
    ],
  },
  {
    id: 'house-loft',
    chapter: 'house',
    badge: 'Stop 7/8 · Second Floor',
    title: '2F Loft Studio',
    narration:
      'Upstairs awaits Andrew’s signature loft studio! Slate-blue walls, a glowing cool-blue LED cove ceiling, an elevated loft bed above a sleek workstation, and a sunlit panoramic gallery hall.',
    durationMs: 10600,
    actions: [
      { atMs: 0, type: 'openPin', pinId: null },
      { atMs: 0, type: 'node', nodeId: 8, walkMode: '3d', duration: 1.1 },
      { atMs: 3800, type: 'node', nodeId: 8, walkMode: 'media', angleId: 'loft-main' },
      { atMs: 7200, type: 'angle', angleId: 'gallery' },
    ],
  },
  {
    id: 'house-balcony',
    chapter: 'house',
    badge: 'Stop 8/8 · Split-Level 2F',
    title: '2F Canopy Balcony',
    narration:
      'And for our grand finale — five steps up to the split-level canopy terrace! Wrapped in warm timber railings under a translucent skylight roof, looking straight out into the treetops.',
    durationMs: 10000,
    actions: [
      { atMs: 0, type: 'openPin', pinId: null },
      { atMs: 0, type: 'node', nodeId: 9, walkMode: '3d', duration: 1.1 },
      { atMs: 3800, type: 'node', nodeId: 9, walkMode: 'media', angleId: 'lounge' },
      { atMs: 7000, type: 'angle', angleId: 'deck' },
    ],
  },
  {
    id: 'demo-finale',
    chapter: 'house',
    badge: 'Recap Complete',
    title: 'Explore at Your Pace',
    narration:
      'And that’s a wrap on Expedito House! Check Tour Guide at the top right for your visited spaces, or click any glowing pin to explore at your own pace. Enjoy the tour!',
    durationMs: 9200,
    spotlightSelector: '.tour-guide-btn',
    spotlightLabel: 'Tour Guide',
    actions: [
      { atMs: 0, type: 'openPin', pinId: null },
      { atMs: 0, type: 'walkDrawer', open: false },
      { atMs: 0, type: 'node', nodeId: 1, walkMode: '3d', duration: 1.2 },
      { atMs: 150, type: 'cutaway', level: 'cutaway', adjustCamera: true },
    ],
  },
]

export function getStepsForTrack(track: DemoTrackId): DemoStep[] {
  if (track === 'tutorial') {
    return ALL_DEMO_STEPS.filter((s) => s.chapter === 'tutorial')
  }
  if (track === 'house') {
    return ALL_DEMO_STEPS.filter((s) => s.chapter === 'house')
  }
  return ALL_DEMO_STEPS
}
