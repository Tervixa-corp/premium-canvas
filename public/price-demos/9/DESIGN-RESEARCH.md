# AETHER Residences — flagship design and source rationale

Research and implementation date: 15 October 2026. Fictional concept by Tervixa Canvas, demonstrating an illustrative ₹1,50,000 website scope. No association with the researched brands, developers or agencies is claimed.

## Primary references consulted

- **One&Only Private Homes — ownership experience:** https://www.oneandonlyresorts.com/private-homes (the ownership URL redirects here). The reference organizes residences through their settings and the everyday services around them. AETHER uses this as a content principle: residence, architecture, landscape, club and concierge each have their own useful narrative. No copy, identity or private-home imagery has been copied.
- **Immersion — real-time property viewer:** https://immersion.re/. Its official offer connects architectural exploration, meaningful property filters and the journey to a visit. AETHER implements that relationship with its own procedural model, fictional inventory and local visit planner. No commercial performance claims or external viewer assets are reused.
- **Mixed Estate — interactive real-estate showcase:** https://mixedestate.com/. The official projects and demonstrations describe interactive masterplans, neighbourhood exploration and configuration. AETHER responds with an original two-tower model linked to floor/residence state, an original fictional neighbourhood diagram and material preference controls. No code, models or project renders are copied.
- **Immersive Garden — destination storytelling and Masar Destination project reference:** https://immersive-g.com/. The studio’s official overview informed a chapter-based visual journey with controlled composition, rather than repeating an ordinary card grid.
- **Unsplash license:** https://unsplash.com/license. Supporting public photography is locally downloaded under the Unsplash license; source URLs and asset dimensions are recorded in `assets/photo-sources.json`. The images are illustrative, not photographs of AETHER.

## Art direction

Warm limestone, deep estuary green and restrained brass. Cormorant Garamond carries the architectural editorial voice; DM Sans makes controls and long-form content clear. The original geometric A/sun/waterline symbol is native SVG. Layouts alternate long-view imagery, quiet text, material details, table-based residence information, diagrams and application panels. No copyrighted reference identity or exact site composition was reproduced.

## What makes the experience materially deeper

1. **24 actual HTML routes**, including three collection narratives, three complete residence detail routes, five individual place/lifestyle stories and three original journal essays. Query-state residence IDs are not counted as additional routes.
2. **A cinematic home sequence with three genuinely different scenes:** waterfront dawn, an original residence interior and an illustrative pool. Scroll progress changes both the scene and the chapter, with eased crossfades and local image movement. Reduced motion presents the chapters as normal, distinct content blocks with their own images.
3. **A procedural Three.js masterplan:** ground plane, two towers, floor plates, glazing, façade fins, podium, club, pool, paths, landscape and water. Drag to orbit; reset; daylight/golden-hour control; zoom; click a floor or use accessible controls.
4. **A shared inventory of 108 fictional homes:** Tide levels 2–24 and Grove levels 2–14, three positions per floor. Tower/floor selection, availability filters, detail plans, shortlist and visit planner share the same residence IDs.
5. **Residence plans with actual room interactions:** original conceptual SVG diagram, furnished/outline switch, keyboard-selectable rooms and collection-specific labels. Plans are not measured architectural documentation.
6. **Useful state:** favourites, material direction, open demo concierge and up to five sample visit preferences persist locally. No personal names, passwords, email, phone, analytics event or lead is requested or sent.
7. **Editorial breadth:** architecture, landscape, wellbeing, club, neighbourhood and the journal each add distinct content and imagery. Gallery filters and keyboard-capable lightbox support visual exploration.

## Asset provenance and performance

- `aether-dawn.webp`: original imagegen architectural dawn visual. Native source generated at 1881×836; optimized local WebP is 217,532 bytes.
- `aether-interior.webp`: original imagegen waterfront interior. Native source generated at 1672×941; optimized local WebP is 264,518 bytes.
- Built-in image generation was used, with prompts saved in `IMAGE-PROMPTS.txt`. Original PNGs are preserved beside optimized delivery versions; the original tool outputs remain in Codex generated images as well.
- 12 additional illustrative Unsplash images are local WebP files, with valid image response/content checks at download. They use lazy loading below the main arrival image.
- Three.js is copied from the existing installed project dependency (0.186.1) and loads only on the explorer route. Its MIT license is retained in `assets/THREE-LICENSE.txt`.
- Continuous idle rendering is avoided. The model renders on interactions and resize; interpolation stops once the camera settles. Pixel ratio is capped at 1.7.
- No reveal system hides ordinary content. The scroll scene is the only chapter visibility system; top-page copy remains visible. Native reduced-motion preferences remove the cinematic pinning and transition effects.

## Functional and privacy boundaries

No real development exists; no prices, planning consents, market projections, travel times or availability are asserted. All floor plans, unit values, descriptions and locations are invented demonstration material and visibly labelled. The openly accessible “Maya” concierge is an interface demonstration, not authentication. Visit planning creates a local sample itinerary and does not reserve or contact anyone. No payments, backend operations or credentials are integrated.

## Delivery boundary

All implementation edits are limited to `public/price-demos/9`. Root owns numeric routing, build packaging, browser review and deployment. This implementation used source assembly and JavaScript syntax compilation. No tests or browser UI were run by this agent.
