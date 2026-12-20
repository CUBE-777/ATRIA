import type { Lang } from '../../i18n/config'
import { getSupabase, type AtriaSupabase } from '../supabase/client'
import { unwrap } from './errors'

export interface InquiryInput {
  name: string
  email?: string | null
  phone?: string | null
  serviceKey?: string | null
  message: string
  lang: Lang
}

const clean = (value: string | null | undefined): string | null => {
  const trimmed = value?.trim()
  return trimmed ? trimmed : null
}

/**
 * Stores a contact inquiry. Insert-only by design: visitors cannot read it back, so this must not
 * chain `.select()`. The database validates length/format and requires an email or a phone.
 * UI/validation/spam handling is Phase 5.
 */
export async function submitInquiry(input: InquiryInput, client: AtriaSupabase = getSupabase()): Promise<void> {
  unwrap(
    await client.from('inquiries').insert({
      name: input.name.trim(),
      email: clean(input.email),
      phone: clean(input.phone),
      service_key: clean(input.serviceKey),
      message: input.message.trim(),
      lang: input.lang,
    }),
  )
}
