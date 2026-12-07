/**
 * Regenerate src/api/schema.gen.ts from the backend's OpenAPI contract.
 *
 * API_SPEC may be a file path or a URL (e.g. http://localhost:8000/openapi.json).
 * Defaults to the sibling main-platform checkout.
 */
import { $ } from 'bun'

const spec = process.env.API_SPEC ?? '../main-platform/docs/api/openapi.json'
const out = 'src/api/schema.gen.ts'

await $`bunx openapi-typescript ${spec} -o ${out}`
console.log(`Generated ${out} from ${spec}`)
