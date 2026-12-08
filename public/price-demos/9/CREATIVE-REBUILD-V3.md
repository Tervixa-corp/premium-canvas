# AETHER / contemporary architectural platform

Completed 15 October 2026. This is a fictional demonstration, not a representation of an existing property development or a claim to match a commercial visualization studio's production pipeline.

## The creative change

The previous cream/serif brochure was rejected. The rebuilt experience uses a near-white/ink base, precise Manrope and DM Sans typography, sea-glass accents and controlled copper. The building geometry, scale, visual sequence and the choice of a residence now lead the interface. AETHER is presented as a contemporary property platform rather than a heritage luxury brochure.

The work includes actual replacement page structures in `rebuild-v3.py`; it is not only a colour override. The base interface primitives remain in `styles.css`, now using the new typography/palette directly. `contemporary.css` defines the new layouts and the refreshed application surfaces. The 24 original content routes are retained.

## Primary research used

- **The Boundary / Realspace Real-time Interiors** — https://www.the-boundary.com/work/realtime-interiors. The official description links space, finish, light and dimensions within an interactive exploration. AETHER applies this relationship through lighting moods, selectable floors, conceptual plans, material direction and a visit journey. No Boundary models or renders are used.
- **The Boundary / The Greenhouse** — https://www.the-boundary.io/work/the-greenhouse. The primary case study describes multiple residence types and finish schemes, real-time exploration and mobile virtual presentation. AETHER makes each collection discoverable and connects the visual narrative to a specific residence, without claiming equivalent photorealistic walkthrough technology.
- **Pentagram / 520 Fifth Avenue** — https://www.pentagram.com/work/520-fifth-avenue. The identity derives from architectural form and uses an art-directed family of imagery, rather than a generic luxury motif. AETHER's original A/waterline mark and repeated curves/fins give the visual system its own architectural basis. No reference identity, copy or assets were reproduced.
- Earlier official reference: **Immersion** — https://immersion.re/. Its property-viewer journey supports the sequence from overall setting, to spatial information, to a next step. The concept retains that user task throughout.

## New compositions, across the collection

- **Home:** panoramic arrival, oversized sans wordmark, compact digital coordinates, an architectural manifesto, four separate full-screen original image scenes, collection stages, a photograph-to-blueprint scroll transformation, life story and editorial journal previews.
- **Vision:** an asymmetric manifesto and three concrete design principles, with an interactive-explorer next step.
- **Architecture:** a façade-first opening, a hierarchy of architectural ideas and a material library with interactive descriptions.
- **Landscape, wellbeing and club:** individual full-window visual openings, distinctive oversized labels and numbered image/content journeys. These are not repeated three-card grids.
- **Collections:** image-first residence identities, large collection names, readable specification bands, room narratives and a direct path to the conceptual plan.
- **Residence details:** sticky section navigation; usable metadata; furnished/outline room selection; sample room-area metadata; material preferences; shortlist and visit actions.
- **Gallery:** an intentionally asymmetric 12-column editorial composition with changing image sizes, rather than equal tiles. Filtering and the keyboard-capable lightbox remain.
- **Journal:** a large lead story, two supporting stories and long-form routes with a reading column and a side navigation rail.
- **Finder, shortlist, concierge and visit:** larger labels, controls and table text with clear local-demo boundaries. They remain linked by the same 108-unit inventory.

## Original cinematic assets

Two new built-in image-generation assets extend the existing original dawn and interior renders:

- `assets/aether-facade.webp` — a close original curved-façade view, with limestone balcony edges, timber soffits, bronze fins and glass. Reference image was used for architectural continuity only.
- `assets/aether-sky.webp` — a different blue-hour private terrace and pool, with warm interior light against cool water and sky.

The source PNGs and prompts are preserved locally. No branded render, watermark or commercially licensed reference image was copied. Supporting public photographs remain local and their source ledger is retained.

## Rebuilt architectural explorer

`architectural-explorer.js` replaces the previous box-stack model. Original procedural geometry now includes rounded extruded floor plates with bevels, rounded glazing, glass balcony rings, thin bronze rails, façade fins, planted terrace setbacks, rooftop planting, a curved glass clubhouse, pool deck and lounge elements. The landscape adds procedural palms, varied trees and a promenade.

The water uses Three.js's MIT-licensed Reflector for actual scene reflection, with a subtle procedural UV ripple. A local RoomEnvironment provides material reflections. Both helpers are copied from the installed Three.js package and use local relative imports; the license remains in the assets folder.

Hovering glazed floor volumes or floor plates highlights the level and displays its tower/floor label. Selecting updates the shared residence cards. Accessible tower/range controls provide the same task without 3D. The viewer has three smoothly interpolated light moods, manual orbit, auto orbit, zoom and reset. Pixel ratio and reflection resolution are reduced for small screens, and rendering pauses outside the viewport. Reduced-motion mode suppresses water and automatic movement.

This is an original stylized architectural model, not a surveyed BIM model or a photoreal sales rendering. Geometry, dimensions, inventory and values are explicitly fictional.

## Motion and accessibility

Ordinary page content is visible by default. Scroll changes only the explicit cinematic chapters and image-to-plan scene. Reduced motion converts the cinematic scenes to separate normal image/content blocks. Navigation supports a focus-managed full-page menu and Escape. Form labels, room keyboard activation and meaningful image text remain.

## Assembly and review boundary

Run `rebuild-v3.py` to assemble the 24 HTML routes (it imports the original authored content builder and then replaces the route compositions). Only folder 9 is changed. JavaScript syntax compilation was used; no tests, browser UI, commit or deployment were performed by this agent. Root owns visual review and publication.


## Animation performance pass — 15 October 2026

The motion and architectural content remain in place. This pass changes the rendering and loading work behind them:

- **Demand-driven 3D rendering:** orbit, zoom, floor hover, floor selection, reset and mood changes request a frame. Camera and lighting interpolation continue only while unsettled. There is no permanent 60 Hz requestAnimationFrame loop for an idle view.
- **Ambient water budget:** a settled visible scene advances the ripple at a 75 ms desktop / 110 ms compact-screen cadence. Each of these frames reuses the reflection texture; it does not render the mirrored scene again. Interactive motion still uses display-cadence desktop frames and an approximately 30 Hz compact-screen cap.
- **Cached reflections:** the mirrored scene is refreshed when camera, viewport, floor highlight or lighting changes. The live water UV ripple remains. Reflection targets are 768 square on desktop and 384 square on compact screens, down from 1024 / 512.
- **Cached shadows:** static architecture and landscape no longer regenerate their shadow maps on every water/orbit frame. Mood transitions request shadow updates because the sun moves. Shadow maps are 1024 square desktop / 768 compact; soft shadows remain.
- **Geometry batching:** repeated opaque landscape and architectural details are combined by material/shadow properties, including palms, tree details, bronze fins and shared podium details. Interactive floor bodies and floor plates are explicitly excluded so raycasting, hover and floor identity remain intact. Transparent glass stays separate.
- **Pixel budgets:** renderer device-pixel-ratio caps are 1.5 desktop / 1.15 compact, rather than 1.7 / 1.35. Geometry, material palette, glass, environment lighting and real planar reflections remain.
- **Suspension:** both animation frames and ambient timers stop outside the viewer, in hidden tabs and during page exit. They resume after visibility returns or a browser back/forward-cache restore. Reduced motion has no water/orbit timer; direct controls still request a visible update.
- **One scroll scheduler:** the cinematic chapters and image-to-plan transition share a single passive scroll listener and one scheduled frame. Element positions/heights and scene references are measured on resize/content-size changes, rather than queried and laid out every scroll tick. Chapter classes and counter text only change at a chapter boundary; progress uses a compositor transform.
- **Image preparation:** cinematic photos are promoted from lazy loading and decoded asynchronously when their section is within 1400 px of the viewport. Other images retain lazy loading where appropriate. All 24 compiled routes carry async image decoding; primary authored hero images retain high fetch priority.
- **Font discovery:** the duplicate CSS font imports were replaced with one HTML font stylesheet and early Google Fonts connection hints on every route. System font fallbacks remain available.
- **GPU layers:** only the active cinematic image has a persistent transform/opacity promotion hint. Ordinary content remains visible by default; there are no new hide/reveal observers.

Only `app.js`, `architectural-explorer.js`, `styles.css`, `contemporary.css`, `rebuild-v3.py`, the regenerated 24 HTML pages and this document changed for this pass. The WebGL module is still dynamically imported only on the explorer route, so there is no second concurrent WebGL canvas elsewhere in AETHER.

Source assembly and JavaScript syntax compilation completed. No tests, browser UI, commit or deployment were run by this agent. These are configured work budgets, not device-measured frame-rate claims. Root owns visual/device review and publication.
