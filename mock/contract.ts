/**
 * The backend's OpenAPI contract (src/api/openapi.json, copied by `bun run gen:api`) as
 * validators, so the mock refuses what the backend would refuse and its tests catch recordings
 * that drifted from the contract.
 *
 * OpenAPI 3.1 schemas are JSON Schema 2020-12, so Ajv reads them as they are: the whole spec is
 * added as one schema, and each operation's schemas are referenced by JSON pointer into it.
 */
import { readFileSync } from 'node:fs'
import Ajv2020, { type ErrorObject } from 'ajv/dist/2020'
import addFormats from 'ajv-formats'

/** FastAPI's request validation error, one per problem (`HTTPValidationError.detail`). */
export interface FieldProblem {
  type: string
  loc: (string | number)[]
  msg: string
}

interface Operation {
  parameters?: { name: string; in: string; required?: boolean; schema: object }[]
  requestBody?: { required?: boolean; content: Record<string, unknown> }
  responses: Record<string, { content?: Record<string, unknown> }>
}

interface Spec {
  paths: Record<string, Record<string, Operation>>
}

export interface Contract {
  /** What FastAPI would say about this request; empty when it is valid. */
  checkRequest(method: string, path: string, query: URLSearchParams, body: unknown): FieldProblem[]
  /** Where the response breaks its schema; empty when it fits. Throws if it is not in the contract. */
  checkResponse(
    method: string,
    path: string,
    response: { status: number; contentType: string; body: unknown },
  ): string[]
}

const SPEC_ID = 'openapi.json'
const defaultSpec = new URL('../src/api/openapi.json', import.meta.url)

/** A JSON pointer segment: `/` and `~` escaped. */
const segment = (key: string) => key.replaceAll('~', '~0').replaceAll('/', '~1')

/** `instancePath` as FastAPI's `loc`: `/preferences/categories` -> `['preferences', 'categories']`. */
function locOf(instancePath: string): (string | number)[] {
  return instancePath
    .split('/')
    .slice(1)
    .map((key) => key.replaceAll('~1', '/').replaceAll('~0', '~'))
    .map((key) => (/^\d+$/.test(key) ? Number(key) : key))
}

/** An Ajv error in FastAPI's words, for the cases a UI bug usually hits. */
function toFieldProblem(where: 'body' | 'query', error: ErrorObject): FieldProblem {
  const loc = [where, ...locOf(error.instancePath)]
  if (error.keyword === 'required') {
    return { type: 'missing', loc: [...loc, error.params.missingProperty], msg: 'Field required' }
  }
  if (error.keyword === 'additionalProperties') {
    return {
      type: 'extra_forbidden',
      loc: [...loc, error.params.additionalProperty],
      msg: 'Extra inputs are not permitted',
    }
  }
  if (error.keyword === 'propertyNames') {
    // Pydantic points at the key itself: [..., 'museums', '[key]'].
    return {
      type: 'enum',
      loc: [...loc, error.params.propertyName, '[key]'],
      msg: 'Input is not an allowed key',
    }
  }
  return { type: error.keyword, loc, msg: error.message ?? 'Invalid input' }
}

export function loadContract(file: URL = defaultSpec): Contract {
  const spec: Spec = JSON.parse(readFileSync(file, 'utf8'))
  // strict: off, because the spec's own keys (openapi, paths, responses…) are not JSON Schema.
  const ajv = new Ajv2020({ strict: false, allErrors: true })
  addFormats(ajv)
  // Pydantic writes wall-clock times (opening hours) without an offset; RFC 3339 wants one.
  ajv.addFormat('time', /^\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})?$/i)
  ajv.addSchema(spec, SPEC_ID)

  const operationOf = (method: string, path: string) => spec.paths[path]?.[method.toLowerCase()]

  /** A validator for the schema at `pointer` (segments, unescaped) inside the spec. */
  const validator = (...pointer: string[]) => {
    const ref = `${SPEC_ID}#/${pointer.map(segment).join('/')}`
    const validate = ajv.getSchema(ref)
    if (!validate) throw new Error(`No schema at ${ref}`)
    return validate
  }

  return {
    checkRequest(method, path, query, body) {
      const operation = operationOf(method, path)
      if (!operation) return []
      const problems: FieldProblem[] = []
      const op = ['paths', path, method.toLowerCase()]

      for (const [index, param] of (operation.parameters ?? []).entries()) {
        if (param.in !== 'query') continue
        const value = query.get(param.name)
        if (value === null) {
          if (param.required) {
            problems.push({ type: 'missing', loc: ['query', param.name], msg: 'Field required' })
          }
          continue
        }
        // Query values arrive as text; numbers are read as numbers, as FastAPI does.
        const numeric = (param.schema as { type?: string }).type === 'number'
        const validate = validator(...op, 'parameters', String(index), 'schema')
        if (!validate(numeric ? Number(value) : value)) {
          for (const error of validate.errors ?? []) {
            problems.push({ ...toFieldProblem('query', error), loc: ['query', param.name] })
          }
        }
      }

      const content = operation.requestBody?.content
      if (content && 'application/json' in content) {
        if (body === null || body === undefined) {
          if (operation.requestBody?.required) {
            problems.push({ type: 'missing', loc: ['body'], msg: 'Field required' })
          }
        } else {
          const validate = validator(...op, 'requestBody', 'content', 'application/json', 'schema')
          if (!validate(body)) {
            problems.push(
              ...(validate.errors ?? [])
                // A bad key in `propertyNames` also fails the key's own schema: report it once.
                .filter((e) => e.propertyName === undefined)
                .map((e) => toFieldProblem('body', e)),
            )
          }
        }
      }
      return problems
    },

    checkResponse(method, path, { status, contentType, body }) {
      const responses = operationOf(method, path)?.responses
      const content = responses?.[String(status)]?.content
      // FastAPI lists the backend's problem+json errors as plain JSON; the body is the same.
      const listed =
        content && !(contentType in content) && contentType === 'application/problem+json'
          ? 'application/json'
          : contentType
      if (!content || !(listed in content)) {
        throw new Error(`${method} ${path} has no ${status} ${contentType} in the contract`)
      }
      const validate = validator(
        'paths',
        path,
        method.toLowerCase(),
        'responses',
        String(status),
        'content',
        listed,
        'schema',
      )
      if (validate(body)) return []
      return (validate.errors ?? []).map((e) => `${e.instancePath || '/'} ${e.message ?? ''}`)
    },
  }
}
