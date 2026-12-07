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
- `src/api/schema.gen.ts` is regenerated if the backend contract changed, and `mock/` is
  re-recorded (`bun run record:mock`) when a response changed shape.
- This guide still matches the code.

## Architecture

The app is a stack of layers. Each one only uses the layers below it.

```
routes/     thin pages: read the URL, put features together
app/        the shell: top bar, side panel, which map layers show on which page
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
| `pois`      | Places: categories and their icons, the explore panel, the clickable place layer and its popup                       |
| `map`       | The one map instance and small helpers (fit to bounds, registering icons)                                            |
| `city`      | The city being planned in, from `GET /cities` (`useCity()`)                                                          |

To add one: create `src/features/<name>/` with an `index.ts` that exports its public parts,
then use it from a route or from `app/`.

### Where state lives

| What                                                                   | Where                                                     | Why                                     |
| ---------------------------------------------------------------------- | --------------------------------------------------------- | --------------------------------------- |
| The plan settings, chosen route, day, sort, selected place             | The URL (TanStack Router search params, checked with zod) | Refresh, back and shared links all work |
| What the backend answered                                              | TanStack Query, keyed by the settings                     | The same plan never solves twice        |
| The form as you left it, the plan drawn on the map, the last Plan page | `usePlanner` (zustand)                                    | Survives a trip to Explore              |
| Which route is hovered                                                 | `useHover` (zustand)                                      | Shared by the cards and the map lines   |
| The city: slug, name, timezone, centre, bounds                         | `GET /cities`, loaded by the root route before any page   | Nothing about a city is hardcoded       |

### The map

One MapLibre map lives in the shell and is never unmounted. `app/MapLayers.tsx` decides what
it shows from the current page:

- the last plan's routes everywhere, interactive only on the results list;
- the draggable start pin on the form;
- every place, with category icons, on Explore (the side panel is hidden there).

Layers are react-map-gl `<Source>`/`<Layer>` children. Hover changes paint expressions, never
the data, so nothing is redrawn.

### The backend contract

`bun run gen:api` reads `../main-platform/docs/api/openapi.json` (or `API_SPEC`, a path or
URL) and writes `src/api/schema.gen.ts`. Never edit that file. Short names for its types
live in `src/api/types.ts`; one function per backend call in `src/api/endpoints.ts`.

All knowledge of the response's shape (legs matched by position, `[lat, lon]`)
sits in `src/features/itinerary/model.ts`. If the API changes shape, that is usually the only
file to touch.

`mock/` stands in for the backend under `bun run dev:mock`: a Vite plugin
([`mock/api.ts`](mock/api.ts)) answers `/api` from recorded responses. It is dev-only and
never part of the build; the app itself does not know it is talking to a mock.

## Style

- TypeScript strict, `@/` imports across folders, relative imports inside a feature.
- Put the unit in the name of every measured number: `walkMinutes`, `radiusMeters`,
  `HIT_RADIUS_PX`, never a bare `duration` or `radius`. Instants are ISO strings with an offset;
  wall-clock dates and times (the form, opening hours) are plain strings local to the city.
  Both are shown in the city's timezone, never the browser's (`src/shared/lib/time.ts`).
- Coordinate pairs are GeoJSON `[lon, lat]` everywhere in the app; named fields say `lat` and
  `lon`. The backend's `[lat, lon]` pairs are flipped once, in `features/itinerary/model.ts`.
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
