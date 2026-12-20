/**
 * Regenerate the backend contract files from main-platform's OpenAPI file:
 * - src/api/openapi.json, a copy of the spec, read by the mock and its tests;
 * - src/api/schema.gen.ts, its TypeScript types.
 *
 * API_SPEC may be a file path or a URL (e.g. http://localhost:8000/openapi.json).
 * Defaults to the sibling main-platform checkout.
 *
 * `--check` (`bun run check:api`) writes nothing: it generates both into a temp folder and
 * fails if either differs from the committed copy, i.e. the UI's types are behind the backend.
 */
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { $ } from 'bun'

const spec = process.env.API_SPEC ?? '../main-platform/docs/api/openapi.json'
const check = process.argv.includes('--check')
const files = { spec: 'src/api/openapi.json', types: 'src/api/schema.gen.ts' }

async function readSpec(source: string): Promise<string> {
  if (/^https?:\/\//.test(source)) {
    const response = await fetch(source)
    if (!response.ok) throw new Error(`${source}: ${response.status}`)
    return response.text()
  }
  return Bun.file(source).text()
}

/** Write the spec copy and its types into `dir`. Formatted the same way whatever the source. */
async function generate(dir: string) {
  const copy = join(dir, files.spec)
  const types = join(dir, files.types)
  await Bun.write(copy, `${JSON.stringify(JSON.parse(await readSpec(spec)), null, 2)}\n`)
  await $`bunx openapi-typescript ${copy} -o ${types}`.quiet()
}

if (!check) {
  await generate('.')
  console.log(`Generated ${files.spec} and ${files.types} from ${spec}`)
} else {
  const dir = await mkdtemp(join(tmpdir(), 'itinerly-api-'))
  try {
    await generate(dir)
    const stale: string[] = []
    for (const file of Object.values(files)) {
      const [fresh, committed] = await Promise.all([
        Bun.file(join(dir, file)).text(),
        Bun.file(file)
          .text()
          .catch(() => ''),
      ])
      if (fresh !== committed) stale.push(file)
    }
    if (stale.length > 0) {
      console.error(
        `Out of date with ${spec}: ${stale.join(', ')}. Run \`bun run gen:api\` and commit.`,
      )
      process.exitCode = 1
    } else {
      console.log(`${files.spec} and ${files.types} match ${spec}`)
    }
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}
