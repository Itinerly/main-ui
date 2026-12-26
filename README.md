# Itinerly UI

The web app for [Itinerly](../main-platform): pick a city and what you like, compare a few routes
for a day on a map, and follow one stop by stop.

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

A build can be installed as an app, and the route you saved works without a connection
([how](CONTRIBUTING.md#installed-and-offline)).

### Without the backend

`bun run dev:mock` answers `/api` from [`mock/`](mock): 22 places in Poznań (approximate
coordinates, no texts) and a stand-in solver that walks greedily through them. Its routes are not
the real solver's: use it to see the app work, not to judge plans.

It checks each request against the backend's contract and refuses a bad one with a 422, as the
backend does. Like the backend today, it plans in Poznań only.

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
| `check`             | Everything the `check` CI job runs                                                |

CI also needs a token to read `main-platform`'s contract: see
[CONTRIBUTING.md](CONTRIBUTING.md#ci).

## What's where

See [CONTRIBUTING.md](CONTRIBUTING.md) for the architecture and conventions.

PRs target `dev`, not `main`: see [branching and releases](CONTRIBUTING.md#workflow).
