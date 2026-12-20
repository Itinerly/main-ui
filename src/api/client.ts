import createClient from 'openapi-fetch'
import { env } from '@/shared/config/env'
import type { paths } from './schema.gen'

/** Typed HTTP client. Paths, bodies and responses all come from the backend's OpenAPI file. */
export const client = createClient<paths>({ baseUrl: env.apiUrl })
