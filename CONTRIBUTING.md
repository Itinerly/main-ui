# Contributing guide

## Principles

- **The existing code is the source of truth.** Match the layout, naming, types and tests around
  your change. Ask before adding a layer, pattern or dependency: `bun add` is a decision, not a
  convenience. If this guide and the code disagree, follow the code and fix the guide in the same
  change.
- Small, boring and readable beats clever.
- One place for each kind of knowledge: API quirks in one file, colours in tokens, plan settings
  in the URL.
- **The backend owns the rules.** The UI sends the request and shows the answer, refusals
  included, without re-checking what the backend decides (which places fit, whether a search
  matches, what a route is called). Checking a field's format and limits from the contract is
  fine.
- Comments say _why_, not what.

## Workflow

- Issues live in Linear (team `ITIN`).
- One branch per ticket: `<github-name>/<LINEAR-ID>-short-description`,
  e.g. `mi-zuri/ITIN-12-explore-filters`.
- Commits read `ITIN-xx Imperative summary`. No `feat:` / `fix(map):` prefixes.
- Branch off `dev` and open PRs against `dev`, not `main`. Squash-merging them is fine.
- `dev` deploys to the dev environment (https://itinerly-dev.vercel.app). Every PR gets a Vercel preview that
  uses the dev env vars.
- A release is a `dev` -> `main` PR merged with a **merge commit**, never squash or rebase. Squashing makes the
  two branches diverge, so later releases conflict. `main` is production.
- Never push directly to `main`.
- Enforced by a GitHub ruleset on `main`: changes need a PR, and only merge commits are allowed. `dev` has no
  rules.
- A change that needs a backend change links the `main-platform` PR and merges after it.

### Definition of done

- `bun run check` is clean (exactly what CI runs).
- New behaviour has tests that describe what the user gets, not how the code does it.
- If the backend contract changed: `bun run gen:api`. If a response changed shape:
  `bun run record:mock`.
- This guide still matches the code.

## Architecture

Each layer only uses the layers below it:

```
routes/     thin pages: read the URL, put features together
app/        the shell: sidebar, map panel, which map layers show where
features/   one folder per thing the user does
api/        generated types, a typed client, one error shape
shared/     UI primitives, small helpers, config, theme
```

Biome enforces it (`noRestrictedImports` in [`biome.json`](biome.json)):

- a feature uses another feature only through its `index.ts`;
- `features/` never imports `app/` or `routes/`;
- `api/` and `shared/` import nothing above them.

### Features

| Feature     | Owns                                                                                                                      |
| ----------- | ------------------------------------------------------------------------------------------------------------------------- |
| `start`     | The start page, how planning works, the way back to the last route                                                        |
| `planner`   | The form and its settings (`PlanSearch`, `days.ts`), the request, plan query and state, start/end pins, the planner store |
| `itinerary` | The plan model (`model.ts`), route cards, day timelines, route lines, what is lit up                                      |
| `pois`      | Places: categories and icons, the Explore list, the place layer and its card                                              |
| `map`       | The one map instance, recoloured basemap, zoom buttons, small map helpers                                                 |
| `area`      | The cities from `GET /areas`: the picker and the picked one (`useArea()`)                                                 |

To add one: create `src/features/<name>/index.ts` exporting its public parts, then use it from
a route or `app/`.

### Where state lives

| What                                                                         | Where                                            | Why                                 |
| ---------------------------------------------------------------------------- | ------------------------------------------------ | ----------------------------------- |
| Plan settings, chosen route, day, selected place                             | The URL (TanStack Router search params, zod)     | Refresh, back and shared links work |
| Backend answers                                                              | TanStack Query, keyed by the settings            | The same plan never solves twice    |
| The form draft, edited day and point, plan on the map, picks, last Plan page | `usePlanner` (zustand)                           | Survives a trip to Explore          |
| The last opened route with its plan                                          | `useLastRouteStore` (zustand, `localStorage`)    | The start page reopens it unsolved  |
| Explore's search text                                                        | `usePlaceSearch` (zustand)                       | Shared by the list and map places   |
| Route in view                                                                | `useRouteInView` (zustand)                       | Shared by cards and map lines       |
| Stop in view                                                                 | `useStopInView` (zustand)                        | Shared by timeline and map          |
| Phone sheet height                                                           | `useSheet` (zustand, per page)                   | The map keeps clear of it           |
| Cities (slug, name, country, timezone, centre, bounds)                       | `GET /areas`, loaded by the root route           | Nothing about a city is hardcoded   |
| Picked city                                                                  | `useAreaStore` (zustand, `localStorage`) or link | The app is in one city at a time    |

### The states of a plan

A requested plan is `solving`, `failed`, `misfit` (a must-visit place cannot be visited at all) or
`solved`. Only `planState` (`features/planner/planState.ts`) reads the plan query's `isPending`
and `error`. The results layout (`routes/plan/results/route.tsx`) has a page per state, so its
children only see solved plans. The map and the phone's sheet follow `useActivePlan()`.

The form's values are the planner store's `draft`; `planSearchSchema` finds its mistakes. The
same schema checks the URL, so a bad link says so instead of guessing.

### Days

A plan is one to five days in a row (`MAX_DAYS`, the backend's limit). `PlanSearch` holds the
first `date` and `days`, one entry per day with its own start and end point, times and travel
limit. Every other setting covers the whole trip (tagged "Whole trip" on the form).

A `day` is a day index, or `null` for all days: `draftDay` on the form, `?day=` on the results.
Editing all days overwrites every day.

One day goes to `POST /solver/itinerary`, more to `/solver/itinerary/multi-day`; both become the
same `Plan`. The one-day endpoint always ends where it starts, so a single day with its own end
uses multi-day too (`isTripRequest`).

A day without an `end` ends at its start, and the form hides that end until "Add an end point"
(`draftEndOpen`). Removing it puts the end back at the start.

An open route shows one day at a time, picked in its `DaySwitch` or on the map, with the rest of
the trip around it. Colours tell routes apart, never days: other days are grey
(`otherDayColor`).

### Moving between pages

The URL changes a moment before the page does, so everything around the page (header, sheet
height, map layers) follows `useShownPath` (`app/shownPath.ts`), not the router's `location`.
For the same reason pages are not code-split: a first visit would wait for a download.

### Phones

Below Tailwind's `md`, the sidebar is a sheet over the map (`app/sheet.ts`): `peek`, `half` or
`full`. It starts full everywhere except a plan's results. It is dragged by its top, by elements
marked `data-sheet-grip` (add `max-md:touch-none`), or by pulling the page down
(`useSheetDrag`). When it rests, `useFollowSheet` recentres the map; all map moves go through
`features/map/fit.ts`, which knows what the sheet covers.

Use `md:` / `max-md:` for what only looks different, `useIsPhone` for what behaves differently.
To try it on a phone, run `bun run preview:mock --host` and judge speed on that build, not the
dev server.

### What is in view

The map highlights what you look at, never what you hover, so phones and desktops work the same
(`features/itinerary/inView.ts`). What is in view is what the list is scrolled to
(`useScrolledTo`) or the last thing clicked. Clicking it again opens it.

The route or stop in view lights up and the map frames it; at the top of the list, the map shows
everything. On phones, the half sheet grows a little when that lets the routes list fit
(`sheetFit`).

### Start page

`/` and `/city` have the sidebar to themselves (`SidePanel`'s `bare`). Opening a route saves it
(`lastRoute.ts`), and the start page offers it next time from cache, without solving again. Raise
`version` in `lastRoute.ts` when `Plan` or `PlanSearch` changes shape.

### The city

`/city` lists the cities from `GET /areas`, between the start page and the form. `useArea()` is
the city everything works in: the picked one, or the first. Change it only with `switchArea`,
which drops the form, the plan on the map and Explore's search. A plan's settings name their
city (`PlanSearch.area`), so opening a plan link switches to it; an unknown city says so.

### When it goes wrong

| Situation                        | Use                                       |
| -------------------------------- | ----------------------------------------- |
| A page with nothing else to show | `ErrorCard` (`shared/ui/status-card.tsx`) |
| A link that leads nowhere        | `DeadEnd` (`app/DeadEnd.tsx`)             |
| A message among other content    | `Notice`                                  |
| Must-visit places prevent a plan | `PlacesDoNotFit`                          |
| A route leaves out must-visits   | `SkippedLine`, `SkippedNotice`            |

`PlacesDoNotFit` lets the traveller remove places or lengthen the day. It doesn't guess which
place is the problem; the backend names it. `planState` spots a misfit as a 422 with no field
errors.

Must-visit places that can each be visited, but not all together, are no misfit: the backend plans
as many as it can and each route lists the rest (`Alternative.skipped`).

### Route names

The backend's routes have no names. `routeNames.ts` names each by what sets it apart: most
sights, least walking, most parks or most museums; else a well-known place only it visits; else
its number.

### Preferences

Rules (like public transport), interests, and must-visit and never-visit places are part of
`PlanSearch`, one set for the whole trip. The form has rules (`RuleToggles`) and interests
(`InterestChips`); "Next" leads to `/plan/places` (`PlacesStep`) to pick places and request the
plan.

Places can also be picked on their card (`PlaceActions`), and lists mark picked ones
(`PlaceMark`). On a plan's results, picks wait in the store's `picks` until the `ReplanBar`
solves again (`usePlacePicks` in `places.ts`). Places the rules exclude or that are closed are
left to the backend to refuse.

Searches are always sent. The backend reports each as matched, unmatched or unavailable
(`personalization.searches`) with the places that match best, and `SearchOutcomes` shows that above
the routes. A route need not visit those places.

`max_pois` is raised to the number of must-visit places (`request.ts`), as the backend refuses
fewer.

### The map

One MapLibre map lives in the shell and is never unmounted. `app/MapLayers.tsx` decides what it
shows, based on the planner store's `active` plan: `/plan` pages set it (`showPlan`,
`clearPlan`), Explore never does.

- **No plan:** the start and end pins. Drag them, or double-click the map to move one.
- **A plan:** its routes for the picked day or all days, with fixed pins. When comparing, each
  line shows its card's letter (`letterSpots`); an open route also shows the picked place's card
  (`?poi=`).
- **Explore** adds every place on top, filtered by its search. Clicks go to places only.

`app/MapPanel.tsx` adds the legend and zoom buttons. The basemap is a third-party OpenMapTiles
style (`VITE_MAP_STYLE_*`), recoloured on load by `features/map/basemap.ts`. Layers are
react-map-gl `<Source>` / `<Layer>` children; `RouteLayers` changes paint and filters for the
route in view and the open day, never the data, so nothing is redrawn.

### Installed and offline

The app is an installable PWA. `pwa.config.ts` has the manifest and service worker, built by
`vite-plugin-pwa`. The worker caches the app's files, the last city and place lists, and map
files it has seen.

An opened route works offline: `useLastRouteStore` saves its plan, and `useKeepOffline`
(`app/offline.ts`) caches the places and map along it (`features/map/saveMap.ts`, about 6 MB a
day). Planning still needs the backend.

- Only a build has the worker: test with `bun run preview:mock`. A new build shows on the second
  load, for users too.
- Service workers need `localhost` or HTTPS, so `preview:mock --host` on a phone has none.
- The server must send `sw.js` and `index.html` with `Cache-Control: no-cache`.
- Code-split pages would break open tabs when a new version takes over (`skipWaiting`).
- Icons in `public/icons` come from `public/favicon.svg` and `scripts/maskable-icon.svg`.
  Redraw with `rsvg-convert -w 512 -h 512 <svg> -o <png>`.

### The backend contract

`bun run gen:api` reads `../main-platform/docs/api/openapi.json` (or `API_SPEC`) and writes
`src/api/schema.gen.ts` (types) and `src/api/openapi.json` (a spec copy for the mock and tests).
Never edit either by hand; `bun run check:api` fails if they're stale.

| File                              | Holds                                                                                 |
| --------------------------------- | ------------------------------------------------------------------------------------- |
| `src/api/types.ts`                | Short type names, plus fixes where the generator is wrong                             |
| `src/api/endpoints.ts`            | One function per backend call, with no casts                                          |
| `src/api/errors.ts`               | Turns problem+json, FastAPI 422s and non-JSON failures into one `ApiError`            |
| `src/features/itinerary/model.ts` | All knowledge of the response's shape; usually the only file to touch when it changes |

`mock/` stands in for the backend under `bun run dev:mock`: a dev-only Vite plugin
([`mock/api.ts`](mock/api.ts)) answers `/api` from recordings. It validates requests against the
spec ([`mock/contract.ts`](mock/contract.ts)) and returns a 422 like the backend does, so wrong
fields fail locally too. Its tests check every recording against the response schemas.

### CI

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs `check` (`bun run check`) and
`api-contract` (`bun run check:api` against `Itinerly/main-platform`). It needs:

- secret `MAIN_PLATFORM_READ_TOKEN`: a fine-grained token with read-only Contents access to
  `main-platform`;
- optional variable `MAIN_PLATFORM_REF`: the backend branch to check against (default `main`).

## Style

- TypeScript strict, `@/` imports across folders, relative imports inside a feature.
- Put the unit in every measured number's name: `walkMinutes`, `radiusMeters`, `HIT_RADIUS_PX`.
- Instants are ISO strings with an offset; wall-clock dates and times are plain strings local to
  the city. Show both in the city's timezone (`src/shared/lib/time.ts`).
- Coordinates are GeoJSON `[lon, lat]`; the backend's `[lat, lon]` is flipped once, in
  `features/itinerary/model.ts`.
- Corners use the radius scale in `src/styles/index.css`: `rounded-panel`, `rounded-card`,
  `rounded-control`, `rounded-segment`, `rounded-badge`.
- Text is Inter; Instrument Serif (`font-serif`) is for the wordmark, mode tabs and a few
  headings. Fonts are served from `src/styles/fonts`.
- Text contrast is at least 4.5 in both themes; `colors.test.ts` checks it. A route's colour as
  text is `routeTextColor`.
- Colours come from tokens in `src/styles/index.css`, or for the map from
  `src/shared/lib/colors.ts` and `src/features/pois/categories.ts`. No hex or Tailwind palette
  colours elsewhere, except in `pwa.config.ts` and `index.html`.
- UI primitives live in `src/shared/ui`. A link that looks like a button uses `buttonClass()`.
- User-facing text says what happened and what to do next.

## Configuration

Every setting lives in [`src/shared/config/env.ts`](src/shared/config/env.ts), checked once at
startup and exposed as `env`.

- Read settings through `env`, never `import.meta.env`.
- Every variable has a default matching `.env.example`. Add new ones to both, with a comment.
- Only `VITE_*` variables reach the browser, and the bundle is public: no secrets, ever.
- Unprefixed variables (`BACKEND_URL`) are for the dev server, read in `vite.config.ts`.
- With `VITE_TURNSTILE_SITE_KEY` set, every solver request carries a fresh Turnstile token
  (`src/api/turnstile.ts`). The backend refuses one without it.

No side effects at import time (fetching, `localStorage`, `window`, global library setup). Do the
work in a function, a hook or the root route's loader, or in `src/main.tsx` if it must run before
the first render. `env.ts` and `app/queryClient.ts` are the only exceptions.

## Testing

`bun test` runs everything under `src/` with happy-dom. Test logic as plain functions, and
components with Testing Library by what the user sees. Start from
[`test/fixtures.tsx`](test/fixtures.tsx). Don't test markup, class names, or what the types
already say.
