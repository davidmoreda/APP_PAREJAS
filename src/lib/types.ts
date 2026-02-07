// =====================================================
// TIPOS DE BASE DE DATOS
// =====================================================

export interface Profile {
  id: string
  email: string
  nombre: string | null
  avatar_url: string | null
  couple_id: string | null
  couple_code: string | null
  is_couple_creator: boolean
  created_at: string
  updated_at: string
}

export interface Couple {
  id: string
  created_at: string
  gift_mode_enabled: boolean
  gift_mode_passcode: string | null
  gift_mode_creator_id: string | null
}

export interface Memory {
  id: string
  couple_id: string
  created_by: string
  titulo: string
  nota: string | null
  fecha_recuerdo: string
  open_date: string | null
  ubicacion: string | null
  ubicacion_lat: number | null
  ubicacion_lng: number | null
  is_time_capsule: boolean
  created_at: string
  updated_at: string
}

export interface Photo {
  id: string
  memory_id: string
  couple_id: string
  uploaded_by: string
  storage_path: string
  filename: string
  mime_type: string | null
  size_bytes: number | null
  created_at: string
  // Campos calculados (no en DB)
  signed_url?: string
  score?: number
}

export interface PhotoRating {
  id: string
  photo_id: string
  user_id: string
  rating: number | null
  is_favorite: boolean
  created_at: string
  updated_at: string
}

export type MissionCategoria = 'romantica' | 'viaje' | 'friki' | 'casa'
export type MissionDificultad = 'S' | 'M' | 'L'
export type MissionModo = 'solo_yo' | 'solo_pareja' | 'coop'

export interface Mission {
  id: string
  couple_id: string | null
  titulo: string
  descripcion: string | null
  categoria: MissionCategoria
  dificultad: MissionDificultad
  modo: MissionModo
  is_template: boolean
  created_by: string | null
  created_at: string
}

export interface MissionCompletion {
  id: string
  mission_id: string
  couple_id: string
  completed_by: string
  confirmed_by: string | null
  is_confirmed: boolean
  completed_at: string
  confirmed_at: string | null
}

export type NecesidadTipo = 'abrazo' | 'hablar' | 'espacio' | 'plan' | 'sorpresa' | 'chill'

export interface Mood {
  id: string
  user_id: string
  couple_id: string
  fecha: string
  mood: number
  energia: number
  necesito: NecesidadTipo | null
  nota: string | null
  created_at: string
}

// =====================================================
// TIPOS AUXILIARES
// =====================================================

export interface MissionStats {
  completadas_semana: number
  completadas_mes: number
  completadas_total: number
  tasa_coop: number
  racha_actual: number
}

export interface MoodStats {
  mood_promedio: number | null
  energia_promedio: number | null
  necesidad_mas_comun: NecesidadTipo | null
  dias_registrados: number
}

export interface PhotoWithRatings extends Photo {
  ratings: PhotoRating[]
  my_rating: PhotoRating | null
  average_rating: number
  favorite_count: number
  score: number
}

export interface MemoryWithPhotos extends Memory {
  photos: PhotoWithRatings[]
  creator_profile?: Profile
}

export interface MissionWithCompletion extends Mission {
  completions: MissionCompletion[]
  my_completion: MissionCompletion | null
  partner_completion: MissionCompletion | null
  is_completed: boolean
}

// =====================================================
// TIPOS DE FORMULARIOS
// =====================================================

export interface CreateMemoryInput {
  titulo: string
  nota?: string
  fecha_recuerdo: string
  open_date?: string
  ubicacion?: string
  ubicacion_lat?: number
  ubicacion_lng?: number
  is_time_capsule?: boolean
}

export interface CreateMissionInput {
  titulo: string
  descripcion?: string
  categoria: MissionCategoria
  dificultad: MissionDificultad
  modo: MissionModo
}

export interface CreateMoodInput {
  mood: number
  energia: number
  necesito?: NecesidadTipo
  nota?: string
}

export interface RatePhotoInput {
  rating?: number
  is_favorite?: boolean
}
