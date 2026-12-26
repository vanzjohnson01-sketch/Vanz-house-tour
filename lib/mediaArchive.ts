import type { FloorLevel } from './tourData'

export type PhotoRoomCategory =
  | 'All'
  | 'Exterior & Gate'
  | 'Covered Porch'
  | 'Foyer & Altar'
  | 'Living & Kitchen'
  | 'Master Suite'
  | 'Lower Closet'
  | '2F Loft'
  | '2F Balcony'

export type VideoRoomCategory =
  | 'All'
  | 'Exterior'
  | 'Porch Walk'
  | 'Interior'
  | 'Dirty Kitchen'
  | 'Outdoor CR'
  | 'Master & Closet'
  | '2F Loft & Balcony'

export type RoomShortcutSlug =
  | 'exterior'
  | 'porch'
  | 'foyer'
  | 'living'
  | 'kitchen'
  | 'master'
  | 'closet'
  | 'loft'
  | 'balcony'

export interface ArchivePhoto {
  id: string
  index: number
  title: string
  room: Exclude<PhotoRoomCategory, 'All'>
  levelId: 'ground' | 'master-closet' | 'loft' | 'balcony'
  roomSlug: RoomShortcutSlug
  src: string
}

export interface ArchiveVideo {
  id: string
  index: number
  title: string
  room: Exclude<VideoRoomCategory, 'All'>
  levelId: 'ground' | 'master-closet' | 'loft' | 'balcony'
  roomSlug: RoomShortcutSlug
  src: string
  poster?: string
}

export interface RoomShortcutDef {
  keyNum: number
  slug: RoomShortcutSlug
  label: string
  shortLabel: string
  nodeId: number
  photoFilter: Exclude<PhotoRoomCategory, 'All'>
  videoFilter: Exclude<VideoRoomCategory, 'All'>
  cutawayOverride?: FloorLevel
  cameraOverride?: {
    pos: [number, number, number]
    target: [number, number, number]
    fov: number
  }
}

export interface RoomDirectoryLevel {
  id: 'ground' | 'master-closet' | 'loft' | 'balcony'
  code: string
  title: string
  subtitle: string
  roomsSummary: string
  photoFilter: PhotoRoomCategory
  videoFilter: VideoRoomCategory
  targetRoomSlug: RoomShortcutSlug
  photoCount: number
  videoCount: number
}

export const PHOTO_CATEGORIES: PhotoRoomCategory[] = [
  'All',
  'Exterior & Gate',
  'Covered Porch',
  'Foyer & Altar',
  'Living & Kitchen',
  'Master Suite',
  'Lower Closet',
  '2F Loft',
  '2F Balcony',
]

export const VIDEO_CATEGORIES: VideoRoomCategory[] = [
  'All',
  'Exterior',
  'Porch Walk',
  'Interior',
  'Dirty Kitchen',
  'Outdoor CR',
  'Master & Closet',
  '2F Loft & Balcony',
]

/**
 * Complete separated archive of all 37 real house photos (images only, ./andrew/ relative paths).
 */
export const ARCHIVE_PHOTOS: ArchivePhoto[] = [
  // Exterior & Gate (4)
  {
    id: 'ph-01',
    index: 1,
    title: 'Main Streetfront Facade',
    room: 'Exterior & Gate',
    levelId: 'ground',
    roomSlug: 'exterior',
    src: './andrew/tour/web/exterior-main.jpg',
  },
  {
    id: 'ph-02',
    index: 2,
    title: 'Tropical Tree Canopy View',
    room: 'Exterior & Gate',
    levelId: 'ground',
    roomSlug: 'exterior',
    src: './andrew/tour/web/exterior-trees.jpg',
  },
  {
    id: 'ph-03',
    index: 3,
    title: 'Wide Street Approach',
    room: 'Exterior & Gate',
    levelId: 'ground',
    roomSlug: 'exterior',
    src: './andrew/tour/web/exterior-wide.jpg',
  },
  {
    id: 'ph-04',
    index: 4,
    title: 'Driveway & Carport Entry',
    room: 'Exterior & Gate',
    levelId: 'ground',
    roomSlug: 'exterior',
    src: './andrew/tour/web/carport-entry.jpg',
  },

  // Covered Porch (5)
  {
    id: 'ph-05',
    index: 5,
    title: 'Full-Width Covered Lanai',
    room: 'Covered Porch',
    levelId: 'ground',
    roomSlug: 'porch',
    src: './andrew/tour/web/porch-main.jpg',
  },
  {
    id: 'ph-06',
    index: 6,
    title: 'Shaded Outdoor Dining Nook',
    room: 'Covered Porch',
    levelId: 'ground',
    roomSlug: 'porch',
    src: './andrew/tour/web/porch-dining.jpg',
  },
  {
    id: 'ph-07',
    index: 7,
    title: 'West-Side Dirty Kitchen',
    room: 'Covered Porch',
    levelId: 'ground',
    roomSlug: 'porch',
    src: './andrew/tour/web/dirty-kitchen.jpg',
  },
  {
    id: 'ph-08',
    index: 8,
    title: 'Covered Service Corridor',
    room: 'Covered Porch',
    levelId: 'ground',
    roomSlug: 'porch',
    src: './andrew/tour/web/dirty-kitchen-view.jpg',
  },
  {
    id: 'ph-09',
    index: 9,
    title: 'Outdoor Service CR',
    room: 'Covered Porch',
    levelId: 'ground',
    roomSlug: 'porch',
    src: './andrew/tour/web/service-cr.jpg',
  },

  // Foyer & Altar (4)
  {
    id: 'ph-10',
    index: 10,
    title: 'Wood-Slat Home Altar',
    room: 'Foyer & Altar',
    levelId: 'ground',
    roomSlug: 'foyer',
    src: './andrew/tour/web/foyer-altar.jpg',
  },
  {
    id: 'ph-11',
    index: 11,
    title: 'Main Entry Front Door',
    room: 'Foyer & Altar',
    levelId: 'ground',
    roomSlug: 'foyer',
    src: './andrew/tour/web/foyer-door.jpg',
  },
  {
    id: 'ph-12',
    index: 12,
    title: 'Under-Stair Powder Room',
    room: 'Foyer & Altar',
    levelId: 'ground',
    roomSlug: 'foyer',
    src: './andrew/tour/web/powder-room-full.jpg',
  },
  {
    id: 'ph-13',
    index: 13,
    title: 'Powder Room LED Vanity',
    room: 'Foyer & Altar',
    levelId: 'ground',
    roomSlug: 'foyer',
    src: './andrew/tour/web/powder-room.jpg',
  },

  // Living & Kitchen (7)
  {
    id: 'ph-14',
    index: 14,
    title: 'Main Living Lounge & Cove Ceiling',
    room: 'Living & Kitchen',
    levelId: 'ground',
    roomSlug: 'living',
    src: './andrew/tour/web/living-lounge.jpg',
  },
  {
    id: 'ph-15',
    index: 15,
    title: 'Marble TV Console Wall',
    room: 'Living & Kitchen',
    levelId: 'ground',
    roomSlug: 'living',
    src: './andrew/tour/web/living-tv.jpg',
  },
  {
    id: 'ph-16',
    index: 16,
    title: 'Living Room Entry Sightline',
    room: 'Living & Kitchen',
    levelId: 'ground',
    roomSlug: 'living',
    src: './andrew/tour/web/living-entry.jpg',
  },
  {
    id: 'ph-17',
    index: 17,
    title: 'Six-Seat Solid Wood Dining',
    room: 'Living & Kitchen',
    levelId: 'ground',
    roomSlug: 'kitchen',
    src: './andrew/tour/web/kitchen-dining.jpg',
  },
  {
    id: 'ph-18',
    index: 18,
    title: 'Kitchen & Grand Stairs HD',
    room: 'Living & Kitchen',
    levelId: 'ground',
    roomSlug: 'kitchen',
    src: './andrew/tour/web/kitchen-stairs-hd.jpg',
  },
  {
    id: 'ph-19',
    index: 19,
    title: 'Fluted Granite Breakfast Bar',
    room: 'Living & Kitchen',
    levelId: 'ground',
    roomSlug: 'kitchen',
    src: './andrew/tour/web/kitchen-bar.jpg',
  },
  {
    id: 'ph-20',
    index: 20,
    title: 'Grand Mahogany U-Turn Staircase',
    room: 'Living & Kitchen',
    levelId: 'ground',
    roomSlug: 'kitchen',
    src: './andrew/tour/web/grand-staircase.jpg',
  },

  // Master Suite (3)
  {
    id: 'ph-21',
    index: 21,
    title: 'Master Bed & Wavy Headboard',
    room: 'Master Suite',
    levelId: 'master-closet',
    roomSlug: 'master',
    src: './andrew/tour/web/master-bed.jpg',
  },
  {
    id: 'ph-22',
    index: 22,
    title: '3D-Tiled En-Suite Rain Shower',
    room: 'Master Suite',
    levelId: 'master-closet',
    roomSlug: 'master',
    src: './andrew/tour/web/master-shower.jpg',
  },
  {
    id: 'ph-23',
    index: 23,
    title: 'Master En-Suite Bath Vanity',
    room: 'Master Suite',
    levelId: 'master-closet',
    roomSlug: 'master',
    src: './andrew/tour/web/master-bath.jpg',
  },

  // Lower Closet (2)
  {
    id: 'ph-24',
    index: 24,
    title: 'Private Stairs to Lower Level',
    room: 'Lower Closet',
    levelId: 'master-closet',
    roomSlug: 'closet',
    src: './andrew/tour/web/closet-stairs.jpg',
  },
  {
    id: 'ph-25',
    index: 25,
    title: 'Lower-Level Oak Walk-In Closet',
    room: 'Lower Closet',
    levelId: 'master-closet',
    roomSlug: 'closet',
    src: './andrew/tour/web/walkin-closet.jpg',
  },

  // 2F Loft (7)
  {
    id: 'ph-26',
    index: 26,
    title: 'Elevated Loft Bed & Workstation',
    room: '2F Loft',
    levelId: 'loft',
    roomSlug: 'loft',
    src: './andrew/tour/web/loft-bed-main.jpg',
  },
  {
    id: 'ph-27',
    index: 27,
    title: 'Charcoal TV Accent Wall',
    room: '2F Loft',
    levelId: 'loft',
    roomSlug: 'loft',
    src: './andrew/tour/web/loft-tv-wall.jpg',
  },
  {
    id: 'ph-28',
    index: 28,
    title: 'Direct Balcony-View Window',
    room: '2F Loft',
    levelId: 'loft',
    roomSlug: 'loft',
    src: './andrew/tour/web/loft-window-balcony.jpg',
  },
  {
    id: 'ph-29',
    index: 29,
    title: 'Panoramic 2F Gallery Windows',
    room: '2F Loft',
    levelId: 'loft',
    roomSlug: 'loft',
    src: './andrew/tour/web/gallery-windows.jpg',
  },
  {
    id: 'ph-30',
    index: 30,
    title: 'Gallery Steps to Split Balcony',
    room: '2F Loft',
    levelId: 'loft',
    roomSlug: 'loft',
    src: './andrew/tour/web/gallery-balcony-steps.jpg',
  },
  {
    id: 'ph-31',
    index: 31,
    title: '2F En-Suite Bath Vanity',
    room: '2F Loft',
    levelId: 'loft',
    roomSlug: 'loft',
    src: './andrew/tour/web/bath-2f-vanity.jpg',
  },
  {
    id: 'ph-32',
    index: 32,
    title: '2F Glass Rain Shower',
    room: '2F Loft',
    levelId: 'loft',
    roomSlug: 'loft',
    src: './andrew/tour/web/bath-2f-shower.jpg',
  },

  // 2F Balcony (5)
  {
    id: 'ph-33',
    index: 33,
    title: 'Burgundy Canopy Terrace Lounge',
    room: '2F Balcony',
    levelId: 'balcony',
    roomSlug: 'balcony',
    src: './andrew/tour/web/balcony-2f-lounge.jpg',
  },
  {
    id: 'ph-34',
    index: 34,
    title: 'Polycarbonate Skylight Deck',
    room: '2F Balcony',
    levelId: 'balcony',
    roomSlug: 'balcony',
    src: './andrew/tour/web/balcony-2f-deck.jpg',
  },
  {
    id: 'ph-35',
    index: 35,
    title: 'Treetop Timber Railing View',
    room: '2F Balcony',
    levelId: 'balcony',
    roomSlug: 'balcony',
    src: './andrew/tour/web/balcony-left.jpg',
  },
  {
    id: 'ph-36',
    index: 36,
    title: 'Corner Balcony Seating',
    room: '2F Balcony',
    levelId: 'balcony',
    roomSlug: 'balcony',
    src: './andrew/tour/web/balcony-right.jpg',
  },
  {
    id: 'ph-37',
    index: 37,
    title: '2F Sunlit Gallery Hall',
    room: '2F Balcony',
    levelId: 'balcony',
    roomSlug: 'balcony',
    src: './andrew/tour/web/gallery-hall.jpg',
  },
]

/**
 * Complete separated archive of all 18 walkthrough clips (videos only, ./andrew/ relative paths).
 */
export const ARCHIVE_VIDEOS: ArchiveVideo[] = [
  // Exterior (5)
  {
    id: 'vid-01',
    index: 1,
    title: 'Streetfront Facade Pan',
    room: 'Exterior',
    levelId: 'ground',
    roomSlug: 'exterior',
    src: './andrew/tour/clips/clip-exterior-front.mp4',
    poster: './andrew/tour/web/exterior-main.jpg',
  },
  {
    id: 'vid-02',
    index: 2,
    title: 'Driveway Gate to Covered Porch',
    room: 'Exterior',
    levelId: 'ground',
    roomSlug: 'exterior',
    src: './andrew/tour/clips/clip-carport-entry.mp4',
    poster: './andrew/tour/web/carport-entry.jpg',
  },
  {
    id: 'vid-03',
    index: 3,
    title: '3/4 Corner Exterior Walk',
    room: 'Exterior',
    levelId: 'ground',
    roomSlug: 'exterior',
    src: './andrew/tour/clips/clip-exterior-corner.mp4',
    poster: './andrew/tour/web/exterior-wide.jpg',
  },
  {
    id: 'vid-04',
    index: 4,
    title: 'Rear Sloping Lot View',
    room: 'Exterior',
    levelId: 'ground',
    roomSlug: 'exterior',
    src: './andrew/tour/clips/clip-exterior-rear.mp4',
    poster: './andrew/tour/web/exterior-trees.jpg',
  },
  {
    id: 'vid-05',
    index: 5,
    title: 'Perimeter Slat Fence & Side Wall',
    room: 'Exterior',
    levelId: 'ground',
    roomSlug: 'exterior',
    src: './andrew/tour/clips/clip-exterior-side.mp4',
    poster: './andrew/tour/web/exterior-wide.jpg',
  },

  // Porch Walk (1)
  {
    id: 'vid-06',
    index: 6,
    title: 'Full-Width Lanai & Twin Fans Walk',
    room: 'Porch Walk',
    levelId: 'ground',
    roomSlug: 'porch',
    src: './andrew/tour/clips/clip-porch.mp4',
    poster: './andrew/tour/web/porch-main.jpg',
  },

  // Dirty Kitchen (1)
  {
    id: 'vid-07',
    index: 7,
    title: 'West-Side Dirty Kitchen Corridor',
    room: 'Dirty Kitchen',
    levelId: 'ground',
    roomSlug: 'porch',
    src: './andrew/tour/clips/clip-dirty-kitchen.mp4',
    poster: './andrew/tour/web/dirty-kitchen.jpg',
  },

  // Outdoor CR (1)
  {
    id: 'vid-08',
    index: 8,
    title: 'Outdoor Service CR Walkthrough',
    room: 'Outdoor CR',
    levelId: 'ground',
    roomSlug: 'porch',
    src: './andrew/tour/clips/clip-service-cr.mp4',
    poster: './andrew/tour/web/service-cr.jpg',
  },

  // Interior (4)
  {
    id: 'vid-09',
    index: 9,
    title: 'Foyer Altar & Under-Stair Powder Room',
    room: 'Interior',
    levelId: 'ground',
    roomSlug: 'foyer',
    src: './andrew/tour/clips/clip-foyer-altar.mp4',
    poster: './andrew/tour/web/foyer-altar.jpg',
  },
  {
    id: 'vid-10',
    index: 10,
    title: 'Living Lounge & Cove Chandelier',
    room: 'Interior',
    levelId: 'ground',
    roomSlug: 'living',
    src: './andrew/tour/clips/clip-living.mp4',
    poster: './andrew/tour/web/living-lounge.jpg',
  },
  {
    id: 'vid-11',
    index: 11,
    title: 'Kitchen, Granite Bar & Dining HD',
    room: 'Interior',
    levelId: 'ground',
    roomSlug: 'kitchen',
    src: './andrew/tour/clips/clip-kitchen-dining.mp4',
    poster: './andrew/tour/web/kitchen-dining.jpg',
  },
  {
    id: 'vid-12',
    index: 12,
    title: 'Climbing the Grand Mahogany Stairs to 2F',
    room: 'Interior',
    levelId: 'ground',
    roomSlug: 'kitchen',
    src: './andrew/tour/clips/clip-stairs-to-2f.mp4',
    poster: './andrew/tour/web/grand-staircase.jpg',
  },

  // Master & Closet (2)
  {
    id: 'vid-13',
    index: 13,
    title: 'Master Suite & 3D Rain Shower',
    room: 'Master & Closet',
    levelId: 'master-closet',
    roomSlug: 'master',
    src: './andrew/tour/clips/clip-master.mp4',
    poster: './andrew/tour/web/master-bed.jpg',
  },
  {
    id: 'vid-14',
    index: 14,
    title: 'Descending to the Lower Walk-In Closet',
    room: 'Master & Closet',
    levelId: 'master-closet',
    roomSlug: 'closet',
    src: './andrew/tour/clips/clip-closet.mp4',
    poster: './andrew/tour/web/walkin-closet.jpg',
  },

  // 2F Loft & Balcony (4)
  {
    id: 'vid-15',
    index: 15,
    title: '2F Loft Studio & Workstation HD',
    room: '2F Loft & Balcony',
    levelId: 'loft',
    roomSlug: 'loft',
    src: './andrew/tour/clips/clip-loft-bedroom.mp4',
    poster: './andrew/tour/web/loft-bed-main.jpg',
  },
  {
    id: 'vid-16',
    index: 16,
    title: 'Sunlit 2F Panoramic Gallery Hall',
    room: '2F Loft & Balcony',
    levelId: 'loft',
    roomSlug: 'loft',
    src: './andrew/tour/clips/clip-gallery-hall.mp4',
    poster: './andrew/tour/web/gallery-windows.jpg',
  },
  {
    id: 'vid-17',
    index: 17,
    title: '2F En-Suite Bathroom & Rain Shower',
    room: '2F Loft & Balcony',
    levelId: 'loft',
    roomSlug: 'loft',
    src: './andrew/tour/clips/clip-2f-bath.mp4',
    poster: './andrew/tour/web/bath-2f-vanity.jpg',
  },
  {
    id: 'vid-18',
    index: 18,
    title: 'Full 2F Canopy Terrace Walkthrough',
    room: '2F Loft & Balcony',
    levelId: 'balcony',
    roomSlug: 'balcony',
    src: './andrew/tour/clips/clip-balcony-2f.mp4',
    poster: './andrew/tour/web/balcony-2f-lounge.jpg',
  },
]

/**
 * 9 Room Shortcuts wired to keys 1–9, URL hashes (#exterior..#balcony),
 * Quick Jump overlay, and 3D camera fly-to targets.
 */
export const ROOM_SHORTCUTS: RoomShortcutDef[] = [
  {
    keyNum: 1,
    slug: 'exterior',
    label: 'Exterior & Gate',
    shortLabel: 'Exterior',
    nodeId: 2,
    photoFilter: 'Exterior & Gate',
    videoFilter: 'Exterior',
  },
  {
    keyNum: 2,
    slug: 'porch',
    label: 'Covered Porch',
    shortLabel: 'Porch',
    nodeId: 3,
    photoFilter: 'Covered Porch',
    videoFilter: 'Porch Walk',
  },
  {
    keyNum: 3,
    slug: 'foyer',
    label: 'Foyer & Altar',
    shortLabel: 'Foyer',
    nodeId: 4,
    photoFilter: 'Foyer & Altar',
    videoFilter: 'Interior',
  },
  {
    keyNum: 4,
    slug: 'living',
    label: 'Living Room',
    shortLabel: 'Living',
    nodeId: 5,
    photoFilter: 'Living & Kitchen',
    videoFilter: 'Interior',
  },
  {
    keyNum: 5,
    slug: 'kitchen',
    label: 'Kitchen & Dining',
    shortLabel: 'Kitchen',
    nodeId: 6,
    photoFilter: 'Living & Kitchen',
    videoFilter: 'Interior',
  },
  {
    keyNum: 6,
    slug: 'master',
    label: 'Master Suite',
    shortLabel: 'Master',
    nodeId: 7,
    photoFilter: 'Master Suite',
    videoFilter: 'Master & Closet',
  },
  {
    keyNum: 7,
    slug: 'closet',
    label: 'Lower Closet',
    shortLabel: 'Closet',
    nodeId: 7,
    photoFilter: 'Lower Closet',
    videoFilter: 'Master & Closet',
    cutawayOverride: 'lower',
    cameraOverride: {
      pos: [1.2, -0.35, -0.8],
      target: [-2.9, -1.45, -3.2],
      fov: 52,
    },
  },
  {
    keyNum: 8,
    slug: 'loft',
    label: '2F Loft Studio',
    shortLabel: '2F Loft',
    nodeId: 8,
    photoFilter: '2F Loft',
    videoFilter: '2F Loft & Balcony',
  },
  {
    keyNum: 9,
    slug: 'balcony',
    label: '2F Balcony',
    shortLabel: 'Balcony',
    nodeId: 9,
    photoFilter: '2F Balcony',
    videoFilter: '2F Loft & Balcony',
  },
]

/**
 * 4-Level Architectural Directory summing cleanly to 37 photos & 18 videos.
 */
export const ROOM_DIRECTORY_LEVELS: RoomDirectoryLevel[] = [
  {
    id: 'ground',
    code: 'LEVEL 01',
    title: 'Ground Floor',
    subtitle: 'Streetfront to Grand Staircase',
    roomsSummary:
      'Exterior & driveway gate, covered lanai porch, dirty kitchen & outdoor CR, wood-slat altar foyer, living lounge, dining & kitchen bar.',
    photoFilter: 'Living & Kitchen',
    videoFilter: 'Interior',
    targetRoomSlug: 'living',
    photoCount: 20,
    videoCount: 12,
  },
  {
    id: 'master-closet',
    code: 'LEVEL 01 / B1',
    title: 'Master & Lower Closet',
    subtitle: 'Private Wing & Lower Dressing Room',
    roomsSummary:
      'Wavy slatted headboard suite, 3D-tiled rain shower, and private mahogany stairs descending to the lower-level oak walk-in closet.',
    photoFilter: 'Master Suite',
    videoFilter: 'Master & Closet',
    targetRoomSlug: 'master',
    photoCount: 5,
    videoCount: 2,
  },
  {
    id: 'loft',
    code: 'LEVEL 02',
    title: '2F Loft Studio',
    subtitle: 'Gallery Hall, Loft Bed & 2F Bath',
    roomsSummary:
      'Panoramic awning-window gallery leading into the slate-blue loft bed studio, built-in desk, balcony window, and 2F rain shower.',
    photoFilter: '2F Loft',
    videoFilter: '2F Loft & Balcony',
    targetRoomSlug: 'loft',
    photoCount: 7,
    videoCount: 3,
  },
  {
    id: 'balcony',
    code: 'LEVEL 02.5',
    title: 'Canopy Balcony',
    subtitle: 'Split-Level Skylight Terrace',
    roomsSummary:
      'Five steps above the 2F gallery under translucent polycarbonate panels, with burgundy lounge seating and timber balustrades.',
    photoFilter: '2F Balcony',
    videoFilter: '2F Loft & Balcony',
    targetRoomSlug: 'balcony',
    photoCount: 5,
    videoCount: 1,
  },
]
