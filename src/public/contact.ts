/**
 * Pure Phase 5 helpers (no React, no Supabase imports, so this file is safe for the main bundle):
 * form validation, contact-setting parsing and service-option building.
 * Limits mirror the `inquiries` table constraints (supabase/migrations/…_inquiries.sql) so the
 * visitor gets a clear message instead of a database error.
 */
import type { Json } from '../lib/supabase/database.types'
import type { ServiceView } from './services'

export const LIMITS = {
  nameMax: 200,
  emailMax: 254,
  messageMax: 5000,
} as const

/** Same pattern as the database check (`inquiries.email`). */
const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/
/** Same pattern as the database check (`inquiries.phone`): digits, + ( ) . / - and whitespace, 5–30 chars. */
const PHONE_PATTERN = /^[0-9+()./\s-]{5,30}$/
/** Same pattern as the database check (`inquiries.service_key`). */
const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/

export const SERVICE_PARAM = 'service'

export interface ContactFormValues {
  name: string
  email: string
  phone: string
  service: string
  message: string
  /** Honeypot: real visitors never see or fill it. */
  website: string
}

export const emptyValues = (service = ''): ContactFormValues => ({
  name: '',
  email: '',
  phone: '',
  service,
  message: '',
  website: '',
})

export type FieldName = 'name' | 'email' | 'phone' | 'message'
export type FieldErrorKey =
  | 'nameRequired'
  | 'nameTooLong'
  | 'emailRequired'
  | 'emailInvalid'
  | 'phoneInvalid'
  | 'messageRequired'
  | 'messageTooLong'
export type FieldErrors = Partial<Record<FieldName, FieldErrorKey>>

/** Validates trimmed values. An empty result means the form can be submitted. */
export function validateContact(values: ContactFormValues): FieldErrors {
  const errors: FieldErrors = {}
  const name = values.name.trim()
  const email = values.email.trim()
  const phone = values.phone.trim()
  const message = values.message.trim()

  if (!name) errors.name = 'nameRequired'
  else if (name.length > LIMITS.nameMax) errors.name = 'nameTooLong'

  if (!email) errors.email = 'emailRequired'
  else if (email.length > LIMITS.emailMax || !EMAIL_PATTERN.test(email)) errors.email = 'emailInvalid'

  if (phone && !PHONE_PATTERN.test(phone)) errors.phone = 'phoneInvalid'

  if (!message) errors.message = 'messageRequired'
  else if (message.length > LIMITS.messageMax) errors.message = 'messageTooLong'

  return errors
}

/** The honeypot is filled: treat as a bot. Whitespace-only counts as filled. */
export const isHoneypotTripped = (values: ContactFormValues): boolean => values.website.length > 0

// ---------- Service pathway ----------

export interface ServiceOption {
  /** `services.slug`: this is what is stored in `inquiries.service_key`. */
  slug: string
  title: string
}

/** Options for the service <select>, in display order. */
export function buildServiceOptions(services: ServiceView[]): ServiceOption[] {
  const seen = new Set<string>()
  return services.flatMap((service): ServiceOption[] => {
    if (!SLUG_PATTERN.test(service.slug) || seen.has(service.slug)) return []
    seen.add(service.slug)
    return [{ slug: service.slug, title: service.title }]
  })
}

/** Returns the requested service slug when it is one of the options, otherwise '' (no preselection). */
export function resolveServiceParam(raw: string | null, options: ServiceOption[]): string {
  if (!raw) return ''
  return options.some((option) => option.slug === raw) ? raw : ''
}

/** Contact page URL (without the language prefix) that preselects a service. */
export const contactRouteForService = (route: string, slug: string | null | undefined): string =>
  slug && SLUG_PATTERN.test(slug) ? `${route}?${SERVICE_PARAM}=${encodeURIComponent(slug)}` : route

// ---------- Contact settings (WhatsApp / email) ----------

export interface ContactChannels {
  whatsapp: { url: string; display: string } | null
  email: { url: string; address: string } | null
}

/** Stricter than the inquiry check: also rejects characters that could alter a mailto: URL. */
const SETTING_EMAIL_PATTERN = /^[^@\s,;?&#<>"'%]+@[^@\s,;?&#<>"'%]+\.[^@\s,;?&#<>"'%]+$/

/**
 * Normalises a WhatsApp number setting to international digits for `https://wa.me/<digits>`.
 * Accepts a JSON string (or number) such as "+212 6 12 34 56 78" or "00212612345678".
 * Returns null (CTA hidden) when it is empty or not an international number (E.164: 8–15 digits,
 * no leading 0 after the optional "+"/"00" prefix). A local number such as "0612…" is rejected
 * on purpose: without a country code the link would point to the wrong person.
 */
export function normalizeWhatsapp(value: Json | undefined): string | null {
  if (typeof value !== 'string' && typeof value !== 'number') return null
  const raw = String(value).trim()
  if (!raw || !/^\+?[0-9\s().-]+$/.test(raw)) return null
  let digits = raw.replace(/\D/g, '')
  if (!raw.startsWith('+') && digits.startsWith('00')) digits = digits.slice(2)
  if (digits.length < 8 || digits.length > 15 || digits.startsWith('0')) return null
  return digits
}

export function normalizeEmail(value: Json | undefined): string | null {
  if (typeof value !== 'string') return null
  const email = value.trim()
  if (!email || email.length > LIMITS.emailMax || !SETTING_EMAIL_PATTERN.test(email)) return null
  return email
}

/** Builds the CTA data from the public settings; a missing/empty/invalid setting hides its CTA. */
export function readContactChannels(settings: Record<string, Json> | null): ContactChannels {
  const digits = normalizeWhatsapp(settings?.contact_whatsapp)
  const email = normalizeEmail(settings?.contact_email)
  return {
    whatsapp: digits ? { url: `https://wa.me/${digits}`, display: `+${digits}` } : null,
    email: email ? { url: `mailto:${email}`, address: email } : null,
  }
}

export const hasChannels = (channels: ContactChannels): boolean => channels.whatsapp !== null || channels.email !== null

// ---------- Submission outcome ----------

export type SubmitFailure = 'unavailable' | 'rateLimited' | 'invalid' | 'network' | 'server'
export type SubmitResult = { ok: true } | { ok: false; reason: SubmitFailure }
