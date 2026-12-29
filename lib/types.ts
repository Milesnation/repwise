export type UserRole = "client" | "trainer" | "admin";

export type ProgramCategory =
  | "Strength"
  | "Mobility"
  | "Conditioning"
  | "HIIT";

export type ProgramLevel =
  | "Beginner"
  | "Intermediate"
  | "Advanced"
  | "All Levels";

export interface LessonItem {
  id: string;
  program_id: string;
  title: string;
  description: string;
  video_url: string;
  poster_url: string;
  imagekit_file_id?: string | null;
  duration_seconds: number;
  position: number;
  is_preview: boolean;
}

export interface ProgramWithLessons {
  id: string;
  trainer_id: string;
  slug: string;
  title: string;
  short_tagline: string;
  description: string;
  category: string;
  level: string;
  cover_image_url: string;
  price_cents: number;
  published: boolean;
  outcomes: string[];
  equipment: string[];
  created_at: string;
  lessons: LessonItem[];
  enrolled_count?: number;
}

export interface TrainerPublicProfile {
  id: string;
  role: string;
  display_name: string;
  email: string;
  avatar_url: string;
  headline: string;
  specialty: string;
  bio: string;
  session_rate_cents: number;
  location: string;
  credentials: string[];
  response_time: string;
  programs_count?: number;
  clients_count?: number;
}
