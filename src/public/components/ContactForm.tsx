import { useEffect, useId, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { useI18n } from '../../i18n/I18nContext'
import { Button } from '../../shared/ui/Button'
import { CheckIcon } from '../../shared/ui/icons'
import {
  LIMITS,
  emptyValues,
  isHoneypotTripped,
  validateContact,
  type ContactFormValues,
  type FieldErrors,
  type FieldName,
  type ServiceOption,
} from '../contact'
import { useInquirySubmit } from '../hooks/useInquirySubmit'

interface ContactFormProps {
  options: ServiceOption[]
  /** Service slug requested through `?service=` (already resolved against `options`, or ''). */
  requestedService: string
  /** True when WhatsApp/email options are shown on the page (the error text can point to them). */
  hasAlternatives: boolean
}

const FIELD_ORDER: FieldName[] = ['name', 'email', 'phone', 'message']

export function ContactForm({ options, requestedService, hasAlternatives }: ContactFormProps) {
  const { lang, t } = useI18n()
  const ids = useId()
  const [values, setValues] = useState<ContactFormValues>(emptyValues())
  // null = the visitor has not touched the select yet, so the `?service=` value (which may arrive
  // late, when services load) is shown. Once they choose, their choice always wins.
  const [serviceChoice, setServiceChoice] = useState<string | null>(null)
  const [errors, setErrors] = useState<FieldErrors>({})
  const { state, submit, pretendSuccess, reset } = useInquirySubmit()
  const refs = useRef<Partial<Record<FieldName, HTMLInputElement | HTMLTextAreaElement | null>>>({})
  const successRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (state.status === 'success') successRef.current?.focus()
  }, [state.status])

  const service = serviceChoice ?? requestedService
  const sending = state.status === 'sending'
  const fieldId = (name: string) => `${ids}-${name}`
  const errorId = (name: FieldName) => `${ids}-${name}-error`

  const onChange = (name: keyof ContactFormValues) => (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const next = { ...values, [name]: event.target.value }
    setValues(next)
    // Re-validate only fields that already show an error, so messages clear as soon as they are fixed.
    if (name !== 'website' && name !== 'service' && errors[name]) {
      const fresh = validateContact(next)
      setErrors((current) => ({ ...current, [name]: fresh[name] }))
    }
  }

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (sending || state.status === 'success') return

    const current = { ...values, service }
    const found = validateContact(current)
    setErrors(found)
    const firstInvalid = FIELD_ORDER.find((name) => found[name])
    if (firstInvalid) {
      refs.current[firstInvalid]?.focus()
      return
    }

    // Honeypot: a filled hidden field means a bot. Behave as if it worked, send nothing.
    if (isHoneypotTripped(current)) {
      pretendSuccess()
      return
    }

    void submit({
      name: current.name,
      email: current.email,
      phone: current.phone,
      serviceKey: current.service,
      message: current.message,
      lang,
    })
  }

  const startOver = () => {
    setValues(emptyValues())
    setServiceChoice(null)
    setErrors({})
    reset()
  }

  if (state.status === 'success') {
    return (
      <div className="form-success" role="status" tabIndex={-1} ref={successRef}>
        <CheckIcon />
        <p className="form-success__title">{t.contact.success.title}</p>
        <p>{t.contact.success.body}</p>
        <Button variant="secondary" size="sm" onClick={startOver}>
          {t.contact.success.another}
        </Button>
      </div>
    )
  }

  const describedBy = (name: FieldName) => (errors[name] ? errorId(name) : undefined)
  const fieldError = (name: FieldName) =>
    errors[name] ? (
      <p className="field__error" id={errorId(name)}>
        {t.contact.errors[errors[name]]}
      </p>
    ) : null

  return (
    <form className="contact-form" onSubmit={onSubmit} noValidate aria-busy={sending}>
      <div className="field">
        <label htmlFor={fieldId('name')}>{t.contact.fields.name}</label>
        <input
          id={fieldId('name')}
          ref={(node) => {
            refs.current.name = node
          }}
          name="name"
          type="text"
          autoComplete="name"
          dir="auto"
          maxLength={LIMITS.nameMax}
          value={values.name}
          onChange={onChange('name')}
          aria-required="true"
          aria-invalid={errors.name ? true : undefined}
          aria-describedby={describedBy('name')}
        />
        {fieldError('name')}
      </div>

      <div className="field">
        <label htmlFor={fieldId('email')}>{t.contact.fields.email}</label>
        <input
          id={fieldId('email')}
          ref={(node) => {
            refs.current.email = node
          }}
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          dir="ltr"
          maxLength={LIMITS.emailMax}
          value={values.email}
          onChange={onChange('email')}
          aria-required="true"
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={describedBy('email')}
        />
        {fieldError('email')}
      </div>

      <div className="field">
        <label htmlFor={fieldId('phone')}>
          {t.contact.fields.phone} <span className="field__optional">({t.contact.optional})</span>
        </label>
        <input
          id={fieldId('phone')}
          ref={(node) => {
            refs.current.phone = node
          }}
          name="phone"
          type="tel"
          autoComplete="tel"
          inputMode="tel"
          dir="ltr"
          maxLength={30}
          value={values.phone}
          onChange={onChange('phone')}
          aria-invalid={errors.phone ? true : undefined}
          aria-describedby={describedBy('phone')}
        />
        {fieldError('phone')}
      </div>

      <div className="field">
        <label htmlFor={fieldId('service')}>
          {t.contact.fields.service} <span className="field__optional">({t.contact.optional})</span>
        </label>
        <select
          id={fieldId('service')}
          name="service"
          value={service}
          onChange={(event) => setServiceChoice(event.target.value)}
        >
          <option value="">{t.contact.servicePlaceholder}</option>
          {options.map((option) => (
            <option key={option.slug} value={option.slug}>
              {option.title}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label htmlFor={fieldId('message')}>{t.contact.fields.message}</label>
        <textarea
          id={fieldId('message')}
          ref={(node) => {
            refs.current.message = node
          }}
          name="message"
          rows={6}
          dir="auto"
          maxLength={LIMITS.messageMax}
          value={values.message}
          onChange={onChange('message')}
          aria-required="true"
          aria-invalid={errors.message ? true : undefined}
          aria-describedby={describedBy('message')}
        />
        {fieldError('message')}
      </div>

      {/* Honeypot: invisible and unreachable for people (off-screen, not focusable, hidden from AT). */}
      <div className="field--trap" aria-hidden="true">
        <label htmlFor={fieldId('website')}>{t.contact.honeypotLabel}</label>
        <input
          id={fieldId('website')}
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={values.website}
          onChange={onChange('website')}
        />
      </div>

      {state.status === 'error' ? (
        <div className="status-notice form-alert" role="alert">
          <p className="status-notice__title">{t.contact.submitError.title}</p>
          <p>
            {t.contact.submitError[state.reason]}
            {hasAlternatives ? ` ${t.contact.submitError.alternatives}` : ''}
          </p>
        </div>
      ) : null}

      <p className="sr-only" role="status">
        {sending ? t.contact.sending : ''}
      </p>

      <Button type="submit" size="lg" disabled={sending} aria-disabled={sending}>
        {sending ? t.contact.sending : t.contact.submit}
      </Button>
    </form>
  )
}
