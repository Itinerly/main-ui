# Itinerly UI

The web app for [Itinerly](../main-platform): plan one or more days in a city, compare a few possible
routes on a map, and explore the places around you.

React + TypeScript, built and run with Bun and Vite. It talks to the `main-platform` API and
nothing else.

## Run it

```bash
bun install
bun run dev            # http://localhost:5173, API proxied to localhost:8000
bun run dev:mock       # the same, with no backend: API answered from recorded data
```

The API comes from `main-platform` (`docker compose up` there). Settings live in `.env`
(template: [`.env.example`](.env.example)); the defaults work as is.

A build can be installed as an app, and the route opened last works without a connection
([how](CONTRIBUTING.md#installed-and-offline)).

### Without the backend

`bun run dev:mock` answers `/api` from real responses saved in [`mock/`](mock): the city
list, every place in Poznań, and a solved one-day plan and five-day trip, each by public
transport and walking only. Shorter trips are cut from the five-day one.

It checks each request against the backend's contract and refuses a bad one with a 422, as
the backend does. To refresh the recordings, run `main-platform` with OTP and then
`bun run record:mock` (`BACKEND_URL` picks the backend).

## Scripts

| Script              | What it does                                                                      |
| ------------------- | --------------------------------------------------------------------------------- |
| `dev`               | Dev server                                                                        |
| `dev:mock`          | Dev server with the API answered from `mock/`, no backend needed                  |
| `build` / `preview` | Production build into `dist/`, and a local preview of it                          |
| `preview:mock`      | Build, then preview it with the mock API. Add `--host` to open it on a phone      |
| `test`              | Unit and component tests (`bun test`)                                             |
| `lint` / `format`   | Biome: check, or fix and format                                                   |
| `typecheck`         | `tsc --noEmit`                                                                    |
| `gen:api`           | Regenerate `src/api/schema.gen.ts` and the spec copy `src/api/openapi.json`       |
| `check:api`         | Fail if those two are behind the backend's spec (`API_SPEC` picks it); CI runs it |
| `record:mock`       | Save real backend responses into `mock/` for `dev:mock`                           |
| `check`             | Everything the `check` CI job runs                                                |

CI also needs a token to read `main-platform`'s contract: see
[CONTRIBUTING.md](CONTRIBUTING.md#ci).

## What's where

See [CONTRIBUTING.md](CONTRIBUTING.md) for the architecture and conventions.

PRs target `dev`, not `main`: see [branching and releases](CONTRIBUTING.md#workflow).
