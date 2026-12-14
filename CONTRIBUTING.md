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
shared/     UI primitives, small helpers, config, theme
```

Biome enforces it (`noRestrictedImports` in [`biome.json`](biome.json)):

- a feature uses another feature only through its `index.ts`, never its inner files;
- `features/` never imports `app/` or `routes/`;
- `api/` and `shared/` import nothing above them.

### Features

| Feature     | Owns                                                                                                                                                                   |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `start`     | The start page: its banner, how planning works, the way back to the last route                                                                                         |
| `planner`   | The form, its settings (`PlanSearch`) and each day's (`days.ts`), turning them into a request, the plan query and its state, the start and end pins, the planner store |
| `itinerary` | The app's own plan model (`model.ts`), the route cards, the days' timelines, the route lines on the map, and what is lit up on both                                    |
| `pois`      | Places: categories and their icons, the Explore list, the clickable place layer and its card                                                                           |
| `map`       | The one map instance, its recoloured basemap, its zoom buttons, small helpers (fit to bounds, clicks on a layer, registering icons)                                    |
| `area`      | The cities to plan in, from `GET /areas`: the picker, and the one picked (`useArea()`)                                                                                 |

To add one: create `src/features/<name>/` with an `index.ts` that exports its public parts,
then use it from a route or from `app/`.

### Where state lives

| What                                                                                                                               | Where                                                     | Why                                     |
| ---------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- | --------------------------------------- |
| The plan settings, chosen route, day, selected place                                                                               | The URL (TanStack Router search params, checked with zod) | Refresh, back and shared links all work |
| What the backend answered                                                                                                          | TanStack Query, keyed by the settings                     | The same plan never solves twice        |
| The form as you left it, the day and the point it edits, the plan drawn on the map and the places picked on it, the last Plan page | `usePlanner` (zustand)                                    | Survives a trip to Explore              |
| The last route opened, with its whole plan                                                                                         | `useLastRouteStore` (zustand, saved in `localStorage`)    | The start page reopens it unsolved      |
| What is typed in Explore's search                                                                                                  | `usePlaceSearch` (zustand)                                | Shared by its list and the map's places |
| Which route of the list is in view                                                                                                 | `useRouteInView` (zustand)                                | Shared by the cards and the map lines   |
| Which stop of the open route is in view                                                                                            | `useStopInView` (zustand)                                 | Shared by its timeline and the map      |
| How high the phone's sheet is                                                                                                      | `useSheet` (zustand, per page)                            | The map keeps clear of it               |
| The cities: slug, name, country, timezone, centre, bounds                                                                          | `GET /areas`, loaded by the root route before any page    | Nothing about a city is hardcoded       |
| Which city is picked                                                                                                               | `useAreaStore` (zustand, in `localStorage`), or the link  | The whole app is in one city at a time  |

### The states of a plan

A plan that was asked for is `solving`, `failed`, a `misfit` (its must-visit places are why there is
no route) or `solved`. `planState` (`features/planner/planState.ts`) reads that from the plan's
query, and nothing else looks at that query's `isPending` or `error`:

- the layout route of the results (`routes/plan/results/route.tsx`) has a page for each state, so
  its child pages, the list and an open route, are only ever about a solved plan;
- the map and the phone's sheet go by the plan on the map: `useActivePlan()`.

The form has no state of its own but which mistakes to show: its values are the planner store's
`draft`, which may hold mistakes, and `planSearchSchema` finds them. The same schema checks the
address, so a link with a setting missing or wrong says so instead of guessing.

### Days

A plan is one to five days in a row (`MAX_DAYS`, the backend's limit). `PlanSearch` holds the
first `date` and `days`, one entry per day with what that day has of its own: start point, end
point, start and end time, travel limit. Everything else is the whole trip's, because the backend takes it
once per request; the form tags those settings "Whole trip".

Wherever a `day` is passed around it is the day's index, or `null` for all of them: the day
picked in the `DaySwitch` on the form (`draftDay`), and on the results (`?day=`, absent for all,
or for the first day on an open route).
Editing all days overwrites every day. One day goes to `POST /solver/itinerary`, more to
`/solver/itinerary/multi-day`; both answers become the same `Plan`. The one-day endpoint always
ends the day where it starts, so a single day with its own end goes to the multi-day one too
(`isTripRequest`).

A day without an `end` ends where it starts, also when its start moves. The form hides that end.
"Add an end point" shows it (`draftEndOpen`) and makes it the point the map moves (`draftPoint`);
it stays unset until a place is picked. Removing it puts the end back at the start.

An open route always shows one day, the first until another is picked: in its `DaySwitch`, or on the
map by clicking a day's line or place, or its start or end pin. The map draws the whole trip
around it. Colours tell routes apart, never days: the open day has the route's colour and numbered
places, the others are a tinted grey (`otherDayColor`) with dots for places.

### Moving between pages

The address changes a moment before the page on screen does. Everything around the page (the header,
the sheet's height, the map's layers) goes by `useShownPath` (`app/shownPath.ts`), never by the
router's `location`, so that it all changes at once. For the same reason the pages are not split
into files of their own: the first visit to each would wait for a few kB.

### Phones

Below Tailwind's `md` the sidebar is a sheet over the map (`app/sheet.ts`), at one of three
heights: `peek`, `half` or `full`. It starts full, hiding the map, on every page but a plan's
results; from solving on, the map has the top of the screen. It is dragged by its top, by what the
page marks with `data-sheet-grip` (give that `max-md:touch-none` too), or by pulling the page down
from its own top (`useSheetDrag`). The map stays still during the drag. Once the sheet rests,
`useFollowSheet` in `app/MapPanel.tsx` centres the map in the part that is left, and everything that
moves the map goes through `features/map/fit.ts`, which knows how much is covered.

The form covers the map there, so its start and end points open it, and a single tap moves the pin.
A place's card comes up from the bottom instead of opening on the map.

What only looks different uses `md:` and `max-md:`; `useIsPhone` is for what behaves differently.
To try it on a real phone on the same network, run `bun run preview:mock --host`. It serves a real
build; the dev server works too, but sends a phone ten times as much code, which also runs slower.
Judge speed on a build only.

### What is in view

What the map picks out follows what you look at, never what the cursor passes over, so that phones
and desktops work the same (`features/itinerary/inView.ts`). Hovering may only show a name.

It is what the list is scrolled to (`useScrolledTo`), or the last thing clicked in it or on the map,
which the list then scrolls to.
A click on what is in view already opens it, so a double click brings anything into view and opens
it.

In the list of routes, the route in view lights up, and the map frames it. At the top of the list
the best one is lit up, with all of them on the map. On an open route the stop in view lights up,
and the map centres on it; at the top of the timeline it is the whole route. Opening a place shows
its card.

A list that fits whole does not scroll: there, clicks alone bring things into view. On phones the
sheet at half grows a little where that lets the list of routes fit (`sheetFit`).

### Start page

`/` and `/city` have the sidebar to themselves: no header, and the whole screen on phones
(`SidePanel`'s `bare`).
Opening a route saves it, and the next visit offers it there. Opening it from there puts the saved
plan in the query cache, so it is not solved again; any other way to the same settings solves afresh.
Raise `version` in `lastRoute.ts` when `Plan` or `PlanSearch` changes shape, so that older saved routes are dropped.

### The city

`/city` lists what `GET /areas` serves, one city today, and comes between the start page and the form.
The city in the sidebar's header leads back to it. `useArea()` is the city everything else works in:
the one picked, or the first while none is.

Change it with `switchArea` only. It drops the form, the plan on the map and Explore's search, which
belong to the old city; picking the same one again keeps them. A plan's settings name their city
(`PlanSearch.area`), so opening a plan link or the last route switches to it. A link to a city that
is not served says so and plans nothing.

### When it goes wrong

A page with nothing else to show uses `ErrorCard` (`shared/ui/status-card.tsx`), a link that leads
nowhere `DeadEnd` (`app/DeadEnd.tsx`); a message among other things is a `Notice`. When the
must-visit places are why there is no plan, the results are replaced by `PlacesDoNotFit`, where
places can be removed and the day made longer. The backend says so in two ways, which `planState`
reads: no alternatives, or a 422 problem with no field errors.

### Route names

The backend's routes are tries at the same goal, with no theme or name. `routeNames.ts` names each
by what came out: the first of most sights, least walking, most parks or most museums that is true
of it and no other route, else the best-known place only it visits, else its number.

### Preferences

How the traveller gets around, and what they like and rule out: rules (public transport is one),
interests, must-visit and never-visit places. They are part of `PlanSearch` and one set for the
whole trip, because the backend takes them once per request. The form has the rules
(`RuleToggles`) and the interests (`InterestChips`). Its "Next" leads to `/plan/places`
(`PlacesStep`), where places are searched by name and picked, all optional, and the plan is
requested.

Places are also picked on their card, on Explore or on an open route (`PlaceActions`), and Explore's
list and the open route's timeline mark the picked ones as the places page does (`PlaceMark`). On a
plan's results the picks change that plan: they wait in the store's `picks`, beside the plan they
were made on, until the `ReplanBar` solves it again or the form takes them over (`usePlacePicks` in
`places.ts`). The backend refuses a must-visit place that the rules leave out,
so `ruledOut` makes the same checks, and the places page does not plan until it is fixed.

The traveller's own searches depend on the area's `features.searches`. Where it is false the field
is not shown and searches from a link are not sent. To see them in the mock, set it to true in
`mock/areas.json`, without committing that.

### The map

One MapLibre map lives in the shell and is never unmounted. `app/MapLayers.tsx` decides what it
shows. Both tabs show the same map, and one value decides it: the planner store's `active` plan.
Every `/plan` page sets it (`showPlan` in the results' layout, `clearPlan` on the form and its
places step) and Explore never does, so it shows what the Plan tab was left on.

- No plan: the start pin, and the end pin once the end is set (drag one, or double-click the map to
  move the one last picked or moved).
- A plan: its routes, for the picked day or all of them (an open route always whole), with fixed
  start and end pins. While comparing them, each route has its card's letter on its line, where it is
  farthest from the others (`letterSpots`), or its places' numbers once in view. On an open route,
  also the card of the place picked in the sidebar or on the map (`?poi=`).
- Pins are one per place, named by day, when the days differ.
- Explore adds every place, with category icons, on top (its list sits in the sidebar). Its search
  narrows the list and the map's places down together, by name. Routes and
  pins there are only to look at: clicks are for the places.

`app/MapPanel.tsx` frames it and puts the legend and the zoom buttons over it. The basemap is a
third-party OpenMapTiles style (`VITE_MAP_STYLE_*`); `features/map/basemap.ts` recolours it to
the palette in `src/shared/lib/colors.ts` when it loads.

Layers are react-map-gl `<Source>`/`<Layer>` children. `RouteLayers` has one part for comparing routes
and one for an open route, over the same `RouteLines`: the route in view and the open day change
paint expressions and filters, never the data, so nothing is redrawn.

### Installed and offline

The app can be installed (a PWA). `pwa.config.ts` has the manifest and the service worker, which
`vite-plugin-pwa` generates at build time. The worker keeps the app's own files, the last lists of
cities and places, and the map files that passed through it.

A route that was opened can be followed without a connection. `useLastRouteStore` saves its plan, and
`useKeepOffline` (`app/offline.ts`) has the worker keep the places and the map along it
(`features/map/saveMap.ts`), about 6 MB for a day. Reloading that route falls back to the saved plan
(`usePlanQuery`). Planning needs the backend, and says so.

- Only a build has the worker, so try it with `bun run preview:mock`. After another build the first
  load still shows the old one, the next load the new one; users get a new version the same way, and
  an open page is never reloaded.
- Browsers allow it on `localhost` and over HTTPS only: a phone on `preview:mock --host` gets the
  plain website.
- The server must send `sw.js` and `index.html` with `Cache-Control: no-cache`, or new versions
  arrive late.
- A page split into a file of its own would break under an open tab when a new version takes over
  (`skipWaiting`).
- The icons in `public/icons` are `public/favicon.svg` and `scripts/maskable-icon.svg`, the same
  logo with the room launchers need to cut it to a shape. Redraw them with
  `rsvg-convert -w 512 -h 512 <svg> -o <png>` when the logo changes.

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
  Both are served from `src/styles/fonts`, never from a third party.
- Text has a contrast of at least 4.5 on what it sits on, in both themes. `colors.test.ts` checks the
  greys, the warning and the routes: add a pair there when a token lands on a new surface. A route's
  colour as text is `routeTextColor`.
- Colours come from tokens in `src/styles/index.css`. The map needs values, not CSS variables:
  route and map colours come from `src/shared/lib/colors.ts`, place category colours from
  `src/features/pois/categories.ts`. No hex or Tailwind palette colours anywhere else, but for the
  dark panel's in `pwa.config.ts` and `index.html`, which are read before any CSS.
- Shared UI primitives in `src/shared/ui` are plain elements with the app's look. A link that should
  look like a button takes `buttonClass()`.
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
what the user sees. Start from the data in [`test/fixtures.tsx`](test/fixtures.tsx) and name only
what the test is about. Don't test markup, class names, or what the types already say.
