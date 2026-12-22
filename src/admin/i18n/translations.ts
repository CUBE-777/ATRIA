import type { Lang } from '../../i18n/config'
import { adminAr } from './ar'
import { adminEn, type AdminTranslations } from './en'
import { adminFr } from './fr'

export const adminTranslations: Record<Lang, AdminTranslations> = { ar: adminAr, fr: adminFr, en: adminEn }
