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

## Auralis implementation

The visual system is rebuilt around self-hosted DM Sans and an ink/ivory/celadon palette. It replaces the repeated oversized serif-and-stock-hero treatment with an original panoramic arrival, a landscape selector, a three-part pinned story, staggered retreat imagery, full property and room compositions, spatial plans, dining/editorial layouts and a legible planning product. The existing meaningful routes and local saved-stay features remain.

The pinned story now stops work outside the viewport and changes a clipped frame rather than recalculating layout insets. Only the active scene is transformed. Scroll processing is requestAnimationFrame-coalesced. Reduced motion preserves manual chapter selection and disables automatic transforms. A native photograph dialog includes previous/next buttons, arrow keys, Esc, a close button and backdrop dismissal.

### Original arrival image

`assets/auralis-forest-arrival-v3.webp` — 1916 × 821 px, 334,426 bytes. Generated with the built-in imagegen tool specifically for this fictional retreat; no reference brand's photograph was imported. The original PNG is1916×821px in the Codex generated-images folder, copied into this project as a WebP. The scene is explicitly fictional and is labelled as an original concept.

Prompt:

> Create one extraordinary original cinematic architectural photograph for a contemporary premium retreat website, extremely wide horizontal 21:9 composition. A fictional sophisticated forest hideaway in tropical Kerala: low-slung cantilevered pavilion of charcoal stone, pale lime plaster, broad horizontal glazing and a subtle celadon reflecting pool, partially veiled by layers of gigantic fern fronds and tall rainforest trees. Blue-green mist in distant layers, intimate warm interior light, soft dawn atmosphere after rain, tactile wet stone reflecting the light, quiet grounded architectural beauty. Art direction is sharp and contemporary, in the calibre of an acclaimed architectural photographer, with powerful controlled composition and photographic realism, no generic beach resort. Position the main pavilion in right two thirds, left third is dark foreground trees and layered mist with room for white website text. No lettering, no signage, no logo, no people, no collage, no multiple panels, no fantasy impossible building, no oversaturated orange. Single photographic scene. Emphasize realistic perspective, restrained luxury, sophisticated volumes, cinematic depth, exceptionally beautiful texture and natural lighting. Output very wide landscape.

Other landscape/interior photographs retain their original source records in sources.json and asset-map.json. All are served locally. A code-native SVG placeholder is used only if an image fails to load. DM Sans is self-hosted with source/byte manifest and SIL Open Font License in assets/fonts.

### Route inventory — 19 full views

Home; stays; Canopy property; Water property; Highlands property; Forest Villa; Water Suite; Highland Residence; rituals; forest experience; dining; journeys; journal index; slow mornings article; table article; philosophy; stay planner; local member entry; local member space. Dialogs, chapter states, room zones and saved records are not counted as pages.

### Source review completed

Node syntax compilation passed for app.js and contemporary-views.js. All literal local asset/script/style references were inspected and resolved. No inline JavaScript/event-handler attributes occur in index.html. CSS blocks balance. Inherited editorial fragment contrast was explicitly corrected for the new ivory surfaces. No tests, browser checks, measured frame-rate claims, commits or deployment were performed by this agent.
