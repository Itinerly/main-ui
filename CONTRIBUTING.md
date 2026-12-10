# Contributing guide

## Principles

- **The existing code is the source of truth.** Before writing anything, read the code around
  it and match its layout, naming, types and test shape. Don't add a layer, pattern or
  dependency the code doesn't already use without asking first; `bun add` is a decision, not
  a convenience. If this guide and the code disagree, follow the code and fix this guide in
  the same change.
- Small, boring and readable beats clever.
- One place for each kind of knowledge: the API's quirks in one file, colours in tokens,
  plan settings in the URL.
- Comments say _why_, not what.

## Workflow

- Issues live in Linear (team `ITIN`).
- One branch per ticket: `<github-name>/<LINEAR-ID>-short-description`,
  e.g. `dskalski/ITIN-12-explore-filters`.
- Commits read `ITIN-xx Imperative summary`. No conventional-commit prefixes
  (`feat:`, `fix(map):`).
- Squash before merging; never create a merge commit.
- A change that needs a backend change links the `main-platform` PR, and merges after it.

### Definition of done

- `bun run check` is clean (exactly what CI runs).
- New behaviour has tests that describe what the user gets, not how the code does it.
- `src/api/schema.gen.ts` and `src/api/openapi.json` are regenerated (`bun run gen:api`) if
  the backend contract changed, and `mock/` is re-recorded (`bun run record:mock`) when a
  response changed shape.
- This guide still matches the code.

## Architecture

The app is a stack of layers. Each one only uses the layers below it.

```
routes/     thin pages: read the URL, put features together
app/        the shell: sidebar (header, mode switch), map panel, which map layers show where
features/   one folder per thing the user does
api/        generated types, a typed client, one error shape
shared/     UI primitives (shadcn), small helpers, config, theme
```

Biome enforces it (`noRestrictedImports` in [`biome.json`](biome.json)):

- a feature uses another feature only through its `index.ts`, never its inner files;
- `features/` never imports `app/` or `routes/`;
- `api/` and `shared/` import nothing above them.

### Features

| Feature     | Owns                                                                                                                 |
| ----------- | -------------------------------------------------------------------------------------------------------------------- |
| `planner`   | The form, its settings (`PlanSearch`), turning them into a request, the plan query, the start pin, the planner store |
| `itinerary` | The app's own plan model (`model.ts`), the route cards, the day timeline, the route lines on the map, hover sync     |
| `pois`      | Places: categories and their icons, the Explore list, the clickable place layer and its card                         |
| `map`       | The one map instance, its recoloured basemap, its zoom buttons, small helpers (fit to bounds, registering icons)     |
| `area`      | The area (city) being planned in, from `GET /areas` (`useArea()`)                                                    |

To add one: create `src/features/<name>/` with an `index.ts` that exports its public parts,
then use it from a route or from `app/`.

### Where state lives

| What                                                                   | Where                                                     | Why                                     |
| ---------------------------------------------------------------------- | --------------------------------------------------------- | --------------------------------------- |
| The plan settings, chosen route, day, sort, selected place             | The URL (TanStack Router search params, checked with zod) | Refresh, back and shared links all work |
| What the backend answered                                              | TanStack Query, keyed by the settings                     | The same plan never solves twice        |
| The form as you left it, the plan drawn on the map, the last Plan page | `usePlanner` (zustand)                                    | Survives a trip to Explore              |
| Which route is hovered                                                 | `useHover` (zustand)                                      | Shared by the cards and the map lines   |
| Which place of the open route is hovered                               | `useStopHover` (zustand)                                  | Shared by its timeline and its markers  |
| The city: slug, name, timezone, centre, bounds                         | `GET /areas`, loaded by the root route before any page    | Nothing about a city is hardcoded       |

### The map

One MapLibre map lives in the shell and is never unmounted. `app/MapLayers.tsx` decides what
it shows from the current page:

- the last plan's routes on the results and on Explore, interactive only on the results list,
  and none on the form;
- on an open route, the card of the place picked in the sidebar or on the map (`?poi=`);
- the start pin on the form (drag it, or double-click the map), a fixed one on the results;
- every place, with category icons, on Explore (whose list sits in the sidebar).

`app/MapPanel.tsx` frames it and puts the legend and the zoom buttons over it. The basemap is a
third-party OpenMapTiles style (`VITE_MAP_STYLE_*`); `features/map/basemap.ts` recolours it to
the palette in `src/shared/lib/colors.ts` when it loads.

Layers are react-map-gl `<Source>`/`<Layer>` children. Hover changes paint expressions, never
the data, so nothing is redrawn.

### The backend contract

`bun run gen:api` reads `../main-platform/docs/api/openapi.json` (or `API_SPEC`, a path or
URL) and writes two generated files: `src/api/schema.gen.ts`, its types, and
`src/api/openapi.json`, a copy of the spec that the mock and its tests read, so they need no
backend checkout. Never edit either by hand. `bun run check:api` regenerates both into a temp
folder and fails if they differ from the committed ones.

Short names for the types live in `src/api/types.ts`, including the few the generator gets
wrong: responses as openapi-fetch hands them over (tuples widened to `number[]`), and
`Preferences` with `categories` keyed by `PoiCategory`. One function per backend call lives in
`src/api/endpoints.ts`, with no casts.

Errors are in the contract too: the backend's own as problem+json (`ProblemResponse`), request
validation as FastAPI's `HTTPValidationError`. `src/api/errors.ts` turns those, and what the
contract cannot describe (no answer, a proxy's HTML 502, Starlette's plain-text 500), into one
`ApiError`.

All knowledge of the response's shape (legs matched by position, `[lat, lon]`)
sits in `src/features/itinerary/model.ts`. If the API changes shape, that is usually the only
file to touch.

`mock/` stands in for the backend under `bun run dev:mock`: a Vite plugin
([`mock/api.ts`](mock/api.ts)) answers `/api` from recorded responses. It is dev-only and
never part of the build; the app itself does not know it is talking to a mock. It checks each
request against the spec copy ([`mock/contract.ts`](mock/contract.ts), Ajv) and refuses a bad
one with FastAPI's 422, as the backend does, so a UI bug that sends a wrong field fails there
too. Its tests check every recording, and every answer it gives, against the response schemas.

### CI

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs two jobs: `check` (`bun run check`)
and `api-contract`, which checks out `Itinerly/main-platform` and runs `bun run check:api`
against its spec. The repository needs:

- the `MAIN_PLATFORM_READ_TOKEN` secret: a fine-grained token with read-only Contents access to
  `main-platform`;
- optionally, the `MAIN_PLATFORM_REF` variable: the `main-platform` branch to check against
  (default `main`). Point it at the backend's branch until that branch is merged.

## Style

- TypeScript strict, `@/` imports across folders, relative imports inside a feature.
- Put the unit in the name of every measured number: `walkMinutes`, `radiusMeters`,
  `HIT_RADIUS_PX`, never a bare `duration` or `radius`. Instants are ISO strings with an offset;
  wall-clock dates and times (the form, opening hours) are plain strings local to the city.
  Both are shown in the city's timezone, never the browser's (`src/shared/lib/time.ts`).
- Coordinate pairs are GeoJSON `[lon, lat]` everywhere in the app; named fields say `lat` and
  `lon`. The backend's `[lat, lon]` pairs are flipped once, in `features/itinerary/model.ts`.
- Corners follow the radius scale in `src/styles/index.css`: `rounded-panel` (18px),
  `rounded-card` (14), `rounded-control` (10: inputs, buttons, chips, list rows, map controls),
  `rounded-segment` (7, inside a segmented control) and `rounded-badge` (6). Text is Inter;
  Instrument Serif (`font-serif`) is kept for the wordmark, the mode tabs and a few headings.
- Colours come from tokens in `src/styles/index.css`. The map needs values, not CSS variables:
  route and map colours come from `src/shared/lib/colors.ts`, place category colours from
  `src/features/pois/categories.ts`. No hex or Tailwind palette colours anywhere else.
- Shared UI primitives are shadcn components in `src/shared/ui`, owned and edited here.
  Add one with `bunx --bun shadcn@latest add <name>`.
- User-facing text is plain and specific: say what happened and what to do next.

## Configuration

Every setting lives in [`src/shared/config/env.ts`](src/shared/config/env.ts): a zod schema
checked once at startup, exposed as one `env` object.

- Read settings through `env`; never touch `import.meta.env` anywhere else.
- Every variable has a default that matches `.env.example`, so a fresh clone runs with no `.env`.
  Add each new variable to both files, with a one-line comment in `.env.example`.
- Only `VITE_*` variables reach the browser, and everything in the bundle is public: no secrets,
  ever. Something that needs a secret belongs in the backend.
- Variables without the prefix (`BACKEND_URL`) are for the dev server only and are read in
  `vite.config.ts`.
- No side effects at import time: no fetching, no `localStorage`, no `window` reads, no global
  library setup at module top level. Pure values are fine (constants, the API client, stores
  that don't persist). Do the work in a function, a hook or the root route's loader; work that
  must happen before the first render goes in `src/main.tsx`. `env.ts` and
  `app/queryClient.ts` are the two other exceptions.

## Testing

`bun test` runs everything under `src/` with a happy-dom browser. Test the model, request
building, errors and time maths as plain functions; test components with Testing Library by
what the user sees.
