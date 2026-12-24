import * as THREE from 'three'

function makeCanvas(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  registry?: THREE.Texture[],
) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')
  if (ctx) draw(ctx, w, h)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.anisotropy = 4
  registry?.push(tex)
  return tex
}

export interface HouseMaterials {
  oakFloor: THREE.MeshStandardMaterial
  terracottaFloor: THREE.MeshStandardMaterial
  mosaicCarport: THREE.MeshStandardMaterial
  kitchenTile: THREE.MeshStandardMaterial
  mahogany: THREE.MeshStandardMaterial
  woodSlat: THREE.MeshStandardMaterial
  woodCeiling: THREE.MeshStandardMaterial
  flutedWood: THREE.MeshStandardMaterial
  burgundyClad: THREE.MeshStandardMaterial
  creamWall: THREE.MeshStandardMaterial
  yellowWall: THREE.MeshStandardMaterial
  slateBlueWall: THREE.MeshStandardMaterial
  charcoalWall: THREE.MeshStandardMaterial
  blueGreyFacade: THREE.MeshStandardMaterial
  closetBlueWall: THREE.MeshStandardMaterial
  concrete: THREE.MeshStandardMaterial
  driveway: THREE.MeshStandardMaterial
  stoneAccent: THREE.MeshStandardMaterial
  woodTileWall: THREE.MeshStandardMaterial
  marble: THREE.MeshStandardMaterial
  granite: THREE.MeshStandardMaterial
  bath3DTile: THREE.MeshStandardMaterial
  bathBeigeTile: THREE.MeshStandardMaterial
  darkSteel: THREE.MeshStandardMaterial
  roofDark: THREE.MeshStandardMaterial
  corrugatedRoof: THREE.MeshStandardMaterial
  polycarbonate: THREE.MeshPhysicalMaterial
  clearGlass: THREE.MeshPhysicalMaterial
  frostedGlass: THREE.MeshPhysicalMaterial
  sheerShade: THREE.MeshStandardMaterial
  leatherDark: THREE.MeshStandardMaterial
  fabricCream: THREE.MeshStandardMaterial
  fabricOlive: THREE.MeshStandardMaterial
  fabricBlue: THREE.MeshStandardMaterial
  fabricRed: THREE.MeshStandardMaterial
  whiteCabinet: THREE.MeshStandardMaterial
  chrome: THREE.MeshStandardMaterial
  gold: THREE.MeshStandardMaterial
  carvedFrieze: THREE.MeshStandardMaterial
  artColorful: THREE.MeshStandardMaterial
  artMono: THREE.MeshStandardMaterial
  artFloral: THREE.MeshStandardMaterial
  artNeon: THREE.MeshStandardMaterial
  warmGlow: THREE.MeshStandardMaterial
  coolGlow: THREE.MeshStandardMaterial
  blueCoveGlow: THREE.MeshStandardMaterial
  grass: THREE.MeshStandardMaterial
  foliage: THREE.MeshStandardMaterial
  foliageDark: THREE.MeshStandardMaterial
  bark: THREE.MeshStandardMaterial
  soffitLight: THREE.MeshStandardMaterial
  dispose: () => void
}

export function createHouseMaterials(): HouseMaterials {
  const createdTextures: THREE.Texture[] = []
  const mk = (w: number, h: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void) =>
    makeCanvas(w, h, draw, createdTextures)

  // Light oak wood-plank flooring (Living, Dining, Master, 2F Gallery, 2F Loft, 2F Balcony, Lower Closet)
  const oakTex = mk(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#d9c2a3'
    ctx.fillRect(0, 0, w, h)
    const rows = 8
    const rh = h / rows
    for (let r = 0; r < rows; r++) {
      const shade = (r % 3 - 1) * 8
      ctx.fillStyle = `rgb(${215 + shade}, ${190 + shade}, ${156 + shade})`
      ctx.fillRect(0, r * rh, w, rh - 1)
      // subtle wood grain lines
      ctx.strokeStyle = 'rgba(120, 88, 52, 0.14)'
      ctx.lineWidth = 1
      for (let g = 0; g < 6; g++) {
        ctx.beginPath()
        ctx.moveTo(0, r * rh + g * 10 + 3)
        ctx.bezierCurveTo(w * 0.3, r * rh + g * 10 + 6, w * 0.7, r * rh + g * 10, w, r * rh + g * 10 + 4)
        ctx.stroke()
      }
      // plank seam
      const splitX = ((r * 173 + 90) % (w - 80)) + 40
      ctx.fillStyle = 'rgba(85, 62, 38, 0.35)'
      ctx.fillRect(0, r * rh + rh - 1.5, w, 1.5)
      ctx.fillRect(splitX, r * rh, 1.5, rh)
    }
  })
  oakTex.repeat.set(3, 3)

  // Warm terracotta porch square tiles
  const terraTex = mk(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#b9836a'
    ctx.fillRect(0, 0, w, h)
    const n = 4
    const s = w / n
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const d = ((x + y) % 2 ? 7 : -6) + ((x * 7 + y * 13) % 9 - 4)
        ctx.fillStyle = `rgb(${182 + d}, ${131 + d}, ${106 + d})`
        ctx.fillRect(x * s + 2, y * s + 2, s - 4, s - 4)
      }
    }
  })
  terraTex.repeat.set(4, 2)

  // Stone mosaic carport tiles
  const mosaicTex = mk(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#c8c4bc'
    ctx.fillRect(0, 0, w, h)
    const palette = ['#9b8d7e', '#b5a898', '#7d8a80', '#c9b7a2', '#8e7765', '#aba59a']
    for (let i = 0; i < 65; i++) {
      const cx = ((i * 53) % w)
      const cy = ((i * 97) % h)
      const r = 14 + (i % 14)
      ctx.fillStyle = palette[i % palette.length]
      ctx.beginPath()
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2 + (i % 3) * 0.2
        const rr = r * (0.75 + ((i + k) % 3) * 0.14)
        const px = cx + Math.cos(a) * rr
        const py = cy + Math.sin(a) * rr
        if (k === 0) ctx.moveTo(px, py)
        else ctx.lineTo(px, py)
      }
      ctx.closePath()
      ctx.fill()
      ctx.strokeStyle = '#dcd9d2'
      ctx.lineWidth = 2.5
      ctx.stroke()
    }
  })
  mosaicTex.repeat.set(3, 2)

  // Patterned grey-beige stone-brick tile wall (Living Room West wall & Front Door surround)
  const stoneTex = mk(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#8b8276'
    ctx.fillRect(0, 0, w, h)
    const cols = 4
    const rows = 8
    const cw = w / cols
    const rh = h / rows
    const tones = ['#a79e92', '#8f8579', '#bab2a7', '#7b7166', '#9a8f82', '#6e655b']
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5)
      for (let c = -1; c <= cols; c++) {
        ctx.fillStyle = tones[(r * 5 + c * 3 + 12) % tones.length]
        ctx.fillRect(c * cw + off + 2, r * rh + 2, cw - 4, rh - 4)
      }
    }
  })
  stoneTex.repeat.set(3, 2)

  // Textured warm brown wood-tile accent wall (Living Room North wall outside Master door)
  const woodTileTex = mk(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#5c3c24'
    ctx.fillRect(0, 0, w, h)
    const tones = ['#7d5434', '#634026', '#8f623e', '#52341f', '#9c6e49']
    const rows = 6
    const cols = 3
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        ctx.fillStyle = tones[(r * 3 + c * 2) % tones.length]
        ctx.fillRect(c * (w / cols) + 2, r * (h / rows) + 2, w / cols - 4, h / rows - 4)
      }
    }
  })
  woodTileTex.repeat.set(3, 2)

  // Vertical wood slats (Foyer, Fence, Fluted Breakfast Bar, Headboard)
  const slatTex = mk(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#754b2c'
    ctx.fillRect(0, 0, w, h)
    const n = 16
    const sw = w / n
    for (let i = 0; i < n; i++) {
      const d = (i % 3 - 1) * 9
      ctx.fillStyle = `rgb(${156 + d}, ${106 + d}, ${68 + d})`
      ctx.fillRect(i * sw + 1.5, 0, sw - 3, h)
    }
  })
  slatTex.repeat.set(2, 1)

  // 3D geometric chevron/cube tiles (Master Bath Shower)
  const tile3DTex = mk(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#d8d2c9'
    ctx.fillRect(0, 0, w, h)
    const step = 32
    for (let y = 0; y < h; y += step) {
      for (let x = 0; x < w; x += step) {
        ctx.fillStyle = '#e7e2da'
        ctx.beginPath()
        ctx.moveTo(x + step / 2, y)
        ctx.lineTo(x + step, y + step / 2)
        ctx.lineTo(x + step / 2, y + step)
        ctx.lineTo(x, y + step / 2)
        ctx.closePath()
        ctx.fill()

        ctx.fillStyle = '#8b4e38'
        ctx.beginPath()
        ctx.moveTo(x + step / 2, y + step / 2)
        ctx.lineTo(x + step, y + step / 2)
        ctx.lineTo(x + step / 2, y + step)
        ctx.closePath()
        ctx.fill()

        ctx.fillStyle = '#5f6368'
        ctx.beginPath()
        ctx.moveTo(x, y + step / 2)
        ctx.lineTo(x + step / 2, y + step / 2)
        ctx.lineTo(x + step / 2, y + step)
        ctx.closePath()
        ctx.fill()
      }
    }
  })
  tile3DTex.repeat.set(3, 3)

  // Beige 2F bathroom tile
  const beigeTileTex = mk(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#b9a690'
    ctx.fillRect(0, 0, w, h)
    const s = 64
    for (let y = 0; y < h; y += s) {
      for (let x = 0; x < w; x += s) {
        ctx.fillStyle = (x + y) % 128 === 0 ? '#c3b19c' : '#b8a48f'
        ctx.fillRect(x + 1.5, y + 1.5, s - 3, s - 3)
      }
    }
  })
  beigeTileTex.repeat.set(3, 3)

  // White veined marble (Living Room TV wall)
  const marbleTex = mk(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#f2f1ee'
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = 'rgba(130, 128, 122, 0.25)'
    ctx.lineWidth = 2
    for (let i = 0; i < 8; i++) {
      ctx.beginPath()
      ctx.moveTo(0, i * 36)
      ctx.bezierCurveTo(w * 0.35, i * 36 + 24, w * 0.65, i * 36 - 18, w, i * 36 + 15)
      ctx.stroke()
    }
  })

  // Speckled granite (Breakfast bar & kitchen counter)
  const graniteTex = mk(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#cfc9bf'
    ctx.fillRect(0, 0, w, h)
    const dots = ['#57524c', '#8f877d', '#ebe7df', '#3b3733', '#a69a8b']
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = dots[i % dots.length]
      ctx.fillRect((i * 73) % w, (i * 41) % h, 2 + (i % 3), 2 + ((i + 1) % 2))
    }
  })
  graniteTex.repeat.set(2, 2)

  // Grooved concrete driveway ramp
  const drivewayTex = mk(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#c8c3b8'
    ctx.fillRect(0, 0, w, h)
    for (let y = 0; y < h; y += 16) {
      ctx.fillStyle = 'rgba(95, 88, 78, 0.28)'
      ctx.fillRect(0, y, w, 3)
    }
  })
  drivewayTex.repeat.set(2, 2)

  // Intricate carved wood frieze valance
  const friezeTex = mk(512, 128, (ctx, w, h) => {
    ctx.fillStyle = '#3a2214'
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = '#9c6c42'
    ctx.lineWidth = 4
    ctx.strokeRect(4, 4, w - 8, h - 8)
    for (let x = 24; x < w - 16; x += 48) {
      ctx.beginPath()
      ctx.arc(x, h / 2, 18, 0, Math.PI * 2)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(x + 24, h / 2, 12, 0, Math.PI * 2)
      ctx.stroke()
    }
  })

  // Corrugated burgundy balcony wall & metal roof
  const burgTex = mk(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#5a2622'
    ctx.fillRect(0, 0, w, h)
    for (let x = 0; x < w; x += 8) {
      ctx.fillStyle = '#73342e'
      ctx.fillRect(x, 0, 4, h)
    }
  })
  burgTex.repeat.set(6, 2)

  const corrRoofTex = mk(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#475666'
    ctx.fillRect(0, 0, w, h)
    for (let x = 0; x < w; x += 10) {
      ctx.fillStyle = '#5c6e80'
      ctx.fillRect(x, 0, 4, h)
    }
  })
  corrRoofTex.repeat.set(8, 2)

  // Abstract art paintings seen in videos
  const artColorfulTex = mk(128, 192, (ctx, w, h) => {
    ctx.fillStyle = '#1e2a4a'
    ctx.fillRect(0, 0, w, h)
    const cols = ['#ff3b7f', '#32d7ff', '#ffd12a', '#9b4dff', '#ff6e27']
    for (let i = 0; i < 12; i++) {
      ctx.strokeStyle = cols[i % cols.length]
      ctx.lineWidth = 10
      ctx.beginPath()
      ctx.moveTo(0, (i * 22) % h)
      ctx.lineTo(w, ((i * 39) + 50) % h)
      ctx.stroke()
    }
  })

  const artMonoTex = mk(192, 128, (ctx, w, h) => {
    ctx.fillStyle = '#e9e9e9'
    ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < 24; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#181a1f' : '#777b82'
      ctx.fillRect((i * 29) % w, (i * 19) % h, 18 + (i % 24), 12 + (i % 18))
    }
  })

  const artFloralTex = mk(128, 192, (ctx, w, h) => {
    ctx.fillStyle = '#d9b57e'
    ctx.fillRect(0, 0, w, h)
    const centers = [[46, 56], [84, 118], [52, 152]]
    for (const [cx, cy] of centers) {
      ctx.fillStyle = '#9c4324'
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2
        ctx.beginPath()
        ctx.arc(cx + Math.cos(a) * 16, cy + Math.sin(a) * 16, 12, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.fillStyle = '#3d2214'
      ctx.beginPath()
      ctx.arc(cx, cy, 7, 0, Math.PI * 2)
      ctx.fill()
    }
  })

  const artNeonTex = mk(128, 192, (ctx, w, h) => {
    ctx.fillStyle = '#201538'
    ctx.fillRect(0, 0, w, h)
    const cols = ['#84ff33', '#b84dff', '#33e0ff', '#ffeb3b']
    for (let r = 8; r < 110; r += 10) {
      ctx.strokeStyle = cols[(r / 10) % cols.length]
      ctx.lineWidth = 4
      ctx.beginPath()
      ctx.ellipse(w / 2, h / 2, r * 0.7, r * 1.1, 0.3, 0, Math.PI * 2)
      ctx.stroke()
    }
  })

  return {
    oakFloor: new THREE.MeshStandardMaterial({ map: oakTex, roughness: 0.52, metalness: 0.04 }),
    terracottaFloor: new THREE.MeshStandardMaterial({ map: terraTex, roughness: 0.68, metalness: 0.04 }),
    mosaicCarport: new THREE.MeshStandardMaterial({ map: mosaicTex, roughness: 0.75, metalness: 0.03 }),
    kitchenTile: new THREE.MeshStandardMaterial({ color: 0xe9e6de, roughness: 0.42, metalness: 0.04 }),
    mahogany: new THREE.MeshStandardMaterial({ color: 0x4b2818, roughness: 0.32, metalness: 0.08 }),
    woodSlat: new THREE.MeshStandardMaterial({ map: slatTex, roughness: 0.58, metalness: 0.04 }),
    woodCeiling: new THREE.MeshStandardMaterial({ color: 0xb78b60, roughness: 0.56, metalness: 0.03 }),
    flutedWood: new THREE.MeshStandardMaterial({ map: slatTex, color: 0xc28a5c, roughness: 0.52, metalness: 0.04 }),
    burgundyClad: new THREE.MeshStandardMaterial({ map: burgTex, roughness: 0.58, metalness: 0.12 }),
    creamWall: new THREE.MeshStandardMaterial({ color: 0xf1e9d2, roughness: 0.86, metalness: 0.0 }),
    yellowWall: new THREE.MeshStandardMaterial({ color: 0xe6cb78, roughness: 0.84, metalness: 0.0 }),
    slateBlueWall: new THREE.MeshStandardMaterial({ color: 0x566987, roughness: 0.78, metalness: 0.02 }),
    charcoalWall: new THREE.MeshStandardMaterial({ color: 0x2f333c, roughness: 0.78, metalness: 0.04 }),
    blueGreyFacade: new THREE.MeshStandardMaterial({ color: 0xa6b9ca, roughness: 0.76, metalness: 0.02 }),
    closetBlueWall: new THREE.MeshStandardMaterial({ color: 0x7b98c4, roughness: 0.78, metalness: 0.02 }),
    concrete: new THREE.MeshStandardMaterial({ color: 0xc7c4bc, roughness: 0.9, metalness: 0.0 }),
    driveway: new THREE.MeshStandardMaterial({ map: drivewayTex, roughness: 0.92, metalness: 0.0 }),
    stoneAccent: new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.85, metalness: 0.02 }),
    woodTileWall: new THREE.MeshStandardMaterial({ map: woodTileTex, roughness: 0.62, metalness: 0.04 }),
    marble: new THREE.MeshStandardMaterial({ map: marbleTex, roughness: 0.25, metalness: 0.06 }),
    granite: new THREE.MeshStandardMaterial({ map: graniteTex, roughness: 0.28, metalness: 0.08 }),
    bath3DTile: new THREE.MeshStandardMaterial({ map: tile3DTex, roughness: 0.42, metalness: 0.04 }),
    bathBeigeTile: new THREE.MeshStandardMaterial({ map: beigeTileTex, roughness: 0.48, metalness: 0.04 }),
    darkSteel: new THREE.MeshStandardMaterial({ color: 0x1d2026, roughness: 0.36, metalness: 0.68 }),
    roofDark: new THREE.MeshStandardMaterial({ color: 0x2c323b, roughness: 0.56, metalness: 0.35 }),
    corrugatedRoof: new THREE.MeshStandardMaterial({ map: corrRoofTex, roughness: 0.46, metalness: 0.45 }),
    polycarbonate: new THREE.MeshPhysicalMaterial({
      color: 0xe6eef5,
      transparent: true,
      opacity: 0.52,
      roughness: 0.22,
      metalness: 0.05,
      side: THREE.DoubleSide,
    }),
    clearGlass: new THREE.MeshPhysicalMaterial({
      color: 0xcfe3f2,
      transparent: true,
      opacity: 0.28,
      roughness: 0.08,
      metalness: 0.12,
      side: THREE.DoubleSide,
    }),
    frostedGlass: new THREE.MeshPhysicalMaterial({
      color: 0xd9e1e6,
      transparent: true,
      opacity: 0.58,
      roughness: 0.48,
      metalness: 0.05,
      side: THREE.DoubleSide,
    }),
    sheerShade: new THREE.MeshStandardMaterial({
      color: 0xf4ece0,
      transparent: true,
      opacity: 0.36,
      roughness: 0.85,
      side: THREE.DoubleSide,
    }),
    leatherDark: new THREE.MeshStandardMaterial({ color: 0x3b2c25, roughness: 0.44, metalness: 0.08 }),
    fabricCream: new THREE.MeshStandardMaterial({ color: 0xe8e0cf, roughness: 0.88, metalness: 0.0 }),
    fabricOlive: new THREE.MeshStandardMaterial({ color: 0x9b9772, roughness: 0.86, metalness: 0.0 }),
    fabricBlue: new THREE.MeshStandardMaterial({ color: 0x2f5e84, roughness: 0.78, metalness: 0.02 }),
    fabricRed: new THREE.MeshStandardMaterial({ color: 0x9c282b, roughness: 0.85, metalness: 0.0 }),
    whiteCabinet: new THREE.MeshStandardMaterial({ color: 0xede8dc, roughness: 0.45, metalness: 0.04 }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xd0d4da, roughness: 0.22, metalness: 0.85 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xd4a64a, roughness: 0.3, metalness: 0.78 }),
    carvedFrieze: new THREE.MeshStandardMaterial({ map: friezeTex, roughness: 0.58, metalness: 0.05 }),
    artColorful: new THREE.MeshStandardMaterial({ map: artColorfulTex, roughness: 0.65 }),
    artMono: new THREE.MeshStandardMaterial({ map: artMonoTex, roughness: 0.65 }),
    artFloral: new THREE.MeshStandardMaterial({ map: artFloralTex, roughness: 0.65 }),
    artNeon: new THREE.MeshStandardMaterial({ map: artNeonTex, roughness: 0.5 }),
    warmGlow: new THREE.MeshStandardMaterial({
      color: 0xffe9bf,
      emissive: 0xffbe5c,
      emissiveIntensity: 1.8,
      roughness: 0.18,
    }),
    coolGlow: new THREE.MeshStandardMaterial({
      color: 0xf4f8ff,
      emissive: 0xcbe4ff,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    }),
    blueCoveGlow: new THREE.MeshStandardMaterial({
      color: 0x99d6ff,
      emissive: 0x3ea6ff,
      emissiveIntensity: 1.75,
      roughness: 0.2,
    }),
    grass: new THREE.MeshStandardMaterial({ color: 0x5c7f43, roughness: 0.94 }),
    foliage: new THREE.MeshStandardMaterial({ color: 0x3e6b35, roughness: 0.88 }),
    foliageDark: new THREE.MeshStandardMaterial({ color: 0x2c5228, roughness: 0.9 }),
    bark: new THREE.MeshStandardMaterial({ color: 0x5c4636, roughness: 0.92 }),
    soffitLight: new THREE.MeshStandardMaterial({ color: 0xd8dce0, roughness: 0.72, metalness: 0.06 }),
    dispose: () => {
      createdTextures.forEach((tex) => tex.dispose())
    },
  }
}
