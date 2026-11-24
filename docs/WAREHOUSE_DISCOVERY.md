# Warehouse discovery and feedback

## Demo implementation

`src/lib/domain/discovery.ts` contains bilingual token matching, coordinate validation, Haversine distance (km), area/capacity checks, allowed photo URLs and per-resource ratings. Existing provider ratings aggregate completed-order reviews across resources. `commands.ts` enforces the same input validation independently of forms.

Fields added to `Resource`:

- `coordinates?: { lat, lng }` — WGS84 decimal degrees.
- `warehouse?: { totalArea, availableArea, areaPerUnit }` — square metres; only storage providers can save warehouse fields.
- `photos?: { url, kind: 'real' | 'ai' }[]` — up to five HTTPS URLs, or bundled `/warehouses/` assets. “Real” is a provider declaration, not verification.

Orders snapshot `requestedArea` and `warehouseTotalArea` alongside the existing quantity and unit price. New reviews record `reviewedAt`; older reviews explicitly show their order date. A requested area rounds **up** to complete pricing units, including when filtering capacity. Provider acceptance is still required; requests do not reserve inventory.

`catalogRevision: 1` on v2 browser state appends the two Seeb examples once without replacing existing listings/orders or restoring examples a user subsequently removed. v1 migration remains compatible with its own inventory. All examples, prices, coordinates and reviews are fictional.

Location access is user-initiated; coordinates stay in component state and are never written to localStorage or the URL. Text/category/city/area filters are shareable via query parameters. The map iframe loads OpenStreetMap; the external navigation link opens Google Maps. Both need network access. No paid map API key is used. No claim is made about real-world warehouse coverage.

## Production integration still required

Follow DATABASE_ARCHITECTURE.md: persist resources, photos, orders and reviews in the database; authenticate users and enforce ownership on the server. The demo has one customer persona with role switching and is not an authorization boundary.

Add geographic indexing/search (e.g. a spatial point and radius query), area columns with constraints, and review rows unique by completed order and customer. Count only approved, active inventory from the same query used for results. Define reservation/concurrency rules before allowing instant booking. Store pricing-unit snapshots if changing unit size must be shown in historical billing. Add moderated image uploads and provenance, then replace demo examples with provider-confirmed locations, areas and photographs. Shared accounts and production data are not implemented by this change.

## Verification

`npm test` includes discovery, capacity/rounding, order snapshots, permissions, image and coordinate validation, lifecycle feedback and migration coverage. `npm run typecheck`, `npm run lint`, and `npm run build` are required. The existing `npm run qa` browser suite expects four published storage listings in fresh demo data.

Browser QA could not be executed in this Work environment: standalone Chromium is restricted, and the managed preview launcher passes Vite flags (`--host`/`--strictPort`) unsupported by Next.js. Run the browser suite on a compatible machine before production release. Manually cover GPS allow/deny, Arabic/English location search and counts, capacity filtering, provider edit/reapproval, image fallback, order submission and persisted feedback at phone and desktop widths.
