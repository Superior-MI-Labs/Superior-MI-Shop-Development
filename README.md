# Superior MI Shop Development

Static cinematic storefront preview for visual qualification. Shopify remains the only production commerce authority; the preview does not accept orders, collect customer information, or maintain stock/pricing records. Product names and prices in fixtures are illustrative. No tokens or private store exports belong in this public repository.

## Run
Serve the repository root using any static HTTP server. Open index.html. GitHub Pages can serve the root of main or the included Pages workflow if configured for Actions.

## Architecture
- index.html: preview shell, real store navigation, accessible showroom.
- assets/experience.css: shared visual tokens and scene layout.
- assets/experience.js: reusable environment, scroll and media controller (no framework).
- assets/preview.js: preview-only fixture rendering and selection.
- assets/collections.json: public illustrative fixture data, never a production catalog.
- docs/MEDIA.md: requirements for optional cinematic footage.

Production integration: adapt the existing Superior Current and Explore Liquid sections to supply equivalent DOM and data attributes. Reuse the presentation layer; preserve native Shopify product links, pricing, cart and checkout. This is not yet a full Horizon theme export or synchronized deployment. Verify preview and production separately before release.
