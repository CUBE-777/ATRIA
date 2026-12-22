import { createContext, useContext } from 'react'
import type { Lang } from '../i18n/config'

export interface AdminLangValue {
  lang: Lang
  setLang: (lang: Lang) => void
}

export const AdminLangContext = createContext<AdminLangValue | null>(null)

export function useAdminLang(): AdminLangValue {
  const value = useContext(AdminLangContext)
  if (!value) throw new Error('useAdminLang must be used inside <AdminLangProvider>')
  return value
}
