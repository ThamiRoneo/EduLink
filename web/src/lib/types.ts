import type { User } from "@supabase/supabase-js"

export type { User }

export type NoteStatus = "pending" | "approved" | "rejected"

export type NoteUploader = {
  avatar_url?: string | null
  display_name?: string | null
  institution_affiliation?: string | null
}

/** Structural shape shared by the note-consuming client components. */
export type Note = {
  id: string
  uploader_id: string
  title: string
  description?: string | null
  institution: string
  course_code: string
  course_name: string
  year?: string | null
  year_level?: string | null
  document_type?: string | null
  tags?: string[] | null
  file_type: string
  file_url: string
  file_size: number
  file_hash?: string | null
  thumbnail_path?: string | null
  status: NoteStatus
  rejection_reason?: string | null
  view_count?: number | null
  download_count?: number | null
  avg_rating?: number | null
  rating_count?: number | null
  created_at: string
  approved_at?: string | null
  uploader?: NoteUploader | null
}

export type Favorite = {
  note_id: string
  notes?: Note | null
}

export type Profile = {
  id?: string
  email?: string | null
  role?: string | null
  display_name?: string | null
  avatar_url?: string | null
  bio?: string | null
  institution?: string | null
  institution_affiliation?: string | null
  faculty?: string | null
  year_of_study?: string | null
  email_flag_acza?: boolean | null
  created_at?: string
  updated_at?: string
}
