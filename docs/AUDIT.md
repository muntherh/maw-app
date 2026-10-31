# MAWRID — Frontend audit (Phase A)

Audited on branch `claude/eloquent-edison-tu6990` from commit `9924150`, before any changes in this iteration. Before-screenshots were captured from a production build (`next build && next start`) in desktop (1440×900) and mobile (390×844) viewports.

## 1. Architecture as found

| Area | What exists |
| --- | --- |
| Framework | Next.js 16.3 (App Router, Turbopack), React 19.2, Tailwind 4 (`@theme` tokens in `globals.css`), Framer Motion 13, lucide-react |
| Routes | `/` landing, `/login`, and 24 platform routes in the `(platform)` group behind `AppShell` (customer, `provider/*`, `admin/*`) |
| Rendering | Every page is a client component. Static prerender except dynamic `[id]` routes |
| Data | `StoreContext.tsx` holds one module-level state object, read with `useSyncExternalStore` and written to `localStorage` (`mawrid-demo-v1`). The server always renders seed data, and the client swaps in saved data after hydration, so there is no hydration mismatch |
| i18n | `LanguageContext` external store + a boot script that sets `dir`/`lang` before hydration. 210 keys per language in `i18n.ts`, plus inline `pick(ar, en)` |
| Brand | The real logo traced to SVG paths (`logoPaths.ts`). There is an animated logo (pieces assemble) and a hex-grid background pattern |

## 2. Strengths worth keeping

- **Honest by default.** Demo disclaimers exist, and the landing copy avoids invented metrics and testimonials. An earlier commit even removed an illustrative order from the hero.
- **Hydration-safe stores.** The `useSyncExternalStore` pattern for both data and language is correct. It is kept.
- **Logical CSS properties** (`start`/`end`/`ms`/`me`) are used almost everywhere, so RTL mostly works.
- **Business rules are already explicit:** visibility requires the provider, its documents and the resource to be approved; the 10% fee is deducted from the provider and never added to the customer; paid cancellations become refund requests.
- **The real logo exists as SVG geometry.** It can feed the motion system directly.

## 3. Broken or incomplete flows

| # | Issue | Impact |
| --- | --- | --- |
| F1 | Order transitions are ad-hoc, with no state machine and no history. `rate()` accepts any order, and no transition records who acted or when | The timeline is guessed from the status, and the admin cannot inspect what happened |
| F2 | Request flow steps 2 and 3 render the same summary, so there is an extra click with no new information | Friction |
| F3 | Validation only shows a toast ("check quantity, duration…"). Fields carry no inline error, no `aria-invalid` and no description | Accessibility, and the user can't tell which field is wrong |
| F4 | `today()` uses UTC (`toISOString`), so date checks and the calendar shift by one day around midnight in Oman (UTC+4) | Wrong "min date" for 4 hours a day |
| F5 | Explore filters live in component state, not the URL. Opening `/explore?type=…` after mounting does nothing, and the back button loses filters | Navigation bug |
| F6 | The page title in the shell is derived from nav matching, so `/resources/*` shows "Browse resources" and the request page shows the wrong title | Orientation |
| F7 | Provider "update availability" doesn't exist. The calendar only counts orders by **start** date, so multi-day bookings disappear after day 1 | Feature missing |
| F8 | Admin can approve or "suspend" (which really sets pending) but cannot **reject** a provider with a reason. Disputes cannot be declined | Incomplete workflow |
| F9 | Admin "Users" hard-codes one row. "Total users = providers + 1" | Fake metric |
| F10 | The payment modal shows a pre-filled fake card form (`4242…`) that looks like a real checkout | Implies real payment capability |
| F11 | Admin access is a role toggle with only a small disclaimer | Must be labelled as a demo console |
| F12 | The `client` vs `requester` roles have identical permissions and navigation | Confusing choice at login |
| F13 | The modal has no focus trap, no initial focus and no focus return | Keyboard and screen-reader users lose context |
| F14 | Provider ratings are hard-coded seed numbers (4.8, 4.7…) and not derived from reviews | Invented quality signal |
| F15 | No reports or platform settings in admin. No search or filter on any admin table | Requested features missing |
| F16 | No 404 page, no `loading` or error states, and no confirmation before destructive actions (reject, suspend, cancel) | Robustness |
| F17 | `scroll-behavior: smooth` is global without `data-scroll-behavior`, and Next 16 no longer overrides it, so every route change scroll-animates to the top | Sluggish navigation |
| F18 | Landing `Reveal` hides whole sections at `opacity: 0` until scrolled into view. A full-page capture, or a slow JS boot, shows blank sections | Fragile first paint |

## 4. UI and design inconsistencies

- **Cards everywhere.** Stat cards on the customer dashboard show vanity values ("10%", "3 verified providers", "8 published") and never answer "what should I do next?".
- **Status colours are semantic only in part.** `in_progress` and `completed` are both green, and `pending` and `awaiting_payment` are both amber, although one needs the customer to act and the other doesn't.
- **Typography** is a single family at similar weights. Headings lack a distinct voice, and Arabic headings use Latin-tuned tracking.
- **Mobile** shrinks the desktop layout. Tables scroll horizontally (`min-w-[640px]`), the role switcher takes a full header row, there is no bottom navigation, and request-flow step labels get truncated.
- **The hero** is a glass card holding the animated logo and three category rows. It is pleasant, but it says nothing about *how* MAWRID works.
- **Landing sections** are interchangeable icon cards (Why ×4, Services ×3, Platform ×3).

## 5. Performance notes

- The bundle is reasonable: no chart or UI libraries, only lucide icons and framer-motion.
- `backdrop-blur` is limited to desktop already, and glows use radial gradients instead of blur filters. Both are good and kept.
- The animated logo runs an infinite framer loop per piece on desktop even off-screen. The new motion system pauses with IntersectionObserver.
- Every page is a client component. That's acceptable here because all data lives in the browser. The landing sections are client components only because of `useLang`.

## 6. Simplification opportunities (acted on)

1. **One order state machine** (`lib/domain`) used by every role, with a status history. The timeline, notifications, admin audit and the future `order_status_history` table all read it.
2. **A data adapter boundary.** UI → `api.*` commands (async, return `Result`) → demo adapter (localStorage). A real backend swaps the adapter, not the screens.
3. **Two customer roles become one.** `requester` is migrated to `client`.
4. **Collapse request steps 2 and 3** into a single review step with a live summary.
5. **Replace stat grids with task queues:** "needs your response", "awaiting payment", "to rate".
6. **Inline actions with drawers** for provider and admin, instead of navigating to detail pages.
