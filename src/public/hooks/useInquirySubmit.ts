import { useCallback, useEffect, useRef, useState } from 'react'
import type { InquiryPayload } from '../data'
import type { SubmitFailure, SubmitResult } from '../contact'

export type SubmitState =
  | { status: 'idle' }
  | { status: 'sending' }
  | { status: 'success' }
  | { status: 'error'; reason: SubmitFailure }

/**
 * Submits an inquiry through the lazily loaded data layer (the Supabase client is never part of the
 * main bundle). A ref guard makes a second call a no-op while one request is in flight or after it
 * succeeded, so double clicks / Enter presses cannot create duplicates; `reset()` starts over.
 */
export function useInquirySubmit() {
  const [state, setState] = useState<SubmitState>({ status: 'idle' })
  const locked = useRef(false)
  const mounted = useRef(true)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  const submit = useCallback(async (payload: InquiryPayload): Promise<void> => {
    if (locked.current) return
    locked.current = true
    setState({ status: 'sending' })
    let result: SubmitResult
    try {
      const data = await import('../data')
      result = await data.sendInquiry(payload)
    } catch {
      // The lazy chunk itself could not be downloaded (offline / blocked).
      result = { ok: false, reason: 'network' }
    }
    if (!result.ok) locked.current = false // failures may be retried; success stays locked
    if (mounted.current) setState(result.ok ? { status: 'success' } : { status: 'error', reason: result.reason })
  }, [])

  /** Shows the success state WITHOUT contacting the server (used for honeypot-flagged bots). */
  const pretendSuccess = useCallback(() => {
    locked.current = true
    setState({ status: 'success' })
  }, [])

  const reset = useCallback(() => {
    locked.current = false
    setState({ status: 'idle' })
  }, [])

  return { state, submit, pretendSuccess, reset }
}
