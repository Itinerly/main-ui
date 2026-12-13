# Itinerly UI agent instructions

Frontend for `main-platform` (React, TypeScript, Bun, Vite). Read [CONTRIBUTING.md](CONTRIBUTING.md)
before changing anything: it covers the layers, the import rule, where state lives, and the
definition of done.

## Commands

```bash
bun install
bun run dev                  # app on :5173, API proxied to :8000
bun run dev:mock             # app on :5173, API answered from mock/ (no backend)
bun run preview:mock         # the same from a real build, as fast as the app is when deployed
bun test                     # unit and component tests
bun run lint                 # Biome
bun run typecheck
bun run gen:api              # regenerate src/api/schema.gen.ts from the backend contract
bun run record:mock          # re-record mock/*.json from a running backend
bun run check                # exactly what CI runs
```

Always `bun`/`bunx`; never npm, npx or yarn. Add dependencies with `bun add <dep>`.
Never edit `src/api/schema.gen.ts` or `src/routeTree.gen.ts`; they are generated.
