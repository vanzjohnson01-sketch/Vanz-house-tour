export type SwitchId = 'lights' | 'lamp' | 'porch' | 'curtains' | 'door'

export interface SwitchDef {
  id: SwitchId
  label: string
}

export interface RoomAngle {
  id: string
  label: string
  src: string
}

export interface RoomClip {
  id: string
  label: string
  src: string
}

export interface CameraPose {
  pos: [number, number, number]
  target: [number, number, number]
  fov?: number
}

export type FloorLevel = 'all' | 'cutaway' | 'upper' | 'ground' | 'lower'

export interface TourNode {
  id: number
  name: string
  shortName: string
  levelLabel: string
  heading: string
  text: string
  switches: SwitchId[]
  isModel: boolean
  defaultCutaway: FloorLevel
  camera3d: CameraPose
  planCoords: { x: number; y: number; heading: number }
  angles: RoomAngle[]
  clips: RoomClip[]
}

export interface TourPin {
  id: string
  node: number
  type: 'room' | 'dot'
  /** 3D world position for projecting pins accurately in Three.js 3D & Plan views */
  worldPos: [number, number, number]
  /** 2D fractional position (0..1) when viewing the Real Photo mode */
  photoPos: [number, number]
  title: string
  text?: string
  tag?: string
  target?: number
  angle?: string
  jumpNode?: number
  jumpAngle?: string
}

export const SWITCH_DEFS: SwitchDef[] = [
  { id: 'lights', label: 'Ceiling lights' },
  { id: 'lamp', label: 'Living lamp' },
  { id: 'porch', label: 'Porch lights' },
  { id: 'curtains', label: 'Sun shading' },
  { id: 'door', label: 'Front gate' },
]

export const TOUR_NODES: TourNode[] = [
  {
    id: 0,
    name: 'Floor Plan',
    shortName: 'Plan',
    levelLabel: '3-Level Architectural Plan',
    heading: 'The plan',
    text: 'Three levels on a sloping Davao lot: lower walk-in closet, full ground floor, and 2F loft studio with split-level skylight balcony.',
    switches: [],
    isModel: true,
    defaultCutaway: 'ground',
    camera3d: { pos: [0, 26, 0.01], target: [0, 0.5, 0], fov: 40 },
    planCoords: { x: 0.5, y: 0.5, heading: 0 },
    angles: [{ id: 'plan', label: 'Floor plan', src: '/andrew/plan.jpg' }],
    clips: [],
  },
  {
    id: 1,
    name: '3D Dollhouse',
    shortName: '3D View',
    levelLabel: 'Interactive 3D Model',
    heading: 'Expedito House',
    text: 'Catalunan Grande, Davao City. Orbit in 3D, slice by floor, flip live lights & gate, or click any room to step inside.',
    switches: ['lights', 'lamp', 'porch', 'curtains', 'door'],
    isModel: true,
    defaultCutaway: 'cutaway',
    camera3d: { pos: [14.8, 12.6, 17.4], target: [-0.2, 1.6, 0.4], fov: 42 },
    planCoords: { x: 0.5, y: 0.5, heading: 0 },
    angles: [{ id: 'model', label: '3D Dollhouse', src: '/andrew/model-base.jpg' }],
    clips: [],
  },
  {
    id: 2,
    name: 'Exterior',
    shortName: 'Exterior',
    levelLabel: 'Streetfront · Catalunan Grande',
    heading: 'Exterior',
    text: 'Modern two-story tropical facade with dark wood-slat perimeter fence, double driveway gate, cantilevered blue-grey 2F gallery, and polycarbonate canopy balcony.',
    switches: ['lights', 'porch', 'door'],
    isModel: false,
    defaultCutaway: 'all',
    camera3d: { pos: [3.2, 2.6, 12.6], target: [0.0, 2.5, 1.5], fov: 46 },
    planCoords: { x: 0.68, y: 0.90, heading: -12 },
    angles: [
      { id: 'facade', label: 'Main facade', src: '/andrew/tour/web/exterior-main.jpg' },
      { id: 'canopy', label: 'Tree canopy', src: '/andrew/tour/web/exterior-trees.jpg' },
      { id: 'street', label: 'Street view', src: '/andrew/tour/web/exterior-wide.jpg' },
      { id: 'carport', label: 'Carport entry', src: '/andrew/tour/web/carport-entry.jpg' },
    ],
    clips: [
      { id: 'ext-front', label: 'Front pan', src: '/andrew/tour/clips/clip-exterior-front.mp4' },
      { id: 'ext-carport', label: 'Gate to porch', src: '/andrew/tour/clips/clip-carport-entry.mp4' },
      { id: 'ext-corner', label: '3/4 Corner', src: '/andrew/tour/clips/clip-exterior-corner.mp4' },
      { id: 'ext-rear', label: 'Rear slope', src: '/andrew/tour/clips/clip-exterior-rear.mp4' },
      { id: 'ext-side', label: 'Side wall', src: '/andrew/tour/clips/clip-exterior-side.mp4' },
    ],
  },
  {
    id: 3,
    name: 'Covered Porch',
    shortName: 'Porch',
    levelLabel: 'Ground Floor · Front Lanai & Dirty Kitchen',
    heading: 'Covered porch',
    text: 'Full-width wood-ceiling lanai with twin ceiling fans, outdoor dining nook, 4-panel glass sliders, and a covered West-side dirty kitchen ending in an outdoor service CR.',
    switches: ['lights', 'porch', 'curtains', 'door'],
    isModel: false,
    defaultCutaway: 'all',
    camera3d: { pos: [1.8, 1.65, 3.6], target: [-3.8, 1.4, 3.3], fov: 56 },
    planCoords: { x: 0.36, y: 0.77, heading: -85 },
    angles: [
      { id: 'lanai', label: 'Main lanai', src: '/andrew/tour/web/porch-main.jpg' },
      { id: 'dining', label: 'Outdoor dining', src: '/andrew/tour/web/porch-dining.jpg' },
      { id: 'carport', label: 'Arched entry', src: '/andrew/tour/web/carport-entry.jpg' },
      { id: 'dirty', label: 'Dirty kitchen', src: '/andrew/tour/web/dirty-kitchen.jpg' },
      { id: 'alley', label: 'Service alley', src: '/andrew/tour/web/dirty-kitchen-view.jpg' },
      { id: 'service-cr', label: 'Outdoor CR', src: '/andrew/tour/web/service-cr.jpg' },
    ],
    clips: [
      { id: 'porch-walk', label: 'Porch walk', src: '/andrew/tour/clips/clip-porch.mp4' },
      { id: 'dirty-walk', label: 'Dirty kitchen', src: '/andrew/tour/clips/clip-dirty-kitchen.mp4' },
      { id: 'service-cr-walk', label: 'Outdoor CR', src: '/andrew/tour/clips/clip-service-cr.mp4' },
    ],
  },
  {
    id: 4,
    name: 'Foyer & Altar',
    shortName: 'Foyer',
    levelLabel: 'Ground Floor · Entry & Powder Room',
    heading: 'Foyer & altar',
    text: 'Wood-slat entry foyer crowned by a geometric wire pendant and wooden crucifix altar, opening through a curved wooden archway beside the under-stair powder room.',
    switches: ['lights'],
    isModel: false,
    defaultCutaway: 'ground',
    camera3d: { pos: [2.5, 1.62, 1.85], target: [2.4, 1.45, -0.3], fov: 58 },
    planCoords: { x: 0.65, y: 0.64, heading: 0 },
    angles: [
      { id: 'altar', label: 'Home altar', src: '/andrew/tour/web/foyer-altar.jpg' },
      { id: 'door', label: 'Front door', src: '/andrew/tour/web/foyer-door.jpg' },
      { id: 'powder', label: 'Powder room', src: '/andrew/tour/web/powder-room-full.jpg' },
      { id: 'powder-alt', label: 'Vanity mirror', src: '/andrew/tour/web/powder-room.jpg' },
    ],
    clips: [
      { id: 'foyer-walk', label: 'Foyer & powder room', src: '/andrew/tour/clips/clip-foyer-altar.mp4' },
    ],
  },
  {
    id: 5,
    name: 'Living Room',
    shortName: 'Living',
    levelLabel: 'Ground Floor · Main Lounge',
    heading: 'Living room',
    text: 'Recessed wood-plank cove ceiling with a 3-ring LED chandelier, 4-panel glass sliders, carved wood frieze over patterned stone tiles, and marble TV console wall.',
    switches: ['lights', 'lamp'],
    isModel: false,
    defaultCutaway: 'ground',
    camera3d: { pos: [1.1, 1.62, 0.7], target: [-3.9, 1.35, 0.5], fov: 58 },
    planCoords: { x: 0.48, y: 0.60, heading: -90 },
    angles: [
      { id: 'lounge', label: 'Main lounge', src: '/andrew/tour/web/living-lounge.jpg' },
      { id: 'tv', label: 'TV & console', src: '/andrew/tour/web/living-tv.jpg' },
      { id: 'entry', label: 'Entry view', src: '/andrew/tour/web/living-entry.jpg' },
    ],
    clips: [
      { id: 'living-walk', label: 'Living walkthrough', src: '/andrew/tour/clips/clip-living.mp4' },
    ],
  },
  {
    id: 6,
    name: 'Kitchen & Dining',
    shortName: 'Kitchen',
    levelLabel: 'Ground Floor · Dining, Bar & Grand Stairs',
    heading: 'Kitchen & dining',
    text: 'Six-seat solid wood dining table under twin white pendants, fluted granite breakfast bar, mahogany L-shaped cabinetry, and the grand U-turn staircase to the 2nd floor.',
    switches: ['lights'],
    isModel: false,
    defaultCutaway: 'ground',
    camera3d: { pos: [-0.8, 1.68, -1.2], target: [2.4, 1.35, -4.1], fov: 56 },
    planCoords: { x: 0.58, y: 0.36, heading: 25 },
    angles: [
      { id: 'dining', label: 'Dining & bar', src: '/andrew/tour/web/kitchen-dining.jpg' },
      { id: 'hd', label: 'Kitchen & stairs HD', src: '/andrew/tour/web/kitchen-stairs-hd.jpg' },
      { id: 'bar', label: 'Cabinetry & bar', src: '/andrew/tour/web/kitchen-bar.jpg' },
      { id: 'stairs', label: 'Grand staircase', src: '/andrew/tour/web/grand-staircase.jpg' },
    ],
    clips: [
      { id: 'kitchen-hd', label: 'Kitchen & dining HD', src: '/andrew/tour/clips/clip-kitchen-dining.mp4' },
      { id: 'stairs-2f', label: 'Climb stairs to 2F', src: '/andrew/tour/clips/clip-stairs-to-2f.mp4' },
    ],
  },
  {
    id: 7,
    name: 'Master Suite',
    shortName: 'Master',
    levelLabel: 'Ground Floor & Lower Level Walk-in Closet',
    heading: 'Master suite',
    text: 'Warm wood-ceiling sanctuary with a wavy slatted headboard, 3D-tiled rain shower, and private dark mahogany stairs descending into the lower-level oak walk-in closet.',
    switches: ['lights'],
    isModel: false,
    defaultCutaway: 'ground',
    camera3d: { pos: [-2.8, 1.62, -1.45], target: [-2.4, 1.25, -4.4], fov: 58 },
    planCoords: { x: 0.31, y: 0.37, heading: 0 },
    angles: [
      { id: 'bed', label: 'Master bed', src: '/andrew/tour/web/master-bed.jpg' },
      { id: 'shower', label: '3D rain shower', src: '/andrew/tour/web/master-shower.jpg' },
      { id: 'bath', label: 'En-suite bath', src: '/andrew/tour/web/master-bath.jpg' },
      { id: 'stairs', label: 'Closet stairs', src: '/andrew/tour/web/closet-stairs.jpg' },
      { id: 'closet', label: 'Lower walk-in closet', src: '/andrew/tour/web/walkin-closet.jpg' },
    ],
    clips: [
      { id: 'master-walk', label: 'Bedroom & bath', src: '/andrew/tour/clips/clip-master.mp4' },
      { id: 'closet-walk', label: 'Down to closet', src: '/andrew/tour/clips/clip-closet.mp4' },
    ],
  },
  {
    id: 8,
    name: '2F Loft Studio',
    shortName: '2F Loft',
    levelLabel: 'Second Floor · Gallery, Loft Bed & 2F Bath',
    heading: '2F loft studio',
    text: 'Reached via the sunlit panoramic 2F gallery hall: Andrew’s slate-blue & charcoal bedroom with blue cove ceiling, elevated loft bed over a workstation, private loft stairs, balcony-view window, and 2F en-suite rain shower.',
    switches: ['lights'],
    isModel: false,
    defaultCutaway: 'upper',
    camera3d: { pos: [1.5, 4.65, 0.0], target: [1.5, 4.45, -4.2], fov: 58 },
    planCoords: { x: 0.56, y: 0.44, heading: 0 },
    angles: [
      { id: 'loft-main', label: 'Loft bed & desk', src: '/andrew/tour/web/loft-bed-main.jpg' },
      { id: 'loft-tv', label: 'Charcoal TV wall', src: '/andrew/tour/web/loft-tv-wall.jpg' },
      { id: 'loft-win', label: 'Balcony window', src: '/andrew/tour/web/loft-window-balcony.jpg' },
      { id: 'gallery', label: '2F Gallery windows', src: '/andrew/tour/web/gallery-windows.jpg' },
      { id: 'gal-steps', label: 'Steps to balcony', src: '/andrew/tour/web/gallery-balcony-steps.jpg' },
      { id: 'bath2f', label: '2F En-suite bath', src: '/andrew/tour/web/bath-2f-vanity.jpg' },
      { id: 'shower2f', label: '2F Rain shower', src: '/andrew/tour/web/bath-2f-shower.jpg' },
    ],
    clips: [
      { id: 'loft-walk', label: 'Loft studio HD', src: '/andrew/tour/clips/clip-loft-bedroom.mp4' },
      { id: 'gallery-walk', label: '2F Gallery hall HD', src: '/andrew/tour/clips/clip-gallery-hall.mp4' },
      { id: 'bath2f-walk', label: '2F Bathroom', src: '/andrew/tour/clips/clip-2f-bath.mp4' },
    ],
  },
  {
    id: 9,
    name: '2F Balcony',
    shortName: '2F Balcony',
    levelLabel: 'Split-Level 2F · Polycarbonate Canopy Terrace',
    heading: '2F balcony',
    text: 'Split-level covered terrace five steps above the 2F gallery, wrapped in warm timber railings under a translucent polycarbonate skylight roof beside the Davao tree canopy.',
    switches: ['lights', 'curtains'],
    isModel: false,
    defaultCutaway: 'all',
    camera3d: { pos: [-2.4, 5.25, 2.2], target: [-3.5, 4.95, -3.5], fov: 56 },
    planCoords: { x: 0.28, y: 0.48, heading: 0 },
    angles: [
      { id: 'lounge', label: 'Terrace lounge', src: '/andrew/tour/web/balcony-2f-lounge.jpg' },
      { id: 'deck', label: 'Canopy deck', src: '/andrew/tour/web/balcony-2f-deck.jpg' },
      { id: 'left', label: 'Treetop view', src: '/andrew/tour/web/balcony-left.jpg' },
      { id: 'right', label: 'Corner seating', src: '/andrew/tour/web/balcony-right.jpg' },
      { id: 'gallery', label: 'Gallery hall', src: '/andrew/tour/web/gallery-hall.jpg' },
    ],
    clips: [
      { id: 'balcony-walk', label: 'Full 2F terrace tour', src: '/andrew/tour/clips/clip-balcony-2f.mp4' },
    ],
  },
]

export const TOUR_PINS: TourPin[] = [
  // Plan (Node 0) & 3D Dollhouse (Node 1) interactive 3D room tags
  { id: 'm-ext', node: 1, type: 'room', worldPos: [3.8, 1.3, 5.2], photoPos: [0.68, 0.80], title: 'Exterior & Gate', target: 2 },
  { id: 'm-por', node: 1, type: 'room', worldPos: [-2.2, 1.2, 3.6], photoPos: [0.38, 0.74], title: 'Covered Porch', target: 3 },
  { id: 'm-foy', node: 1, type: 'room', worldPos: [2.6, 1.3, 0.9], photoPos: [0.64, 0.62], title: 'Foyer & Altar', target: 4 },
  { id: 'm-liv', node: 1, type: 'room', worldPos: [-1.4, 1.3, 0.6], photoPos: [0.47, 0.59], title: 'Living Room', target: 5 },
  { id: 'm-kit', node: 1, type: 'room', worldPos: [1.6, 1.3, -3.2], photoPos: [0.58, 0.42], title: 'Kitchen & Dining', target: 6 },
  { id: 'm-mas', node: 1, type: 'room', worldPos: [-2.8, 1.3, -3.3], photoPos: [0.33, 0.44], title: 'Master Suite', target: 7 },
  { id: 'm-lof', node: 1, type: 'room', worldPos: [1.6, 4.6, -2.5], photoPos: [0.58, 0.26], title: '2F Loft Studio', target: 8 },
  { id: 'm-bal', node: 1, type: 'room', worldPos: [-3.4, 4.9, -1.0], photoPos: [0.34, 0.24], title: '2F Balcony', target: 9 },

  // Plan (Node 0) room tags (mirrors Node 1 for top-down orthographic plan)
  { id: 'p-ext', node: 0, type: 'room', worldPos: [3.8, 1.5, 5.2], photoPos: [0.68, 0.88], title: 'Exterior', target: 2 },
  { id: 'p-por', node: 0, type: 'room', worldPos: [-2.4, 1.5, 3.6], photoPos: [0.35, 0.78], title: 'Covered Porch', target: 3 },
  { id: 'p-foy', node: 0, type: 'room', worldPos: [2.6, 1.5, 0.8], photoPos: [0.66, 0.64], title: 'Foyer & Altar', target: 4 },
  { id: 'p-liv', node: 0, type: 'room', worldPos: [-1.4, 1.5, 0.6], photoPos: [0.46, 0.60], title: 'Living Room', target: 5 },
  { id: 'p-kit', node: 0, type: 'room', worldPos: [1.5, 1.5, -3.2], photoPos: [0.58, 0.36], title: 'Kitchen & Dining', target: 6 },
  { id: 'p-mas', node: 0, type: 'room', worldPos: [-2.8, 1.5, -3.3], photoPos: [0.31, 0.37], title: 'Master Suite', target: 7 },
  { id: 'p-lof', node: 0, type: 'room', worldPos: [1.6, 4.8, -2.5], photoPos: [0.58, 0.25], title: '2F Loft Studio', target: 8 },
  { id: 'p-bal', node: 0, type: 'room', worldPos: [-3.4, 5.0, -1.0], photoPos: [0.30, 0.26], title: '2F Balcony', target: 9 },

  // Node 2: Exterior
  { id: 'e-go-por', node: 2, type: 'room', worldPos: [3.5, 1.4, 4.7], photoPos: [0.71, 0.62], title: 'Enter Porch', target: 3 },
  { id: 'e-gate', node: 2, type: 'dot', worldPos: [3.8, 1.2, 4.8], photoPos: [0.72, 0.72], title: 'Wood-slat driveway gate', text: 'Double-leaf black steel & horizontal dark wood-slat gate fronting the grooved concrete ramp. Toggle with the Front gate switch.', tag: 'Entrance' },
  { id: 'e-gal', node: 2, type: 'dot', worldPos: [2.2, 4.3, 2.5], photoPos: [0.60, 0.29], title: '2F Panoramic gallery', text: 'Cantilevered blue-grey upper volume lined with black-framed awning windows and warm timber fascia.', tag: '2nd Floor', jumpNode: 8, jumpAngle: 'gallery' },
  { id: 'e-bal', node: 2, type: 'dot', worldPos: [-3.2, 4.7, 2.4], photoPos: [0.41, 0.24], title: 'Elevated canopy balcony', text: 'Split-level timber-railing terrace sheltered by corrugated translucent polycarbonate panels.', tag: 'Terrace', jumpNode: 9, jumpAngle: 'lounge' },

  // Node 3: Covered Porch
  { id: 'po-go-foy', node: 3, type: 'room', worldPos: [2.4, 1.5, 2.2], photoPos: [0.62, 0.56], title: 'Main Front Door', target: 4 },
  { id: 'po-go-liv', node: 3, type: 'room', worldPos: [-1.0, 1.4, 2.2], photoPos: [0.54, 0.64], title: 'Living Room', target: 5 },
  { id: 'po-fans', node: 3, type: 'dot', worldPos: [-1.8, 2.7, 3.5], photoPos: [0.50, 0.22], title: 'Wood ceiling & twin fans', text: 'Continuous warm wood-plank lanai ceiling spanning the entire street frontage with two wooden-blade ceiling fans.', tag: 'Lanai' },
  { id: 'po-dirty', node: 3, type: 'dot', worldPos: [-5.6, 1.3, 0.0], photoPos: [0.40, 0.58], title: 'Side dirty kitchen & CR', text: 'Covered West service corridor with tiled counter, stainless sink, water station, and an outdoor service CR at the far end.', tag: 'Utility', angle: 'dirty' },
  { id: 'po-dine', node: 3, type: 'dot', worldPos: [-4.2, 1.0, 3.6], photoPos: [0.45, 0.46], title: 'SW Outdoor dining nook', text: 'Shaded corner wood table and matching benches enclosed by ventilated dark-wood slats.', tag: 'Outdoor dining', angle: 'dining' },

  // Node 4: Foyer & Altar
  { id: 'f-go-liv', node: 4, type: 'room', worldPos: [1.6, 1.4, -0.3], photoPos: [0.42, 0.54], title: 'Living Room', target: 5 },
  { id: 'f-go-kit', node: 4, type: 'room', worldPos: [1.6, 1.4, -1.5], photoPos: [0.64, 0.58], title: 'Kitchen & Dining', target: 6 },
  { id: 'f-altar', node: 4, type: 'dot', worldPos: [2.6, 1.55, -0.4], photoPos: [0.55, 0.46], title: 'Home altar & crucifix', text: 'Vertical light-wood slat feature wall holding the wooden crucifix, white floating altar shelf, and geometric wire pendant.', tag: 'Foyer', angle: 'altar' },
  { id: 'f-powder', node: 4, type: 'dot', worldPos: [4.6, 1.3, 0.8], photoPos: [0.63, 0.68], title: 'Under-stair powder room', text: 'Compact guest half-bath cleverly tucked under the grand staircase slope with LED vanity mirror and storage closet.', tag: 'Half bath', angle: 'powder' },

  // Node 5: Living Room
  { id: 'l-go-kit', node: 5, type: 'room', worldPos: [0.6, 1.4, -1.2], photoPos: [0.39, 0.50], title: 'Kitchen & Dining', target: 6 },
  { id: 'l-go-mas', node: 5, type: 'room', worldPos: [-2.8, 1.4, -1.2], photoPos: [0.62, 0.48], title: 'Master Suite', target: 7 },
  { id: 'l-cove', node: 5, type: 'dot', worldPos: [-1.5, 2.75, 0.5], photoPos: [0.54, 0.28], title: '3-ring chandelier & cove', text: 'Recessed wood-plank tray ceiling ringed with warm perimeter LED strips and a sculptural 3-ring light.', tag: 'Lighting' },
  { id: 'l-frieze', node: 5, type: 'dot', worldPos: [-4.4, 2.2, 0.5], photoPos: [0.60, 0.39], title: 'Carved frieze & stone wall', text: 'Traditional intricate carved wood valance crowning the patterned stone-brick accent wall and West window.', tag: 'Craftsmanship' },
  { id: 'l-tv', node: 5, type: 'dot', worldPos: [1.5, 1.4, 1.1], photoPos: [0.41, 0.64], title: 'Marble TV console wall', text: 'Flatscreen mounted on white veined marble over a carved dark-wood console right beside the foyer archway.', tag: 'Media wall', angle: 'tv' },

  // Node 6: Kitchen & Dining
  { id: 'k-go-2f', node: 6, type: 'room', worldPos: [4.9, 1.6, -2.5], photoPos: [0.64, 0.58], title: 'Up to 2F Loft Studio', target: 8 },
  { id: 'k-table', node: 6, type: 'dot', worldPos: [-0.2, 1.0, -3.0], photoPos: [0.47, 0.62], title: '6-seat solid wood dining', text: 'Warm timber dining table with six geometric wood armchairs under twin white glass dome pendants.', tag: 'Dining' },
  { id: 'k-bar', node: 6, type: 'dot', worldPos: [1.4, 1.2, -2.8], photoPos: [0.54, 0.50], title: 'Fluted granite breakfast bar', text: 'Vertical wood-slat peninsula topped with speckled granite, round wooden stools, and a 3-light industrial bar fixture.', tag: 'Peninsula', angle: 'bar' },
  { id: 'k-stairs', node: 6, type: 'dot', worldPos: [5.0, 1.4, -3.5], photoPos: [0.63, 0.68], title: 'Grand mahogany staircase', text: 'U-turn glossy dark mahogany staircase with turned balusters climbing to the sunlit 2F gallery hall.', tag: 'Staircase', angle: 'stairs' },

  // Node 7: Master Suite
  { id: 'ma-go-liv', node: 7, type: 'room', worldPos: [-2.8, 1.4, -1.2], photoPos: [0.39, 0.56], title: 'Back to Living', target: 5 },
  { id: 'ma-bed', node: 7, type: 'dot', worldPos: [-2.3, 1.3, -4.5], photoPos: [0.50, 0.42], title: 'Wavy slatted headboard', text: 'Custom curved vertical-slat timber headboard with integrated warm bedside sconces in a cozy wood-ceiling alcove.', tag: 'Master bed', angle: 'bed' },
  { id: 'ma-shower', node: 7, type: 'dot', worldPos: [-4.0, 1.6, -4.2], photoPos: [0.60, 0.34], title: '3D-tiled rain shower', text: 'Frosted-glass sliding shower with 3D geometric cube wall tiles, rain shower head, and tropical window.', tag: 'En-suite bath', angle: 'shower' },
  { id: 'ma-closet', node: 7, type: 'dot', worldPos: [-3.9, 0.7, -2.0], photoPos: [0.42, 0.74], title: 'Lower walk-in closet', text: 'Private internal mahogany stairs descending beneath the bedroom to a full-height light-oak dressing room.', tag: 'Lower level', angle: 'closet' },

  // Node 8: 2F Loft Studio
  { id: 'lo-go-bal', node: 8, type: 'room', worldPos: [-1.2, 4.4, 1.2], photoPos: [0.39, 0.52], title: 'Step up to 2F Balcony', target: 9 },
  { id: 'lo-go-kit', node: 8, type: 'room', worldPos: [4.8, 4.0, 1.2], photoPos: [0.63, 0.66], title: 'Down to Kitchen', target: 6 },
  { id: 'lo-bed', node: 8, type: 'dot', worldPos: [1.4, 4.9, -4.0], photoPos: [0.51, 0.34], title: 'Elevated loft bed & workstation', text: 'Custom white-metal & wood loft bed over a built-in gaming/study desk, PC setup, and private dark-wood loft staircase.', tag: 'Loft design', angle: 'loft-main' },
  { id: 'lo-cove', node: 8, type: 'dot', worldPos: [1.5, 5.75, -2.2], photoPos: [0.50, 0.16], title: 'Cool-blue LED cove ceiling', text: 'Recessed gypsum tray ceiling glowing with modern cool-blue perimeter LEDs over slate-blue and charcoal walls.', tag: 'Mood lighting' },
  { id: 'lo-win', node: 8, type: 'dot', worldPos: [-1.1, 4.6, -2.2], photoPos: [0.39, 0.44], title: 'Direct balcony-view window', text: 'Wide black-framed horizontal slider looking straight out across the elevated 2F timber terrace and trees.', tag: 'Sightline', angle: 'loft-win' },
  { id: 'lo-bath', node: 8, type: 'dot', worldPos: [5.0, 4.5, -3.5], photoPos: [0.61, 0.48], title: '2F En-suite rain shower', text: 'Full upstairs bathroom with warm taupe tiles, frosted-glass sliding rain shower, awning window, and LED mirror.', tag: '2F Bath', angle: 'shower2f' },

  // Node 9: 2F Balcony
  { id: 'b-go-lof', node: 9, type: 'room', worldPos: [-1.2, 4.6, 1.1], photoPos: [0.40, 0.55], title: '2F Loft & Gallery', target: 8 },
  { id: 'b-roof', node: 9, type: 'dot', worldPos: [-3.4, 5.9, -1.2], photoPos: [0.52, 0.24], title: 'Polycarbonate skylight canopy', text: 'Corrugated translucent roof sheets on dark steel rafters filtering crisp Davao daylight while blocking tropical rain.', tag: 'Canopy', angle: 'deck' },
  { id: 'b-lounge', node: 9, type: 'dot', worldPos: [-1.6, 4.5, -1.8], photoPos: [0.43, 0.56], title: 'Burgundy lounge & TV nook', text: 'Corrugated deep-burgundy accent wall with outdoor media console, blue modern chairs, and wooden lounge chair.', tag: 'Outdoor lounge', angle: 'lounge' },
  { id: 'b-rail', node: 9, type: 'dot', worldPos: [-5.4, 4.6, -1.2], photoPos: [0.58, 0.54], title: 'Treetop timber balustrades', text: 'Stained wooden wrap-around railings five steps above the 2F gallery overlooking mature tropical trees.', tag: 'Terrace', angle: 'left' },
]

export const WALK_NODE_IDS = [2, 3, 4, 5, 6, 7, 8, 9]
