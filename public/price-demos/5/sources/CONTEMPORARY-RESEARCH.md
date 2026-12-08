# Contemporary rebuild research — 15 October 2026

These are design and implementation references, not copied layouts, media or claims about the references' project budgets. Primary public pages and their served HTML were read. No browser session or runtime profiling was performed by this agent; root owns visual review.

## User-specified primary references

- [Bulletproof](https://www.wearebulletproof.com/): an emphatic typographic introduction leads to named case studies rather than interchangeable feature cards. Useful principle: one clear arrival composition and a recognisable visual voice; keep the customer task visible beside the expressive work. Its HTML includes substantial video/media structures, so those are not treated as a free performance pattern to copy.
- [Neutomni](https://neutomni.com/): process and service hierarchy share a coherent graphic language with its work index. Served source explicitly includes GSAP, ScrollTrigger, SplitText and Lenis, plus a reduced-motion check. Useful principle: plan the choreography and its static alternative together. Our demos use native browser motion and no imported animation framework.
- [Awake](https://www.awakeagency.dev/): concise positioning, named project types, full services and a staged project enquiry maintain purpose around the visual presentation. Source contains Canvas/WebGL references. Useful principle: make the expressive surface a gateway to useful product views, while keeping navigation and copy in semantic HTML. It is not evidence that every source marker runs on every device.
- [MK Vision](https://mkvision.studio/): original imagery is explicitly part of its design offer, and its approach connects visual work, development and operational details. Useful principle: art direction should inform the imagery at the start. Auralis now has an original fictional architectural arrival scene, rather than another generic stock hero.
- [Roveia](https://www.roveia.com/): the current site is a health-sector growth agency, not a travel company. It uses clear audience segmentation, case studies and staged next steps. Source includes GSAP/ScrollTrigger, Lenis and reduced-motion handling. Useful principle: carry the same level of hierarchy into the forms and results, rather than polishing only the home page.
- [KOTA Studio](https://madebykota.com/): large expressive type, a reel, a work/template index and explicit service choices establish a strong initial voice. The primary source is Framer with motion-related structures. Useful principle: composition and type can provide identity without requiring every page to repeat a stock photograph and a serif headline.
- [Awwwards design agencies](https://www.awwwards.com/websites/design-agencies/): the text extraction tool returned an internal error; a direct public HTML request succeeded with HTTP 200 and title “Best Web Agencies Websites”. Its parsed content includes agency entries and separate interaction/typography/3D/WebGL categories. It was used as a directory and taxonomy reference, not as proof of a particular agency's budget, performance or an award for these demos.

## Additional primary references read

[Explora](https://www.explora.com/), [Virgin Voyages](https://www.virginvoyages.com/), [Belmond](https://www.belmond.com/en), and [Lusion](https://lusion.co/) informed the separation between exploration, atmosphere and a practical planning task. The native [View Transition API](https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API) and [reduced motion](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion) references informed navigation and accessibility decisions.

## Performance work retained with the motion

- Hero photograph breathing pauses with IntersectionObserver when outside the viewport, and when the document is hidden. It changes only animation play state; text never fades out or receives a hidden reveal marker.
- Native route transitions run on navigation only. Unsupported browsers render immediately, and reduced-motion visitors get the immediate route.
- All photographs are self-hosted. Existing WebP assets are reused instead of remote CSS background fetches. Hero imagery is prioritised; editorial images use native lazy loading where authored. Images decode asynchronously.
- Fonts are now self-hosted WOFF2 with font-display:swap. No runtime font stylesheet or font host connection is required.
- No live bookings, payment processing, airline inventory, real member authentication or real enquiries are implied. State is demonstrative and stored locally where offered.

## Aero Atlas implementation

The visual system is rebuilt around Manrope and DM Sans, electric blue, orange, clear white surfaces, a large landscape introduction, an asymmetrical destination edit and a dense travel-planning interface. Destination, flight, fare, itinerary, stay, journal and account compositions are deliberately different.

The globe is an original orthographic Canvas implementation. Drag/pointer and arrow keys rotate the globe; four accessible destination buttons change the visible route and the actual destination link. Land/grid/route geography is raster-cached, so continuous motion redraws only a plane marker and selection ring at 24 fps. Rendering pauses when offscreen or in a background tab, uses a 1.5 device-pixel cap, and tears down observers/listeners/RAF on route changes. Reduced motion renders a static marker while retaining rotation and destination selection.

### Map provenance

`assets/world-land.geojson` — 138,160 bytes, 127 features. Source: [Natural Earth 110m land](https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_land.geojson). [Natural Earth's terms](https://www.naturalearthdata.com/about/terms-of-use/) place the map data in the public domain. The map is illustrative, not verified airline coverage. Boundary clipping is a lightweight orthographic illustration; it is not a navigation or geopolitical reference.

### Fonts

Google Fonts' DM Sans and Manrope Latin WOFF2 subsets are self-hosted in assets/fonts. Exact source URLs and byte counts: `assets/fonts/contemporary-font-sources.json`. SIL Open Font License files accompany both families.

### Route inventory — 14 full views

Home; destination explorer; Bali; Kyoto; Alps; Lisbon; flight search; flight results; fare detail; itinerary planner; stay collection; journal index; slow-travel article; traveller account. Fare variants, individual saved records, filters and dialogs are not counted as extra pages.

### Source review completed

Node syntax compilation passed for app.js and route-explorer.js. All literal local asset/script/style references were inspected and resolved. No inline JavaScript/event-handler attributes occur in index.html. CSS blocks balance. No tests, browser checks, measured frame-rate claims, commits or deployment were performed by this agent.
