# ADR 0025 · V1 screens behind flags (batch 3.8)

- **Status:** accepted on 7 Dec 2026 ("go"), with P261 to P269 as recommended (02c §21).
- **Scope:** D2, D3, D5, D6, D8 to D12, G3, H1 to H3, J5, J9, J15 to J19, K13, K14, O15 and O16, on mock data, each behind its flag.
- **Versions:** `maplibre-gl` 6.19.0, exact, installed in `apps/web` with the user's approval on 3 Dec 2026 (ADR 0006's version; 6.20.0 was a day old): 22 packages, no install scripts, BSD-3-Clause. Everything else as elsewhere in the workspace.
- **Way of working:** fast mode (ADR 0021): one Sonnet builder per screen, in parallel; one final round. Fable was not consulted (the user, 7 Dec 2026: only when asked).

## Decisions

1. **The map is one shared part, `components/data-viz/map-panel.tsx`,** used by D6 and K14. MapLibre loads only with the map view, in its own chunk.
2. **MapLibre's worker is served from our own origin** (`setWorkerUrl`), so the content security policy stays `worker-src 'self'` and no `blob:` is added.
3. **A shown-once value is never replayed.** An integration key and a device code come once, in the 201; a replay of the same request answers null and the web says to revoke and create another.
4. **A typed secret never enters a store's request key.** `lib/store/write-fingerprint.ts` replaces secret fields with a digest before the write is keyed.
5. **Creating an integration key and connecting an integration need the fresh two-step check** (10 minutes), as company sign-in settings do (security review S3; P263).
6. **Decorative and secondary code loads after the page settles** (`components/media/use-idle-ready.ts`: 2 s after mount, then browser idle): the globe on every page, and O15's filter chips on D6. This lowers what the budget gate measures on a first visit; it does not make either smaller (P261).
7. **Filter rows are one kit part, `FilterBar`,** with every control 40 high on one line (P266).
8. **A page scrim without blur** (`styles/scrim.css`) calms the globe behind headers and filters, so their text meets 4.5:1 (P265).
