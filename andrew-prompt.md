# Expedito House (Andrew): an interactive 3D walk through a house tour

Build a full-screen, single-page interactive 3D house tour of **Expedito House** (**Andrew's House**) in Catalunan Grande, Davao City: a modern tropical residence with a front exterior, a living room, a kitchen & dining area, a master bedroom, and a back patio. It opens on a clean entry screen with a subtle blurred exterior preview and a prominent **`Andrew`** trigger that launches a smooth 3D aerial zoom-in (Google Earth / drone-drop style push-in) into a photoreal isometric dollhouse of the house with the roof off. Five switches change it live (ceiling lights, living lamp, porch lights, curtains, front door). One click on a room drops the house's roof on, swoops to street level at the front exterior, and walks the visitor in at eye level. From there they walk between five stops with W/S or the scroll wheel, look around by dragging or with A/D, tap dots on rooms and architectural features to inspect details or bookmark favorite spots, toggle **Enhance** for subtle color grading, follow themselves on a minimap, or lift up into a top-down floor plan. Pure house tour only — no prices, no cart, no checkout. Nothing on the page scrolls: it is one fixed canvas with interface on top. One HTML file (`andrew.html`), inline CSS and JS, no framework. The only external script is `mp4box.js 0.5.2`, loaded inside a worker to read video frames. All local photos and videos live inside `./andrew/` (with an optional browser folder picker `webkitdirectory` and drag-and-drop fallback). Recreate it exactly as specified.

## 1. Fonts

| Role | Font | Settings |
|---|---|---|
| Display: logo, headings, card titles, loader (`.d`) | **Archivo** variable, italic (width 62–125, weight 100–900) | weight 900, `font-stretch: 125%`, italic, uppercase, line-height .92, letter-spacing -.015em. Bold, wide, forward-slanted architectural display lettering |
| Labels: tabs, chips, tags, switches, buttons (`.l`) | **Archivo** italic | weight 800, `font-stretch: 112%`, italic, uppercase, letter-spacing .01em |
| Body: paragraphs, hint, list rows | **Archivo** upright | weight 500, 16px/1.35 on body. The line under each heading is italic 700 |

Google Fonts stylesheet: `https://fonts.googleapis.com/css2?family=Archivo:ital,wdth,wght@0,62..125,100..900;1,62..125,100..900&display=swap`
Latin font files (the standalone can embed them as base64): `https://fonts.gstatic.com/s/archivo/v25/k3kQo8UDI-1M0wlSfdnoLmvDIaI.woff2` and `https://fonts.gstatic.com/s/archivo/v25/k3kSo8UDI-1M0wlSfdzYLGHEA6CF8Q.woff2`

## 2. Colours

| Token | Value | Use |
|---|---|---|
| `--cream` | `#F6F7F9` | text on photos, tags, tour guide panel, switch tracks that are off use grey, dots, minimap cone |
| `--butter` | `#1463FF` | electric blue: active view tab, tracks of switches that are on, count badge (white numeral), minimap dot |
| `--paper` | `#DFE1E6` | page background, loader, minimap background |
| `--cocoa` | `#0E1014` | near-black: headings on the pale page, active room chip, buttons, the tour guide button |
| `--ink` | `#000` | body text, button hover |
| `--line` | `rgba(14,16,20,.18)` | hairlines between rows |

Cards use `rgba(246,247,249,.95)`. Tint hover is `rgba(14,16,20,.1)`. The switch track when off is `rgba(14,16,20,.22)`. There is no dark gradient, scrim or text shadow anywhere: text sits straight on the photos.

## 3. Units

Every interface size is `calc(N * var(--u))`, N in design pixels at 1440 × 800. `--u: clamp(.86px, min(100vw/1440, 100vh/800), 1.35px)`. At 820px and narrower `--u: clamp(.9px, 100vw/400, 1.3px)`. UI easing everywhere: `cubic-bezier(.2,.7,.2,1)`. Cards have a 16u radius; every pill is 99px.

## 4. Assets (`./andrew/` folder & `ASSETS` config)

Provide a clean, commented `ASSETS` config object at the top of the script mapped to local filenames inside `./andrew/` (plus a drag-and-drop and `webkitdirectory` folder picker fallback so the user can select their `andrew` folder directly in the browser without editing paths). Missing files never break the app: missing switch states fall back gracefully to real-time WebGL lighting/tint blending, missing walk clips fall back to a smooth 3D zoom-crossfade, and missing room photos display a clean architectural placeholder showing the expected `./andrew/` filename.

### 4.1 Photos

There are seven places ("nodes"), numbered 0 to 6. Every switch photo is pixel-aligned with its own base photo, so they can be blended.

**Node 0: Plan** (16:9 top-down floor plan shot on a plain cool light-grey backdrop)

| State | File path (`./andrew/`) |
|---|---|
| Base (everything on) | `./andrew/plan.png` (fallback: `./andrew/plan.jpg`) |

**Node 1: House model** (16:9 isometric dollhouse / aerial model shot on a plain cool light-grey backdrop)

| State | File path (`./andrew/`) |
|---|---|
| Base (everything on) | `./andrew/model-base.png` (fallback: `./andrew/andrew.jpg`) |
| Ceiling lights off | `./andrew/model-lights-off.png` |
| Living lamp off | `./andrew/model-lamp-off.png` |
| Porch lights off | `./andrew/model-porch-off.png` |
| Curtains drawn | `./andrew/model-curtains-closed.png` |
| Front door closed | `./andrew/model-door-closed.png` |
| Ceiling lights off AND curtains drawn / door closed | `./andrew/model-lights-off-alt.png` |

**Node 2: Exterior** (ultra-wide 21:9 eye-level photo, 3840 × 1648, front facade in Catalunan Grande, Davao City)

| State | File path (`./andrew/`) |
|---|---|
| Base (everything on) | `./andrew/exterior.jpg` (fallback: `./andrew/exterior-base.png`) |
| Ceiling lights off | `./andrew/exterior-lights-off.png` |
| Porch lights off | `./andrew/exterior-porch-off.png` |
| Front door closed | `./andrew/exterior-door-closed.png` |
| Ceiling lights off AND curtains drawn / door closed | `./andrew/exterior-lights-off-alt.png` |

**Node 3: Living room** (ultra-wide 21:9 eye-level photo, 3840 × 1648)

| State | File path (`./andrew/`) |
|---|---|
| Base (everything on) | `./andrew/living.jpg` (fallback: `./andrew/living-base.png`) |
| Ceiling lights off | `./andrew/living-lights-off.png` |
| Living lamp off | `./andrew/living-lamp-off.png` |

**Node 4: Kitchen** (ultra-wide 21:9 eye-level photo, 3840 × 1648)

| State | File path (`./andrew/`) |
|---|---|
| Base (everything on) | `./andrew/kitchen.jpg` (fallback: `./andrew/kitchen-base.png`) |
| Ceiling lights off | `./andrew/kitchen-lights-off.png` |

**Node 5: Bedroom** (ultra-wide 21:9 eye-level photo, 3840 × 1648)

| State | File path (`./andrew/`) |
|---|---|
| Base (everything on) | `./andrew/bedroom.jpg` (fallback: `./andrew/bedroom-base.png`) |
| Ceiling lights off | `./andrew/bedroom-lights-off.png` |

**Node 6: Patio** (ultra-wide 21:9 eye-level photo, 3840 × 1648)

| State | File path (`./andrew/`) |
|---|---|
| Base (everything on) | `./andrew/patio.jpg` (fallback: `./andrew/patio-base.png`) |
| Ceiling lights off | `./andrew/patio-lights-off.png` |
| Curtains drawn | `./andrew/patio-curtains-closed.png` |
| Ceiling lights off AND curtains drawn / door closed | `./andrew/patio-lights-off-alt.png` |

### 4.2 Walk clips

Six H.264 clips, 1920 × 1080, 25 fps, 130 frames, no sound. Clip `i` joins node `i` to node `i+1`: its first frame is node `i` and its last frame is node `i+1`. Played backwards it walks back.

| Clip | What happens | File path (`./andrew/`) |
|---|---|---|
| 0 | Plan to 3D view: the camera starts straight above the roofless house model, then tilts and lowers to the three-quarter dollhouse view | `./andrew/clip-0-plan-to-model.mp4` |
| 1 | 3D view to exterior (Google Earth 3D Zoom-In): the roof lands on the house, the camera swoops down from high-altitude / angled 3D view over Catalunan Grande, Davao City along the residential street, and settles smoothly at eye level directly in front of the open front entrance | `./andrew/tour-intro.mp4` (fallback: `./andrew/clip-1-model-to-exterior.mp4`) |
| 2 | Exterior to living room: glides through the open front door into the main living space and stops facing the lounge seating | `./andrew/living-walk.mp4` (fallback: `./andrew/clip-2-exterior-to-living.mp4`) |
| 3 | Living room to kitchen: turns right past the lounge and stops facing the kitchen counter, cabinetry, and dining area | `./andrew/kitchen-walk.mp4` (fallback: `./andrew/clip-3-living-to-kitchen.mp4`) |
| 4 | Kitchen to bedroom: turns left down the hall, passes through the bedroom doorway, and stops facing the bed and window wall | `./andrew/bedroom-walk.mp4` (fallback: `./andrew/clip-4-kitchen-to-bedroom.mp4`) |
| 5 | Bedroom to patio: turns right through the sliding glass doors and stops facing the shaded back patio, garden greenery, and sheer curtains | `./andrew/patio-walk.mp4` (fallback: `./andrew/clip-5-bedroom-to-patio.mp4`) |

Playback tables (17 evenly spaced points, linear between them) that even out each clip so it never sits still at its end. Input is progress along the hop, output is the fraction of the clip's frames:

| Clip | Table |
|---|---|
| 0 | 0.0, 0.0543, 0.1087, 0.163, 0.2166, 0.2706, 0.3258, 0.3805, 0.4345, 0.4892, 0.5452, 0.6016, 0.6591, 0.7201, 0.7864, 0.866, 1.0 |
| 1 | 0.0, 0.0911, 0.1603, 0.2242, 0.2861, 0.346, 0.4039, 0.4606, 0.5141, 0.5655, 0.6153, 0.664, 0.7129, 0.7632, 0.8165, 0.8772, 1.0 |
| 2 | 0.0, 0.0555, 0.1111, 0.1675, 0.224, 0.2796, 0.334, 0.3879, 0.4419, 0.4955, 0.5492, 0.6044, 0.6642, 0.7276, 0.7941, 0.871, 1.0 |
| 3 | 0.0, 0.0668, 0.1257, 0.1811, 0.2349, 0.2881, 0.3413, 0.395, 0.4494, 0.5049, 0.5609, 0.6169, 0.6735, 0.732, 0.7938, 0.8626, 1.0 |
| 4 | 0.0, 0.0518, 0.1047, 0.1586, 0.2134, 0.2696, 0.3274, 0.3864, 0.4472, 0.5105, 0.5732, 0.6331, 0.6924, 0.7535, 0.8168, 0.8853, 1.0 |
| 5 | 0.0, 0.07, 0.1271, 0.1818, 0.2352, 0.2875, 0.3402, 0.3937, 0.4479, 0.503, 0.5603, 0.6197, 0.6794, 0.7405, 0.8042, 0.8758, 1.0 |

Library (worker only): `https://unpkg.com/mp4box@0.5.2/dist/mp4box.all.min.js`

## 5. Layers, back to front

1. `canvas` fixed, full viewport, `touch-action: none`, cursor grab / grabbing.
2. Pins (z 4; an open pin goes to 8).
3. Interface (z 5), the tour guide panel (z 12), the `Andrew` entry cover (z 25), the loader (z 30).

`body.walk` is set whenever the position is above 1.3. It turns the logo, heading and text cream (no shadow, no shade behind them) and shows the minimap.

## 6. Interface (positions in u)

- **Entry Cover (`Andrew` trigger)**: Full-screen minimal cover with a soft blurred preview of the house exterior, title "Expedito House — Catalunan Grande, Davao City", a prominent clickable pill button labeled **`Andrew`** that triggers a smooth 3D camera push-in (Google Earth / drone-drop style) into the tour, and a subtle secondary button to pick the local `./andrew/` folder (`webkitdirectory`) or drop files directly.
- **Logo** "Expedito House" (size 23): left 40, top 26, size 34, stretch 72%. Click returns to the 3D view.
- **View tabs** (centred, top 22, height 44, 4 padding, cream card pill): "3D view", "Walk", "Plan". Padding 0 22, size 12.5, uppercase. The active one is electric blue with white text. Walk goes to the last room visited, the exterior at first.
- **Top-right controls** (right 40, top 22, height 44, flex row with 10 gap):
  - **Enhance toggle** (height 44, cream card pill, padding 0 18, size 12.5, uppercase): switches subtle WebGL photo/video enhancement on or off (balanced contrast, gentle warmth, crisp lighting vignette) so the visitor can compare original vs. enhanced. Active state uses electric blue with white text.
  - **Tour guide button** (height 44, near-black pill, cream text, size 12.5): "Tour guide" and a 28 round electric-blue badge with a white upright count of saved spots in tabular numerals. The badge pops to 1.35 and back over .45s on each save. No prices or cart anywhere.
- **Heading** (left 40, top 92, width 480): an h1 at size 54 and an italic 700 paragraph at 16.5/1.3, max 300 wide, 12 below. While walking it moves to the lower left, its bottom edge at `142 + 42 × (number of visible switches)`, so it sits directly above the switch panel. When the place changes, the heading and then the paragraph (.07s later) come in from .35em lower, blur 6px and opacity 0, over .6s.
- **Switch panel** (left 40, bottom 104, width 228, padding 8 16, cream card): rows 42 high, labels in Archivo italic 800 at 12.5, width 112%, uppercase, hairlines between them, each a `role="switch"` button with a 40 × 23 track and a 17 knob that slides 17 over .35s. On: electric-blue track, white knob. Off: pale grey track, cream knob. Only the switches that affect the current place are shown. The plan has none.
- **Room chips** (centred, bottom 28, cream pill, 5 padding, 6 gap): "Exterior", "Living room", "Kitchen", "Bedroom", "Patio". Height 40, padding 0 18, size 12.5, uppercase; the current one is near-black with cream text.
- **Hint** (centred, bottom 92, `rgba(14,16,20,.78)` pill, cream text 14.5): a cream key cap "WASD" then "to walk. Drag to look around." Shown while walking until the visitor has dragged or used keys or the wheel three times. If a clip is not decoded yet it reads "Opening the way 43%" without the key cap.
- **Minimap** (right 40, top 84, width 248, ratio 3:2, 16 radius): the plan photo cropped to the rectangle x 0.133, y 0.065, width 0.734, height 0.87 of the picture. On top, an SVG (viewBox 300 × 200) with an electric-blue dot (radius 8.5, cream 3.5 outline) and a cream 85% view cone (`M0 0 L-26 -46 A53 53 0 0 1 26 -46Z`). Clicking it opens the plan.
- **Loader**: full-screen paper colour with "Expedito House" at `clamp(30px,6.4vw,96px)`, filled left to right from 16% near-black to solid near-black as it loads, then wiped upward (`clip-path: inset(0 0 100% 0)`, .7s, `cubic-bezier(.7,0,.2,1)`). It leaves as soon as the 3D photo and the fonts are ready; everything else loads behind.

## 7. Copy

| Node | Heading | Paragraph | Switches |
|---|---|---|---|
| 0 Plan | The plan | One roof, five spaces. Pick any room and step inside. | none |
| 1 House model | Expedito House | Catalunan Grande, Davao City. Flip a switch, or pick a room and walk in. | Ceiling lights, Living lamp, Porch lights, Curtains, Front door |
| 2 Exterior | Exterior | Wide overhang, warm porch glow, and a shaded driveway welcoming you home. | Ceiling lights, Porch lights, Front door |
| 3 Living room | Living room | Open sightlines, high ceilings, and natural breeze across the main lounge. | Ceiling lights, Living lamp |
| 4 Kitchen | Kitchen | Clean stone counters, warm wood cabinetry, and an open dining table for family meals. | Ceiling lights |
| 5 Bedroom | Bedroom | Quiet retreat tucked away from the street, framed by tall garden windows. | Ceiling lights |
| 6 Patio | Patio | Shaded outdoor deck with tropical greenery and sheer curtains catching the air. | Ceiling lights, Curtains |

### Pins (Pure house tour — no prices)

Positions are fractions of the 16:9 frame (0,0 top left; 1,1 bottom right). Values outside 0–1 sit in the wider part of the photo and appear when the visitor looks around.

| Node | Type | x, y | Title | Text | Detail tag |
|---|---|---|---|---|---|
| Plan | room tag | 0.480, 0.865 | Exterior | walks to that room | |
| Plan | room tag | 0.400, 0.560 | Living room | walks to that room | |
| Plan | room tag | 0.630, 0.600 | Kitchen | walks to that room | |
| Plan | room tag | 0.390, 0.215 | Bedroom | walks to that room | |
| Plan | room tag | 0.620, 0.200 | Patio | walks to that room | |
| House model | room tag | 0.405, 0.745 | Exterior | walks to that room | |
| House model | room tag | 0.400, 0.505 | Living room | walks to that room | |
| House model | room tag | 0.600, 0.585 | Kitchen | walks to that room | |
| House model | room tag | 0.455, 0.290 | Bedroom | walks to that room | |
| House model | room tag | 0.660, 0.375 | Patio | walks to that room | |
| Exterior | room tag | 0.486, 0.522 | Living room | walks to that room | |
| Exterior | dot | 0.150, 0.576 | Front garden | Tropical palms and low perimeter planting framing the Catalunan Grande streetfront. | Landscaping |
| Exterior | dot | 1.036, 0.565 | Covered carport | Deep concrete overhang built for Davao afternoon sun and heavy rain. | Architecture |
| Living room | dot | 0.500, 0.609 | Main lounge | Generous seating zone oriented toward the wide front glass for natural daylight. | Living space |
| Living room | dot | 0.057, 0.609 | Feature wall | Textured matte plaster finish with concealed warm accent lighting. | Interior finish |
| Living room | dot | 0.500, 0.080 | Cove ceiling | Recessed perimeter lighting designed to keep the room bright without glare. | Lighting |
| Living room | room tag | 0.407, 0.331 | Bedroom | walks to that room | |
| Living room | room tag | 0.950, 0.500 | Kitchen | walks to that room | |
| Kitchen | dot | 0.486, 0.375 | Stone island | Seamless countertop prep area connecting the cooking zone and dining table. | Worktop |
| Kitchen | dot | 0.571, 0.358 | Wood cabinetry | Custom full-height cabinets with soft-close hardware and warm grain. | Joinery |
| Kitchen | dot | 0.893, 0.631 | Dining area | Open six-seat layout positioned right beside the garden-facing window. | Dining |
| Kitchen | dot | 0.521, 0.571 | Natural ventilation | Cross-breeze alignment between the front entrance and rear openings. | Airflow |
| Kitchen | dot | -0.021, 0.522 | Back to the lounge | Open pass-through returning straight to the main living room. | Flow |
| Bedroom | dot | 0.500, 0.326 | Timber accent ceiling | Warm acoustic slats that soften the room and frame the sleeping space. | Ceiling |
| Bedroom | dot | 0.007, 0.424 | Walk-in wardrobe | Concealed floor-to-ceiling storage tucked neatly behind the bed wall. | Storage |
| Bedroom | dot | 0.150, 0.527 | Reading corner | Quiet sunlit alcove overlooking the side garden greenery. | Retreat |
| Bedroom | room tag | 0.993, 0.315 | Patio | walks to that room | |
| Patio | dot | 0.500, 0.500 | Outdoor deck | Slip-resistant stone tiles extending the interior floor seamlessly outdoors. | Outdoor living |
| Patio | dot | -0.050, 0.413 | Sheer curtains | Breezy weather-rated drapes you can open or draw with the Curtains switch. | Soft shading |
| Patio | dot | 1.079, 0.702 | Pocket garden | Lush tropical border giving the rear patio complete privacy. | Greenery |

- **Room tag**: cream pill, height 32, padding 0 14, near-black text 11.5 uppercase, shadow `0 3px 14px rgba(0,0,0,.22)`; hover inverts to near-black.
- **Dot**: 44px hit area, a 26 cream circle with a 4.5-radius near-black centre, shadow `0 2px 12px rgba(0,0,0,.45)`, scales to 1.22 on hover and when open.
- **Pop card**: 268 wide, padding 18 20, shadow `0 10px 34px rgba(0,0,0,.28)`; title 22, text 15.5/1.32, then a row with the subtle detail tag (Archivo italic 800, 11.5 uppercase, muted near-black — NO price) and a "Save spot" near-black pill (toggles to "Saved"). It opens from the dot's corner (scale .92 to 1 over .35s), up and to the right by default, to the left when the dot is past 62% of the width, downward when the dot is in the top 36%. One card open at a time; clicking the scene, walking or Escape closes it.
- Pins only show once the view has settled, and follow the photo as it pans.

### Tour guide panel (Pure house tour — no prices)

Right 40, top 78, width 340, padding 22 24 24, solid cream, shadow `0 14px 44px rgba(0,0,0,.28)`; slides down 10px over .4s.
- Shows a compact tour progress bar (`Visited X of 5 rooms`), a **"Load `./andrew/` folder"** button (so the user can drop/pick their own photos and videos anytime), and saved favorite spots:
- Empty: "No saved spots yet." / "Walk through the house and tap any dot to explore architectural details or save favorite views." / button "Walk to the living room" (closes the panel and walks there).
- With saved spots: "Saved spots", rows 50 high with spot title, room label, a jump button (walks directly to that room and focuses the spot), and a remove `×` button.

## 8. The scene (WebGL 1, one full-screen triangle)

### 8.1 Coordinates

Everything is measured in a 16:9 frame, the same frame the clips use. Nodes 0 and 1 fill it exactly. The wide room photos contain it as a centred crop: x from .15 to .85 and y from .04126 to .95876 of the photo. So a photo's centre crop and the film's end frame line up, and the extra photo at the sides is what you see when you look around.

- Frame width on screen: cover (`max(W, H × 16/9)`). The plan is drawn at 90% of cover. On tall or narrow windows nodes 0 and 1 shrink so the whole model fits: `min(cover, W / .66)` up to 820px wide, `W / .8` above.
- On desktop the model views are shifted right to clear the interface: the camera centre moves by −.045 of the frame at node 1 and −.05 at node 0, easing to 0 at node 2.
- Outside the frame, the edge colour is stretched and blended to `rgb(.875, .882, .902)` over .14 of a frame, so the backdrop never ends.
- Subtle 3D breathing motion (gentle Ken Burns slow-zoom of ~1.8% amplitude) and perspective parallax tied to mouse and drag keep still house photos feeling alive and three-dimensional.
- When **Enhance** is active, apply a lightweight WebGL color-grading pass (balanced S-curve contrast, subtle tropical warmth, crisp lighting vignette) cleanly in the fragment shader.

### 8.2 Combining the switches

Each switch has a weight from 0 (on, the default) to 1 (off) that eases toward its target (rate 7 per second in, 9 out). For each pixel, with `b` = base:

1. Start with `q = b`.
2. **Curtains** and **Front door** replace pixels: `q` mixes to that photo by its weight. The front door applies only inside a rectangle (edges feathered by .006) and curtains only outside it. On the 3D view the rectangle is x .345–.475, y .60–.80 of the photo; on the exterior photo it is x .34–.635, y .20–.72.
3. **Ceiling lights**: `q` mixes to the lights-off photo. Where curtains or front door were replaced, it mixes to the "ceiling lights off and curtains drawn / door closed" photo instead. Skipping this leaves a ghost of the curtains or door.
4. **Living lamp** and **Porch lights** multiply: `q × (photo + .012) / (b + .012)`, blended by weight. So they work in any combination with the rest. Inside the front door rectangle the multiply fades out with the door's weight.
5. If an individual switch photo has not been supplied in `./andrew/`, fall back gracefully in the shader to physically plausible dim/warm/curtain-mask simulation so every switch still responds visibly without errors.

### 8.3 Film

- Each clip is fetched (or read from the selected `./andrew/` folder) and demuxed with `mp4box` in a worker, decoded with `VideoDecoder`, drawn at 1600 × 900 (1120 × 630 on small screens) and kept as JPEG blobs at quality .87. Two workers at a time, in the order 1, 2, 3, 4, 5, 0; a clip that is needed jumps the queue. Map frames by sorted timestamp.
- Around the playhead, `createImageBitmap` prepares 7 frames ahead in the direction of travel (cache of 40). Six reusable textures hold the latest frames so each is uploaded once.
- Each clip repeats one frame per second. Leave these frame numbers out of the sequence or the walk hitches: clip 0: 24, 49, 74, 99, 129; clip 1: 24, 49, 99, 129; clip 2: 24, 49, 74, 129; clip 3: 24, 49, 74, 99, 129; clip 4: 24, 74, 129; clip 5: 129.
- The frame position is fractional: the two neighbouring frames are mixed, which keeps slow walking smooth at 120 Hz.
- If Ceiling lights is off while walking, the film gets a colour transform fitted to the lights-off photos, `new = M × colour + offset` with M columns `(0.596,-0.130,-0.153,-0.099,0.632,-0.064,0.189,0.256,1.031)` and offset `(-0.030,-0.022,-0.007)` (preserving warm/accent glow pixels), fading in as you reach the house, so the dimmed mood follows you from room to room.
- On arrival the film hands over to the sharp photo over .2s. They show the same picture, so it only looks like focus settling.
- If a walk clip is absent in `./andrew/`, smoothly animate a 3D push-in / crossfade transition between the two room photos so walking never stalls.
- Photos are uploaded one at a time and only while standing still.

## 9. Movement

The position is one number from 0 (plan) to 6 (patio); whole numbers are the stops.

- **Going to a place** (tag, chip, tab, minimap, logo): first the look and the switches ease back (up to .45s), then the position moves with a soft start and stop, `mix(quadratic in-out, smoothstep, .55)`. One hop takes 3.5s; longer trips take `min(6.5, 2.1 × hops + .9)` seconds and pass through every room on the way.
- **W / Up and S / Down**: walk forward and back while held, easing to .34 stops per second. Released, the speed decays at rate 5, and within .16 of a stop you glide into it.
- **Wheel**: adds to the speed (`deltaY × .0011`, capped at .42). Walking starts from the 3D view too.
- **A / D, Left / Right**: look left and right at .42 frame widths per second.
- **Drag**: looks around 1.15 times the drag distance, limited to the edges of the photo, with an ease of rate 7. On the model views a drag tilts the picture slightly and springs back.
- **Mouse**: a small parallax of 1.2% horizontally and .8% vertically when settled.
- **Escape**: closes the tour guide panel, then an open card, then returns to the 3D view.
- Passing between the exterior and the living room switches Front door back on (open), so nobody walks through a closed door.
- If a needed clip is still decoding, wait and show the hint percentage.

Minimap path (position, x, y on the plan photo, heading in degrees, 0 = up), interpolated; looking around adds `look × 110` degrees:

| Position | x | y | Heading |
|---|---|---|---|
| 1.3 | 0.48 | 0.99 | 0 |
| 2 | 0.48 | 0.93 | 0 |
| 2.5 | 0.48 | 0.83 | 0 |
| 3 | 0.46 | 0.74 | 0 |
| 3.5 | 0.54 | 0.72 | 60 |
| 4 | 0.62 | 0.70 | 0 |
| 4.3 | 0.55 | 0.62 | -80 |
| 4.7 | 0.42 | 0.45 | -20 |
| 5 | 0.39 | 0.37 | 0 |
| 5.5 | 0.50 | 0.36 | 85 |
| 6 | 0.62 | 0.36 | 0 |

Draw only when something changed (or during gentle Ken Burns breathing). Canvas resolution is CSS size × `min(devicePixelRatio, 1.5)`, or 2 on small screens.

## 10. Phones (820px and narrower)

- Logo 24px at 16, 18. Tour guide button right 12, top 10, height 40. Tabs at left 12, top 60, height 42. Minimap at the right, top 60, 132 wide, 12px radius.
- Heading stays at the top (left 16, top 118) in every view: 26px, paragraph 15px, max 230px. Tabs, chips and switch pills use 11.5px labels. No shade on phones either.
- Chips become separate 44px cream pills in a row that scrolls sideways at the bottom edge, with the current one scrolled to the middle. The switches become a second scrolling row of 44px pills above it, label and switch side by side.
- The hint reads "Drag to look around".
- Tapping a dot pans the photo to centre that feature, and its card opens centred above it. The tour guide panel spans the width with 12px margins.
- Respect `env(safe-area-inset-bottom)`.

## 11. Fallbacks and accessibility

- Without `VideoDecoder` or `OffscreenCanvas`, or with `prefers-reduced-motion: reduce`, no clips are decoded in workers and the view uses smooth crossfade/cuts to the chosen photo. Every switch, pin, Enhance toggle, and the tour guide panel still work.
- Switches use `role="switch"` and `aria-checked`, tabs `aria-pressed`, chips `aria-current`; the heading is `aria-live="polite"`; focus ring is 2.5px near-black, offset 3px.

## 12. Acceptance checks

- Click **`Andrew`** on the entry cover: smooth 3D aerial zoom-in transitions seamlessly into the house tour with zero flicker.
- Turn any mix of the five switches off in the 3D view: no ghost of the curtains or front door, no colour fringes, and the living lamp / porch glow still stays lit in the dark if on.
- Click "Patio" from the 3D view: the roof lands, the camera moves from the exterior through the front door, living room, kitchen, and bedroom to the patio without a jarring cut.
- In the patio, toggle Curtains: the sheer curtains draw and open cleanly.
- Tap a dot in the living room and click "Save spot": the tour guide badge increments to 1, and zero prices or shopping UI appear anywhere on the page.
- Toggle **Enhance**: subtle color grading and contrast visibly enhance the photo/video scene and toggle cleanly back to original.
- Hold W from the exterior: you walk the whole route and the minimap dot follows accurately.
- All display type is heavy, wide and italic. No dark gradient or shadow behind any text.
- No scrollbars or sideways overflow at any size.

---

# Google Earth 3D Zoom-In Video Prompt — Catalunan Grande, Davao City

Share location link: https://www.google.com/maps/@/data=!4m5!7m4!1m2!1s118269255489123384322!2sChZBZlpJVXlDZ2lxcUtOWjFoc0h1SkNnEggHBmNd6P6k9A%3D%3D!2e2?hl=en&g_ep=CAISEjI2LjUwLjEuMDM3NjU0Mjg2MCChygVQAg%3D%3D&g_st=ic

## Option 1: Image-to-Video (Use a photo of the house as the END frame)
A seamless, photorealistic Google Earth 3D zoom-in starting from high-altitude satellite view above Davao City, Philippines. The camera smoothly tilts into an angled 3D perspective and rapidly zooms down over Catalunan Grande's residential streets, tropical greenery, and detailed 3D photogrammetry buildings with crisp radial motion blur. As it dives toward the neighborhood, the camera glides smoothly along the road and decelerates into a natural eye-level street view directly in front of the house in the final image, snapping cleanly into sharp focus. Bright tropical daylight, realistic shadows, single unbroken take, no cuts, 4K.

## Option 2: Reverse Method (Best for Kling, Runway, Veo, or Higgsfield)
*Upload a photo of the house as the START frame, run this prompt, then reverse the clip in CapCut and save as `./andrew/tour-intro.mp4`.*

Rapid, smooth 3D aerial pullback starting at eye-level directly in front of this house in Catalunan Grande, Davao City, Philippines. The camera smoothly lifts upward into an angled Google Earth 3D perspective, revealing the surrounding residential neighborhood, neighboring rooftops, paved streets, and lush tropical trees. It accelerates straight up through wispy white clouds into high-altitude satellite view above Davao City with subtle motion blur. Photorealistic 3D photogrammetry lighting, single continuous take, 4K.

## Negative Prompt
cuts, fades, black frames, low-poly, cartoon, warped buildings, blurry textures, glitchy roads, map pins, search bars, UI overlays, text labels, watermark.
