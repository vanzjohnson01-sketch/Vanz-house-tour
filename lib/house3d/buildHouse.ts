import * as THREE from 'three'
import { createHouseMaterials, HouseMaterials } from './materials'
import { FloorLevel, SwitchId } from '../tourData'

export interface InteractiveHouseRefs {
  ceilingLights: THREE.PointLight[]
  ceilingGlows: THREE.MeshStandardMaterial[]
  blueCoveLight: THREE.PointLight
  blueCoveMat: THREE.MeshStandardMaterial
  livingLampLight: THREE.PointLight
  livingLampBulb: THREE.MeshStandardMaterial
  porchLights: THREE.PointLight[]
  porchGlowMat: THREE.MeshStandardMaterial
  gateLeftPivot: THREE.Group
  gateRightPivot: THREE.Group
  ceilingFans: THREE.Group[]
  sunShades: THREE.Mesh[]
  trees: THREE.Group[]
}

export interface BuiltHouse {
  root: THREE.Group
  levels: {
    lower: THREE.Group
    ground: THREE.Group
    upper: THREE.Group
    balcony: THREE.Group
    roof: THREE.Group
    site: THREE.Group
  }
  interactive: InteractiveHouseRefs
  materials: HouseMaterials
  applyCutaway: (level: FloorLevel, instant?: boolean) => void
  updateAnimation: (dt: number, weights: Record<SwitchId, number>, twilight?: number) => void
  dispose: () => void
}

function addBox(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
  cast = true,
  receive = true,
) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat)
  m.position.set(x, y, z)
  m.castShadow = cast
  m.receiveShadow = receive
  parent.add(m)
  return m
}

function addCyl(
  parent: THREE.Object3D,
  rt: number,
  rb: number,
  h: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
  segs = 14,
) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, segs), mat)
  m.position.set(x, y, z)
  m.castShadow = true
  m.receiveShadow = true
  parent.add(m)
  return m
}

function addTree(parent: THREE.Object3D, x: number, y: number, z: number, scale: number, M: HouseMaterials) {
  const g = new THREE.Group()
  g.position.set(x, y, z)
  addCyl(g, 0.14 * scale, 0.24 * scale, 2.8 * scale, 0, 1.4 * scale, 0, M.bark, 8)
  const canopy = new THREE.Group()
  canopy.position.set(0, 2.5 * scale, 0)
  const puffs: [number, number, number, number, boolean][] = [
    [0, 0.8 * scale, 0, 1.45 * scale, false],
    [0.85 * scale, 0.4 * scale, 0.5 * scale, 1.15 * scale, true],
    [-0.9 * scale, 0.35 * scale, -0.4 * scale, 1.1 * scale, false],
    [0.3 * scale, 1.3 * scale, -0.6 * scale, 1.05 * scale, true],
    [-0.4 * scale, 1.05 * scale, 0.75 * scale, 1.0 * scale, false],
  ]
  for (const [px, py, pz, r, dark] of puffs) {
    const s = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), dark ? M.foliageDark : M.foliage)
    s.position.set(px, py, pz)
    s.castShadow = true
    s.receiveShadow = true
    canopy.add(s)
  }
  g.add(canopy)
  parent.add(g)
  return canopy
}

function addToilet(parent: THREE.Object3D, x: number, y: number, z: number, rotY: number, M: HouseMaterials) {
  const g = new THREE.Group()
  g.position.set(x, y, z)
  g.rotation.y = rotY
  addBox(g, 0.38, 0.42, 0.18, 0, 0.55, -0.22, M.whiteCabinet)
  addCyl(g, 0.19, 0.14, 0.38, 0, 0.19, 0.04, M.whiteCabinet, 12)
  addBox(g, 0.36, 0.05, 0.42, 0, 0.39, 0.04, M.whiteCabinet)
  parent.add(g)
}

function addPedestalSink(parent: THREE.Object3D, x: number, y: number, z: number, rotY: number, M: HouseMaterials) {
  const g = new THREE.Group()
  g.position.set(x, y, z)
  g.rotation.y = rotY
  addCyl(g, 0.09, 0.12, 0.72, 0, 0.36, 0, M.whiteCabinet, 10)
  addBox(g, 0.48, 0.14, 0.38, 0, 0.78, 0.04, M.whiteCabinet)
  addBox(g, 0.04, 0.12, 0.08, 0, 0.88, -0.1, M.chrome)
  // LED Mirror above
  addBox(g, 0.56, 0.72, 0.04, 0, 1.48, -0.16, M.darkSteel)
  addBox(g, 0.50, 0.66, 0.02, 0, 1.48, -0.14, M.chrome)
  addBox(g, 0.52, 0.04, 0.06, 0, 1.88, -0.13, M.coolGlow, false, false)
  parent.add(g)
}

function addRailingSegment(
  parent: THREE.Object3D,
  x1: number,
  z1: number,
  x2: number,
  z2: number,
  baseY: number,
  height: number,
  mat: THREE.Material,
) {
  const dx = x2 - x1
  const dz = z2 - z1
  const len = Math.hypot(dx, dz)
  const angle = Math.atan2(dx, dz)
  const g = new THREE.Group()
  g.position.set((x1 + x2) / 2, baseY, (z1 + z2) / 2)
  g.rotation.y = angle
  // Top & bottom rail
  addBox(g, 0.08, 0.07, len, 0, height, 0, mat)
  addBox(g, 0.06, 0.05, len, 0, 0.12, 0, mat)
  const count = Math.max(2, Math.floor(len / 0.18))
  for (let i = 0; i <= count; i++) {
    const t = -len / 2 + (i / count) * len
    addBox(g, 0.04, height - 0.12, 0.04, 0, height / 2 + 0.04, t, mat)
  }
  parent.add(g)
}

export function buildExpeditoHouse(): BuiltHouse {
  const M = createHouseMaterials()
  const root = new THREE.Group()

  const lower = new THREE.Group()
  const ground = new THREE.Group()
  const upper = new THREE.Group()
  const balcony = new THREE.Group()
  const roof = new THREE.Group()
  const site = new THREE.Group()

  root.add(site, lower, ground, upper, balcony, roof)

  // Dedicated dynamic emissive materials for independent switch control
  const livingLampBulb = M.warmGlow.clone()
  const porchGlowMat = M.warmGlow.clone()
  const ceilingWarmGlow = M.warmGlow.clone()
  const ceilingCoolGlow = M.coolGlow.clone()
  const blueCoveMat = M.blueCoveGlow.clone()

  const ceilingLights: THREE.PointLight[] = []
  const porchLights: THREE.PointLight[] = []
  const ceilingFans: THREE.Group[] = []
  const sunShades: THREE.Mesh[] = []
  const trees: THREE.Group[] = []
  const bushes: THREE.Mesh[] = []

  // =========================================================================
  // 1. WIDE LANDSCAPED ESTATE, SLOPING HILLSIDE, STREET, DRIVEWAY, FENCE & TREES
  // =========================================================================
  // Wide dark architectural asphalt material for the neighborhood street
  const asphaltMat = new THREE.MeshStandardMaterial({
    color: 0x262a32,
    roughness: 0.9,
    metalness: 0.04,
  })
  const laneMarkMat = new THREE.MeshStandardMaterial({
    color: 0xd9d2c3,
    roughness: 0.75,
    metalness: 0.0,
  })
  const gardenWalkMat = new THREE.MeshStandardMaterial({
    color: 0xb9b3a7,
    roughness: 0.88,
    metalness: 0.02,
  })

  // Wide lower hillside terrain base (46m x 40m so the entire 3D estate sits on expansive land)
  addBox(site, 46.0, 0.4, 40.0, 0, -2.88, -1.0, M.grass, false, true)
  // Subtle terraced outer ground plinth skirt for crisp architectural maquette edge
  addBox(site, 46.4, 0.55, 40.4, 0, -3.32, -1.0, M.roofDark, false, true)

  // Upper estate ground slab (44m wide across front & side yards, keeping rear slope open)
  addBox(site, 44.0, 0.3, 15.2, 0, -0.18, 2.1, M.grass, false, true)
  // Front & flanking retaining hillside foundation (leaves lower walk-in closet hollow at X=-4.75..-1.05, Z=-5.25..-1.15!)
  addBox(site, 44.0, 2.75, 10.6, 0, -1.55, 4.4, M.concrete, false, true)
  addBox(site, 16.5, 2.75, 4.7, -13.75, -1.55, -3.2, M.concrete, false, true)
  addBox(site, 15.6, 2.75, 4.7, 14.2, -1.55, -3.2, M.concrete, false, true)
  // Solid lower concrete foundation under Kitchen, Dining & Staircase (X = -1.05..+6.4, Z = -5.45..-0.9) so back & right views never look hollow!
  addBox(site, 7.45, 2.75, 4.55, 2.68, -1.55, -3.18, M.concrete, true, true)
  // Subtle lower basement plinth band & rear hillside concrete terrace landing
  addBox(site, 12.6, 0.24, 2.4, -0.1, -2.62, -6.5, M.concrete, false, true)

  // Sloped rear garden lawn ramps descending smoothly from upper side yards to the rear hillside
  const leftSlope = addBox(site, 15.5, 0.32, 7.2, -14.2, -1.52, -8.5, M.grass, false, true)
  leftSlope.rotation.x = 0.37
  const rightSlope = addBox(site, 15.0, 0.32, 7.2, 14.4, -1.52, -8.5, M.grass, false, true)
  rightSlope.rotation.x = 0.37
  // Subtle side yard stepping-stone garden walkways
  for (let i = 0; i < 6; i++) {
    addBox(site, 1.1, 0.05, 0.62, -8.2, 0.0, 3.6 - i * 1.45, gardenWalkMat, false, true)
    addBox(site, 1.1, 0.05, 0.62, 8.2, 0.0, 3.6 - i * 1.45, gardenWalkMat, false, true)
  }

  // Wide Streetfront Sidewalk, Asphalt Road, Curb & Opposite Grass Verge (44m wide)
  addBox(site, 44.0, 0.22, 1.85, 0, -0.09, 5.75, M.concrete, false, true)      // pedestrian sidewalk
  addBox(site, 44.0, 0.16, 5.6, 0, -0.14, 9.45, asphaltMat, false, true)       // full-width street
  addBox(site, 44.0, 0.24, 0.22, 0, -0.08, 6.68, gardenWalkMat, false, true)   // street curb
  addBox(site, 44.0, 0.24, 0.22, 0, -0.08, 12.22, gardenWalkMat, false, true)  // opposite curb
  addBox(site, 44.0, 0.22, 3.8, 0, -0.1, 14.2, M.grass, false, true)           // opposite tree verge
  // Dashed road centerline markings
  for (let x = -18; x <= 18; x += 4.5) {
    addBox(site, 2.2, 0.02, 0.14, x, -0.05, 9.45, laneMarkMat, false, false)
  }
  // Grooved concrete driveway ramp connecting street smoothly to double driveway gate
  addBox(site, 4.5, 0.22, 2.3, 3.8, -0.07, 5.95, M.driveway, false, true)
  // Street curb & drainage grate
  addBox(site, 4.3, 0.05, 0.25, 3.8, 0.04, 4.95, M.darkSteel, false, true)

  // Warm Architectural Landscape Bollard Lights flanking the wide streetfront & garden edge
  const bollardCoords: [number, number][] = [
    [-11.8, 5.1],
    [-7.6, 5.1],
    [1.1, 5.1],
    [6.6, 5.1],
    [11.6, 5.1],
    [-11.8, -4.6],
    [11.6, -4.6],
  ]
  for (const [bx, bz] of bollardCoords) {
    addCyl(site, 0.09, 0.11, 0.62, bx, 0.31, bz, M.darkSteel, 10)
    const cap = addCyl(site, 0.085, 0.085, 0.14, bx, 0.64, bz, porchGlowMat, 10)
    cap.castShadow = false
  }

  // Streetfront Concrete Perimeter Fence (Z = +4.8)
  // Left concrete base wall & pillars
  addBox(site, 7.9, 0.65, 0.22, -2.35, 0.32, 4.8, M.concrete)
  const fencePillarsX = [-6.3, -3.15, 0.4, 1.7, 5.95]
  for (const px of fencePillarsX) {
    addBox(site, 0.32, 2.15, 0.32, px, 1.07, 4.8, M.concrete)
  }
  // Wood-slat fence inset panels (Panel 1, Panel 2, Small Meter Panel)
  const fencePanels: [number, number][] = [
    [-4.72, 2.75],
    [-1.38, 3.15],
    [1.05, 0.96],
  ]
  for (const [fx, fw] of fencePanels) {
    addBox(site, fw, 1.32, 0.06, fx, 1.32, 4.8, M.darkSteel)
    for (let s = 0; s < 5; s++) {
      addBox(site, fw * 0.72, 0.18, 0.09, fx, 0.84 + s * 0.24, 4.8, M.woodSlat)
    }
  }
  // Electric meter box on pillar at X = 0.4
  addBox(site, 0.22, 0.32, 0.14, 0.4, 1.45, 4.98, M.chrome)
  // Corrugated translucent upper privacy screen over left half of front fence
  addBox(site, 8.1, 0.82, 0.06, -2.25, 2.48, 4.8, M.frostedGlass, false, false)

  // Streetfront low tropical planter greenery
  for (let i = 0; i < 14; i++) {
    const gx = -5.9 + i * 0.56
    const bush = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.28 + (i % 3) * 0.07, 0),
      i % 2 === 0 ? M.foliage : M.foliageDark,
    )
    bush.position.set(gx, 0.24, 5.15)
    bush.scale.set(1.2, 0.9, 0.85)
    bush.castShadow = true
    site.add(bush)
    bushes.push(bush)
  }

  // Animated Double-Leaf Driveway Gate (X = 1.85 to 5.8, Z = 4.8)
  const gateLeftPivot = new THREE.Group()
  gateLeftPivot.position.set(1.86, 0, 4.8)
  const gateRightPivot = new THREE.Group()
  gateRightPivot.position.set(5.78, 0, 4.8)
  const buildGateLeaf = (pivot: THREE.Group, dir: number, width: number) => {
    const cx = (dir * width) / 2
    addBox(pivot, width, 2.02, 0.07, cx, 1.02, 0, M.darkSteel)
    for (let s = 0; s < 7; s++) {
      addBox(pivot, width * 0.68, 0.2, 0.1, cx + dir * 0.12, 0.26 + s * 0.25, 0, M.woodSlat)
    }
    // Vertical steel bars near latch
    for (let b = 0; b < 3; b++) {
      addBox(pivot, 0.04, 1.86, 0.08, cx - dir * (width * 0.34) + b * 0.09 * dir, 1.02, 0, M.darkSteel)
    }
  }
  buildGateLeaf(gateLeftPivot, 1, 1.92)
  buildGateLeaf(gateRightPivot, -1, 1.92)
  site.add(gateLeftPivot, gateRightPivot)

  // Right (East) concrete firewall, upper blue-grey architectural wrap, stairwell frosted window & West perimeter wall
  addBox(site, 0.22, 6.2, 10.6, 6.1, 3.0, -0.4, M.concrete)
  addBox(site, 0.08, 3.0, 7.85, 6.22, 4.55, -1.25, M.blueGreyFacade) // East 2F architectural side cladding
  addBox(site, 0.14, 0.24, 8.15, 6.22, 6.12, -1.2, M.darkSteel)       // East roof side fascia trim
  addBox(site, 0.14, 1.35, 1.55, 6.22, 4.65, -2.3, M.darkSteel)       // East stairwell window frame
  addBox(site, 0.16, 1.22, 1.42, 6.22, 4.65, -2.3, M.frostedGlass, false, false)
  // Warm exterior architectural sconces along East & West sides for crisp side-by-side twilight visibility
  for (const sz of [1.8, -3.2]) {
    addBox(site, 0.14, 0.34, 0.14, 6.26, 2.15, sz, M.darkSteel)
    const eastGlow = addBox(site, 0.12, 0.22, 0.1, 6.3, 2.15, sz, porchGlowMat, false, false)
    eastGlow.castShadow = false
  }
  const eastSideLight = new THREE.PointLight(0xffcb7d, 1.25, 11, 1.5)
  eastSideLight.position.set(7.4, 2.8, -0.8)
  site.add(eastSideLight)
  porchLights.push(eastSideLight)

  // West Perimeter Elevation (matched to IMG_5475.MOV):
  // 1) Front-Left Porch Side Fence Bay (Z = +2.18..+4.80): concrete knee wall + open black-steel & 5-plank wood-slat fence + corrugated upper privacy screen
  const pvcOrangeMat = new THREE.MeshStandardMaterial({
    color: 0xd95a2b,
    roughness: 0.48,
    metalness: 0.05,
  })
  const dirtyCorrugatedMat = new THREE.MeshStandardMaterial({
    color: 0xbcc8a6,
    roughness: 0.56,
    metalness: 0.28,
  })
  // Porch side concrete knee wall & rear porch concrete pillar
  addBox(site, 0.22, 0.65, 2.62, -6.32, 0.32, 3.49, M.concrete)
  addBox(site, 0.32, 2.15, 0.32, -6.32, 1.07, 2.18, M.concrete)
  // Hollow black-steel outer frame & inner stiles (Z = 2.34..4.64, Y = 0.66..1.98)
  addBox(site, 0.07, 0.08, 2.30, -6.32, 1.94, 3.49, M.darkSteel) // top rail
  addBox(site, 0.07, 0.08, 2.30, -6.32, 0.70, 3.49, M.darkSteel) // bottom rail
  addBox(site, 0.07, 1.32, 0.07, -6.32, 1.32, 2.38, M.darkSteel) // north end stile
  addBox(site, 0.07, 1.32, 0.07, -6.32, 1.32, 4.60, M.darkSteel) // south end stile
  addBox(site, 0.06, 1.24, 0.06, -6.32, 1.32, 2.74, M.darkSteel) // north inner stile
  addBox(site, 0.06, 1.24, 0.06, -6.32, 1.32, 4.24, M.darkSteel) // south inner stile
  // 5 horizontal brown wood-slat planks matching front street fence & IMG_5475.MOV
  for (let s = 0; s < 5; s++) {
    addBox(site, 0.09, 0.18, 1.46, -6.32, 0.84 + s * 0.24, 3.49, M.woodSlat)
  }
  // Open vertical steel security bars flanking both ends of the wood planks
  for (const bz of [2.47, 2.56, 2.65, 4.33, 4.42, 4.51]) {
    addBox(site, 0.032, 1.22, 0.032, -6.32, 1.32, bz, M.darkSteel)
  }
  // Upper dark corrugated translucent privacy screen (Y = 2.07..2.89)
  addBox(site, 0.06, 0.82, 2.62, -6.32, 2.48, 3.49, M.frostedGlass, false, false)
  addBox(site, 0.08, 0.05, 2.64, -6.32, 2.07, 3.49, M.darkSteel)
  addBox(site, 0.08, 0.05, 2.64, -6.32, 2.89, 3.49, M.darkSteel)
  for (let rz = 2.35; rz <= 4.65; rz += 0.28) {
    addBox(site, 0.03, 0.80, 0.025, -6.35, 2.48, rz, M.darkSteel)
  }
  // Front-left corner orange PVC rainwater downspout & CCTV camera (from IMG_5475.MOV)
  addCyl(site, 0.048, 0.048, 2.92, -6.49, 1.46, 4.78, pvcOrangeMat, 10)
  for (const cy of [0.65, 1.55, 2.35]) {
    addBox(site, 0.12, 0.04, 0.12, -6.47, cy, 4.78, M.darkSteel)
  }
  addBox(site, 0.18, 0.04, 0.05, -6.52, 2.86, 4.92, M.darkSteel) // CCTV bracket
  addBox(site, 0.14, 0.09, 0.10, -6.62, 2.82, 4.92, M.whiteCabinet) // CCTV housing

  // 2) West Dirty Kitchen Wall (Z = -3.45..+2.05): concrete counter base + pale-green corrugated metal enclosure + open wire-mesh vent screen
  addBox(site, 0.22, 0.96, 5.63, -6.38, 0.48, -0.635, M.concrete)
  // Front & rear vertical pale-green corrugated metal panels
  addBox(site, 0.08, 1.92, 1.02, -6.45, 1.88, 1.54, dirtyCorrugatedMat)
  addBox(site, 0.08, 0.60, 2.70, -6.45, 1.22, -0.32, dirtyCorrugatedMat)
  addBox(site, 0.08, 1.92, 1.80, -6.45, 1.88, -2.55, dirtyCorrugatedMat)
  // Horizontal steel framing ribs on corrugated enclosure
  addBox(site, 0.11, 0.05, 5.48, -6.45, 0.94, -0.71, M.darkSteel)
  addBox(site, 0.11, 0.05, 5.48, -6.45, 1.52, -0.71, M.darkSteel)
  addBox(site, 0.11, 0.05, 5.48, -6.45, 2.42, -0.71, M.darkSteel)
  addBox(site, 0.11, 0.05, 5.48, -6.45, 2.84, -0.71, M.darkSteel)
  // Open wire-mesh ventilation grille window over dirty kitchen sink & water station (Z = -1.65..+1.05, Y = 1.52..2.42)
  for (let mz = -1.55; mz <= 0.95; mz += 0.25) {
    addBox(site, 0.025, 0.90, 0.025, -6.43, 1.97, mz, M.darkSteel)
  }
  for (const my of [1.74, 1.97, 2.20]) {
    addBox(site, 0.025, 0.025, 2.68, -6.43, my, -0.30, M.darkSteel)
  }
  // Upper vertical wood-slat screen & sloped corrugated eave along dirty kitchen
  addBox(site, 0.08, 0.42, 4.46, -6.42, 2.63, -1.22, M.woodSlat)
  addBox(site, 0.36, 0.07, 5.65, -6.48, 2.88, -0.64, M.corrugatedRoof)
  // Exposed orange PVC drain stubs on lower dirty kitchen concrete wall (from IMG_5475.MOV)
  for (const py of [0.46, 0.64]) {
    const drainStub = addCyl(site, 0.038, 0.038, 0.22, -6.56, py, -1.25, pvcOrangeMat, 8)
    drainStub.rotation.z = Math.PI / 2
  }

  // 3) Rear West Outdoor Service CR Solid Concrete Wall (Z = -5.40..-3.45)
  addBox(site, 0.22, 2.85, 1.95, -6.38, 1.425, -4.425, M.concrete)
  addBox(site, 0.30, 0.10, 2.02, -6.38, 2.88, -4.425, M.darkSteel)

  // Side architectural sconces mounted cleanly on solid West concrete pillars/walls
  for (const sz of [2.18, -3.65]) {
    addBox(site, 0.14, 0.34, 0.14, -6.54, 1.95, sz, M.darkSteel)
    const westGlow = addBox(site, 0.12, 0.22, 0.1, -6.58, 1.95, sz, porchGlowMat, false, false)
    westGlow.castShadow = false
  }
  const westSideLight = new THREE.PointLight(0xffcb7d, 1.35, 11.5, 1.5)
  westSideLight.position.set(-7.4, 3.2, -0.6)
  site.add(westSideLight)
  porchLights.push(westSideLight)

  // Rear (North) hillside garden uplight so the back elevation and lower walk-in closet level read clearly
  const rearGardenLight = new THREE.PointLight(0xffcc80, 1.25, 12, 1.5)
  rearGardenLight.position.set(0.5, 2.2, -7.2)
  site.add(rearGardenLight)
  porchLights.push(rearGardenLight)

  // Utility pole on front-right street corner (matches exterior-main.jpg!)
  addCyl(site, 0.13, 0.18, 8.2, 6.6, 4.0, 5.1, M.concrete, 10)

  // Lush Davao tropical trees framing the widened landscaped estate (pulled clear of side walls for full 360° side-by-side views!)
  trees.push(addTree(site, -13.2, -0.15, 2.4, 1.3, M))
  trees.push(addTree(site, -17.4, -0.15, 3.4, 1.45, M))
  trees.push(addTree(site, -13.4, -0.15, -3.8, 1.35, M))
  trees.push(addTree(site, -18.2, -0.15, -2.2, 1.55, M))
  trees.push(addTree(site, -13.8, -2.65, -13.2, 1.65, M))
  trees.push(addTree(site, -6.4, -2.65, -12.6, 1.45, M))
  trees.push(addTree(site, -0.4, -2.65, -13.4, 1.55, M))
  trees.push(addTree(site, 5.4, -2.65, -12.4, 1.45, M))
  trees.push(addTree(site, 12.6, -2.65, -13.0, 1.6, M))
  trees.push(addTree(site, 13.0, -0.15, -3.6, 1.35, M))
  trees.push(addTree(site, 17.6, -0.15, -1.8, 1.5, M))
  trees.push(addTree(site, 13.2, -0.15, 2.2, 1.2, M))
  trees.push(addTree(site, 17.8, -0.15, 3.6, 1.4, M))
  // Low flanking garden hedges along the expanded front estate boundary
  for (let i = 0; i < 8; i++) {
    const lx = -14.2 + i * 0.92
    const rx = 7.4 + i * 0.92
    const lb = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.32 + (i % 2) * 0.06, 0),
      i % 2 === 0 ? M.foliage : M.foliageDark,
    )
    lb.position.set(lx, 0.25, 4.8)
    lb.scale.set(1.3, 0.9, 0.9)
    lb.castShadow = true
    site.add(lb)
    bushes.push(lb)

    const rb = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.32 + ((i + 1) % 2) * 0.06, 0),
      i % 2 === 1 ? M.foliage : M.foliageDark,
    )
    rb.position.set(rx, 0.25, 4.8)
    rb.scale.set(1.3, 0.9, 0.9)
    rb.castShadow = true
    site.add(rb)
    bushes.push(rb)
  }

  // =========================================================================
  // 2. LOWER LEVEL / BASEMENT WALK-IN CLOSET (Under Master Suite: Y = -2.65..0)
  // =========================================================================
  // Slab & perimeter walls
  addBox(lower, 3.8, 0.18, 4.2, -2.9, -2.72, -3.2, M.oakFloor)
  // Cool periwinkle-blue closet walls
  addBox(lower, 3.8, 2.65, 0.18, -2.9, -1.35, -5.25, M.closetBlueWall)
  addBox(lower, 0.18, 2.65, 4.2, -4.75, -1.35, -3.2, M.closetBlueWall)
  addBox(lower, 0.18, 2.65, 4.2, -1.05, -1.35, -3.2, M.closetBlueWall)
  addBox(lower, 3.8, 2.65, 0.18, -2.9, -1.35, -1.15, M.closetBlueWall)
  // Floor-to-ceiling cream/light-oak built-in wardrobes & sliding doors (North & West walls)
  addBox(lower, 2.6, 2.45, 0.62, -3.1, -1.42, -4.85, M.whiteCabinet)
  addBox(lower, 0.62, 2.45, 2.5, -4.35, -1.42, -3.45, M.whiteCabinet)
  // Wardrobe seam lines & silver pulls
  for (let i = 0; i < 4; i++) {
    addBox(lower, 0.03, 0.24, 0.04, -4.0 + i * 0.62, -1.45, -4.52, M.chrome)
  }
  // Dark wood vanity/dresser console & curved black chair along East wall
  addBox(lower, 0.48, 0.82, 1.45, -1.42, -2.22, -3.3, M.mahogany)
  addCyl(lower, 0.22, 0.22, 0.45, -2.25, -2.4, -3.3, M.darkSteel, 10)
  // Louvered vent window on South-East side
  addBox(lower, 0.12, 1.3, 0.55, -1.12, -1.5, -1.7, M.woodSlat)
  // Circular modern LED ceiling ring in Lower Closet
  const closetRing = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.04, 10, 24), ceilingCoolGlow)
  closetRing.rotation.x = Math.PI / 2
  closetRing.position.set(-2.9, -0.18, -3.2)
  lower.add(closetRing)
  const closetLight = new THREE.PointLight(0xdcebff, 1.3, 6.5)
  closetLight.position.set(-2.9, -0.45, -3.2)
  lower.add(closetLight)
  ceilingLights.push(closetLight)

  // Internal L-shaped dark mahogany stairs descending from Master Bedroom to Lower Closet
  for (let i = 0; i < 11; i++) {
    const sy = -0.18 - i * 0.22
    if (i < 7) {
      addBox(lower, 0.85, 0.18, 0.26, -3.95, sy, -1.45 - i * 0.24, M.mahogany)
    } else {
      const k = i - 7
      addBox(lower, 0.28, 0.18, 0.85, -3.65 + k * 0.26, sy, -3.25, M.mahogany)
    }
  }

  // =========================================================================
  // 3. GROUND FLOOR (Y = 0.0 to 3.0)
  // =========================================================================
  // --- 3A. Floor Slabs (matched by room material) ---
  addBox(ground, 4.4, 0.16, 2.65, 3.8, -0.02, 3.48, M.mosaicCarport, false, true)     // SE Carport
  addBox(ground, 8.0, 0.16, 2.65, -2.4, -0.02, 3.48, M.terracottaFloor, false, true) // Full-width Porch / Lanai meeting West fence
  addBox(ground, 1.8, 0.16, 7.45, -5.5, -0.02, -1.55, M.concrete, false, true)       // West Dirty Kitchen + Outdoor CR
  addBox(ground, 6.2, 0.16, 3.45, -1.5, 0.02, 0.48, M.oakFloor, false, true)         // Living Room
  addBox(ground, 2.0, 0.16, 2.85, 2.6, 0.02, 0.78, M.oakFloor, false, true)          // Entry Foyer / Altar
  addBox(ground, 2.4, 0.16, 2.85, 4.8, 0.02, 0.78, M.bathBeigeTile, false, true)     // Under-stair Powder Room & Storage
  addBox(ground, 2.6, 0.16, 4.05, -0.1, 0.02, -3.2, M.oakFloor, false, true)         // Dining Area
  addBox(ground, 4.8, 0.16, 4.05, 3.6, 0.02, -3.2, M.kitchenTile, false, true)       // Kitchen & Stair base
  // Master Bedroom floor (leaving stairwell cutout around X=-4.4..-3.5, Z=-2.7..-1.3)
  addBox(ground, 2.1, 0.16, 4.05, -2.45, 0.02, -3.2, M.oakFloor, false, true)
  addBox(ground, 1.3, 0.16, 2.45, -4.0, 0.02, -4.0, M.bathBeigeTile, false, true)    // Master En-suite Bath

  // --- 3B. Covered Carport & Full-Width Covered Front Porch (Z = 2.2..4.8) ---
  // Continuous Porch/Carport Wood Ceiling (placed in roof group so Ground Floor Plan shows open porch!)
  addBox(roof, 12.2, 0.12, 2.75, -0.1, 2.94, 3.5, M.woodCeiling, false, true)
  // Twin rotating wood-blade ceiling fans on porch
  for (const fx of [-3.4, 0.2]) {
    const fan = new THREE.Group()
    fan.position.set(fx, 2.62, 3.45)
    addCyl(fan, 0.03, 0.03, 0.34, 0, 0.18, 0, M.darkSteel, 8)
    addCyl(fan, 0.14, 0.14, 0.09, 0, 0, 0, M.darkSteel, 12)
    for (let b = 0; b < 5; b++) {
      const a = (b / 5) * Math.PI * 2
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.02, 0.14), M.woodSlat)
      blade.position.set(Math.cos(a) * 0.34, 0, Math.sin(a) * 0.34)
      blade.rotation.y = -a
      fan.add(blade)
    }
    ground.add(fan)
    ceilingFans.push(fan)
  }
  // Porch & Carport lights (warm 3000K golden architectural glow)
  const carportDome = addCyl(ground, 0.2, 0.2, 0.07, 3.8, 2.86, 3.45, porchGlowMat, 16)
  carportDome.castShadow = false
  const pLight1 = new THREE.PointLight(0xffc978, 1.8, 11.5, 1.5)
  pLight1.position.set(3.8, 2.65, 3.45)
  const pLight2 = new THREE.PointLight(0xffc570, 1.6, 11.5, 1.5)
  pLight2.position.set(-2.2, 2.65, 3.45)
  ground.add(pLight1, pLight2)
  porchLights.push(pLight1, pLight2)

  // Stone-clad Arched Main Front Door Recess (X = 1.9..3.1, Z = 2.2)
  addBox(ground, 0.42, 2.92, 0.28, 1.85, 1.48, 2.22, M.stoneAccent)
  addBox(ground, 0.42, 2.92, 0.28, 3.15, 1.48, 2.22, M.stoneAccent)
  addBox(ground, 1.72, 0.65, 0.28, 2.5, 2.62, 2.22, M.stoneAccent)
  // Solid wood front door + black mesh screen with yellow horizontal stripe
  addBox(ground, 0.96, 2.18, 0.08, 2.5, 1.12, 2.15, M.mahogany)
  addBox(ground, 0.94, 2.16, 0.04, 2.5, 1.12, 2.28, M.darkSteel)
  addBox(ground, 0.92, 0.05, 0.05, 2.5, 1.05, 2.31, M.gold)
  // Carport right wall with exterior window & laundry washer
  addBox(ground, 2.75, 2.92, 0.22, 4.68, 1.48, 2.22, M.stoneAccent)
  addBox(ground, 1.15, 0.95, 0.26, 4.35, 1.55, 2.22, M.darkSteel)
  addBox(ground, 1.05, 0.85, 0.28, 4.35, 1.55, 2.22, M.clearGlass, false, false)
  addBox(ground, 0.58, 0.86, 0.58, 5.55, 0.48, 3.7, M.whiteCabinet) // washer

  // Porch Lounge Sofa (red-draped) + SW Outdoor Dining Table & 2 Benches
  addBox(ground, 1.65, 0.45, 0.78, -1.5, 0.3, 4.15, M.fabricRed)
  addBox(ground, 1.65, 0.48, 0.2, -1.5, 0.68, 4.46, M.fabricRed)
  // SW Outdoor Dining Nook (X = -4.6, Z = 3.55)
  addBox(ground, 1.55, 0.08, 0.82, -4.65, 0.76, 3.6, M.woodSlat)
  addBox(ground, 0.08, 0.72, 0.72, -5.3, 0.38, 3.6, M.darkSteel)
  addBox(ground, 0.08, 0.72, 0.72, -4.0, 0.38, 3.6, M.darkSteel)
  addBox(ground, 1.45, 0.06, 0.32, -4.65, 0.45, 2.92, M.woodSlat)
  addBox(ground, 1.45, 0.06, 0.32, -4.65, 0.45, 4.28, M.woodSlat)

  // 4-Panel Floor-to-Ceiling Black Aluminum Sliding Glass Wall (Living <-> Porch)
  addBox(ground, 4.85, 0.55, 0.2, -0.82, 2.66, 2.22, M.creamWall)
  addBox(ground, 0.16, 2.38, 0.16, -3.22, 1.2, 2.22, M.darkSteel)
  for (let p = 0; p < 4; p++) {
    const px = -2.6 + p * 1.18
    addBox(ground, 1.16, 2.3, 0.05, px, 1.2, 2.22, M.clearGlass, false, false)
    addBox(ground, 0.06, 2.34, 0.1, px + 0.58, 1.2, 2.22, M.darkSteel)
  }
  addBox(ground, 4.85, 0.08, 0.12, -0.82, 2.38, 2.22, M.darkSteel)
  // White round wall clock above glass sliders inside Living Room
  const clockMesh = addCyl(ground, 0.18, 0.18, 0.04, -0.8, 2.65, 2.09, M.whiteCabinet, 18)
  clockMesh.rotation.x = Math.PI / 2

  // --- 3C. West Side Dirty Kitchen Alley & Outdoor Service CR (X = -6.4..-4.6) ---
  addBox(ground, 1.85, 0.08, 7.5, -5.52, 2.86, -1.55, M.polycarbonate, false, false)
  // Concrete dirty kitchen counter along outer West wall
  addBox(ground, 0.62, 0.85, 4.4, -6.05, 0.46, -0.6, M.concrete)
  addBox(ground, 0.52, 0.05, 0.72, -6.02, 0.9, -0.8, M.chrome) // stainless sink
  addCyl(ground, 0.16, 0.16, 0.44, -6.02, 1.12, 0.9, M.fabricBlue, 12) // blue water dispenser
  // Outdoor Service CR at North end (Z = -5.2..-3.4)
  addBox(ground, 1.75, 2.82, 0.16, -5.52, 1.42, -5.22, M.concrete)
  addBox(ground, 0.85, 2.82, 0.16, -5.95, 1.42, -3.45, M.concrete)
  addBox(ground, 0.78, 2.12, 0.07, -5.12, 1.08, -3.45, M.mahogany) // CR door
  addToilet(ground, -5.65, 0.06, -4.85, 0, M)
  addCyl(ground, 0.03, 0.03, 0.55, -6.18, 1.95, -4.4, M.chrome, 8) // shower pipe

  // --- 3D. Entry Foyer / Home Altar + Under-Stair Powder Room ---
  // East wall of Living / West wall of Foyer: TV wall (south) + Curved Archway (north)
  addBox(ground, 0.18, 2.9, 1.85, 1.62, 1.48, 1.28, M.woodSlat)
  // Curved archway opening (Z = -0.6..+0.35): arch header + jambs
  addBox(ground, 0.2, 0.62, 1.05, 1.62, 2.62, -0.15, M.mahogany)
  addBox(ground, 0.22, 2.32, 0.14, 1.62, 1.18, 0.35, M.mahogany)
  addBox(ground, 0.22, 2.32, 0.14, 1.62, 1.18, -0.65, M.mahogany)
  // North wall of Foyer (Home Altar vertical wood slat wall)
  addBox(ground, 2.0, 2.9, 0.16, 2.6, 1.48, -0.62, M.woodSlat)
  // White floating altar shelf + golden bowl + wooden crucifix
  addBox(ground, 1.22, 0.06, 0.34, 2.65, 1.08, -0.38, M.whiteCabinet)
  addCyl(ground, 0.16, 0.1, 0.1, 2.65, 1.16, -0.36, M.gold, 12)
  addBox(ground, 0.07, 0.68, 0.04, 2.65, 1.85, -0.52, M.mahogany) // crucifix vertical
  addBox(ground, 0.42, 0.07, 0.04, 2.65, 2.0, -0.52, M.mahogany)  // crucifix horizontal
  // Geometric black-wire pendant light in Foyer
  const wirePend = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.24, 0),
    new THREE.MeshBasicMaterial({ color: 0x221c18, wireframe: true }),
  )
  wirePend.position.set(2.55, 2.48, 0.55)
  ground.add(wirePend)
  addCyl(ground, 0.06, 0.06, 0.12, 2.55, 2.48, 0.55, ceilingWarmGlow, 10)
  const foyerLight = new THREE.PointLight(0xffca78, 1.4, 7.5, 1.5)
  foyerLight.position.set(2.55, 2.35, 0.55)
  ground.add(foyerLight)
  ceilingLights.push(foyerLight)

  // Under-Stair Powder Room (East of Foyer: X = 3.6..6.0, Z = -0.6..2.2)
  // West yellow wall split around the Foyer -> Under-Stair Powder Room doorway (Z = 0.37..1.23)
  addBox(ground, 0.16, 2.9, 0.97, 3.62, 1.48, -0.115, M.yellowWall) // North wall segment
  addBox(ground, 0.16, 2.9, 0.97, 3.62, 1.48, 1.715, M.yellowWall)  // South wall segment
  addBox(ground, 0.16, 0.7, 0.86, 3.62, 2.58, 0.8, M.yellowWall)    // Header above doorway
  // Dark mahogany door frame (jambs, head casing & threshold)
  addBox(ground, 0.22, 2.1, 0.07, 3.62, 1.13, 0.405, M.mahogany)    // North jamb
  addBox(ground, 0.22, 2.1, 0.07, 3.62, 1.13, 1.195, M.mahogany)    // South jamb
  addBox(ground, 0.22, 0.07, 0.86, 3.62, 2.215, 0.8, M.mahogany)    // Top head casing
  addBox(ground, 0.18, 0.015, 0.72, 3.62, 0.105, 0.8, M.mahogany)   // Threshold
  // Paneled mahogany door leaf with dual-sided lever handles (hinged at North jamb, slightly ajar inward)
  const powderDoorPivot = new THREE.Group()
  powderDoorPivot.position.set(3.62, 0.11, 0.44)
  powderDoorPivot.rotation.y = 0.38 // gently ajar inward into the powder room
  addBox(powderDoorPivot, 0.06, 2.07, 0.72, 0, 1.035, 0.36, M.mahogany)   // Main door leaf
  addBox(powderDoorPivot, 0.074, 0.84, 0.48, 0, 1.49, 0.36, M.woodCeiling) // Upper wood panel
  addBox(powderDoorPivot, 0.074, 0.7, 0.48, 0, 0.54, 0.36, M.woodCeiling)  // Lower wood panel
  // Foyer-side & interior-side lever handles
  for (const side of [-1, 1]) {
    addBox(powderDoorPivot, 0.014, 0.18, 0.045, side * 0.037, 0.98, 0.62, M.darkSteel)
    addBox(powderDoorPivot, 0.036, 0.022, 0.022, side * 0.062, 0.98, 0.62, M.gold)
    addBox(powderDoorPivot, 0.018, 0.022, 0.11, side * 0.089, 0.98, 0.575, M.gold)
  }
  ground.add(powderDoorPivot)
  addBox(ground, 2.35, 2.9, 0.16, 4.82, 1.48, -0.62, M.yellowWall)
  addToilet(ground, 4.85, 0.08, -0.15, 0, M)
  addPedestalSink(ground, 4.05, 0.08, -0.25, 0, M)
  const powderLight = new THREE.PointLight(0xffcb78, 1.15, 6.0, 1.5)
  powderLight.position.set(4.65, 2.2, 0.35)
  ground.add(powderLight)
  ceilingLights.push(powderLight)

  // --- 3E. Living Room (X = -4.6..+1.6, Z = -1.2..+2.2) ---
  // West Stone-Brick Accent Wall + Window + Carved Wood Frieze Valance
  addBox(ground, 0.22, 2.9, 3.45, -4.6, 1.48, 0.5, M.stoneAccent)
  addBox(ground, 0.26, 1.15, 1.25, -4.6, 1.48, 0.5, M.darkSteel)
  addBox(ground, 0.28, 1.04, 1.14, -4.6, 1.48, 0.5, M.clearGlass, false, false)
  // Signature Carved Wooden Frieze Valance crowning the West wall
  addBox(ground, 0.18, 0.42, 3.15, -4.42, 2.38, 0.5, M.carvedFrieze)

  // North Wood-Tile Accent Wall (separating Living Room & Master Suite)
  addBox(ground, 2.1, 2.9, 0.18, -3.55, 1.48, -1.2, M.woodTileWall)
  addBox(ground, 0.9, 2.9, 0.18, -1.7, 1.48, -1.2, M.woodTileWall)
  // Master Bedroom door header & dark wood frame at X = -2.45
  addBox(ground, 0.95, 0.65, 0.2, -2.45, 2.6, -1.2, M.woodTileWall)
  addBox(ground, 0.08, 2.28, 0.22, -2.92, 1.16, -1.2, M.mahogany)
  addBox(ground, 0.08, 2.28, 0.22, -1.98, 1.16, -1.2, M.mahogany)

  // Living Room Furniture (Dark leather sofa, swivel recliner, coffee table, globe floor lamp, marble TV console)
  // 3-seat dark leather sofa against West stone wall
  addBox(ground, 0.88, 0.44, 2.25, -3.95, 0.3, 0.52, M.leatherDark)
  addBox(ground, 0.24, 0.54, 2.25, -4.28, 0.72, 0.52, M.leatherDark)
  for (let c = 0; c < 3; c++) {
    addBox(ground, 0.16, 0.34, 0.42, -4.08, 0.68, -0.15 + c * 0.65, M.fabricCream)
  }
  // Plush swivel recliner
  addCyl(ground, 0.34, 0.36, 0.08, -2.75, 0.12, -0.15, M.darkSteel, 14)
  addBox(ground, 0.78, 0.42, 0.78, -2.75, 0.38, -0.15, M.leatherDark)
  addBox(ground, 0.78, 0.62, 0.22, -2.98, 0.78, -0.15, M.leatherDark)
  // Dark wood coffee table
  addBox(ground, 0.65, 0.38, 0.95, -2.72, 0.26, 1.08, M.mahogany)
  // White Globe Floor Lamp (controlled by Living lamp switch!)
  addCyl(ground, 0.14, 0.16, 0.04, -4.15, 0.1, 1.75, M.darkSteel, 12)
  addCyl(ground, 0.02, 0.02, 1.25, -4.15, 0.74, 1.75, M.darkSteel, 8)
  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 14), livingLampBulb)
  globe.position.set(-4.15, 1.44, 1.75)
  ground.add(globe)
  const livingLampLight = new THREE.PointLight(0xffbe62, 2.1, 10.5, 1.45)
  livingLampLight.position.set(-3.95, 1.55, 1.65)
  ground.add(livingLampLight)

  // East TV Wall (White veined marble + flatscreen TV + carved mahogany console)
  addBox(ground, 0.08, 2.2, 1.65, 1.5, 1.55, 1.22, M.marble)
  addBox(ground, 0.08, 0.85, 1.38, 1.44, 1.52, 1.22, M.darkSteel)
  addBox(ground, 0.48, 0.68, 1.72, 1.28, 0.42, 1.22, M.mahogany)

  // Living Room 3-Ring Sculptural LED Chandelier + Cove Light
  const ringGroup = new THREE.Group()
  ringGroup.position.set(-1.5, 2.74, 0.55)
  const ringSpecs: [number, number, number, number][] = [
    [0.36, 0, 0, 0],
    [0.26, 0.22, -0.05, 0.15],
    [0.2, -0.18, -0.09, -0.12],
  ]
  for (const [r, rx, ry, rz] of ringSpecs) {
    const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.026, 10, 28), ceilingWarmGlow)
    t.rotation.x = Math.PI / 2
    t.position.set(rx, ry, rz)
    ringGroup.add(t)
  }
  ground.add(ringGroup)
  const livLight = new THREE.PointLight(0xffcc7e, 2.2, 12.5, 1.45)
  livLight.position.set(-1.5, 2.45, 0.55)
  ground.add(livLight)
  ceilingLights.push(livLight)

  // --- 3F. Kitchen & Dining + Grand Mahogany U-Turn Staircase ---
  // Rear North Wall (Kitchen + Dining)
  addBox(ground, 7.4, 2.9, 0.2, 2.3, 1.48, -5.22, M.creamWall)
  // Decorative grilled kitchen window (North wall)
  addBox(ground, 1.35, 0.85, 0.24, 2.35, 1.55, -5.22, M.darkSteel)
  addBox(ground, 1.25, 0.75, 0.26, 2.35, 1.55, -5.22, M.clearGlass, false, false)
  // Dining West partition wall (separating Dining from Master Suite) + Floral Painting + Grilled Window
  addBox(ground, 0.18, 2.9, 4.05, -1.42, 1.48, -3.2, M.creamWall)
  addBox(ground, 0.06, 0.95, 0.65, -1.3, 1.65, -2.2, M.artFloral)
  addBox(ground, 1.05, 1.25, 0.24, -0.65, 1.55, -5.22, M.darkSteel)
  addBox(ground, 0.95, 1.15, 0.26, -0.65, 1.55, -5.22, M.clearGlass, false, false)

  // 6-Seat Solid Wood Dining Table + 6 Geometric Wood Chairs + Twin White Dome Pendants
  addBox(ground, 1.15, 0.08, 2.1, -0.15, 0.78, -3.05, M.woodCeiling)
  addBox(ground, 0.1, 0.74, 0.1, -0.62, 0.39, -3.95, M.woodCeiling)
  addBox(ground, 0.1, 0.74, 0.1, 0.32, 0.39, -3.95, M.woodCeiling)
  addBox(ground, 0.1, 0.74, 0.1, -0.62, 0.39, -2.15, M.woodCeiling)
  addBox(ground, 0.1, 0.74, 0.1, 0.32, 0.39, -2.15, M.woodCeiling)
  const chairPos: [number, number, number][] = [
    [-0.85, -3.55, Math.PI / 2],
    [-0.85, -2.55, Math.PI / 2],
    [0.55, -3.55, -Math.PI / 2],
    [0.55, -2.55, -Math.PI / 2],
    [-0.15, -4.25, 0],
    [-0.15, -1.85, Math.PI],
  ]
  for (const [cx, cz, ry] of chairPos) {
    const ch = new THREE.Group()
    ch.position.set(cx, 0.08, cz)
    ch.rotation.y = ry
    addBox(ch, 0.48, 0.06, 0.46, 0, 0.44, 0, M.woodCeiling)
    addBox(ch, 0.48, 0.36, 0.06, 0, 0.68, -0.2, M.woodCeiling)
    addBox(ch, 0.05, 0.44, 0.05, -0.2, 0.22, -0.18, M.woodCeiling)
    addBox(ch, 0.05, 0.44, 0.05, 0.2, 0.22, -0.18, M.woodCeiling)
    addBox(ch, 0.05, 0.44, 0.05, -0.2, 0.22, 0.18, M.woodCeiling)
    addBox(ch, 0.05, 0.44, 0.05, 0.2, 0.22, 0.18, M.woodCeiling)
    ground.add(ch)
  }
  // Twin white dome pendants over Dining Table
  for (const pz of [-3.45, -2.55]) {
    addCyl(ground, 0.015, 0.015, 0.7, -0.15, 2.58, pz, M.darkSteel, 6)
    addCyl(ground, 0.07, 0.22, 0.18, -0.15, 2.18, pz, ceilingWarmGlow, 14)
  }

  // Fluted Vertical Wood-Slat Breakfast Bar Peninsula + Granite Top + 3 Round Barstools + 3-Light Pendant
  addBox(ground, 0.62, 0.96, 1.55, 1.38, 0.56, -3.05, M.flutedWood)
  addBox(ground, 0.76, 0.06, 1.66, 1.38, 1.06, -3.05, M.granite)
  for (let s = 0; s < 3; s++) {
    const sz = -3.55 + s * 0.5
    addCyl(ground, 0.18, 0.18, 0.06, 0.88, 0.68, sz, M.woodSlat, 12)
    addCyl(ground, 0.03, 0.06, 0.64, 0.88, 0.36, sz, M.darkSteel, 8)
  }
  // 3-light industrial bar pendant
  addBox(ground, 0.12, 0.08, 1.05, 1.38, 2.28, -3.05, M.darkSteel)
  for (const lz of [-3.4, -3.05, -2.7]) {
    addBox(ground, 0.14, 0.18, 0.14, 1.38, 2.14, lz, ceilingWarmGlow, false, false)
  }

  // L-Shaped Dark Mahogany Kitchen Cabinets (North & East walls) + Granite + Sink + Stove + Silver Fridge
  // North counter & upper cabinets
  addBox(ground, 2.85, 0.88, 0.68, 2.75, 0.52, -4.78, M.mahogany)
  addBox(ground, 2.9, 0.06, 0.72, 2.75, 0.98, -4.78, M.granite)
  addBox(ground, 0.82, 0.04, 0.52, 2.35, 1.02, -4.78, M.chrome) // double sink
  addBox(ground, 2.85, 0.85, 0.38, 2.75, 2.42, -4.92, M.mahogany)
  // East counter (cooktop + range hood) & tall silver fridge
  addBox(ground, 0.68, 0.88, 2.2, 3.85, 0.52, -3.35, M.mahogany)
  addBox(ground, 0.72, 0.06, 2.25, 3.85, 0.98, -3.35, M.granite)
  addBox(ground, 0.52, 0.04, 0.76, 3.84, 1.02, -3.55, M.darkSteel) // gas cooktop
  addBox(ground, 0.48, 0.14, 0.85, 3.92, 1.92, -3.55, M.chrome)     // range hood
  addBox(ground, 0.42, 0.85, 2.1, 3.98, 2.42, -3.35, M.mahogany)
  // Brushed silver refrigerator
  addBox(ground, 0.74, 1.85, 0.76, 3.82, 1.0, -1.85, M.chrome)

  // Kitchen flush circular ceiling light
  const kitLamp = addCyl(ground, 0.24, 0.24, 0.08, 2.65, 2.86, -3.3, ceilingCoolGlow, 16)
  kitLamp.castShadow = false
  const kitLight = new THREE.PointLight(0xffcf82, 2.1, 12, 1.45)
  kitLight.position.set(1.6, 2.5, -3.2)
  ground.add(kitLight)
  ceilingLights.push(kitLight)

  // Grand Mahogany U-Turn Staircase (East wall X = 4.35..5.95, climbs North -> U-turn -> South to 2F Gallery!)
  // Flight 1 (West side of stairwell: X = 4.65, Z = -1.6 -> -4.2)
  for (let i = 0; i < 8; i++) {
    addBox(ground, 0.92, 0.19, 0.3, 4.68, 0.16 + i * 0.19, -1.55 - i * 0.3, M.mahogany)
  }
  // Mid-landing (Z = -4.55)
  addBox(ground, 1.75, 0.18, 1.0, 5.12, 1.66, -4.55, M.mahogany)
  // Flight 2 (East side of stairwell: X = 5.55, climbing South from Z = -4.0 -> +0.2 up to Y = 3.05)
  for (let i = 0; i < 8; i++) {
    addBox(ground, 0.92, 0.19, 0.34, 5.54, 1.75 + i * 0.17, -3.85 + i * 0.44, M.mahogany)
  }
  // Baluster railing along Flight 1 & top stairwell
  addRailingSegment(ground, 4.24, -1.55, 4.24, -3.9, 0.25, 0.95, M.mahogany)
  // Colorful abstract canvas on East stairwell wall (seen in vid2!)
  addBox(ground, 0.06, 1.15, 0.82, 5.96, 3.65, -1.8, M.artColorful)

  // --- 3G. Master Suite (NW Ground Floor: X = -4.6..-1.4, Z = -5.2..-1.2) ---
  addBox(ground, 3.25, 2.9, 0.2, -3.0, 1.48, -5.22, M.creamWall)
  addBox(ground, 0.18, 2.9, 4.05, -4.6, 1.48, -3.2, M.creamWall)
  // Queen Bed in NE alcove with signature CURVED WAVY VERTICAL-SLAT HEADBOARD!
  addBox(ground, 1.65, 0.36, 2.05, -2.35, 0.26, -4.05, M.woodCeiling)
  addBox(ground, 1.56, 0.24, 1.94, -2.35, 0.56, -4.05, M.fabricOlive)
  addBox(ground, 0.62, 0.14, 0.34, -2.68, 0.72, -4.78, M.fabricCream)
  addBox(ground, 0.62, 0.14, 0.34, -2.02, 0.72, -4.78, M.fabricCream)
  // Wavy slatted headboard built from vertical timber slats following a sine wave!
  for (let s = 0; s < 17; s++) {
    const t = s / 16
    const sx = -3.15 + t * 1.6
    const waveH = 1.65 + Math.sin(t * Math.PI * 2.1 + 0.5) * 0.26
    addBox(ground, 0.07, waveH, 0.06, sx, 0.25 + waveH / 2, -5.06, M.flutedWood)
  }
  // Twin round warm bedside sconces on headboard
  addCyl(ground, 0.08, 0.08, 0.05, -2.85, 1.52, -5.0, ceilingWarmGlow, 12)
  addCyl(ground, 0.08, 0.08, 0.05, -1.85, 1.52, -5.0, ceilingWarmGlow, 12)
  // Internal mahogany railing guarding stairs down to Lower Walk-in Closet!
  addRailingSegment(ground, -3.45, -1.35, -3.45, -2.75, 0.08, 0.92, M.mahogany)
  addRailingSegment(ground, -3.45, -2.75, -4.45, -2.75, 0.08, 0.92, M.mahogany)

  // Master En-Suite Bathroom (NW corner: X = -4.55..-3.2, Z = -5.15..-3.0)
  addBox(ground, 0.14, 2.85, 2.2, -3.22, 1.46, -4.1, M.creamWall)
  // 3D Geometric Cube/Chevron Shower Wall + Frosted-Glass Black Sliding Enclosure
  addBox(ground, 1.32, 2.6, 0.06, -3.9, 1.35, -5.08, M.bath3DTile)
  addBox(ground, 0.06, 2.6, 1.25, -4.48, 1.35, -4.45, M.bath3DTile)
  addBox(ground, 1.25, 2.15, 0.05, -3.9, 1.15, -3.82, M.frostedGlass, false, false)
  addBox(ground, 1.28, 0.06, 0.08, -3.9, 2.22, -3.82, M.darkSteel)
  addCyl(ground, 0.14, 0.14, 0.03, -3.85, 2.35, -4.45, M.chrome, 14) // rain shower head
  addToilet(ground, -3.58, 0.08, -3.32, -Math.PI / 2, M)
  const masLight = new THREE.PointLight(0xffca7a, 1.8, 9.5, 1.5)
  masLight.position.set(-2.5, 2.55, -3.4)
  ground.add(masLight)
  ceilingLights.push(masLight)

  // =========================================================================
  // 4. SECOND FLOOR: 2F PANORAMIC GALLERY + 2F LOFT STUDIO + 2F BATH (Y = 3.05..6.0)
  // =========================================================================
  // 2F Floor Slab (X = -1.25..+6.0, Z = -5.15..+2.5) with stairwell cutout on SE
  addBox(upper, 7.25, 0.18, 5.4, 2.38, 3.0, -2.45, M.oakFloor, false, true)
  addBox(upper, 5.5, 0.18, 2.3, 1.5, 3.0, 1.35, M.oakFloor, false, true)
  // 2F Cantilevered Blue-Grey Facade Box (South wall at Z = +2.48 — signature front exterior!)
  addBox(upper, 7.4, 0.42, 0.24, 2.45, 3.22, 2.48, M.blueGreyFacade)
  addBox(upper, 7.4, 0.35, 0.55, 2.45, 5.02, 2.62, M.blueGreyFacade) // cantilevered drip ledge
  addBox(upper, 7.2, 0.82, 0.24, 2.45, 5.52, 2.42, M.woodSlat)       // warm upper timber soffit band
  addBox(upper, 0.35, 2.95, 0.45, 5.95, 4.5, 2.48, M.blueGreyFacade) // right facade fin
  // Full South Bank of Black-Framed Awning/Casement Panoramic Windows (2F Gallery!)
  for (let w = 0; w < 6; w++) {
    const wx = -0.55 + w * 1.15
    addBox(upper, 1.08, 1.52, 0.06, wx, 4.18, 2.44, M.clearGlass, false, false)
    addBox(upper, 0.07, 1.58, 0.12, wx + 0.56, 4.18, 2.44, M.darkSteel)
    addBox(upper, 1.14, 0.06, 0.12, wx, 4.38, 2.44, M.darkSteel)
  }
  addBox(upper, 7.1, 0.08, 0.12, 2.4, 4.94, 2.44, M.darkSteel)
  addBox(upper, 7.1, 0.08, 0.12, 2.4, 3.42, 2.44, M.darkSteel)

  // 2F Gallery Hall Interior Details
  addBox(upper, 0.06, 0.9, 1.25, 1.0, 4.55, 0.28, M.artMono) // B&W abstract canvas
  addBox(upper, 0.95, 0.72, 0.45, -0.35, 3.44, 0.65, M.darkSteel) // black side table
  // 5 Dark Wood Steps climbing UP from 2F Gallery (Y=3.05) to Split-Level 2F Balcony (Y=3.75)
  for (let s = 0; s < 5; s++) {
    addBox(upper, 0.28, 0.14, 1.1, -0.95 - s * 0.24, 3.16 + s * 0.14, 1.55, M.mahogany)
  }
  // Diamond-lattice balcony door frame at top of steps
  addBox(upper, 0.08, 2.15, 0.95, -1.95, 4.82, 1.55, M.clearGlass, false, false)
  addBox(upper, 0.1, 2.18, 0.08, -1.95, 4.82, 1.08, M.mahogany)
  addBox(upper, 0.1, 2.18, 0.08, -1.95, 4.82, 2.02, M.mahogany)

  // --- 4B. 2F LOFT BEDROOM (ANDREW'S STUDIO: X = -1.2..+4.3, Z = -5.05..+0.25) ---
  // South divider wall (between Gallery Hall & Loft Bedroom) with doorway at X = 2.0
  addBox(upper, 2.7, 2.9, 0.16, 0.15, 4.52, 0.25, M.creamWall)
  addBox(upper, 1.85, 2.9, 0.16, 3.45, 4.52, 0.25, M.creamWall)
  addBox(upper, 1.1, 0.68, 0.16, 2.0, 5.62, 0.25, M.creamWall)
  // North charcoal wall & East charcoal wall
  addBox(upper, 7.25, 2.9, 0.2, 2.38, 4.52, -5.1, M.charcoalWall)
  addBox(upper, 0.16, 2.9, 5.35, 4.35, 4.52, -2.4, M.charcoalWall)
  // West Slate-Blue Wall with Cream Wainscoting & WIDE BALCONY-VIEW SLIDING WINDOW!
  addBox(upper, 0.18, 0.95, 5.35, -1.2, 3.56, -2.4, M.creamWall)       // cream wainscoting base
  addBox(upper, 0.18, 1.95, 1.35, -1.2, 4.98, -4.4, M.slateBlueWall)   // north pier
  addBox(upper, 0.18, 1.95, 1.35, -1.2, 4.98, -0.4, M.slateBlueWall)   // south pier
  addBox(upper, 0.18, 0.82, 2.75, -1.2, 5.56, -2.4, M.slateBlueWall)   // header above window
  // Wide black-framed sliding window looking directly out onto 2F Balcony!
  addBox(upper, 0.08, 1.12, 2.65, -1.2, 4.58, -2.4, M.clearGlass, false, false)
  addBox(upper, 0.12, 0.07, 2.72, -1.2, 5.14, -2.4, M.darkSteel)
  addBox(upper, 0.12, 0.07, 2.72, -1.2, 4.02, -2.4, M.darkSteel)
  addBox(upper, 0.12, 1.12, 0.06, -1.2, 4.58, -2.4, M.darkSteel)
  // Floating wood shelf & cute round wall clock above window
  addBox(upper, 0.24, 0.06, 0.95, -1.02, 5.38, -3.55, M.woodCeiling)
  const loftClock = addCyl(upper, 0.14, 0.14, 0.04, -1.08, 5.42, -2.55, M.whiteCabinet, 16)
  loftClock.rotation.z = Math.PI / 2

  // CUSTOM ELEVATED WHITE-METAL & WOOD LOFT BED + WORKSTATION DESK + PRIVATE LOFT STAIRS!
  // Loft bed platform at Y = 4.78 (North end: X = -1.0..+2.6, Z = -4.95..-3.55)
  addBox(upper, 3.5, 0.14, 1.38, 0.8, 4.78, -4.25, M.woodCeiling)
  addBox(upper, 3.35, 0.22, 1.24, 0.8, 4.96, -4.25, M.fabricCream) // mattress
  addBox(upper, 0.55, 0.14, 0.38, -0.45, 5.12, -4.25, M.fabricBlue) // pillow
  // White steel loft bed posts & geometric safety guardrail
  addBox(upper, 0.08, 2.2, 0.08, -0.92, 4.2, -3.58, M.whiteCabinet)
  addBox(upper, 0.08, 2.2, 0.08, 2.52, 4.2, -3.58, M.whiteCabinet)
  addBox(upper, 3.5, 0.06, 0.06, 0.8, 5.35, -3.58, M.whiteCabinet)
  addBox(upper, 3.5, 0.06, 0.06, 0.8, 5.08, -3.58, M.whiteCabinet)
  for (let r = 0; r < 6; r++) {
    addBox(upper, 0.05, 0.52, 0.05, -0.6 + r * 0.58, 5.1, -3.58, M.whiteCabinet)
  }
  // Built-in workstation desk, PC monitor & swivel office chair UNDER the loft bed!
  addBox(upper, 2.1, 0.06, 0.72, 1.25, 3.82, -4.55, M.woodSlat)
  addBox(upper, 0.65, 0.38, 0.05, 1.35, 4.14, -4.75, M.darkSteel) // PC monitor
  addBox(upper, 0.52, 0.42, 0.36, 0.45, 4.32, -4.85, M.whiteCabinet) // AC unit
  addCyl(upper, 0.24, 0.24, 0.48, 1.25, 3.36, -3.95, M.darkSteel, 10) // swivel chair
  addBox(upper, 0.46, 0.55, 0.1, 1.25, 3.88, -3.72, M.fabricBlue)
  // Private dark-wood storage staircase climbing up to the Loft Bed (East side of loft: X = 2.65..3.55)
  for (let s = 0; s < 6; s++) {
    const sh = 0.28 * (s + 1)
    addBox(upper, 0.82, sh, 0.28, 3.05, 3.1 + sh / 2, -2.65 - s * 0.28, M.mahogany)
  }

  // Center Loft Bedroom Furniture (Low warm-wood coffee table, blue round pouf, East TV console + neon art)
  addBox(upper, 0.72, 0.42, 0.98, 0.65, 3.3, -2.05, M.woodSlat)
  addCyl(upper, 0.24, 0.24, 0.36, 0.1, 3.26, -1.15, M.fabricBlue, 16)
  // East Charcoal Wall TV + Console + Vibrant Neon Abstract Art
  addBox(upper, 0.42, 0.55, 1.55, 4.02, 3.36, -1.35, M.mahogany)
  addBox(upper, 0.06, 0.72, 1.25, 4.22, 4.35, -1.35, M.darkSteel)
  addBox(upper, 0.05, 1.15, 0.78, 4.22, 4.65, -2.75, M.artNeon)

  // Signature Cool-Blue Recessed LED Cove Ceiling in 2F Loft Studio!
  addBox(upper, 4.5, 0.05, 0.08, 1.5, 5.82, -4.45, blueCoveMat, false, false)
  addBox(upper, 4.5, 0.05, 0.08, 1.5, 5.82, -0.35, blueCoveMat, false, false)
  addBox(upper, 0.08, 0.05, 4.15, -0.72, 5.82, -2.4, blueCoveMat, false, false)
  addBox(upper, 0.08, 0.05, 4.15, 3.72, 5.82, -2.4, blueCoveMat, false, false)
  const blueCoveLight = new THREE.PointLight(0x63b8ff, 1.45, 9)
  blueCoveLight.position.set(1.5, 5.55, -2.3)
  upper.add(blueCoveLight)
  const loftMainLamp = addCyl(upper, 0.24, 0.24, 0.06, 1.5, 5.88, -2.3, ceilingCoolGlow, 16)
  loftMainLamp.castShadow = false

  // --- 4C. 2F En-Suite Bathroom (NE corner of 2F: X = 4.35..6.0, Z = -5.05..-1.5) ---
  addBox(upper, 1.65, 2.9, 0.16, 5.18, 4.52, -1.5, M.bathBeigeTile)
  addBox(upper, 1.65, 2.6, 0.06, 5.18, 4.4, -4.98, M.bathBeigeTile)
  // Frosted-glass black-framed sliding rain shower + awning window
  addBox(upper, 1.55, 2.15, 0.05, 5.18, 4.18, -3.55, M.frostedGlass, false, false)
  addBox(upper, 1.58, 0.06, 0.08, 5.18, 5.26, -3.55, M.darkSteel)
  addCyl(upper, 0.14, 0.14, 0.03, 5.25, 5.42, -4.35, M.chrome, 14)
  addBox(upper, 0.65, 0.62, 0.24, 5.18, 4.95, -5.1, M.clearGlass, false, false)
  addToilet(upper, 5.38, 3.1, -2.25, -Math.PI / 2, M)
  addPedestalSink(upper, 5.38, 3.1, -3.05, -Math.PI / 2, M)
  const bath2fLight = new THREE.PointLight(0xffca7a, 1.5, 7.5, 1.5)
  bath2fLight.position.set(5.15, 5.45, -3.3)
  upper.add(bath2fLight)
  ceilingLights.push(bath2fLight)

  // =========================================================================
  // 5. SPLIT-LEVEL ELEVATED 2F COVERED BALCONY / TERRACE (Y = 3.75..6.25)
  // =========================================================================
  // Wood-plank elevated terrace deck (5 steps higher than 2F Gallery!)
  addBox(balcony, 4.45, 0.22, 7.85, -3.45, 3.68, -1.15, M.oakFloor, true, true)
  // Corrugated Burgundy Cladding on East Wall separating Balcony & Loft Studio (around window!)
  addBox(balcony, 0.08, 2.45, 1.45, -1.3, 4.98, -4.35, M.burgundyClad)
  addBox(balcony, 0.08, 2.45, 1.45, -1.3, 4.98, -0.35, M.burgundyClad)
  addBox(balcony, 0.08, 0.95, 2.75, -1.3, 4.25, -2.35, M.burgundyClad)
  // Warm stained timber balustrades wrapping South, West, and North edges
  addRailingSegment(balcony, -5.6, 2.7, -1.95, 2.7, 3.78, 1.02, M.woodSlat)  // South rail
  addRailingSegment(balcony, -5.6, 2.7, -5.6, -5.0, 3.78, 1.02, M.woodSlat)  // West rail
  addRailingSegment(balcony, -5.6, -5.0, -1.3, -5.0, 3.78, 1.02, M.woodSlat) // North rail
  // Corner timber canopy posts supporting the polycarbonate skylight roof
  const balPosts: [number, number][] = [
    [-5.58, 2.68],
    [-5.58, -1.15],
    [-5.58, -4.96],
    [-1.35, 2.68],
    [-1.35, -4.96],
  ]
  for (const [bx, bz] of balPosts) {
    addBox(balcony, 0.14, 2.38, 0.14, bx, 4.95, bz, M.mahogany)
  }
  // Translucent Corrugated Polycarbonate Skylight Roof on Dark Steel Rafters
  const canopyGroup = new THREE.Group()
  canopyGroup.position.set(-3.48, 6.12, -1.15)
  canopyGroup.rotation.z = 0.08 // gentle outward slope toward West
  addBox(canopyGroup, 4.75, 0.04, 8.2, 0, 0.05, 0, M.polycarbonate, false, false)
  // Dark steel cross rafters
  for (let r = 0; r < 7; r++) {
    addBox(canopyGroup, 4.78, 0.09, 0.07, 0, 0, -3.9 + r * 1.3, M.darkSteel)
  }
  addBox(canopyGroup, 0.1, 0.14, 8.2, -2.35, 0, 0, M.darkSteel)
  addBox(canopyGroup, 0.1, 0.14, 8.2, 2.35, 0, 0, M.darkSteel)
  balcony.add(canopyGroup)

  // Warm 2F Balcony canopy pendant & soft terrace glow so the left upper level reads crisply in Full House mode
  const balconyBulb = addCyl(balcony, 0.14, 0.14, 0.08, -3.4, 5.88, -0.8, porchGlowMat, 14)
  balconyBulb.castShadow = false
  const balconyLight = new THREE.PointLight(0xffcb7d, 1.5, 10, 1.5)
  balconyLight.position.set(-3.4, 5.55, -0.8)
  balcony.add(balconyLight)
  porchLights.push(balconyLight)

  // Balcony Furniture (Outdoor dark media console, blue modern accent chairs, black bistro chair, wooden recliner)
  addBox(balcony, 0.45, 0.56, 1.35, -1.62, 4.06, -1.9, M.darkSteel)
  addBox(balcony, 0.06, 0.62, 0.96, -1.56, 4.65, -1.9, M.darkSteel) // outdoor TV
  const balChairs: [number, number, number, THREE.Material][] = [
    [-2.5, -2.2, 0.5, M.fabricBlue],
    [-2.4, -0.6, -0.4, M.fabricBlue],
    [-3.8, -1.6, 0.8, M.fabricBlue],
    [-4.3, -2.8, 0.4, M.darkSteel],
    [-4.2, 0.9, -0.6, M.woodSlat], // wooden folding lounge chair
  ]
  for (const [cx, cz, ry, mat] of balChairs) {
    const ch = new THREE.Group()
    ch.position.set(cx, 3.79, cz)
    ch.rotation.y = ry
    addBox(ch, 0.54, 0.07, 0.52, 0, 0.44, 0, mat)
    addBox(ch, 0.54, 0.46, 0.07, 0, 0.72, -0.22, mat)
    addCyl(ch, 0.025, 0.025, 0.44, -0.2, 0.22, -0.2, M.woodCeiling, 6)
    addCyl(ch, 0.025, 0.025, 0.44, 0.2, 0.22, -0.2, M.woodCeiling, 6)
    addCyl(ch, 0.025, 0.025, 0.44, -0.2, 0.22, 0.2, M.woodCeiling, 6)
    addCyl(ch, 0.025, 0.025, 0.44, 0.2, 0.22, 0.2, M.woodCeiling, 6)
    balcony.add(ch)
  }

  // Animated Roll-Down Sheer Sun Shades (Balcony West & South + Porch Sliders — controlled by Sun shading switch!)
  const makeShade = (parent: THREE.Object3D, w: number, h: number, x: number, topY: number, z: number, rotY = 0) => {
    const geo = new THREE.PlaneGeometry(w, h)
    geo.translate(0, -h / 2, 0) // pivot from top bar so scale.y rolls smoothly down!
    const m = new THREE.Mesh(geo, M.sheerShade)
    m.position.set(x, topY, z)
    m.rotation.y = rotY
    m.scale.y = 0.06
    parent.add(m)
    sunShades.push(m)
  }
  makeShade(balcony, 7.4, 2.0, -5.52, 5.9, -1.15, Math.PI / 2)
  makeShade(balcony, 3.6, 2.0, -3.75, 5.9, 2.62, 0)
  makeShade(ground, 4.7, 2.25, -0.82, 2.36, 2.12, 0)

  // =========================================================================
  // 6. REMOVABLE MAIN ROOFS (Upper Shed Roof + Ground Porch Corrugated Roof)
  // =========================================================================
  // Ground-floor front corrugated metal roof visible from 2F Gallery windows!
  const porchRoof = addBox(roof, 12.6, 0.22, 3.0, -0.1, 3.12, 3.62, M.corrugatedRoof)
  porchRoof.rotation.x = 0.05
  // Dark front & West corner fascia trim matching exterior-main.jpg & IMG_5475.MOV
  addBox(roof, 12.7, 0.34, 0.16, -0.1, 3.04, 5.06, M.roofDark)
  addBox(roof, 0.16, 0.34, 3.02, -6.42, 3.04, 3.63, M.roofDark)
  // Main 2F upper sloped roof over 2F Gallery + 2F Loft Studio + 2F Bath
  const mainRoof = addBox(roof, 7.8, 0.24, 8.2, 2.4, 6.18, -1.2, M.roofDark)
  mainRoof.rotation.x = -0.05
  // Crisp light vented architectural soffit underside matching exterior-main.jpg
  const mainSoffit = addBox(roof, 7.65, 0.05, 8.05, 2.4, 6.03, -1.2, M.soffitLight, false, true)
  mainSoffit.rotation.x = -0.05
  addBox(roof, 7.9, 0.28, 0.18, 2.4, 6.32, 2.85, M.darkSteel) // front roof fascia
  addBox(roof, 7.9, 0.24, 0.16, 2.4, 5.95, -5.3, M.darkSteel) // rear roof fascia
  // Front porch timber columns matching exterior-main.jpg
  addBox(ground, 0.18, 2.85, 0.18, 1.7, 1.44, 4.72, M.mahogany)
  addBox(ground, 0.18, 2.85, 0.18, 5.95, 1.44, 4.72, M.mahogany)

  // =========================================================================
  // 7. SMOOTH FLOOR-SLICING LIFT/FADE & AMBIENT ANIMATION CONTROLLERS
  // =========================================================================
  // Isolate materials per sliceable level so each floor can smoothly lift & fade independently!
  type SliceKey = 'site' | 'ground' | 'upper' | 'balcony' | 'roof'
  interface LevelMatEntry {
    mat: THREE.Material
    baseOpacity: number
    baseTransparent: boolean
    baseDepthWrite: boolean
  }
  interface LevelSliceState {
    group: THREE.Group
    liftY: number
    alpha: number
    target: number
    mats: LevelMatEntry[]
    lights: THREE.PointLight[]
  }

  const ceilingWarmClones: THREE.MeshStandardMaterial[] = [ceilingWarmGlow]
  const ceilingCoolClones: THREE.MeshStandardMaterial[] = [ceilingCoolGlow]
  const blueCoveClones: THREE.MeshStandardMaterial[] = [blueCoveMat]
  const livingLampClones: THREE.MeshStandardMaterial[] = [livingLampBulb]
  const porchGlowClones: THREE.MeshStandardMaterial[] = [porchGlowMat]

  const registerDynamicClone = (orig: THREE.Material, cloned: THREE.Material) => {
    if (orig === ceilingWarmGlow) ceilingWarmClones.push(cloned as THREE.MeshStandardMaterial)
    else if (orig === ceilingCoolGlow) ceilingCoolClones.push(cloned as THREE.MeshStandardMaterial)
    else if (orig === blueCoveMat) blueCoveClones.push(cloned as THREE.MeshStandardMaterial)
    else if (orig === livingLampBulb) livingLampClones.push(cloned as THREE.MeshStandardMaterial)
    else if (orig === porchGlowMat) porchGlowClones.push(cloned as THREE.MeshStandardMaterial)
  }

  const prepareSliceLevel = (group: THREE.Group, liftY: number): LevelSliceState => {
    const map = new Map<THREE.Material, THREE.Material>()
    const mats: LevelMatEntry[] = []
    const lights: THREE.PointLight[] = []

    group.traverse((obj) => {
      if ((obj as THREE.PointLight).isPointLight) {
        lights.push(obj as THREE.PointLight)
      }
      const mesh = obj as THREE.Mesh
      if (!mesh.isMesh || !mesh.material) return
      const cloneOne = (m: THREE.Material) => {
        let cloned = map.get(m)
        if (!cloned) {
          cloned = m.clone()
          map.set(m, cloned)
          registerDynamicClone(m, cloned)
          mats.push({
            mat: cloned,
            baseOpacity: typeof cloned.opacity === 'number' ? cloned.opacity : 1,
            baseTransparent: Boolean(cloned.transparent),
            baseDepthWrite: cloned.depthWrite !== undefined ? cloned.depthWrite : true,
          })
        }
        return cloned
      }
      if (Array.isArray(mesh.material)) {
        mesh.material = mesh.material.map(cloneOne)
      } else {
        mesh.material = cloneOne(mesh.material)
      }
    })

    return { group, liftY, alpha: 1, target: 1, mats, lights }
  }

  const sliceLevels: Record<SliceKey, LevelSliceState> = {
    site: prepareSliceLevel(site, -0.9),
    ground: prepareSliceLevel(ground, 1.75),
    upper: prepareSliceLevel(upper, 2.0),
    balcony: prepareSliceLevel(balcony, 2.25),
    roof: prepareSliceLevel(roof, 2.8),
  }

  const applySliceVisual = (st: LevelSliceState) => {
    const a = st.alpha
    if (a <= 0.006) {
      st.group.visible = false
      st.group.position.y = st.liftY
      return
    }
    st.group.visible = true
    // Smooth eased lift curve as floor fades out (glides gently upward while dissolving)
    const inv = 1 - a
    const liftCurve = inv * inv * (3 - 2 * inv)
    st.group.position.y = liftCurve * st.liftY

    const fullyOpaque = a >= 0.994
    for (const entry of st.mats) {
      if (fullyOpaque) {
        if (entry.mat.transparent !== entry.baseTransparent) {
          entry.mat.transparent = entry.baseTransparent
          entry.mat.needsUpdate = true
        }
        entry.mat.opacity = entry.baseOpacity
        entry.mat.depthWrite = entry.baseDepthWrite
      } else {
        if (!entry.mat.transparent) {
          entry.mat.transparent = true
          entry.mat.needsUpdate = true
        }
        entry.mat.opacity = entry.baseOpacity * a
        entry.mat.depthWrite = entry.baseDepthWrite && a > 0.52
      }
    }
  }

  const applyCutaway = (level: FloorLevel, instant = false) => {
    lower.visible = true
    sliceLevels.ground.target = level !== 'lower' ? 1 : 0
    sliceLevels.upper.target = level === 'all' || level === 'cutaway' || level === 'upper' ? 1 : 0
    sliceLevels.balcony.target = level === 'all' || level === 'cutaway' || level === 'upper' ? 1 : 0
    sliceLevels.roof.target = level === 'all' ? 1 : 0
    sliceLevels.site.target = level !== 'lower' ? 1 : 0

    if (instant) {
      ;(Object.values(sliceLevels) as LevelSliceState[]).forEach((st) => {
        st.alpha = st.target
        applySliceVisual(st)
      })
    }
  }

  // Keep dynamic light-level multipliers so floor lights fade seamlessly with their level
  const lightLevelMap = new Map<THREE.PointLight, SliceKey>()
  ;(Object.entries(sliceLevels) as [SliceKey, LevelSliceState][]).forEach(([k, st]) => {
    st.lights.forEach((l) => lightLevelMap.set(l, k))
  })

  // Make sheer shades translucent & graceful so twilight interiors glow clearly through them
  M.sheerShade.opacity = 0.34
  for (const s of sunShades) {
    const m = s.material as THREE.MeshStandardMaterial
    m.opacity = 0.34
  }

  let elapsedTime = 0
  let fanAngle = 0
  let gateProgress = 1 // 1 = open, 0 = closed
  const updateAnimation = (dt: number, weights: Record<SwitchId, number>, twilight = 0.7) => {
    elapsedTime += dt

    // Smoothly animate floor slicing (gliding upward & fading out/in)
    ;(Object.values(sliceLevels) as LevelSliceState[]).forEach((st) => {
      const diff = st.target - st.alpha
      if (Math.abs(diff) > 0.001) {
        const speed = st.target < st.alpha ? 5.2 : 6.2
        st.alpha += diff * Math.min(1, 1 - Math.exp(-dt * speed))
        if (Math.abs(st.target - st.alpha) <= 0.002) {
          st.alpha = st.target
        }
        applySliceVisual(st)
      }
    })

    // Smoothly rotate twin porch ceiling fans
    fanAngle += dt * 2.15
    for (const f of ceilingFans) {
      f.rotation.y = fanAngle
    }

    // Subtle organic Davao tropical breeze on trees & streetfront greenery
    for (let i = 0; i < trees.length; i++) {
      const canopy = trees[i]
      const phase = i * 1.37
      const speed = 0.9 + (i % 3) * 0.18
      canopy.rotation.z = Math.sin(elapsedTime * speed + phase) * 0.028
      canopy.rotation.x = Math.cos(elapsedTime * speed * 0.76 + phase * 1.1) * 0.018
    }
    for (let i = 0; i < bushes.length; i++) {
      const b = bushes[i]
      b.rotation.z = Math.sin(elapsedTime * 1.35 + i * 0.85) * 0.032
    }

    // Warm 3000K architectural glow boost in Twilight mode (twilight: 0 = Day, 1 = Twilight)
    const twilightBoost = 0.85 + twilight * 1.45
    const emissiveBoost = 0.8 + twilight * 1.05

    // Weight: 0 = ON (default), 1 = OFF
    const ceilingOn = 1 - weights.lights
    for (const l of ceilingLights) {
      const lk = lightLevelMap.get(l)
      const lvlAlpha = lk ? sliceLevels[lk].alpha : 1
      l.intensity = 1.75 * twilightBoost * ceilingOn * lvlAlpha
    }
    for (const m of ceilingWarmClones) {
      m.emissive.setHex(0xffc164)
      m.emissiveIntensity = 0.12 + 1.85 * emissiveBoost * ceilingOn
    }
    for (const m of ceilingCoolClones) {
      m.emissiveIntensity = 0.12 + 1.55 * (0.9 + twilight * 0.65) * ceilingOn
    }
    const upperAlpha = sliceLevels.upper.alpha
    blueCoveLight.intensity = 1.5 * (0.85 + twilight * 0.9) * ceilingOn * upperAlpha
    for (const m of blueCoveClones) {
      m.emissiveIntensity = 0.14 + 1.8 * (0.9 + twilight * 0.65) * ceilingOn
    }

    // Living lamp (warm 3000K golden focal light)
    const lampOn = 1 - weights.lamp
    const groundAlpha = sliceLevels.ground.alpha
    livingLampLight.intensity = 2.15 * twilightBoost * lampOn * groundAlpha
    for (const m of livingLampClones) {
      m.emissive.setHex(0xffb84d)
      m.emissiveIntensity = 0.12 + 2.2 * emissiveBoost * lampOn
    }

    // Porch, balcony & exterior side lights (warm 3000K welcoming glow)
    const porchOn = 1 - weights.porch
    for (const l of porchLights) {
      const lk = lightLevelMap.get(l)
      const lvlAlpha = lk ? sliceLevels[lk].alpha : groundAlpha
      l.intensity = 1.65 * twilightBoost * porchOn * lvlAlpha
    }
    for (const m of porchGlowClones) {
      m.emissive.setHex(0xffbe5c)
      m.emissiveIntensity = 0.12 + 1.95 * emissiveBoost * porchOn
    }

    // Sun shading: smooth sheer shade extension paired with Day/Twilight mood
    // Keep shades graceful (max 0.42 drop) so glowing living & balcony interiors remain vivid
    const shadeScale = 0.04 + (1 - weights.curtains) * 0.36
    for (const s of sunShades) {
      s.scale.y = shadeScale
      s.visible = shadeScale > 0.06
    }

    // Animated double-leaf front driveway gate with smooth eased swing + subtle ambient open settle
    const targetGate = 1 - weights.door // 1 = open, 0 = closed
    gateProgress += (targetGate - gateProgress) * Math.min(1, 1 - Math.exp(-dt * 4.5))
    const easedGate =
      gateProgress < 0.5
        ? 4 * gateProgress * gateProgress * gateProgress
        : 1 - Math.pow(-2 * gateProgress + 2, 3) / 2
    const ambientGateBreath = easedGate * Math.sin(elapsedTime * 0.72) * 0.014
    gateLeftPivot.rotation.y = easedGate * 1.32 + ambientGateBreath
    gateRightPivot.rotation.y = -(easedGate * 1.32 + ambientGateBreath * 0.85)
  }

  applyCutaway('cutaway', true)

  const dispose = () => {
    const geometries = new Set<THREE.BufferGeometry>()
    const materials = new Set<THREE.Material>()
    root.traverse((obj) => {
      const mesh = obj as THREE.Mesh
      if (!mesh.isMesh) return
      if (mesh.geometry) geometries.add(mesh.geometry)
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => materials.add(m))
      } else if (mesh.material) {
        materials.add(mesh.material)
      }
    })
    geometries.forEach((g) => g.dispose())
    materials.forEach((m) => m.dispose())
    livingLampBulb.dispose()
    porchGlowMat.dispose()
    ceilingWarmGlow.dispose()
    ceilingCoolGlow.dispose()
    blueCoveMat.dispose()
    M.dispose()
  }

  return {
    root,
    levels: { lower, ground, upper, balcony, roof, site },
    interactive: {
      ceilingLights,
      ceilingGlows: [ceilingWarmGlow, ceilingCoolGlow],
      blueCoveLight,
      blueCoveMat,
      livingLampLight,
      livingLampBulb,
      porchLights,
      porchGlowMat,
      gateLeftPivot,
      gateRightPivot,
      ceilingFans,
      sunShades,
      trees,
    },
    materials: M,
    applyCutaway,
    updateAnimation,
    dispose,
  }
}
