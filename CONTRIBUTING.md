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
app/        the shell: providers, the phone-width screen, the dead end
features/   one folder per thing the user does
api/        generated types, a typed client, one error shape
shared/     UI primitives, small helpers, config
```

Biome enforces it (`noRestrictedImports` in [`biome.json`](biome.json)):

- a feature uses another feature only through its `index.ts`;
- `features/` never imports `app/` or `routes/`;
- `api/` and `shared/` import nothing above them.

### The flow

The design is a phone's. Up to tablet width the app keeps to it (`app/Screen.tsx` centres it at
480 px); from 1024 px (Tailwind `lg`) it has a desktop layout, below. Screens, in order:

| Route           | Screen                                                                     |
| --------------- | -------------------------------------------------------------------------- |
| `/`             | Landing: what the app does, the cities, and the saved route if any         |
| `/city`         | Cities on a map; `?view=list` lists them, with a search                    |
| `/plan/explore` | The city's places on a map and in a list, and one place's page             |
| `/routes`       | Building, then the routes on a map, then one route's timeline              |
| `/plan`         | The day's settings: date, hours, start and end, how to get around          |
| `/plan/map`     | The start pin on the map, the end pin if it differs, and where they may be |
| `/plan/places`  | Places to include and to avoid, with personalization only                  |
| `/saved`        | The saved route's timeline, without waiting for the backend                |

The "Routes" tab of the city builds with the default day (today, 10:00 to 16:00, walking, from the
city's first start point); `/plan` changes it. `/routes?route=1&open=true` is the second route with
its timeline open. Which route and whether it is open live in the URL; the rest is the form's draft.

### Features

| Feature     | Owns                                                                                                |
| ----------- | --------------------------------------------------------------------------------------------------- |
| `city`      | The cities the app offers, and which of them the backend can plan in (`cities.ts`)                  |
| `places`    | The city's places (`GET /cities/{city}/pois`, loaded once), searching them, and one's details       |
| `area`      | The city's places: exploring them, placing the start and end pins, and the planning area            |
| `planner`   | The draft and its screens, the request, the plan query, the picks of must and avoid places          |
| `itinerary` | The route model (`model.ts`), route names, the routes on the map, the three sheets, the saved route |
| `map`       | The one MapLibre map and its basemap, recoloured to the design                                      |

### Where state lives

| What                                | Where                                        | Why                                 |
| ----------------------------------- | -------------------------------------------- | ----------------------------------- |
| Which route, and whether it is open | The URL (TanStack Router search params, zod) | Back and refresh work               |
| Backend answers                     | TanStack Query, keyed by the request         | The same request never solves twice |
| The draft, and what was submitted   | `usePlanner` (zustand, `sessionStorage`)     | A refresh keeps the form            |
| The routes built lately             | `useBuilt` (zustand, `localStorage`)         | Shown again without the solver      |
| How long builds took                | `useSolveTimes` (zustand, `localStorage`)    | The time left is estimated from it  |
| The saved route                     | `useSavedRoute` (zustand, `localStorage`)    | The start page offers it next time  |

### What the backend does not do yet

The backend lists its cities (`GET /cities`), their places in brief (`GET /cities/{city}/pois`)
and one place in full (`GET /pois/{id}`). So, in the UI:

- **Cities** are a list in `features/city/cities.ts` (centre, country, start points). `GET /cities`
  says which can be planned in and how many places each has; the others show "coming soon". A city
  the backend serves and this list lacks is not shown.
- **Start points** are a short list per city: the backend takes coordinates and has no geocoder.
- **Place search** filters the city's places in the browser (`features/places`).
- **Personalization** is written but off: the likes, must-visit and avoided places show only with
  `VITE_PERSONALIZATION=true`, and then go to the solver as `preferences`. The backend's `dev` and
  `main` refuse that field, so turn it on for an environment only once its backend has it (ITIN-82).
  Until then `/plan` builds the routes itself and `/plan/places` leads back to it.
- **Interests** are only those the backend has categories for. Food and Shopping, in the design,
  are left out until it has them.
- **Photos and ratings** come straight from Google to the browser, in Google's own component
  (`GooglePhotos`), with `VITE_GOOGLE_MAPS_KEY` only. The backend has no Google place id, so the
  place is found by name and address, and dropped when it is not where ours is.
- **Travel by car** is left out: the solver knows walking and public transport only.

### Phones and wider screens

Below 1024 px the layout is the phone's. The map screens put the map under a sheet; the sheet's
height is measured (`useHeight`) and the map fits the route into what shows above it.

From 1024 px the map fills the window and the sheet becomes a 420 px panel at its left
(`PANEL_PX` in `shared/lib/layout.ts` must match the `lg:w-[420px]` classes); the maps fit into
the space right of it (`useDesktop`). Screens without a map use `shared/ui/page.tsx`, one
readable column in the middle; the start page puts its picture beside the text.

### When it goes wrong

| Situation                                | Use                                                                 |
| ---------------------------------------- | ------------------------------------------------------------------- |
| The backend cannot plan (down, 404, 429) | `PlanError`: what happened, and a way to try again                  |
| The solver ran out of time               | One more try with fewer places (`lighterRequest`), then `PlanError` |
| No route has the places asked for        | `PlacesStep` with a `Problem` from `whyNoRoute`                     |
| A link that leads nowhere                | `DeadEnd` (`app/DeadEnd.tsx`)                                       |

### The backend contract

`bun run gen:api` reads `../main-platform/docs/api/openapi.json` (or `API_SPEC`) and writes
`src/api/schema.gen.ts` (types) and `src/api/openapi.json` (a spec copy for the mock and tests).
Never edit either by hand; `bun run check:api` fails if they're stale.

| File                              | Holds                                                                                 |
| --------------------------------- | ------------------------------------------------------------------------------------- |
| `src/api/types.ts`                | Short type names, plus fixes where the generator is wrong                             |
| `src/api/endpoints.ts`            | One function per backend call                                                         |
| `src/api/errors.ts`               | Turns problem+json, FastAPI 422s and non-JSON failures into one `ApiError`            |
| `src/features/itinerary/model.ts` | All knowledge of the response's shape; usually the only file to touch when it changes |

`mock/` stands in for the backend under `bun run dev:mock`: a dev-only Vite plugin
([`mock/api.ts`](mock/api.ts)) answers `/api` from a list of places and a stand-in solver
(`mock/solver.ts`). It validates requests against the spec ([`mock/contract.ts`](mock/contract.ts))
and returns a 422 like the backend does, and its tests check what it answers against the response
schemas.

### Installed and offline

The app is an installable PWA. `pwa.config.ts` has the manifest and service worker, built by
`vite-plugin-pwa`. The worker caches the app's files, the last list of places, and map files it has
seen. A saved route works offline: it is in `localStorage`, and `/saved` only asks for the places,
for the details of its stops.
Planning needs the backend.

- Only a build has the worker: test with `bun run preview:mock`. A new build shows on the second
  load, for users too.
- Service workers need `localhost` or HTTPS.
- The server must send `sw.js` and `index.html` with `Cache-Control: no-cache`.
- Pages are not code-split: a new version taking over (`skipWaiting`) would break open tabs.
- Icons in `public/icons` come from `public/favicon.svg` and `scripts/maskable-icon.svg`.
  Redraw with `rsvg-convert -w 512 -h 512 <svg> -o <png>`.

### CI

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs `check` (`bun run check`) and
`api-contract` (`bun run check:api` against `Itinerly/main-platform`).

`api-contract` compares with the backend's `main` for PRs into `main` and pushes to `main`, and
with its `dev` for every other PR. So merge the backend change first: into `dev` before the UI PR
can pass, and release it to `main` before releasing the UI.

The job needs:

- secret `MAIN_PLATFORM_READ_TOKEN`: a fine-grained token with read-only Contents access to
  `main-platform`.

## Style

- TypeScript strict, `@/` imports across folders, relative imports inside a feature.
- Put the unit in every measured number's name: `walkMinutes`, `radiusMeters`, `HIT_RADIUS_PX`.
- Instants are ISO strings with an offset; wall-clock dates and times are plain strings local to
  the city. Show both in the city's timezone (`src/shared/lib/time.ts`).
- Coordinates are GeoJSON `[lon, lat]`; the backend's `[lat, lon]` is flipped once, in
  `features/itinerary/model.ts`.
- Corners use the radius scale in `src/styles/index.css`: `rounded-field`, `rounded-card`,
  `rounded-sheet`, `rounded-chip`.
- Text is Figtree, one variable file for every weight, served from `src/styles/fonts`.
  The type scale is `text-large-title` … `text-footnote` in `src/styles/index.css`.
- Text contrast is at least 4.5 in both themes (the tokens come from the design, which checked
  them). The theme follows the device (`prefers-color-scheme`).
- Colours come from tokens in `src/styles/index.css`, or for the map from
  `src/shared/lib/colors.ts` (MapLibre cannot read CSS variables, so keep the two in step). No hex
  or Tailwind palette colours elsewhere, except in `pwa.config.ts`, `index.html` and the start
  page's artwork.
- UI primitives live in `src/shared/ui`. Controls are real `button`s and `input`s with a name, and
  at least 44 px (`size-tap`) to touch.
- User-facing text says what happened and what to do next.
- Interface text is in English and Polish (`src/shared/i18n`, no library). A new string is a key in
  `en.ts` and in `pl.ts` (a missing one fails the type check); components read it with `useT()`,
  and a message that changes with a count has plural forms (`one`, `few`, `many`, `other` for
  Polish). Places are named by `placeName` and start points by `pointName`, from
  the names the backend and `cities.ts` have in each language.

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
[`test/fixtures.ts`](test/fixtures.ts). Don't test markup, class names, or what the types
already say.
