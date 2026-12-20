import type { Lang } from './config'
import type { Translations } from './locales/en'
import { ar } from './locales/ar'
import { en } from './locales/en'
import { fr } from './locales/fr'

export const translations: Record<Lang, Translations> = { ar, fr, en }
