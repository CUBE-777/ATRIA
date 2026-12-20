/**
 * Database types for the ATRIA Supabase schema (supabase/migrations/*).
 * HAND-MAINTAINED in Phase 2. When a real project exists, `supabase gen types typescript` can
 * replace the generated parts, but keep the I18nText/I18nList refinements and non-null view columns.
 * Keep in sync with the migrations.
 */
import type { Lang } from '../../i18n/config'

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

/** Multilingual text stored as jsonb; any subset of languages may be present. */
export type I18nText = Partial<Record<Lang, string>>
export type I18nList = Partial<Record<Lang, string[]>>

export type ProjectStatus = 'draft' | 'published'
export type InquiryStatus = 'new' | 'read' | 'archived'

export interface Database {
  public: {
    Tables: {
      admin_users: {
        Row: { user_id: string; created_at: string }
        Insert: { user_id: string; created_at?: string }
        Update: { user_id?: string; created_at?: string }
        Relationships: []
      }
      site_settings: {
        Row: { key: string; value: Json; is_public: boolean; created_at: string; updated_at: string }
        Insert: { key: string; value: Json; is_public?: boolean }
        Update: { key?: string; value?: Json; is_public?: boolean }
        Relationships: []
      }
      services: {
        Row: {
          id: string
          slug: string
          sort_order: number
          title: I18nText
          summary: I18nText
          description: I18nText
          icon: string | null
          is_published: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          slug: string
          sort_order?: number
          title: I18nText
          summary?: I18nText
          description?: I18nText
          icon?: string | null
          is_published?: boolean
        }
        Update: Partial<Database['public']['Tables']['services']['Insert']>
        Relationships: []
      }
      categories: {
        Row: { id: string; slug: string; name: I18nText; sort_order: number; created_at: string; updated_at: string }
        Insert: { id?: string; slug: string; name: I18nText; sort_order?: number }
        Update: Partial<Database['public']['Tables']['categories']['Insert']>
        Relationships: []
      }
      projects: {
        Row: {
          id: string
          slug: string
          category_id: string | null
          title: I18nText
          client_name: string | null
          client_publishable: boolean
          description: I18nText
          challenge: I18nText
          solution: I18nText
          deliverables: I18nList
          technologies: string[]
          project_url: string | null
          cover_image_id: string | null
          status: ProjectStatus
          published_at: string | null
          sort_order: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          slug: string
          category_id?: string | null
          title: I18nText
          client_name?: string | null
          client_publishable?: boolean
          description?: I18nText
          challenge?: I18nText
          solution?: I18nText
          deliverables?: I18nList
          technologies?: string[]
          project_url?: string | null
          cover_image_id?: string | null
          status?: ProjectStatus
          sort_order?: number
        }
        Update: Partial<Database['public']['Tables']['projects']['Insert']>
        Relationships: []
      }
      project_images: {
        Row: {
          id: string
          project_id: string
          storage_path: string
          public_path: string | null
          alt: I18nText
          sort_order: number
          width: number | null
          height: number | null
          created_at: string
        }
        Insert: {
          id?: string
          project_id: string
          storage_path: string
          public_path?: string | null
          alt?: I18nText
          sort_order?: number
          width?: number | null
          height?: number | null
        }
        Update: Partial<Database['public']['Tables']['project_images']['Insert']>
        Relationships: []
      }
      inquiries: {
        Row: {
          id: string
          name: string
          email: string | null
          phone: string | null
          service_key: string | null
          message: string
          lang: Lang
          status: InquiryStatus
          created_at: string
        }
        /** Visitors may only insert these columns (column-level GRANT); id/status/created_at are server-set. */
        Insert: {
          name: string
          email?: string | null
          phone?: string | null
          service_key?: string | null
          message: string
          lang: Lang
        }
        /** Admin may only change `status` (column-level GRANT). */
        Update: { status?: InquiryStatus }
        Relationships: []
      }
    }
    Views: {
      /** Published projects only. `client_name` is null unless client_publishable = true. */
      public_projects: {
        Row: {
          id: string
          slug: string
          category_id: string | null
          title: I18nText
          client_name: string | null
          description: I18nText
          challenge: I18nText
          solution: I18nText
          deliverables: I18nList
          technologies: string[]
          project_url: string | null
          cover_image_id: string | null
          published_at: string
          sort_order: number
        }
        Relationships: []
      }
      /** Images of published projects that have a copy in the public bucket. */
      public_project_images: {
        Row: {
          id: string
          project_id: string
          public_path: string
          alt: I18nText
          sort_order: number
          width: number | null
          height: number | null
        }
        Relationships: []
      }
    }
    Functions: {
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
    }
    Enums: { [_ in never]: never }
    CompositeTypes: { [_ in never]: never }
  }
}

export const PUBLIC_MEDIA_BUCKET = 'project-media-public'
export const PRIVATE_MEDIA_BUCKET = 'project-media-private'
