export async function parseJsonResponse<T>(response: Response): Promise<T> {
  const text = await response.text()
  if (!text) {
    throw new Error('Empty API response')
  }

  try {
    return JSON.parse(text) as T
  } catch {
    throw new Error('Invalid API response')
  }
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
    readonly fieldErrors?: Record<string, string>,
    /** The one field a coded rejection names, when the server sends it. */
    readonly field?: string
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

export async function createApiError(response: Response): Promise<ApiError> {
  const fallback = `Request failed with status ${response.status}`

  try {
    const data = await parseJsonResponse<Record<string, unknown>>(response)
    const message = Array.isArray(data.message)
      ? data.message
          .filter((item): item is string => typeof item === 'string')
          .join(', ')
      : typeof data.message === 'string' && data.message.trim().length > 0
        ? data.message
        : fallback
    const code = typeof data.code === 'string' ? data.code : undefined
    const fieldErrors =
      data.fieldErrors &&
      typeof data.fieldErrors === 'object' &&
      !Array.isArray(data.fieldErrors)
        ? Object.fromEntries(
            Object.entries(data.fieldErrors).filter(
              (entry): entry is [string, string] => typeof entry[1] === 'string'
            )
          )
        : undefined
    const field = typeof data.field === 'string' ? data.field : undefined
    return new ApiError(message, response.status, code, fieldErrors, field)
  } catch {
    return new ApiError(fallback, response.status)
  }
}

export async function getErrorMessage(response: Response): Promise<string> {
  return (await createApiError(response)).message
}
