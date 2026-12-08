# ORA Atelier — contemporary luxury product research

Research date: 15 October 2026. References informed interaction and storytelling decisions; no reference brand media, logos, product models or copy were used in ORA.

## Primary references

- [Richard Mille RM 67-01 Extra Flat](https://www.richardmille.com/collections/rm-67-01-automatic-extra-flat): precise material, depth and proportion narrative. Applied to ORA through a thin layered case, applied indices, chamfered edges and a dedicated close-up story. ORA makes no claim to Richard Mille technology or manufacturing.
- [TAG Heuer Connected collection](https://www.tagheuer.com/us/en/tag-heuer-connected-calibre-e5/collection-connected.html): clear family/finish hierarchy and a direct path from collection to product understanding. Applied as four distinct timepieces, concise catalogue filtering, finish selection and deeper individual pages.
- [Build in Amsterdam — Polaroid I-2 case study](https://www.buildinamsterdam.com/article/unveiling-polaroids-new-showpiece-minisite): tactile product understanding through deliberate, understandable interactions. Applied as a separate original interactive atelier, precise camera presets, direct rotation and a photographic first view.
- [Polaroid I-2 official experience](https://i2-camera.polaroid.com/): product chapters lead into practical exploration rather than acting as an isolated decorative intro. Applied as three photographic craft chapters alongside accessible product, comparison, specifications and shopping paths.
- [The Lovie Awards — Polaroid digital experience](https://www.lovieawards.com/features/inside-polaroids-lovie-winning-digital-experience/): the primary award interview supports the relevance of coherent product storytelling and tactile interaction. No award is claimed for this demo.

Prior primary research retained as context: [51North / Delvaux digital flagship](https://51north.nl/case/delvaux-digital-flagship-store), [Cartier watchmaking savoir-faire](https://www.cartier.com/en-us/la-maison/savoir-faire-%26-transmission/savoir-faire/watchmaking-savoir-faire/), [Delvaux Chronicles](https://www.delvaux.com/en/chronicles) and [Mazarine / Delvaux](https://www.mazarine.com/en/projects/delvaux). These informed the collection/editorial/service architecture, not the superseded visual palette.

## Version 3 design rationale

The previous beige, oversized serif and simplified watch illustration were rejected. The rebuild uses a contemporary sans system, ink and steel surfaces, restrained technical microtype, oversized but controlled asymmetric headlines, original photograph-like product art, contrasting material surfaces and full product/service/account pages. It avoids the same image-and-headline layout on every view.

The homepage gives the product a convincing photographic first impression. The craft story changes scale and point of view from crown/case close-up to a complete wristwatch. The materials page uses a lab-like composition and direct surface tabs. Product pages use generous photographic stages, separate purchase hierarchy and specification details. The studio puts exploration controls beside a precise procedural watch model. Journal articles use a cool light reading surface, distinct from the dark catalogue. Checkout uses light steel panels and clear local simulation steps. The member area organizes saved designs, orders and appointments around a compact sidebar rather than repeating marketing sections.

## Original imagery and 3D

Four built-in image-generation outputs provide: a whole-watch campaign scene, a case/crown macro, four individual watch concepts in a 2x2 sheet, and two objects in a split composition. All depict the fictional ORA brand and contain no borrowed luxury logos or third-party product photographs. Files are self-hosted WebP copies; sources and hashes are in `sources.json`. AI-generated concept photography is an illustrative design asset, not evidence of a manufactured physical product.

The 3D model is original code-native geometry, not a scan or engineering model. It has a wrist ellipse bracelet with articulated three-row links, a thin layered case, softened lugs, knurled crown, radial dial texture, bevelled metallic indices, shaped hands, date window and an engraved-style caseback. A procedural studio environment provides broad softbox reflections with cool and warm highlights. Camera presets show perspective, dial, profile, macro and caseback. Product finish choices alter material/strap treatment. Photographic finish previews are illustrative color/surface variations, not separate physical-product photography.

## License and performance notes

Stock architecture/interior/editorial photos use [Unsplash's license](https://unsplash.com/license), with original source URLs in `sources.json`. Fonts are locally hosted Google Fonts with OFL files. Three.js is locally hosted with MIT license. No runtime requests to image services, CDNs or generation services are needed.

The renderer is intersection-triggered and render-on-demand, capped to 30 fps while idle/animating and a maximum 1.5 pixel density (1.25 on coarse devices). It pauses off-screen and in a hidden tab. All observers, textures, materials, geometry, frame callbacks and renderer state are disposed when leaving a route. Standard content is visible immediately, and reduced motion / mobile use direct chapter selection instead of a long cinematic scroll.

## Boundaries

ORA is a fictional design and local-commerce demonstration. No payment, authentication, personal-data collection, purchase, actual stock claim or booking submission occurs. Illustrative rupee prices belong to fictional products and are separate from the INR 100,000 Canvas website demonstration tier.
