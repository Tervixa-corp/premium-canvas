# Aero Atlas — expanded travel application

Research date: 15 October 2026. An original fictional travel concept. No live airline, hotel, account or booking service is represented.

## Primary references reviewed

- https://www.blacktomato.com/ — destination and journey storytelling before transactional detail. Informed the relationship between aspiration, itinerary and trip planning; no source copy or brand assets reused.
- https://www.aman.com/ — destinations grouped by setting and experience, with journeys, dining and culture treated as part of travel discovery. Informed the editorial sequencing of destination guides and stay concepts; no hotel claims or imagery reused.
- https://normcph.com/ — an additional editorial reference for spatial photography and intentional page rhythm.

## Design decisions

The experience opens with an immersive Alpine landscape, oversized sans/serif typography, a subtle moving image treatment and a floating flight finder. A blue, marine, cream and soft lime palette creates a clear progression beyond the architecture tier. Destination discovery uses an alternating image-led editorial index; flight results and fares use a denser application layout. Every route has substantive content and a distinct purpose.

The four guides contain original introductions, experience notes, a full 5/6/7/8-day sample itinerary, location character notes, pricing context and a journey-planner handoff. The traveller account is an honest local simulation with saved journeys, renaming, reopening and removal, not a cosmetic login screen.

Motion uses smooth scrolling, cinematic hero zoom/translation, image parallax and refined hover interpolation. Content is visible immediately, with no observer that hides existing text. Reduced motion disables image transforms and transitions.

## Full route inventory (14)

1. #/ — Cinematic introduction and flight finder
2. #/explore — Filterable destination collection
3. #/destination/bali — Bali guide and six-day itinerary
4. #/destination/kyoto — Kyoto guide and seven-day itinerary
5. #/destination/alps — Swiss Alps guide and eight-day itinerary
6. #/destination/lisbon — Lisbon guide and five-day itinerary
7. #/flights — Dedicated search and flight-planning explanation
8. #/results — Filterable, sortable sample flight results
9. #/fare/0 — Full fare detail; indices1 and2 represent the other sample flights on the same page type
10. #/itinerary — Interactive journey planner and cost summary
11. #/stays — Four fictional stay concepts with destination filters
12. #/journal — Editorial index and two complete field notes
13. #/story/slow-travel — Full original illustrated travel essay
14. #/account — Demo traveller entry, saved-journey dashboard and management

## Functional scope

Validated airport/date/traveller search; swap airports; direct/morning filters and price/time sorting; three selectable fare bundles with dynamic totals; flight handoff to planner; destination handoff; stay-style choice; date/party/duration controls; transfer and guide extras; expanded daily itinerary; local traveller entry; persisted saved trips; rename, reopen and delete; truthful storage-failure feedback. Native disclosures and keyboard-accessible controls are used throughout.

No real personal data, payments, booking calls or account creation. Fares, hotels, schedules and inclusions are fictional. Images are local files in assets. Existing source metadata is retained; new downloads are in assets/redesign-sources.json. No architectural authorship, real review, customer-count or airline affiliation is claimed.

## Source review

Both app.js files pass Node syntax compilation. Local image references were reviewed against files on disk. Public downloads were checked for HTTP success, image content and decoded format/dimensions. No tests, browser automation, commit or deployment were run by this agent.
