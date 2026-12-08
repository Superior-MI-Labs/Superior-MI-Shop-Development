# Superior MI Shop Development

Superior Current 2.0 — a continuous cinematic storefront, rooted in Lake Superior. Water-like braided currents, synaptic branches, mouse-responsive field motion and restrained frosted glass. The design is merchandise-first, with familiar collection navigation and direct catalog access.

## Run
Serve the repository root over HTTP or use GitHub Pages. Run npm test for pure scroll and field checks. Pages workflow validates JavaScript and publishes the static preview.

## Architecture
- index.html: preview shell and native store links.
- assets/experience.css: glass surfaces, responsive layout, shared visual tokens.
- assets/experience.js: one canvas renderer, scroll and pointer state, optional scroll-scrubbed media, pause/reduced-motion.
- assets/preview.js: preview fixture rendering and product inspection.
- assets/collections.json: illustrative public sample catalog, never production inventory or price authority.
- docs/MEDIA.md: optional media brief.

Shopify remains authoritative for all products, prices, inventory, cart, checkout and orders. No checkout or customer data in GitHub. Production integration requires adapting the existing Superior Current and Explore Liquid sections to the shared presentation layer; this repo is not a synchronized full Horizon export.

Northern Passage v0.4 (map and journal) is retained in Git history, not in the active interface. No game gates, fictional product claims or forced scroll.

## Superior Current — depth pathway v0.6
The scroll controller computes reversible entrance, stable reading and departure poses from untransformed layout slots. Text, featured media, price details and product tiles are independent frosted planes with bounded X/Y/Z, rotation and scaling; alternate collection compositions preserve native scroll and anchor navigation. The single canvas returns to organic particle flow, with three depth layers, projected motion, bright swimmers and sparse synaptic pulses. Mobile amplitude is reduced; keyboard focus and pause/reduced-motion restore stable planes. No video or 3D engine required.
