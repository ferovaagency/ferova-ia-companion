// Copia de src/types.ts. No editar aquí: cambia el original y ejecuta «npm run compartido».
export type BookStatus = "TBR" | "READING" | "READ" | "PAUSED" | "ABANDONED";

export interface Book {
  reading_cycle: number;
  goodreads_id: string | null;
  isbn: string | null;
  id: string;
  user_id: string;
  title: string;
  author: string;
  genre: string;
  pages: number;
  moods: string[];
  series_name: string | null;
  series_index: number | null;
  status: BookStatus;
  cover_url: string | null;
  private_cover_path?: string | null;
  description: string;
  current_page: number;
  started_reading_at: string | null;
  finished_reading_at: string | null;
  reading_speed_days: number | null;
  user_rating: number | null;
  user_review: string | null;
  review_public: boolean;
  public_review_id: string;
  review_spoiler: boolean;
  created_at: string;
  updated_at: string;
}

export interface EnrichedBook {
  title: string;
  author: string;
  genre: string;
  pages: number;
  moods: string[];
  series_name?: string | null;
  series_index?: number | null;
  description: string;
  cover_url?: string | null;
}

export interface RecommendationOption {
  bookId?: string | null;
  external?: {
    title: string;
    author: string;
    genre?: string;
    pages?: number;
    moods?: string[];
    cover_url?: string | null;
    description?: string;
    series_name?: string | null;
    series_index?: number | null;
    original_title?: string | null;
    other_titles?: string[] | null;
  } | null;
  reasoning: string;
}

export interface RecommendationResult {
  options: RecommendationOption[];
  reasoning: string;
  errorType?: "PERMISSION_DENIED" | "QUOTA_EXHAUSTED" | "GENERIC";
  errorMessage?: string;
}