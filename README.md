# Itinerly UI

The web app for [Itinerly](../main-platform): plan a day in a city, compare a few possible
routes on a map, and explore the places around you.

React + TypeScript, built and run with Bun and Vite. It talks to the `main-platform` API and
nothing else.

## Run it

```bash
bun install
bun run dev            # http://localhost:5173, API proxied to localhost:8000
```

The API comes from `main-platform` (`docker compose up` there). Settings live in `.env`
(template: [`.env.example`](.env.example)); the defaults work as is.

## Scripts

| Script              | What it does                                                       |
| ------------------- | ------------------------------------------------------------------ |
| `dev`               | Dev server                                                         |
| `build` / `preview` | Production build into `dist/`, and a local preview of it           |
| `test`              | Unit and component tests (`bun test`)                              |
| `lint` / `format`   | Biome: check, or fix and format                                    |
| `typecheck`         | `tsc --noEmit`                                                     |
| `gen:api`           | Regenerate `src/api/schema.gen.ts` from the backend's OpenAPI file |
| `check`             | Everything CI runs                                                 |

## What's where

See [CONTRIBUTING.md](CONTRIBUTING.md) for the architecture and conventions.
