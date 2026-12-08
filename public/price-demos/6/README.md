# Auralis Retreats — Canvas showcase

Website tier: INR 60,000. Runtime: `/demo/6/site/`. The Canvas badge returns to `/demo/6`.

This is a standalone, buildless experience with **19 full route views**. Route metadata is in `route-inventory.json`; research, design rationale, limitations and licenses are in `DESIGN-RESEARCH.md`.

All photography is self-hosted in `assets/`; `sources.json` records download URLs, dates, decoded formats, dimensions and hashes. Brand marks and original vector art are code-native. Google Fonts Latin subsets are self-hosted locally with OFL notices and system fallbacks.

All interactive records are local browser data. No real credentials, financial information, payments, reservations or merchant notifications are involved. Content and pricing are fictional. Reduced motion is respected; ordinary content is visible immediately.

JavaScript syntax compilation was performed. Browser UI review, deployment and source control are owned by the parent task; no tests, commits or publication were run here.


## October15 contemporary rebuild

The active modern layer is `contemporary.css` plus `contemporary-fonts.css` and `motion-lifecycle.js`. `contemporary-views.js` supplies the rebuilt full-page compositions while preserving the underlying room, retreat, article and planner data. Full reference/provenance and performance notes are in `sources/CONTEMPORARY-RESEARCH.md`. Full view counts remain 19 and do not count modals or saved records. Root performs browser review and deployment.
