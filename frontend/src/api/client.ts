/** A request the backend turned down, or never answered. The message is fit to show. */
export class ApiError extends Error {
  readonly status: number
  /** A message per form field, when the problem is with what was entered. */
  readonly fields: Record<string, string>

  constructor(message: string, status: number, fields: Record<string, string> = {}) {
    super(message)
    this.status = status
    this.fields = fields
  }
}

const NOT_RESPONDING =
  "Accountable isn't responding. Check that it's still running in the terminal, then try again."

export async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let response: Response
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(NOT_RESPONDING, 0)
  }
  if (response.status === 204) return undefined as T

  const reply = await response.json().catch(() => null)
  if (response.ok) return reply as T
  // The backend always explains itself, even when it fails. Without an explanation, it's the proxy saying it's down.
  throw new ApiError(reply?.detail ?? NOT_RESPONDING, response.status, reply?.fields)
}

export const get = <T>(path: string) => request<T>('GET', path)

export const messageOf = (error: unknown) =>
  error instanceof ApiError ? error.message : 'Something went wrong. Please try again.'
