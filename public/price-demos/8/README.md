# ORA Atelier — modern product flagship / version 3

Website tier: INR 100,000. Runtime: `/demo/8/site/`; the persistent Canvas badge returns to `/demo/8`.

## Creative rebuild

The previous chalk/serif/vector-watch design has been replaced throughout the full experience. This version uses a deep ink, cool silver and subtle warm-metal palette, precise DM Sans typography, original photographic product concepts, deliberately asymmetrical compositions and a three-chapter close-up-to-whole-product sequence.

The cover is photographic. The interactive atelier is a separate, deliberate view rather than a primitive 3D model presented as a finished product photograph. Watch detail pages include a photographic / interactive 3D switch. Each of six products has original imagery, specifications, finish previews and a full purchase view. Four timepieces use a quadrant viewport of the original collection artwork; two objects use separate viewports of the original objects artwork. Original images have not been raster cropped or retouched after generation.

## 20 substantive route views

The full inventory is retained in `route-inventory.json`: home; complete collection; timepieces; objects; six product pages; atelier; materials; journal; two full journal articles; service; appointment planner; shopping bag; checkout/confirmation; local collector account. Pages use different compositions and working local interactions rather than counting modals as pages.

## Interactions

- Catalogue category/material filters, price sorting and two-watch comparison.
- Six individual product pages with material/finish preview, fit or presentation, quantity, saved pieces and sample bag.
- Bag quantity adjustment/removal and live totals; sample destination/presentation checkout; local receipt/order history.
- Credential-free account entry, sign-out, saved products, sample orders and appointment management.
- Appointment date/time/purpose/setting planner, saved only in browser storage.
- Four material studies and original editorial articles.
- Three photographic craft chapters, scroll-scrubbed on desktop; direct chapter controls on mobile/reduced motion.
- Original procedural 3D with curved articulated bracelet or leather strap, sculpted lugs, bevelled indices, radial-grain dial, precision crown and caseback; five camera views, optional slow rotation, pointer and keyboard controls.

## Performance and accessibility decisions

No content is initially hidden for reveal effects. There are no scroll hijacking handlers. A single passive scroll requestAnimationFrame update drives the photographic sequence, changing text only on chapter changes. Coarse/mobile layouts avoid the long pinned scroll. Reduced motion stops ambient motion and uses direct changes. 3D loads only near an explicitly selected studio, limits pixel density and frame rate, renders on demand when idle, pauses outside the viewport/hidden tab, and disposes GPU resources on route changes. Local photography remains available without WebGL. Form controls have labels, focus states and practical mobile sizes. Navigation, contrast and empty states were rewritten.

## Assets and provenance

All runtime assets are self-hosted. `sources.json` records the stock photography URLs, license references, download dates, decoded dimensions, hashes, local fonts/OFL notices and original generated campaign assets. `IMAGE-BRIEFS.md` records the creative brief for each campaign image. Source PNGs are retained in the Codex generated-images directory; WebP packaging changed format only. Three.js is self-hosted with its MIT notice. The code-native ORA wordmark, UI, 3D geometry, dial and reflection textures are original.

Products, prices, specifications, orders and appointments are fictional. No credentials, payment details, real transactions, merchant notifications or real booking requests are involved. All demo records remain in this browser and can be cleared with its site data.

## Handoff

Custom JavaScript was syntax checked with Node `--check`. No tests or browser automation were run by this subagent. Browser review, integration, source control and deployment belong to the parent task. No files outside demo 8 were changed for this rebuild.
