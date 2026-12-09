# Substrate and Superior MI Shop — integration design

Status: proposed architecture; no live store/theme change. The standalone artwork remains the primary artistic source, with a separate qualified snapshot at archive/substrate-art-v2.1. This design must preserve the existing artwork at /art/ and its 17-movement score.

## Experience

The shop is another kind of destination in the same field, not a second renderer and not a product grid floating above an unrelated background. Establish a small number of stable, quiet collection chambers reached by ordinary scroll, direct navigation, or optional spatial discovery. As a chamber approaches, currents converge, optical motion settles, and a readable catalog surface materializes. Products are real accessible HTML, anchored visually to the chamber, not baked into shader output. The surrounding art remains alive at low intensity. A visitor can continue along the main route, enter another artistic space, or choose a product. Product detail has stable URLs and a conventional purchase path. Search, collections, cart and checkout are always accessible without exploration; no gesture, animation or GPU support is required to buy. The standalone art does not display commercial elements unless the storefront host deliberately opts in.

## Responsibilities

- Substrate core: mathematical score, camera, connection graph, fields, interaction, renderer. Owns no pricing, inventory, product identity, checkout or customer data.
- Storefront adapter: maps Shopify collection handles and product identities into a small, bounded set of chamber layouts and presentation metadata. Emits stable destination IDs, arrival/settle envelopes, collection and product links, and optional curated positioning. Uses the same renderer/camera rather than forking shaders.
- Shopify: authoritative published catalog, collection membership, prices/currency/markets, inventory/availability, product variants, cart, checkout, policies and fulfillment. CJ imports and inventory sync flow through Shopify, never a second catalog.
- Host shell: semantic links, collection/product components, search/cart, keyboard/touch navigation, browser history and accessibility. The shop stays usable in reduced motion, WebGL failure and slow-network conditions.

## Prefer native Shopify theme integration

Compare native theme enhancement versus a separately hosted headless storefront. Native theme enhancement is the first choice for our budget and reliability: render collection/product data from Shopify in the theme, attach the shared Substrate module as progressive enhancement, preserve native product routes/cart/checkout. A headless shell would offer tighter persistent navigation but requires storefront API configuration, market/cart/session handling, SEO and more maintenance. Do not build a headless checkout or sync a second product database. An independent GH Pages study may link to the real store but cannot claim live inventory without a verified data adapter.

## Catalog growth

Use the current collection handles (tabletop-gaming, apparel, accessories, technology-gear, heritage-leather, superior-mi-originals) as initial mappings, subject to verification against the current Shopify catalog before production. Use a single config owned by the adapter, mapping collection handle to art anchor, accent, layout and presentation settings. Product membership stays in Shopify collections. New published items appear automatically in their assigned collections; normal pagination/filter/search handles larger collections. Use only a few featured products per chamber, with an explicit full-collection route. Stable product IDs and deterministic layout avoid camera rearrangement on price or stock changes; removed/unpublished items disappear without breaking a path. Empty collections show an honest empty state or are skipped; never create fake listings. Actual placement in three-dimensional space is a presentation contract, not a separate inventory.

## Release stages

1. Preserve independent artwork snapshot and route; add direct navigation without required Explore button.
2. Extract shared engine lifecycle (mount/update/dispose) and a small host-facing navigation contract from existing main.js; do not duplicate the renderer. Verify art regression.
3. Build a separate shop preview shell that consumes the shared engine and collection-destination mapping. Use real Shopify collection links; clearly mark any prototype fixtures. Test chamber arrival, steady product layout, return path, direct links, mobile and reduced motion.
4. Connect to native theme catalog and validate product/variant/cart flows, currency, out-of-stock, empty catalog, and WebGL failure. Test in an unpublished theme first. Publish only with explicit approval of the named theme.
5. Tune experience and performance with actual products; measure visual fidelity, load time and conversion without tracking beyond agreed store analytics.

## Guardrails

No commerce logic in the artwork shader. No store-only dependencies in standalone art. No second scene graph for the same world. No hardcoded prices or guessed supplier images. Do not make the checkout an exploration puzzle. Avoid loading the entire product catalog into GPU textures. Use bounded DOM/media budgets, lazy images, stable layouts and normal product URLs. Preserve a conventional storefront entry point alongside the immersive route.

## Implementation update
The single-full-page host API is implemented in `art/engine.js`. The optional static preview lives at `/shop/`, with shell generated by `npm run build:shop`. Six authored chamber anchors and presentation envelopes live in `shop/chambers.js`; the renderer knows only a neutral-by-default presentation tint and settling amount. The collection rail and chamber links open native Shopify routes. No product data adapter or live theme publication yet. Further work: actual catalog verification, real product cards in an unpublished Shopify theme, stable product placement, tested history/return and touch interactions, and visual tuning.

## Materialized exhibition study
Collection metadata now includes bounded optical style parameters. A shared DOM-to-field anchor contract reserves three display surfaces per chamber; the WebGL field forms the presentation geometry at the measured stage rectangles. Actual catalog products can later occupy these accessible DOM surfaces without changing shader code. The preview uses no merchandise fixtures, and a compact storefront transport leaves more space for the artwork. Explicit collection navigation supports browser history. Catalog, native theme integration and checkout are unchanged.

## Catalog host contract
Verified 2026-12-08 via Shopify Admin: all six configured handles exist, all have zero products. The optional preview intentionally reports an unconnected catalog, not a live empty state. The future native Shopify host supplies a hidden `#substrate-catalog` element with one descendant `[data-catalog-collection="handle"][data-catalog-state="ready"]` per available published collection. Each product descendant carries `data-product-id`, `data-product-title`, `data-product-url`, `data-product-available` (true/false), and optional `data-product-image`, `data-product-alt`, `data-product-price` (already market-formatted), and `data-product-description` (plain text). Escape values in the theme; never insert raw HTML from product descriptions. A ready collection with no product descendants means empty; omitted or unavailable collection means unavailable. Only the first three distinct valid products are featured, in provider collection order; changes in price/availability do not reorder them. Product inspection uses a native dialog and real product links, no custom cart or variant logic. The static GH Pages preview intentionally has no catalog source. Next: implement and validate native Liquid provider and theme-host deployment in an unpublished theme, then test with actual catalog items. No Admin credentials, private data, or catalog snapshot in public assets.

## Native overlay implementation
`npm run build:native` creates the additive `dist/shopify-substrate/` package. Native Liquid layout and alternate homepage are isolated from the existing default homepage; the module graph is flattened to fingerprinted Shopify asset names without copying source logic. The catalog provider uses collection objects at request time, bounded product loops, market-formatted currency and escaped attributes. Native links follow Shopify routes, and a server-rendered fallback exposes real collection/product links even when enhancement fails. No credentials, headless cart, remote catalog cache or duplicate inventory. CI tests build and module resolution, but does not render Liquid against Shopify. Only Horizon MAIN exists at the time of inspection; install on a separately created unpublished copy before testing. The live theme is intentionally unchanged.

## Connected exhibitions
Nearby collection destinations are calculated from existing mathematical graph edges, not a duplicate collection graph. Links target stable chamber anchors and preserve explicit navigation history; intermediate mathematical paths are descriptive rather than traversed automatically. Validated catalog counts adapt the display geometry, and actual surface focus flows through the generic engine presentation interface. All commerce behavior remains in the optional host.

## Continuous traversal implementation
Connected chamber links now call the generic engine traversal method with validated domain indices from the existing graph. The existing local field transition machinery renders each hop; no duplicate score or commerce graph. Direct navigation, reduced-motion immediate arrival, cancellation and skip are supported. The destination chamber fades into its final settled state after the final fold. History records completed traversal destinations, not intermediate steps. Interactive visual testing remains separate from mathematical route unit tests.

## Responsive implementation
The host selects a presentation capacity from viewport dimensions and pages the existing featured products without changing catalog order or shader capacity. The artwork touch controller uses the same local camera API, not a parallel scene. Portrait and compact landscape preserve individual exhibition surfaces, tablets show two and wide displays three. Touch controls allow direct return and ascension. Native commerce links and the no-WebGL fallback remain intact. Actual phone/tablet GPU and touch-device testing remains required.

Adaptive quality now recovers after sustained good frame cadence; lower automatic tiers reduce depth integration samples without altering the field vocabulary. Exhibition material assembly follows the shared arrival envelope. Product-specific physical geometry remains out of scope until catalog examples exist.

Immersive inspection retains the native dialog's accessibility while measuring its product stage into the existing renderer presentation contract. Stable product identity alters procedural optical surroundings only; actual product images and commerce data remain Shopify-owned. No generated product geometry. A transient browser fixture tests the populated catalog path without publishing merchandise.

Phone UI refinement: compact host reserves top navigation and bottom transport space; collection/utility links collapse into one Browse menu, and the middle exhibition scrolls independently. Touch navigation uses virtual journey progress rather than document scroll. No desktop or catalog fork. Real phone feedback drives final tuning.

Compact navigation uses the shared score target and collection anchor positions for its vertical rail; no duplicate navigation state. Fullscreen is explicitly user-triggered, and unavailable browser support is reported. Vertical exhibition swipes travel, horizontal gallery swipes page. This deliberately prioritizes traversal over independent scrolling in compact collection chambers; detailed product descriptions remain scrollable in inspection.

Single-object product paging now uses one continuous gallery coordinate with shared real DOM surfaces. The measured moving rectangles feed the existing optical anchor contract; no duplicate merchandise or shader. Reduced-motion preferences bypass release animation. Wider layouts retain their existing capacity and paging.
