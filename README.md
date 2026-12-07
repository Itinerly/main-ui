# Itinerly UI

The web app for [Itinerly](../main-platform): plan a day in a city, compare a few possible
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

### Without the backend

`bun run dev:mock` answers `/api` from real responses saved in [`mock/`](mock): Poznań's
places and two solved plans (by public transport, and walking only).

To refresh the recordings, run `main-platform` with OTP and then `bun run record:mock`
(`BACKEND_URL` picks the backend).

## Scripts

| Script              | What it does                                                       |
| ------------------- | ------------------------------------------------------------------ |
| `dev`               | Dev server                                                         |
| `dev:mock`          | Dev server with the API answered from `mock/`, no backend needed   |
| `build` / `preview` | Production build into `dist/`, and a local preview of it           |
| `test`              | Unit and component tests (`bun test`)                              |
| `lint` / `format`   | Biome: check, or fix and format                                    |
| `typecheck`         | `tsc --noEmit`                                                     |
| `gen:api`           | Regenerate `src/api/schema.gen.ts` from the backend's OpenAPI file |
| `record:mock`       | Save real backend responses into `mock/` for `dev:mock`            |
| `check`             | Everything CI runs                                                 |

## What's where

See [CONTRIBUTING.md](CONTRIBUTING.md) for the architecture and conventions.
