# Aero Atlas — ₹45,000 Canvas showcase

Standalone, fictional premium travel website. Serve this folder at `/demo/5/site/`; the small Canvas badge returns to the introduction at `/demo/5`.

## Experience

- Brand identity and custom SVG symbol, cobalt/ivory/lime art direction.
- Image-led home, animated flight path, restrained hover depth and image parallax.
- Hash routes for home, flight results, destination collection, four destination guides, journey planner, demo sign-in and account.
- Flight search with selectable airports, date, traveller count, airport swapping, nonstop/morning filters and fare sorting.
- Three fictional airlines/schedules, Light/Plus/Flex fare comparison and selected-flight journey handoff.
- Journey destination, departure, guests, duration and optional extras update the sample cost immediately.
- Credential-free demo account with browser-saved sample journeys, edit/reopen, remove and sign-out.
- Responsive layouts, keyboard focus treatment, meaningful image alternatives and reduced-motion support. Content is visible by default; there are no delayed entrance reveal observers.

## Scope

All airlines, fares, trip inventory and business content are illustrative. There is no payment, real booking, secure authentication or production inventory integration. Saved journeys are local to this browser.

Photographs are self-hosted in `assets/` as decoded-and-verified WebP files, resized to a maximum source width of 1400 pixels at quality 80. `sources.json` records the public Unsplash source URLs, retrieval date, format, dimensions and file hashes. Font styles come from Google Fonts; background colours remain when imagery is unavailable. Files use only relative asset URLs and external JavaScript event listeners. Local storage keys begin `aero-atlas-`.

JavaScript syntax was checked with Node. Browser interaction testing and deployment are owned by the parent task.


## October15 contemporary rebuild

The active modern layer is `contemporary.css` plus `contemporary-fonts.css` and `motion-lifecycle.js`. `route-explorer.js` supplies the original interactive geographic explorer. Full reference/provenance and performance notes are in `sources/CONTEMPORARY-RESEARCH.md`. Full view counts remain 14 and do not count modals or saved records. Root performs browser review and deployment.
