import {
  parseRuntimeReport,
  parseStartupReport,
} from '@/shared/lib/startup-report-schema'

/**
 * Receives the anonymous startup and runtime reports of a Shopify app page and
 * writes one log line each to the Worker's logs. Nothing is stored and nothing
 * is forwarded.
 */

const MAX_BODY_BYTES = 2_048

const accepted = () => new Response(null, { status: 204 })

/** Reads at most `limit` bytes; a longer body is abandoned, never buffered. */
async function readCapped(
  request: Request,
  limit: number
): Promise<string | 'too-large'> {
  if (!request.body) return ''
  const reader = request.body.getReader()
  const chunks: Uint8Array[] = []
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > limit) {
      await reader.cancel()
      return 'too-large'
    }
    chunks.push(value)
  }
  const bytes = new Uint8Array(size)
  let offset = 0
  for (const chunk of chunks) {
    bytes.set(chunk, offset)
    offset += chunk.byteLength
  }
  return new TextDecoder().decode(bytes)
}

export async function POST(request: Request): Promise<Response> {
  const declared = Number(request.headers.get('content-length') ?? '0')
  if (declared > MAX_BODY_BYTES) return new Response(null, { status: 413 })

  let text: string | 'too-large'
  try {
    text = await readCapped(request, MAX_BODY_BYTES)
  } catch {
    return new Response(null, { status: 400 })
  }
  if (text === 'too-large') return new Response(null, { status: 413 })

  let body: unknown
  try {
    body = JSON.parse(text)
  } catch {
    return new Response(null, { status: 400 })
  }

  const isRuntime =
    typeof body === 'object' &&
    body !== null &&
    (body as { kind?: unknown }).kind === 'runtime'
  if (isRuntime) {
    const runtime = parseRuntimeReport(body)
    if (!runtime) return new Response(null, { status: 400 })
    // The event name already says what it is; `kind` is left out.
    console.log(
      JSON.stringify({ event: 'embedded-runtime', ...runtime, kind: undefined })
    )
    return accepted()
  }

  const report = parseStartupReport(body)
  if (!report) return new Response(null, { status: 400 })

  console.log(JSON.stringify({ event: 'embedded-startup', ...report }))
  return accepted()
}
