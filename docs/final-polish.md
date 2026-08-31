# Phase 18 — final interaction and accessibility polish

Phase 18 closes the product roadmap with cross-cutting improvements to accessibility, keyboard behavior, narrow-screen resilience, theme contrast, and regression coverage. It does not change the persisted data model, schema version, historical records, or offline architecture.

## Accessibility baseline

Daily OS now runs automated `axe-core` WCAG A/AA checks across every application route at desktop and mobile viewports. The audit includes WCAG 2.0, 2.1, and 2.2 A/AA rule tags and a separate full-route dark-theme pass.

Automated checks cover issues that can be detected reliably in the browser, including:

- landmarks and page structure
- accessible names and valid ARIA relationships
- light- and dark-theme color contrast
- form labels
- keyboard-accessible scroll regions
- minimum target sizing where detectable
- document language and titles

Automated testing complements rather than replaces assistive-technology and usability testing. The interaction tests therefore also exercise focus movement, the horizontal navigation dial, combobox selection, and narrow-screen behavior directly.

## Keyboard navigation

A keyboard-revealed **Skip to main content** link moves focus to the main workspace and bypasses repeated application navigation.

The entire mobile navigation is one camera-style horizontal dial rather than a fixed set of primary tabs plus a separate overflow menu:

- all eleven destinations live in the same continuously scrollable rail
- Today is the middle item in the route order, with Routines, Timeline, and Analytics immediately around the center group
- goals, projects, insights, reviews, experiments, data, and settings extend to the left and right
- the current page automatically snaps to the fixed center reticle after every navigation
- sideways swipes, horizontal trackpad gestures, and translated mouse-wheel input move the whole rail
- after a swipe settles and snaps an icon into the reticle, that page opens automatically without another tap
- a short settle delay prevents route changes while the gesture is still moving
- tapping any visible destination also opens it directly
- Arrow Left, Arrow Right, Home, and End move and focus the dial from the keyboard
- a responsive SVG silhouette gives the dock rounded floating sides and a raised center crest
- the centered icon lifts into the crest while neighboring destinations follow a lower visual arc
- safe-area spacing, edge fading, route status, and visible focus treatment remain available at mobile sizes

### Route preload gate

On the first production startup, a full-screen progress surface preloads every application route while Next.js warms its client navigation payloads. The application workspace remains covered until the route set is ready. Once complete, online camera-dial and desktop-shell changes use client routing, so the root layout and preload gate remain mounted without a document reload. Offline changes fall back to service-worker-cached documents. No external host is contacted.

Suggestion inputs follow combobox keyboard conventions:

- Arrow Up and Arrow Down move through suggestions
- Home and End move to the first and last suggestion
- Enter selects the active suggestion
- Escape closes the list
- custom typed values remain supported

## Visual and responsive behavior

Semantic light-theme colors were strengthened for text contrast on page, card, muted, and tinted surfaces. Dark-theme action foregrounds are now distinct from dark-theme accent text so both filled controls and tinted labels retain sufficient contrast.

Mobile navigation, bottom-sheet dialogs, and the floating focus timer account for device safe-area insets. Regression coverage checks every route at a 320px viewport for horizontal overflow and verifies the active focus timer at that boundary.

### No placeholder skeletons

The application no longer renders loading skeletons anywhere. Every route is preloaded behind the first-run progress screen, and local data is read synchronously from a single provider, so a screen that has nothing to show yet renders nothing at all instead of flashing a placeholder layout that never matches the real page.

A single application-wide clock (`src/lib/clock`, consumed through `useNow`) supports this. It lives outside React and keeps ticking across client navigations, so a newly mounted screen already knows the current time during its first render. Screens request the granularity they need — one second for the timeline and focus timer, one minute elsewhere — and receive a stable `Date` between ticks, which keeps derived analytics memoized. The clock reports `null` only during server rendering and the initial hydration pass, which happen behind the preload screen.

Form controls use a more visible focus ring. Reduced-motion preferences continue to suppress non-essential animations and transitions globally.

## Semantic refinements

- Progress bars expose both numeric values and percentage value text.
- Screens with nothing to render yet render nothing, so assistive technology never announces placeholder content.
- Decorative shell and combobox icons are excluded from the accessibility tree.
- Connectivity status is a polite live status on mobile.
- Browser theme color follows the resolved light or dark application theme.
- Reusable buttons default to `type="button"`; intentional form submissions explicitly use `type="submit"`.

## Architecture safeguards

Phase 18 intentionally preserves:

- the single `routine-tracker:data` application namespace
- storage schema v8 and all existing migrations
- immutable historical task snapshots and daily plans
- direct `localStorage` isolation in the storage adapter
- production-only service-worker registration
- native application-shell anchors required for reliable offline navigation
- frontend-only operation with no API, backend, authentication, or cloud dependency

## Verification

The release gate consists of:

```bash
npm run typecheck
npm run lint
npm test
npm run test:e2e
npm run build
npm run test:pwa
```

The E2E suite includes route-level accessibility scans, dark-theme scans, skip-link behavior, unified mobile camera-rail behavior, keyboard combobox selection, 320px overflow checks, and active-timer accessibility checks in addition to the existing feature workflows.
