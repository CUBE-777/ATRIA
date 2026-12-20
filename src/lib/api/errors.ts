import type { PostgrestError } from '@supabase/supabase-js'

export class ApiError extends Error {
  readonly code: string | null
  constructor(message: string, code: string | null = null) {
    super(message)
    this.name = 'ApiError'
    this.code = code
  }
  /** Database flood guard (inquiries_throttle) — ask the visitor to retry later. */
  get isRateLimited(): boolean {
    return this.code === 'P0001'
  }
  /** Row/column violated a database constraint (invalid input). */
  get isValidation(): boolean {
    return this.code === '23514'
  }
}

export function unwrap<T>(result: { data: T | null; error: PostgrestError | null }): T {
  if (result.error) throw new ApiError(result.error.message, result.error.code)
  return result.data as T
}
