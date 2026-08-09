/**
 * Shared DTOs mirroring the PHP API responses consumed by the mobile app.
 * Keep field names aligned with what the API actually returns.
 */

export type Role = "taker" | "client";

export interface User {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  role: Role;
  profile_picture?: string | null;
  verified?: boolean;
  created_at?: string;
}

export interface AuthResponse {
  user: User;
  access_token: string;
  refresh_token: string;
  expires_in?: number;
}

export interface RegisterInput {
  name: string;
  email: string;
  phone?: string;
  password: string;
  role: Role;
  verification_code?: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface VerifyInput {
  email: string;
  code: string;
}

export interface TakerProfile {
  id: number;
  user_id: number;
  bio?: string | null;
  location?: string | null;
  rate?: number | null;
  currency?: string;
  rating?: number;
  reviews_count?: number;
  verified?: boolean;
  portfolio_count?: number;
  favorites_count?: number;
  availability?: Availability;
}

export interface Availability {
  available?: boolean;
  weekly_hours?: number;
  monday?: string;
  tuesday?: string;
  wednesday?: string;
  thursday?: string;
  friday?: string;
  saturday?: string;
  sunday?: string;
}

export interface Post {
  id: number;
  user_id: number;
  title: string;
  description?: string | null;
  category?: string | null;
  image_url?: string | null;
  created_at?: string;
}

export interface Booking {
  id: number;
  taker_id: number;
  client_id: number;
  event_type?: string | null;
  event_date?: string | null;
  event_location?: string | null;
  status: string;
  amount?: number | null;
  currency?: string;
  created_at?: string;
}

export interface Review {
  id: number;
  taker_id: number;
  client_id: number;
  client_name?: string;
  rating: number;
  comment?: string | null;
  created_at?: string;
}

export interface Favorite {
  id: number;
  taker_id: number;
  taker?: TakerProfile;
  created_at?: string;
}

export interface SearchResult {
  takers: TakerProfile[];
  total: number;
  page?: number;
}

export interface TrendingSearch {
  query: string;
  count: number;
}

export interface AnalyticsSummary {
  profile_views?: number;
  bookings?: number;
  revenue?: number;
  rating?: number;
}
